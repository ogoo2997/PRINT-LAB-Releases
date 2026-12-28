'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib');
const {shipped,check,build}=require('../tools/package.js');
const root=path.join(__dirname,'..'),out=fs.mkdtempSync(path.join(os.tmpdir(),'print-lab-'));
const walk=(dir,base='')=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(dir,d.name),base+d.name+'/'):[base+d.name]).sort();
// Read the zip the way an installer does: from its central directory.
function unzip(data){
  const end=data.length-22,files={};assert.equal(data.readUInt32LE(end),0x06054b50);
  for(let n=data.readUInt16LE(end+10),at=data.readUInt32LE(end+16);n--;){
    assert.equal(data.readUInt32LE(at),0x02014b50);
    const size=data.readUInt32LE(at+20),name=data.toString('utf8',at+46,at+46+data.readUInt16LE(at+28)),local=data.readUInt32LE(at+42);
    const start=local+30+data.readUInt16LE(local+26)+data.readUInt16LE(local+28);
    files[name]=zlib.inflateRawSync(data.subarray(start,start+size));
    at+=46+data.readUInt16LE(at+28)+data.readUInt16LE(at+30)+data.readUInt16LE(at+32);
  }
  return files;
}
try{
  const dev=build({out}),files=walk(dev.folder);
  assert.deepEqual(files,dev.files);
  for(const file of files)if(file!=='manifest.json')assert(fs.readFileSync(path.join(root,file)).equals(fs.readFileSync(path.join(dev.folder,file))),file);
  assert(!files.some(f=>/^(docs|tests|tools|engine|host|\.)|\.md$/.test(f)));
  // Nothing under the shipped folders is left behind, and nothing extra is there.
  const all=['assets','icons'].flatMap(d=>walk(path.join(root,d),d+'/'));
  assert.deepEqual(files.filter(f=>/^(assets|icons)\//.test(f)),all.sort());
  const zipped=unzip(fs.readFileSync(dev.ccx));
  assert.deepEqual(Object.keys(zipped).sort(),files);
  for(const file of files)assert(zipped[file].equals(fs.readFileSync(path.join(dev.folder,file))),file);
  assert(fs.readFileSync(build({out}).ccx).equals(fs.readFileSync(dev.ccx)));
  console.log('PASS the package holds the '+files.length+' files the panel loads, byte for byte, and builds the same twice');

  const market=build({out,id:'abc12345'});
  assert.equal(JSON.parse(fs.readFileSync(path.join(market.folder,'manifest.json'),'utf8')).id,'abc12345');
  assert.equal(path.basename(market.ccx),'abc12345_PS.ccx');
  assert.equal(JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).id,'studio.printlab.alpha');
  const {manifest}=shipped(),bad=change=>{const m=structuredClone(manifest);change(m);return ()=>check(m,[['a.js',Buffer.from('x')]]);};
  assert.throws(bad(m=>{m.host=[m.host];}),/one Photoshop entry/);
  assert.throws(bad(m=>{m.version='1.0';}),/x\.y\.z/);
  assert.throws(bad(m=>{delete m.icons;}),/icons are missing/);
  assert.throws(()=>check(manifest,[['a.js',Buffer.alloc(0)]]),/empty/);
  assert.throws(()=>check(manifest,[['a.js',Buffer.from('someone@example.com')]]),/email/);
  console.log('PASS a Marketplace ID goes into the copy only, and a wrong manifest, an empty file or an email address stops the build');

  const size=file=>{const b=fs.readFileSync(path.join(root,'icons',file));return [b.readUInt32BE(16),b.readUInt32BE(20)];};
  for(const name of ['dark','light','plugin']){assert.deepEqual(size(name+'@1x.png'),[23,23]);assert.deepEqual(size(name+'@2x.png'),[46,46]);}
  // Text straight on the panel follows the host theme (light themes too).
  const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
  const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^}]*)\}/g)];
  const fixed=rules.filter(([,name,body])=>/(^|;)color:#/.test(body)&&!/background:#/.test(body)&&!/#empty/.test(name)).map(r=>r[1].trim());
  assert.deepEqual(fixed,[]);
  console.log('PASS icons have both scales, and no text on the panel background has a fixed colour');
}finally{fs.rmSync(out,{recursive:true});}
