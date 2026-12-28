'use strict';
// Build the package from the shipped files only (v0.6.180).
//   node tools/package.js [--id <plug-in ID>] [--out <folder>]
// Writes <out>/PRINT LAB/ (point UXP Developer Tool at its manifest and press
// Package) and <out>/<id>_PS.ccx, a zip of the same files, for local tests.
// --id puts the ID from Adobe Developer Distribution into the copy, so the
// repository keeps the development ID. Nothing in the repository is changed.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.join(__dirname,'..');

// Every file the plug-in loads, read from the plug-in itself.
function shipped(){
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),manifest=JSON.parse(read('manifest.json'));
  const html=read('index.html'),engine=require('../engine/halftone.js'),files=new Set(['manifest.json',manifest.main]);
  for(const [,file] of html.matchAll(/(?:src|href)="([^"#]+)"/g))files.add(file);
  for(const stock of Object.values(engine.stocks))if(stock&&stock.id)files.add('assets/paper/'+stock.id+'.bin');
  for(const icon of [...(manifest.icons||[]),...manifest.entrypoints.flatMap(e=>e.icons||[])])
    for(const scale of icon.scale||[1])files.add(icon.path.replace(/\.png$/,'@'+scale+'x.png'));
  return {manifest,files:[...files].sort()};
}
function check(manifest,entries){
  const bad=[],say=(ok,text)=>{if(!ok)bad.push(text);};
  say(/^\d+\.\d+\.\d+$/.test(manifest.version),'version must be x.y.z');
  say(manifest.manifestVersion===5,'manifestVersion must be 5');
  say(!Array.isArray(manifest.host)&&manifest.host.app==='PS'&&/^\d+\.\d+\.\d+$/.test(manifest.host.minVersion),'host must be one Photoshop entry');
  say(/^[\x20-\x7e]{1,45}$/.test(manifest.name),'name must be ASCII, 45 characters or fewer');
  say(/^[A-Za-z0-9._-]+$/.test(manifest.id),'id has unexpected characters');
  say((manifest.id+'_PS.ccx').length<=45,'package file name is over 45 characters');
  say((manifest.icons||[]).length>0&&manifest.entrypoints.every(e=>e.type!=='panel'||(e.icons||[]).length>0),'icons are missing');
  for(const [name,data] of entries){
    say(data.length>0,name+' is empty');
    say(/^[A-Za-z0-9@._\/-]+$/.test(name)&&!name.startsWith('.')&&!name.includes('/.'),name+' has an unexpected name');
    if(/\.(js|html|css|json)$/.test(name))say(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(data.toString('utf8')),name+' holds an email address');
  }
  if(bad.length)throw Error('Not packaged:\n- '+bad.join('\n- '));
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=buf=>{let c=~0;for(const v of buf)c=crcTable[(c^v)&255]^(c>>>8);return ~c>>>0;};
// A plain zip with a fixed date, so the same files give the same bytes.
function zip(entries){
  const parts=[],central=[];let offset=0;
  for(const [name,data] of entries){
    const packed=zlib.deflateRawSync(data,{level:9}),title=Buffer.from(name),head=Buffer.alloc(30),dir=Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50,0);head.writeUInt16LE(20,4);head.writeUInt16LE(8,8);head.writeUInt16LE(0x5c21,12);
    head.writeUInt32LE(crc(data),14);head.writeUInt32LE(packed.length,18);head.writeUInt32LE(data.length,22);head.writeUInt16LE(title.length,26);
    dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);head.copy(dir,6,4,30);dir.writeUInt32LE(offset,42);
    parts.push(head,title,packed);central.push(dir,title);offset+=30+title.length+packed.length;
  }
  const tail=Buffer.concat(central),end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(tail.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...parts,tail,end]);
}
function build({id,out=path.join(root,'dist')}={}){
  const {manifest,files}=shipped();
  if(id)manifest.id=id;
  const entries=files.map(name=>[name,name==='manifest.json'?Buffer.from(JSON.stringify(manifest,null,2)+'\n'):fs.readFileSync(path.join(root,name))]);
  check(manifest,entries);
  const folder=path.join(out,'PRINT LAB');
  // Only ever clear a folder this tool made: one that holds our manifest.
  if(fs.existsSync(folder)){
    if(!fs.existsSync(path.join(folder,'manifest.json')))throw Error(folder+' is not a PRINT LAB package folder');
    fs.rmSync(folder,{recursive:true});
  }
  for(const [name,data] of entries){fs.mkdirSync(path.dirname(path.join(folder,name)),{recursive:true});fs.writeFileSync(path.join(folder,name),data);}
  const ccx=path.join(out,manifest.id+'_PS.ccx');fs.writeFileSync(ccx,zip(entries));
  return {manifest,files,folder,ccx,bytes:entries.reduce((n,e)=>n+e[1].length,0),packed:fs.statSync(ccx).size};
}
module.exports={shipped,check,build};
if(require.main===module){
  const arg=name=>{const i=process.argv.indexOf('--'+name);return i<0?undefined:process.argv[i+1];};
  const r=build({id:arg('id'),out:arg('out')});
  console.log(r.manifest.id,r.manifest.version,'\n'+r.files.length+' files, '+(r.bytes/1e6).toFixed(1)+' MB, package '+(r.packed/1e6).toFixed(1)+' MB\n'+r.folder+'\n'+r.ccx);
}
