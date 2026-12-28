'use strict';
const assert=require('node:assert/strict');
const {fixture,load,output,html,wait}=require('./fixtures/panel');
const engine=require('../engine/halftone');
function screen(ui,index){ui.screenMode.selectedIndex=index;ui.screenMode.fire('change');}
function set(ui,id,n){ui[id].value=String(n);ui[id].fire('change');}
async function painted(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);
  await wait(10);
}
const p={screen:'grain',grainSize:3.7,seed:82,ink:'#254E89'};
const src={width:20,height:16,mode:'layer',luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255)};
function setup(options={}){
  const f=fixture({selection:true,...options}),u=f.els;
  screen(u,3);set(u,'grainSizeN',p.grainSize);set(u,'seedN',p.seed);set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Line Screen[^<]*<[^]*Grain Screen \/ 顆粒網版/);
  const f=setup(),u=f.els;
  assert.equal(u.gridControls.style.display,'none');
  assert.equal(u.grainControls.style.display,'flex');
  assert.equal(u.grainSize.value,37);
  assert.equal(u.seed.value,82);
  await load(f);
  assert.match(u.previewLabel.textContent,/顆粒/);
  assert.deepEqual([...f.stats.preview],[...engine.render(src,p).data]);
  const write=u.apply.fire();
  assert.equal(u.grainSize.disabled,true);
  assert.equal(u.seedN.disabled,true);
  await u.apply.fire();await write;
  assert.equal(u.grainSize.disabled,false);
  assert.equal(f.aboveSource().name,'PRINT LAB — Grain 3.7px S82');
  const quick=f.aboveSource().layerID;
  assert.deepEqual(f.stats.preview,f.stats.lastRGB);
  output(u,1);await u.apply.fire();
  const [paper,ink,group]=f.state.layers.slice(-3);
  assert.equal(group.name,'PRINT LAB — Grain 3.7px S82');
  assert.deepEqual(paper.color,[255,255,255]);
  assert.deepEqual(ink.color,[37,78,137]);
  assert.deepEqual([...ink.mask],[...engine.renderMask(src,p).data]);
  assert.deepEqual(f.stats.commits,[true,true]);
  console.log('PASS Grain panel controls, busy protection, JPEG input, Quick Apply and Editable Group match the same grain');

  output(u,2);await u.apply.fire();
  const first=f.state.layers.at(-2);
  assert.equal(first.name,'Ink 01 — #254E89');
  assert.deepEqual([...first.rgba],[...engine.renderPixelInk(src,p).data]);
  output(u,3);set(u,'ink','#F47014');await u.apply.fire();
  const second=f.state.layers.at(-2);
  assert.equal(second.name,'Ink 02 — #F47014');
  assert.deepEqual(second.mask,ink.mask);
  assert.deepEqual(f.stats.commits,[true,true,true,true]);
  assert.equal(f.stats.reads,1);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  assert.equal(f.stats.reads,1);
  console.log('PASS changing ink preserves masked and pixel positions, numbering and the original selection, without adding paper');

  const g=setup(),v=g.els;
  output(v,2);await load(g);
  set(v,'grainSize',51);assert.equal(v.grainSizeN.value,'5.1');
  set(v,'seed',77);assert.equal(v.seedN.value,'77');
  set(v,'grainSizeN','bad');assert.equal(v.grainSizeN.value,'5.1');
  set(v,'seedN',1000);assert.equal(v.seedN.value,'999');
  set(v,'zoomSlider',90);const zoom=v.zoomLabel.textContent;
  screen(v,0);assert.equal(v.grainControls.style.display,'none');
  set(v,'spacingN',4.2);set(v,'angleN',32);
  screen(v,1);assert.equal(v.dotControls.style.display,'none');
  screen(v,2);assert.equal(v.gridControls.style.display,'flex');
  v.paperSwatch.fire();screen(v,3);
  v.paperDone.fire();assert.equal(v.dotControls.style.display,'flex');
  assert.equal(v.grainSizeN.value,'5.1');assert.equal(v.seedN.value,'999');
  v.reset.fire();
  assert.equal(v.screenMode.selectedIndex,3);
  assert.equal(v.grainSizeN.value,'2.5');assert.equal(v.seedN.value,'1');
  assert.equal(v.spacingN.value,'4.2');assert.equal(v.angleN.value,'32');
  assert.equal(v.zoomLabel.textContent,zoom);
  await v.apply.fire();
  assert.deepEqual([...g.state.layers.at(-2).rgba],[...engine.renderPixelInk(src,{screen:'grain'}).data]);
  assert.equal(g.stats.reads,1);
  console.log('PASS four screens share one read, with independent geometry, size ticks, seed bounds, paper folding and Reset');

  const d=setup(),w=d.els;
  w.previewBox.clientWidth=40;w.previewBox.clientHeight=32;
  await load(d);set(w,'zoomSlider',100);await painted(d,2);
  const view={left:5,top:4,width:10,height:8,displayW:40,displayH:32};
  assert.equal(w.zoomLabel.textContent,'400%');
  assert.deepEqual([...d.stats.preview],[...engine.renderPreview(src,p,view).data]);
  const event={button:0,pointerId:5,clientX:10,clientY:12};
  w.previewBox.fire('pointerdown',event);
  w.previewBox.fire('pointermove',{...event,clientX:2,clientY:16});
  assert.equal(d.stats.encodes,2);
  w.previewBox.fire('pointerup',event);
  await painted(d,3);
  assert.deepEqual([...d.stats.preview],[...engine.renderPreview(src,p,{...view,left:7,top:3}).data]);
  set(w,'seedN',64);set(w,'seedN',65);
  // The clear view first, the overview after it (v0.6.175).
  const crop=[...engine.renderPreview(src,{...p,seed:65},{...view,left:7,top:3}).data];let seen=null;
  for(let i=0;i<400&&d.stats.encodes<5;i++){if(d.stats.encodes===4&&!seen)seen=[...d.stats.preview];await new Promise(r=>setTimeout(r,1));}
  assert.deepEqual(seen,crop);
  await painted(d,5);
  assert.equal(d.stats.reads,1);
  console.log('PASS 400% settled crops and pan preserve document coordinates, with only the latest seed presented');

  const failed=setup({cancel:'putRGBA'}),x=failed.els;
  output(x,2);await load(failed);await x.apply.fire();
  assert.match(x.status.textContent,/09d.*取消/);
  assert.deepEqual(failed.state,failed.initial);
  failed.options.cancel=null;await x.apply.fire();
  assert.deepEqual([...failed.state.layers.at(-2).rgba],[...engine.renderPixelInk(src,p).data]);
  const before=structuredClone(failed.state.layers);
  failed.state.selected=[3];await x.apply.fire();
  assert.match(x.status.textContent,/09a/);
  assert.deepEqual(structuredClone(failed.state.layers),before);
  assert.deepEqual(failed.stats.commits,[false,true]);
  assert.equal(failed.stats.allocated,failed.stats.disposed);
  console.log('PASS cancelled grain rolls back, retry reproduces the same pixels and a layer change blocks writes');
})().catch(e=>{console.error(e);process.exitCode=1;});
