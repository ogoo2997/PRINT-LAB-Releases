'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fixture,load,output,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const entry=dir=>({getEntry:async n=>entry(path.join(dir,n)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const width=20,height=16,n=width*height;
const rgb=Uint8Array.from({length:n*3},(_,i)=>i*43%256);
const src={mode:'layer',width,height,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255),
  color:{left:0,top:0,width,height,data:rgb}};
const select=(el,index)=>{el.selectedIndex=index;el.fire('change');};
const set=(el,v)=>{el.value=String(v);el.fire('change');};
const first=()=>fixture({storage,selection:true,pixels:{w:width,h:height,n:3,data:rgb}});
async function ready(f){
  for(let i=0;i<600;i++){
    if(!f.els.previewState.textContent)return;
    await wait(5);
  }
  assert.fail(f.els.status.textContent);
}
function clean(f){
  assert.equal(f.stats.active,0);assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);assert.deepEqual(f.state.selection,f.initial.selection);
  assert.deepEqual(f.state.layers.filter(row=>f.initial.layers.some(original=>original.layerID===row.layerID)),f.initial.layers);
}
function paper(index){
  const s=e.stocks[index-1],bytes=fs.readFileSync(path.join(__dirname,'../assets/paper',s.id+'.bin'));
  return {hex:s.hex,texture:e.paperTexture(e.paperTile(s,bytes),100,50)};
}
(async()=>{
  const f=first(),u=f.els;
  select(u.screenMode,7);u.presetVintage.fire();
  assert.equal(u.registration.style.display,'flex');
  assert.equal(u.paperSection.style.display,'flex');
  assert.equal(u.applyPaper.style.display,'none');assert(u.applyPaper.disabled);
  const manual=e.cmykPreset('Vintage'),moves=[[2,1],[-2,3],[0,-2],[1,-1]];
  for(const [i,[x,y]] of moves.entries()){
    u['process'+i].fire();
    assert.equal(u.offsetX.value,'0');assert.equal(u.offsetY.value,'0');
    set(u.offsetX,x);set(u.offsetY,y);
    Object.assign(manual.inks[i],{offsetX:x,offsetY:y});
  }
  u.paperSwatch.fire();u.stock6.fire();u.paperDone.fire();await load(f);
  const expected=e.renderCmyk(src,manual.inks,manual.black,{},paper(6));
  assert.deepEqual([...f.stats.preview],[...expected.data]);
  assert.equal(u.presetCustom.attributes['aria-pressed'],'true');
  u.presetClassic.fire();assert.equal(u.offsetX.value,'0');
  u.presetCustom.fire();assert.equal(u.offsetY.value,'-1');
  select(u.screenMode,5);assert.equal(u.offsetX.value,'0');set(u.offsetX,12);
  select(u.screenMode,7);assert.equal(u.offsetX.value,'1');
  u.process1.fire();assert.equal(u.offsetY.value,'3');assert.equal(u.stockName.textContent,'手工紙');
  const pending=u.apply.fire();u.zeroOffset.fire();await u.apply.fire();await pending;
  assert.deepEqual(f.stats.commits,[true]);assert.equal(u.offsetX.value,'-2');
  const layers=f.state.layers.slice(-7);
  assert.deepEqual(layers.map(l=>l.name),['Paper','Paper Texture','C · Cyan','M · Magenta','Y · Yellow','K · Black','PRINT LAB — CMYK Custom']);
  for(const [i,plane] of e.processMasks(src,manual.inks,manual.black).entries()){
    assert.deepEqual([...layers[i+2].mask],[...plane.result.data]);
    assert.equal(layers[i+2].mode._value,'multiply');
  }
  assert(layers[1].group);assert.deepEqual([...layers[1].texture],[...paper(6).texture.render(src).data]);
  select(u.processOutput,1);await u.apply.fire();await ready(f);
  assert.deepEqual([...f.stats.lastRGB],[...expected.data]);assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  assert.equal(f.stats.reads,1);clean(f);
  console.log('PASS CMYK registration, custom recall, shared paper across quick and editable colors, independent Riso offsets and one history entry');

  u.previewBox.clientWidth=40;u.previewBox.clientHeight=32;
  const count=f.stats.encodes;set(u.zoomSlider,100);
  for(let i=0;i<300&&f.stats.encodes===count;i++)await wait(5);
  const view={left:5,top:4,width:10,height:8,displayW:40,displayH:32};
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,manual.inks,manual.black,view,paper(6)).data]);
  u.fit.fire();u.clearPaper.fire();await u.apply.fire();
  const cropped=e.renderClearColor(src,e.processMasks(src,manual.inks,manual.black));
  assert.deepEqual([...f.aboveSource().rgba],[...cropped.data]);
  select(u.processOutput,0);await u.apply.fire();
  assert.equal(f.state.layers.at(-6).layerSection._value,'layerSectionEnd');
  assert.equal(f.state.layers.at(-5).name,'C · Cyan');
  set(u.angleN,29);u.zeroOffset.fire();assert.equal(u.offsetX.value,'0');assert.equal(u.angleN.value,'29');
  u.process0.fire();assert.equal(u.offsetX.value,'2');u.reset.fire();assert.equal(u.offsetX.value,'0');
  u.process1.fire();set(u.offsetX,-300);assert.equal(u.offsetX.value,'-64');
  u.offsetX.fire('keydown',{key:'ArrowUp',shiftKey:true,preventDefault(){}});
  assert.equal(u.offsetX.value,'-54');
  select(u.screenMode,5);assert.equal(u.offsetX.value,'12');
  assert.equal(f.stats.reads,1);clean(f);
  console.log('PASS 400% detail, RGBA output, paperless CMYK group, bounded arrows and per-ink zero and reset agree');

  const g=fixture({selection:true,storage,nested:true,rename:true}),v=g.els;
  select(v.screenMode,6);
  assert.equal(v.registration.style.display,'none');
  assert.equal(v.clearPaper.attributes['aria-pressed'],'true');
  select(v.mapOutput,1);assert.equal(v.clearPaper.attributes['aria-pressed'],'false');
  await load(g);const original=g.stats.preview;
  v.paperSwatch.fire();v.stock2.fire();v.paperDone.fire();
  await v.apply.fire();await ready(g);
  assert.notDeepEqual(original,g.stats.lastRGB);
  assert.deepEqual(g.stats.preview,g.stats.lastRGB);
  select(v.mapOutput,0);await v.apply.fire();
  assert.match(v.status.textContent,/已新增三色/);
  const result=g.state.layers.slice(-9);
  assert.deepEqual(result.map(l=>l.name),[undefined,'Paper','Paper Texture',undefined,'Shadows · 暗部','Midtones · 中間調',
    'Highlights · 亮部','Colors · 三色','PRINT LAB — Gradient Map']);
  assert.equal(result.at(-2).mode._value,'multiply');
  assert(result.slice(4,7).every(l=>l.mode._value==='normal'&&l.hasUserMask));
  assert.equal(result[2].group,true);assert.deepEqual(result[1].color,[217,210,203]);
  v.paperSwatch.fire();v.stock0.fire();v.paperPreset4.fire();await v.apply.fire();
  assert.deepEqual(g.state.layers.at(-7).color,[199,162,118]);
  v.clearPaper.fire();await v.apply.fire();
  assert.equal(g.state.layers.at(-5).layerSection._value,'layerSectionEnd');
  assert.deepEqual(g.stats.commits,[true,true,true,true]);clean(g);
  console.log('PASS gradient defaults stay compatible, opaque illustrations show stock, and three Normal stops sit in one Multiply subgroup only with paper');

  const h=fixture({storage,selection:true,pixels:{w:3,h:1,n:4,bounds:{left:9,top:7},
    data:Uint8Array.of(0,0,0,127,22,33,44,0,255,255,255,255)}}),a=h.els;
  select(a.screenMode,6);select(a.mapOutput,1);a.clearPaper.fire();await load(h);await a.apply.fire();
  const layer=h.aboveSource();
  assert.equal(layer.bounds.left._value,9);assert.equal(layer.bounds.top._value,7);
  assert.deepEqual([layer.rgba[3],layer.rgba[7],layer.rgba[11]],[127,0,255]);
  select(a.screenMode,7);assert.equal(a.clearPaper.attributes['aria-pressed'],'false');
  a.paperSwatch.fire();a.stock11.fire();
  select(a.screenMode,5);output(a,2);a.paperSwatch.fire();a.stock4.fire();
  select(a.screenMode,6);assert.equal(a.clearPaper.attributes['aria-pressed'],'true');
  select(a.screenMode,7);assert.equal(a.stockName.textContent,e.stocks[10].label);
  await a.applyPaper.fire();assert.equal(h.stats.commits.length,1);
  select(a.screenMode,5);assert.equal(a.stockName.textContent,e.stocks[3].label);
  output(a,1);assert.equal(a.stockName.textContent,'純色');
  assert.equal(h.stats.reads,1);clean(h);
  console.log('PASS cropped transparent gradient retains alpha and document position while four paper choices stay independent');

  for(const screen of [6,7]){
    const failures=[{lostClip:true},{cancel:'textureStart'},{fail:'restore'},{ignoreBlend:true},
      {fail:'write',at:screen===7?4:3},...screen===6?[{lostStop:true},{swapStops:true},{fail:'group',at:2}]:[]];
    for(const fault of failures){
      const item=fixture({storage,selection:true,...fault}),b=item.els;
      select(b.screenMode,screen);b.paperSwatch.fire();b.stock6.fire();await load(item);
      await b.apply.fire();
      assert.match(b.status.textContent,/Error.*08/);
      assert.deepEqual(item.stats.commits,[false]);assert.deepEqual(item.state,item.initial);clean(item);
      for(const k of Object.keys(fault))item.options[k]=null;
      await b.apply.fire();assert.deepEqual(item.stats.commits,[false,true]);clean(item);
      item.state.selected=[3];await b.apply.fire();assert.match(b.status.textContent,/08a/);
      assert.deepEqual(item.stats.commits,[false,true]);
    }
  }
  console.log('PASS color sheet rollback covers lost clips, nested stop order and mask, blend, restore, cancellation and final plate failure before retry');

  const bad=fixture(),z=bad.els;
  await load(bad);
  for(const screen of [6,7]){
    select(z.screenMode,screen);z.paperSwatch.fire();z.stock3.fire();
    for(const mode of [0,1]){
      select(screen===6?z.mapOutput:z.processOutput,mode);
      await z.apply.fire();assert.match(z.status.textContent,/無法載入/);
      assert.deepEqual(bad.state,bad.initial);assert.deepEqual(bad.stats.commits,[]);
    }
  }
  z.clearPaper.fire();await z.apply.fire();await ready(bad);
  assert.deepEqual(bad.stats.commits,[true]);clean(bad);
  console.log('PASS missing stock cannot silently produce a white color output and an explicit transparent retry reuses the source');
})().catch(e=>{console.error(e);process.exitCode=1;});
