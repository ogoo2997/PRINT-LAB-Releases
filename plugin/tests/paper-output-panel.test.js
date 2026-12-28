'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fixture,output,load,wait,html}=require('./fixtures/panel');
const e=require('../engine/halftone');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const setup=opts=>fixture({selection:true,storage,...opts});
const change=(u,id,value)=>{u[id].value=value;u[id].fire('change');};
const screen=(u,n)=>{u.screenMode.selectedIndex=n;u.screenMode.fire('change');};
async function ready(f){
  for(let i=0;i<400;i++){
    if(!f.els.previewState.textContent)return;
    await wait(5);
  }
  assert.fail(f.els.status.textContent);
}
function clean(f){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
}
(async()=>{
  const f=setup(),u=f.els;
  assert.equal(u.paperSection.style.display,'flex');
  assert.equal(u.applyPaper.style.display,'none');
  assert.equal(u.paper.value,'#FFFFFF');
  await load(f);
  u.paperSwatch.fire();
  const src={width:20,height:16,mode:'layer',alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
  for(const [i,stock] of e.stocks.entries()){
    u['stock'+(i+1)].fire();
    change(u,'textureStrength',81);change(u,'textureScale',133);
    const count=f.state.layers.length;
    const pending=u.apply.fire();
    assert(u.clearPaper.disabled);
    u.clearPaper.fire();await u.apply.fire();await pending;
    await ready(f);
    assert.match(u.status.textContent,/已新增/);
    assert.equal(f.state.layers.length,count+1);
    const texture=e.paperTexture(e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper',stock.id+'.bin'))),133,81);
    const expected=e.renderPreview(src,{paper:stock.hex},{},texture).data;
    assert.deepEqual([...f.stats.lastRGB],[...expected]);
    assert.deepEqual([...f.stats.preview],[...expected]);
  }
  assert.equal(f.stats.reads,1);assert.equal(f.stats.commits.length,e.stocks.length);
  assert(!f.state.layers.some(l=>/^Paper/.test(l.name)));clean(f);
  console.log('PASS all Quick Apply stocks match pre-JPEG RGB and write one layer per click, including Apply before debounce');

  // Reopening the panel must recover the actual paper tile, not just the
  // base tint or a detached copy of the stock descriptor in localStorage.
  const slots=new Map(),localStorage={getItem:key=>slots.get(key),setItem:(key,value)=>slots.set(key,value)};
  const original=setup({localStorage}),o=original.els;
  await load(original);
  const chips=[6,12,13,14];
  for(const index of chips){
    o.paperSwatch.fire();o['stock'+index].fire();
    change(o,'textureScale',125);change(o,'textureStrength',63);
    o.paperDone.fire();o.favoriteSave.fire();
  }
  const reopened=setup({localStorage}),r=reopened.els;
  await load(reopened);
  for(const [i,index] of chips.entries()){
    const stock=e.stocks[index-1];
    r['fav'+i].fire();
    assert.equal(r.stockName.textContent,stock.label);
    assert.equal(r['stock'+index].attributes['aria-pressed'],'true');
    assert.equal(r.paper.value,stock.hex);
    assert.equal(r.textureScale.value,125);assert.equal(r.textureStrength.value,63);
    await r.apply.fire();await ready(reopened);
    const tile=e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper',stock.id+'.bin')));
    const proof=e.renderPreview(src,{paper:stock.hex},{},e.paperTexture(tile,125,63));
    assert.deepEqual([...reopened.stats.lastRGB],[...proof.data]);
    assert.deepEqual([...reopened.stats.preview],[...proof.data]);
  }
  assert.equal(reopened.stats.reads,1);clean(reopened);
  console.log('PASS a reopened favourite restores handmade, flute, kraft and worn chips, scale, strength, preview and output');

  change(u,'paper','#deb981');u.paperDone.fire();
  for(const n of [1,2,3,4,5,0]){
    screen(u,n);output(u,0);
    await ready(f);await u.apply.fire();
    assert.deepEqual([...f.stats.lastRGB],[...f.stats.preview]);
    output(u,1);assert.match(u.paperState.textContent,/分層/);
    await u.applyPaper.fire();
    await u.apply.fire();
    assert.match(u.status.textContent,/可編輯群組/);
    const children=f.state.layers.slice(n===5?-5:-4,-1);
    assert.deepEqual(children[0].color,[222,185,129]);
    assert.equal(children[1].name,'Paper Texture');assert.equal(children[1].opacity,207);
    assert(children.slice(2).every(l=>l.hasUserMask&&l.mode._value==='multiply'));
  }
  assert.equal(f.stats.commits.length,e.stocks.length+12);assert.equal(f.stats.reads,1);clean(f);
  console.log('PASS all six regular screens honor the same custom tint and stock in Quick Apply and standalone groups without writing the shared stack');

  const c=setup({pixels:{w:3,h:1,n:4,bounds:{left:5,top:7},data:Uint8Array.of(0,0,0,128,2,4,7,0,0,0,0,255)}}),v=c.els;
  screen(v,1);v.paperSwatch.fire();v.stock2.fire();v.clearPaper.fire();
  await load(c);assert.match(v.paperState.textContent,/透明輸出/);
  await v.apply.fire();
  const layer=c.aboveSource();
  assert.deepEqual([...layer.rgba],[23,23,23,128,0,0,0,0,23,23,23,255]);
  assert.equal(layer.bounds.left._value,5);assert.equal(layer.bounds.top._value,7);
  output(v,1);await v.apply.fire();
  assert.equal(c.state.layers.at(-2).name,'Ink');
  assert(!c.state.layers.some(l=>l.name==='Paper'));
  output(v,0);screen(v,5);change(v,'offsetX','-2');await v.apply.fire();
  assert.equal(c.aboveSource().bounds.left._value,3);
  await ready(c);v.clearPaper.fire();assert.equal(v.stockName.textContent,'新聞紙');
  v.stock0.fire();v.paperPreset4.fire();output(v,1);await v.apply.fire();
  assert.deepEqual(c.state.layers.at(-4).color,[199,162,118]);
  assert(!c.state.layers.some(l=>l.name==='Paper Texture'));
  assert.equal(c.stats.reads,1);clean(c);
  console.log('PASS transparent Quick Apply retains offsets, holes and half alpha, paperless groups omit Paper, and restoring a sheet preserves its stock');

  for(const mode of [2,3]){
    const g=setup({fail:'clipTexture'}),a=g.els;
    output(a,mode);await load(g);
    a.paperSwatch.fire();a.stock6.fire();a.paperDone.fire();
    assert(html.includes('id="applyPaper"')&&html.indexOf('id="applyPaper"')>html.indexOf('id="paperDone"'));
    assert.equal(a.paperPalette.style.display,'none');assert.equal(a.applyPaper.style.display,'flex');
    await a.apply.fire();
    assert.match(a.paperState.textContent,/僅試印/);
    assert.match(a.status.textContent,/另按/);
    assert(!g.state.layers.some(l=>l.name==='Paper'));
    const before=structuredClone(g.state);
    await a.applyPaper.fire();await ready(g);
    assert.match(a.status.textContent,/10d/);assert.match(a.paperState.textContent,/僅試印/);
    assert.deepEqual(g.state,before);g.options.fail=null;
    await a.applyPaper.fire();assert.match(a.paperState.textContent,/本次已套用/);
    assert.match(a.status.textContent,/Paper \+ Paper Texture/);
    assert.equal(g.state.layers.at(-3).name,'Paper Texture');
    assert.equal(g.state.layers.at(-4).name,'Paper');
    a.paperSwatch.fire();change(a,'textureStrength',91);assert.match(a.paperState.textContent,/僅試印/);
    output(a,0);assert.equal(a.stockName.textContent,'純色');
    a.clearPaper.fire();output(a,mode);assert.equal(a.stockName.textContent,'手工紙');
    await a.applyPaper.fire();await load(g);
    assert.match(a.paperState.textContent,/僅試印/);
    assert.deepEqual(g.stats.commits,[true,false,true,true]);clean(g);
  }
  console.log('PASS both shared modes distinguish trial, failed write and confirmed paper while the palette is closed, and clear confirmation on Read');

  let release,started;
  const block=new Promise(resolve=>{release=resolve;});
  const loading=new Promise(resolve=>{started=resolve;});
  const slow=setup({storage:{...storage,localFileSystem:{getPluginFolder:async()=>{
    started();await block;return storage.localFileSystem.getPluginFolder();
  }}}});
  const b=slow.els;
  await load(slow);
  b.paperSwatch.fire();b.stock6.fire();await loading;
  output(b,3);screen(b,5);change(b,'paper','#D9D2CB');
  release();await ready(slow);
  assert.deepEqual([...slow.stats.preview],[...e.renderPair(src,e.pairDefaults(),{},'#D9D2CB').data]);
  assert.equal(slow.stats.encodes,2);assert.deepEqual(slow.state,slow.initial);
  output(b,1);await ready(slow);
  assert.equal(b.stockName.textContent,'手工紙');assert.equal(slow.stats.reads,1);
  console.log('PASS late stock reads cannot overwrite the latest Two Color Riso proof across output families');

  const h=setup({storage:null}),z=h.els;
  await load(h);z.paperSwatch.fire();z.stock6.fire();
  for(const mode of [0,1]){
    output(z,mode);await z.apply.fire();
    assert.match(z.status.textContent,/無法載入/);
    assert.deepEqual(h.state,h.initial);
  }
  for(const n of [6,7]){
    screen(z,n);
    assert.equal(z.paperSection.style.display,'flex');assert(z.applyPaper.disabled);
    await z.applyPaper.fire();z.clearPaper.fire();
    assert.deepEqual(h.stats.commits,[]);
  }
  screen(z,0);assert.equal(z.stockName.textContent,'手工紙');
  z.clearPaper.fire();await z.apply.fire();
  assert.deepEqual(h.stats.commits,[true]);assert.equal(h.stats.reads,1);clean(h);
  console.log('PASS failed material reads do not write white fallback layers, color screens cannot write shared paper, and a transparent retry needs no stock file');
})().catch(e=>{console.error(e);process.exitCode=1;});
