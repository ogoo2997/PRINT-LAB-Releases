'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const p={screen:'threshold',threshold:135,toner:63,tonerSeed:19,ink:'#254E89'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
function setup(opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,4);
  for(const k of ['threshold','toner','tonerSeed'])set(u,k+'N',p[k]);
  set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Grain Screen[^<]*<[^]*Threshold \/ 二階調/);
  const f=setup(),u=f.els;
  for(const id of ['gridControls','toneControls','grainControls'])assert.equal(u[id].style.display,'none');
  assert.equal(u.thresholdControls.style.display,'flex');
  await load(f);
  assert.match(u.previewLabel.textContent,/二階調/);
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  const write=u.apply.fire();
  assert(u.tonerSeed.disabled&&u.thresholdN.disabled);
  await u.apply.fire();await write;
  const quick=f.aboveSource();
  assert.equal(quick.name,'PRINT LAB — Threshold 135 T63 S19');
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,quick.name);
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  console.log('PASS Threshold controls, quick proof, editable mask and busy state agree');

  output(u,2);await u.apply.fire();
  const layer=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer().rgba],[...e.renderPixelInk(src,p).data]);
  u.transferToggle.fire();set(u,'bleedN',77);u.transferToggle.fire();
  output(u,3);await u.apply.fire();
  assert.deepEqual([...layer().mask],[...e.renderMask(src,{...p,bleed:77}).data]);
  assert.equal(layer().name,'Ink 02 — #254E89');
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true,true,true]);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick.layerID];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS shared pixel and masked toner plates coexist with white outputs, and Quick Apply is protected');

  const g=setup(),v=g.els;
  set(v,'thresholdN',300);assert.equal(v.thresholdN.value,'255');
  set(v,'tonerN','bad');assert.equal(v.tonerN.value,'63');
  screen(v,3);set(v,'seedN',15);set(v,'contrastN',42);
  screen(v,2);assert.equal(v.toneControls.style.display,'flex');
  v.reset.fire();
  assert.equal(v.tonerSeedN.value,'19');
  set(v,'spacingN',3.7);set(v,'densityN',49);
  screen(v,4);v.reset.fire();
  assert.equal(v.thresholdN.value,'128');assert.equal(v.tonerN.value,'0');assert.equal(v.tonerSeedN.value,'1');
  assert.equal(v.spacingN.value,'3.7');assert.equal(v.seedN.value,'15');assert.equal(v.densityN.value,'49');
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  output(v,2);await load(g);
  await v.apply.fire();
  assert.match(v.status.textContent,/沒有可輸出/);assert.deepEqual(g.stats.commits,[]);
  set(v,'toner',81);set(v,'zoomSlider',100);
  for(let i=0;i<300&&g.stats.encodes<3;i++)await wait(5);
  assert.equal(v.zoomLabel.textContent,'400%');
  const detail=e.renderPreview(src,{screen:'threshold',toner:81},{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.before],[...detail.data],'the clear view, before the overview');
  assert.equal(g.stats.reads,1);
  console.log('PASS independent settings, Reset and 400% detail survive an empty plate without rereading');

  const h=setup({cancel:'putRGBA'}),z=h.els;
  output(z,2);await load(h);await z.apply.fire();
  assert.match(z.status.textContent,/09d.*取消/);assert.deepEqual(h.state,h.initial);
  h.options.cancel=null;await z.apply.fire();
  h.state.selected=[3];await z.apply.fire();
  assert.match(z.status.textContent,/09a/);
  assert.deepEqual(h.stats.commits,[false,true]);assert.equal(h.stats.allocated,h.stats.disposed);
  console.log('PASS cancelled toner rolls back, accepts retry and blocks a changed layer');
})().catch(e=>{console.error(e);process.exitCode=1;});
