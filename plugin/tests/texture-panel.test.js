'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fixture,output,load,wait,html}=require('./fixtures/panel');
const engine=require('../engine/halftone');
const dir=path.join(__dirname,'../assets/paper');
async function until(test){
  for(let i=0;i<400;i++){
    if(test())return;
    await wait(5);
  }
  assert.fail('Missing expected read or preview');
}
function setup(){
  const files=[],storage={formats:{binary:Symbol('binary')},fault:false};
  const folder=segments=>({async getEntry(name){
    if(segments.length<2){
      assert.equal(name,['assets','paper'][segments.length]);
      return folder([...segments,name]);
    }
    return {async read({format}){
      assert.equal(format,storage.formats.binary);
      files.push(name);
      if(storage.block)await storage.block;
      if(storage.fault)throw Error('mock: missing stock');
      const data=fs.readFileSync(path.join(dir,name));
      return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
    }};
  }});
  storage.localFileSystem={getPluginFolder:async()=>folder([])};
  const f=fixture({storage}),ui=f.els;
  output(ui,2);
  ui.paperSwatch.fire();
  return {...f,ui,files,storage};
}
function slide(el,value){el.value=value;el.fire('input');el.fire('change');}
function texture(f){return f.state.layers.find(l=>l.name==='Paper Texture');}
(async()=>{
  const f=setup(),u=f.ui;
  assert.equal(u.stock0.attributes['aria-pressed'],'true');
  assert.equal(u.textureControls.style.display,'none');
  u.stock2.fire('keydown',{key:'Enter'});
  assert.equal(u.paper.value,'#D9D2CB');
  assert.equal(u.stockName.textContent,'新聞紙');
  assert.equal(u.textureControls.style.display,'flex');
  assert.equal(u.stock2.attributes['aria-pressed'],'true');
  assert.deepEqual(f.files,[]);
  await load(f);
  assert.deepEqual(f.files,['news.bin']);
  const src={mode:'layer',width:20,height:16,alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
  const news=engine.paperTile(engine.stocks[1],fs.readFileSync(path.join(dir,'news.bin')));
  const expected=(scale,strength,paper)=>engine.renderPreview(src,{paper},{},engine.paperTexture(news,scale,strength)).data;
  assert.deepEqual([...f.stats.preview],[...expected(100,50,'#D9D2CB')]);
  assert.deepEqual(f.state,f.initial);
  console.log('PASS chip keyboard selection uses the stock tint, defers binary access to proof and sends the calculated paper to JPEG');

  u.paperPreset1.fire();
  slide(u.textureScale,155);slide(u.textureStrength,77);slide(u.textureScale,142);
  await until(()=>f.stats.encodes===2);
  assert.equal(u.strengthValue.textContent,'77%');
  assert.equal(u.scaleValue.textContent,'142%');
  assert.equal(u.stockName.textContent,'新聞紙');
  assert.deepEqual([...f.stats.preview],[...expected(142,77,'#FAF7EF')]);
  assert.equal(f.stats.encodes,2);
  assert.deepEqual(f.files,['news.bin']);
  assert.deepEqual(f.state,f.initial);
  u.paperDone.fire();
  assert.equal(u.dotControls.style.display,'flex');
  await u.apply.fire();
  assert(!texture(f)&&!f.state.layers.some(l=>l.name==='Paper'));
  const original=structuredClone(f.state.layers.at(-2));
  assert.deepEqual([...original.rgba],[...engine.renderPixelInk(src).data]);
  console.log('PASS stock and custom tint coexist, slider changes use one cached proof and Add Ink only writes untinted transparent pixels');

  u.paperSwatch.fire();
  const pending=u.applyPaper.fire();
  assert(u.stock3.attributes['aria-disabled']==='true'&&u.textureScale.disabled&&u.textureStrength.disabled);
  u.stock3.fire();await u.applyPaper.fire();await pending;
  assert.deepEqual(f.stats.commits,[true,true]);
  assert.equal(texture(f).opacity,196);
  assert.deepEqual([...texture(f).texture],[...engine.paperTexture(news,142,77).render(src).data]);
  assert.deepEqual(structuredClone(f.state.layers.at(-2)),original);
  u.stock1.fire();
  await u.applyPaper.fire();
  assert.equal(f.state.layers.filter(l=>l.name==='Paper Texture').length,1);
  assert.deepEqual(f.files,['news.bin','offset.bin']);
  assert.deepEqual(structuredClone(f.state.layers.at(-2)),original);
  assert.equal(f.stats.reads,1);
  u.stock0.fire();
  assert.equal(u.textureControls.style.display,'none');
  assert.equal(u.paper.value,'#E9E7E7');
  await u.applyPaper.fire();
  assert.equal(texture(f).opacity,0);
  assert.deepEqual(structuredClone(f.state.layers.at(-2)),original);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS Apply Paper snapshots stock settings, ignores double clicks and updates or mutes texture without rereading the source');

  u.stock3.fire();
  u.paperPreset0.fire();
  await until(()=>f.stats.encodes===3);
  const proof=f.stats.preview.slice();
  output(u,0);
  await until(()=>f.stats.encodes===4);
  const plain=engine.renderPreview(src).data;
  assert.deepEqual([...f.stats.preview],[...plain]);
  assert.notDeepEqual([...proof],[...plain]);
  output(u,1);
  await u.apply.fire();
  assert.deepEqual(f.state.layers.at(-3).color,[255,255,255]);
  output(u,3);
  await until(()=>f.stats.encodes===5);
  assert.deepEqual([...f.stats.preview],[...proof]);
  assert.deepEqual(f.files,['news.bin','offset.bin','cold.bin']);
  assert.equal(f.stats.reads,1);
  console.log('PASS switching from a shared white texture to untouched Quick Apply and Editable Group restores their plain white proof');

  const fail=setup(),e=fail.ui;
  await load(fail);
  fail.storage.fault=true;
  e.stock1.fire();
  await until(()=>/無法載入/.test(e.status.textContent));
  assert.match(e.status.textContent,/無法載入/);
  await e.applyPaper.fire();
  assert.match(e.status.textContent,/assets\/paper/);
  assert.deepEqual(fail.state,fail.initial);
  assert.deepEqual(fail.stats.commits,[]);
  fail.storage.fault=false;
  await e.applyPaper.fire();
  assert(texture(fail));
  assert.equal(fail.stats.reads,1);
  assert.deepEqual(fail.stats.commits,[true]);
  console.log('PASS missing assets fail explicitly before history, leave the original unchanged and can be retried');

  const slow=setup(),v=slow.ui;
  await load(slow);
  // Hold the first read until the newer selection is active. A fixed
  // time budget for two checksums made this assertion machine-dependent.
  let release;
  slow.storage.block=new Promise(resolve=>{release=resolve;});
  v.stock3.fire();
  await until(()=>slow.files.length===1);
  v.stock2.fire();
  release();
  await until(()=>slow.stats.encodes>=2);
  assert.deepEqual(slow.files,['cold.bin','news.bin']);
  assert.equal(slow.stats.encodes,2);
  assert.deepEqual([...slow.stats.preview],[...expected(100,50,'#D9D2CB')]);
  slow.state.selected=[3];
  await v.applyPaper.fire();
  assert.match(v.status.textContent,/10a/);
  assert(!texture(slow));
  assert.deepEqual(slow.stats.commits,[]);
  console.log('PASS late stock reads cannot replace a newer proof and changing source still stops Apply Paper at 10a');

  const catalog=setup(),panel=catalog.ui;
  await load(catalog);
  assert.equal(Object.keys(panel).filter(k=>/^stock\d+$/.test(k)).length,engine.stocks.length+1);
  for(const [index,stock] of engine.stocks.entries()){
    const id='stock'+(index+1);
    assert(html.split('id="'+id+'"')[1].split('</div>')[0].includes('assets/paper/'+stock.id+'.png'));
    panel[id].fire();
    assert.equal(panel.stockName.textContent,stock.label);
    assert.equal(panel.paper.value,stock.hex);
    const pending=panel.applyPaper.fire();
    assert.equal(panel['stock'+engine.stocks.length].attributes['aria-disabled'],'true');
    await pending;
    assert.match(panel.status.textContent,/已套用/);
    assert.deepEqual(catalog.state.layers.at(-3).color,[...Buffer.from(stock.hex.slice(1),'hex')]);
    assert.deepEqual([...texture(catalog).texture],[...engine.paperTexture(
      engine.paperTile(stock,fs.readFileSync(path.join(dir,stock.id+'.bin'))),100,50).render(src).data]);
    assert.equal(catalog.state.layers.filter(l=>l.name==='Paper Texture').length,1);
  }
  assert.equal(catalog.stats.reads,1);
  assert.deepEqual(catalog.files,engine.stocks.map(s=>s.id+'.bin'));
  console.log('PASS all chips load the matching file and tint, replacing exactly one texture from a single source read');

  // The last three chips are cached. Refresh the oldest, evict its
  // neighbour by opening the first chip, then check both cache paths.
  const n=engine.stocks.length;
  for(const index of [n-2,1,n-2,n-1]){
    panel['stock'+index].fire();
    await panel.applyPaper.fire();
  }
  assert.deepEqual(catalog.files.slice(n),['offset.bin',engine.stocks[n-2].id+'.bin']);
  assert.equal(catalog.stats.allocated,catalog.stats.disposed);
  console.log('PASS three-entry paper cache reuses recently selected stock and reloads an evicted one');
})().catch(e=>{console.error(e);process.exitCode=1;});
