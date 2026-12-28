'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fixture,output,load,wait}=require('./fixtures/panel');
const engine=require('../engine/halftone');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const rect={left:5,top:4,width:8,height:7};
const data=new Uint8Array(10*9*4);
for(let i=0;i<90;i++)data[i*4]=255; // invisible margins with hidden colour
for(let y=1;y<=7;y++)for(let x=1;x<=8;x++){
  if(x===4&&y===3)continue;
  data.set(x===1?[255,255,255,1]:[41,85,113,255],(10*y+x)*4);
}
const pixels={w:10,h:9,n:4,bounds:{left:4,top:3},data};
const setup=opts=>fixture({selection:true,pixels,storage,textureRect:rect,...opts});
const pick=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const sheet=f=>f.state.layers.find(l=>l.name==='Paper');
const texture=f=>f.state.layers.find(l=>l.name==='Paper Texture');
const bounds=l=>Object.values(l.bounds).map(v=>v._value);
function clean(f){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
}
async function ready(f){
  for(let i=0;i<400;i++){
    if(!f.els.previewState.textContent)return;
    await wait(5);
  }
  assert.fail(f.els.status.textContent);
}
const areaMask=new Uint8Array(320);
for(let y=4;y<11;y++)areaMask.fill(255,y*20+5,y*20+13);
const rgba=(l,x,y)=>[...l.rgba.slice((y*8+x)*4,(y*8+x+1)*4)];
(async()=>{
  const f=setup(),u=f.els;
  pick(u.screenMode,1);
  assert.equal(u.paperCanvas.attributes['aria-pressed'],'true');
  await load(f);
  u.paperSwatch.fire();u.paperPreset4.fire();
  u.paperLayer.fire('keydown',{key:'Enter'});
  u.paperDone.fire();
  assert.equal(u.paperLayer.attributes['aria-pressed'],'true');
  assert.match(u.paperState.textContent,/圖層邊界/);
  await ready(f);
  assert.deepEqual([...f.stats.preview.slice(0,3)],[210,210,210]);
  const pending=u.apply.fire();
  u.paperCanvas.fire();
  await pending;
  const layer=f.aboveSource();
  assert.match(u.status.textContent,/已新增效果圖層/);
  assert.deepEqual(bounds(layer),[5,4,13,11]);
  assert.deepEqual(rgba(layer,3,2),[199,162,118,255]); // clear hole shows kraft paper
  for(let y=0;y<7;y++)for(let x=0;x<8;x++){
    const i=((y+4)*20+x+5)*3;
    assert.deepEqual(rgba(layer,x,y),[...f.stats.preview.slice(i,i+3),255]);
  }
  u.clearPaper.fire();await u.apply.fire();
  assert.equal(rgba(f.aboveSource(),3,2)[3],0);
  assert.equal(rgba(f.aboveSource(),0,1)[3],1);
  u.clearPaper.fire();u.paperSwatch.fire();u.paperCanvas.fire();
  await u.apply.fire();
  assert.equal(f.stats.lastRGB.length,320*3);
  assert.deepEqual([...f.stats.lastRGB.slice(0,3)],[199,162,118]);
  assert.equal(f.stats.reads,1);await ready(f);clean(f);
  console.log('PASS Quick layer paper keeps faint white edges, fills inner holes, trims clear margins at the original offset and leaves clear and canvas modes intact');

  const stock=engine.paperTexture(engine.paperTile(engine.stocks[5],fs.readFileSync(path.join(__dirname,'../assets/paper/handmade.bin'))),100,50);
  for(const mode of [0,1,5,6,7,12]){
    const g=setup({noDefaultMask:true}),v=g.els;
    pick(v.screenMode,mode);
    const color=mode===6||mode===7,selector=mode===6?v.mapOutput:v.processOutput;
    if(color)pick(selector,1);
    await load(g);
    v.paperSwatch.fire();v.stock6.fire();v.paperLayer.fire();
    await v.apply.fire();await ready(g);
    assert.match(v.status.textContent,/已新增(雙色)?效果圖層/);
    const out=g.aboveSource();
    assert.deepEqual(bounds(out),[5,4,13,11]);
    for(let y=0;y<7;y++)for(let x=0;x<8;x++){
      const k=((y+4)*20+x+5)*3;
      assert.deepEqual(rgba(out,x,y),[...g.stats.preview.slice(k,k+3),255],'screen '+mode+' at '+x+','+y);
    }
    if(color)pick(selector,0);else output(v,1);
    await v.apply.fire();await ready(g);
    assert.match(v.status.textContent,/可編輯群組/);
    assert.deepEqual([...sheet(g).mask],[...areaMask]);
    assert.deepEqual(bounds(texture(g)),[5,4,13,11]);
    assert(texture(g).group);
    assert.deepEqual([...texture(g).texture],[...stock.render(rect).data]);
    for(const l of g.state.layers)if(l.mask&&l.name!=='Paper'){
      assert(l.mask.every((a,i)=>!a||areaMask[i]));
    }
    assert.equal(g.stats.reads,1);clean(g);
  }
  console.log('PASS Quick previews and editable masks use the same layer rectangle and document texture coordinates on dot, solid, pair, gradient, CMYK and hatch');

  for(const mode of [2,3])for(const first of [true,false]){
    const g=setup(),v=g.els;
    output(v,mode);pick(v.screenMode,1);await load(g);
    v.paperSwatch.fire();v.paperLayer.fire();v.stock6.fire();
    if(first){await v.apply.fire();assert(!sheet(g));}
    await v.applyPaper.fire();
    assert.match(v.paperState.textContent,/本次已套用/);
    const ids=()=>[sheet(g).layerID,texture(g).layerID],initial=ids();
    assert.deepEqual([...sheet(g).mask],[...areaMask]);
    assert.deepEqual(bounds(texture(g)),[5,4,13,11]);
    if(!first)await v.apply.fire();
    const oldInk=structuredClone(g.state.layers.at(-2));
    v.stock2.fire();await v.applyPaper.fire();
    assert.match(v.paperState.textContent,/本次已套用/);
    v.paperCanvas.fire();assert.match(v.paperState.textContent,/僅試印/);
    g.options.textureRect=null;
    await v.applyPaper.fire();
    assert.match(v.status.textContent,/已套用紙張/);
    assert(!sheet(g).hasUserMask);
    assert.deepEqual(bounds(texture(g)),[0,0,20,16]);
    v.paperLayer.fire();g.options.textureRect=rect;await v.applyPaper.fire();
    assert.equal(sheet(g).hasUserMask,true);
    assert.deepEqual([...sheet(g).mask],[...areaMask]);
    assert.deepEqual(ids(),initial);
    assert.deepEqual(structuredClone(g.state.layers.at(-2)),oldInk);
    await v.apply.fire();await v.apply.fire();await ready(g);
    assert.equal(g.state.layers.filter(l=>l.name==='Paper').length,1);
    assert.equal(g.state.layers.filter(l=>l.name==='Paper Texture').length,1);
    assert.equal(g.state.layers.filter(l=>/^Ink /.test(l.name)).length,3);
    assert.equal(g.stats.reads,1);
    assert.deepEqual(g.stats.commits,Array(7).fill(true));clean(g);
  }
  console.log('PASS both shared modes and placement orders reuse Paper and Texture across stock and extent changes without editing ink or rereading');

  const g=setup(),v=g.els;
  output(v,2);await load(g);
  v.paperSwatch.fire();v.paperLayer.fire();v.stock6.fire();
  await v.applyPaper.fire();
  const before=structuredClone(g.state);
  g.options.badBounds=true;v.stock2.fire();await v.applyPaper.fire();
  assert.match(v.status.textContent,/紙紋符合來源圖層邊界/);
  assert.deepEqual(structuredClone(g.state),before);
  g.options.badBounds=false;
  sheet(g).mask[0]=73;
  const modified=structuredClone(g.state);
  await v.applyPaper.fire();
  assert.match(v.status.textContent,/保留原圖/);
  v.paperCanvas.fire();await v.applyPaper.fire();await ready(g);
  assert.match(v.status.textContent,/保留原圖/);
  assert.deepEqual(structuredClone(g.state),modified);clean(g);
  console.log('PASS failed texture bounds roll back and hand-painted paper masks survive both reapplication and reverting to canvas');

  const h=setup(),a=h.els;
  pick(a.screenMode,5);output(a,2);
  await load(h);
  a.paperSwatch.fire();a.paperLayer.fire();a.paperPreset4.fire();a.paperDone.fire();
  a.offsetX.value='5';a.offsetX.fire('change');await ready(h);
  const proof=h.stats.preview;
  const outside=[];
  for(let y=4;y<11;y++)for(let x=13;x<18;x++){
    const i=3*(y*20+x);
    if(proof[i]!==proof[i+2])outside.push(i/3);
  }
  assert(outside.length,'a shifted independent ink is visible beyond the paper');
  await a.apply.fire();await ready(h);
  assert(h.state.layers.some(l=>l.rgba&&l.bounds.right._value>13));
  assert(!sheet(h));
  assert.equal(h.stats.reads,1);clean(h);
  console.log('PASS shifted independent plates remain visible and editable outside the sheet and Add Ink never creates paper');

  const large={left:51,top:103,width:1321,height:928};
  const j=setup({width:1430,height:1120,textureRect:large,pixels:{w:large.width,h:large.height,n:3,
    bounds:{left:large.left,top:large.top},data:new Uint8Array(large.width*large.height*3)}});
  const b=j.els;
  pick(b.screenMode,1);output(b,3);
  await j.els.load.fire();
  b.paperSwatch.fire();b.stock6.fire();b.paperLayer.fire();
  await b.applyPaper.fire();await ready(j);
  assert.match(b.status.textContent,/已套用紙張/);
  assert.deepEqual(bounds(texture(j)),[51,103,1372,1031]);
  assert.equal(j.stats.calls.filter(c=>c==='textureContinue').length,1);
  assert(Buffer.from(texture(j).texture).equals(Buffer.from(stock.render(large).data)));
  assert(sheet(j).mask.every((v,i)=>!!v===(i%1430>=51&&i%1430<1372&&i>=103*1430&&i<1031*1430)));
  assert.equal(j.stats.reads,1);clean(j);
  console.log('PASS offset texture bands exactly match a single render at the source coordinates and align with the canvas mask');
})().catch(err=>{console.error(err);process.exitCode=1;});
