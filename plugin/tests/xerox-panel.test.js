'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const p={screen:'xerox',copyGen:3,copyDark:70,copySpeck:45,copySeed:7,contrast:-10,density:90,gamma:120,ink:'#D2462F'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
function setup(opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,11);
  for(const k of ['copyGen','copyDark','copySpeck','copySeed','contrast','density','gamma'])set(u,k+'N',p[k]);
  set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Screen Print \/ 絲網印刷[^<]*<[^]*Xerox Copy \/ 影印/);
  const f=setup(),u=f.els;
  for(const id of ['gridControls','grainControls','thresholdControls','ditherControls','thermalControls','printControls'])assert.equal(u[id].style.display,'none');
  for(const id of ['xeroxControls','toneControls'])assert.equal(u[id].style.display,'flex');
  await load(f);
  assert.match(u.previewLabel.textContent,/影印/);
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  const write=u.apply.fire();
  assert(u.copyGen.disabled&&u.copySeedN.disabled);
  await u.apply.fire();await write;
  const quick=f.aboveSource();
  assert.equal(quick.name,'PRINT LAB — Xerox G3 D70 K45 S7');
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,quick.name);
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  console.log('PASS Xerox Copy controls, quick proof, editable mask and busy state agree');

  output(u,2);await u.apply.fire();
  const layer=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer().rgba],[...e.renderPixelInk(src,p).data]);
  u.transferToggle.fire();set(u,'dropoutN',30);u.transferToggle.fire();
  output(u,3);await u.apply.fire();
  assert.deepEqual([...layer().mask],[...e.renderMask(src,{...p,dropout:30}).data]);
  assert.equal(layer().name,'Ink 02 — #D2462F');
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true,true,true]);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick.layerID];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS pixel and masked photocopy plates coexist with white outputs, and Quick Apply is protected');

  const g=setup(),v=g.els;
  set(v,'copyGenN',9);assert.equal(v.copyGenN.value,'4');
  set(v,'copyDarkN','bad');assert.equal(v.copyDarkN.value,'70');
  screen(v,4);set(v,'thresholdN',90);
  screen(v,11);v.reset.fire();
  assert.equal(v.copyGenN.value,'2');assert.equal(v.copyDarkN.value,'50');assert.equal(v.copySpeckN.value,'20');assert.equal(v.copySeedN.value,'1');assert.equal(v.contrastN.value,'20');assert.equal(v.densityN.value,'100');
  screen(v,4);assert.equal(v.thresholdN.value,'90');
  screen(v,11);
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  await load(g);
  set(v,'copyGen',4);set(v,'zoomSlider',100);
  for(let i=0;i<300&&g.stats.encodes<3;i++)await wait(5);
  assert.equal(v.zoomLabel.textContent,'400%');
  const detail=e.renderPreview(src,{screen:'xerox',copyGen:4},{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.before],[...detail.data],'the clear view, before the overview');
  assert.equal(g.stats.reads,1);
  console.log('PASS clamped generation and darkness, Reset, preserved threshold settings and 400% detail without rereading');

  const h=setup({cancel:'putRGBA'}),z=h.els;
  output(z,2);await load(h);await z.apply.fire();
  assert.match(z.status.textContent,/09d.*取消/);assert.deepEqual(h.state,h.initial);
  h.options.cancel=null;await z.apply.fire();
  h.state.selected=[3];await z.apply.fire();
  assert.match(z.status.textContent,/09a/);
  assert.deepEqual(h.stats.commits,[false,true]);assert.equal(h.stats.allocated,h.stats.disposed);
  console.log('PASS cancelled photocopy rolls back, accepts retry and blocks a changed layer');
})().catch(e=>{console.error(e);process.exitCode=1;});
