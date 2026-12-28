'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const p={screen:'circle',spacing:4,centerX:25,centerY:70,contrast:-10,density:90,gamma:120,ink:'#6B2D5C'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
function setup(opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,13);
  for(const k of ['spacing','centerX','centerY','contrast','density','gamma'])set(u,k+'N',p[k]);
  set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Crosshatch \/ 交叉線[^<]*<[^]*Concentric \/ 同心圓/);
  const f=setup(),u=f.els;
  for(const id of ['angleRow','hatchControls','shapeControls','grainControls','xeroxControls'])assert.equal(u[id].style.display,'none');
  for(const id of ['circleControls','waveControls','gridControls','toneControls'])assert.equal(u[id].style.display,'flex');
  await load(f);
  assert.match(u.previewLabel.textContent,/同心圓/);
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  const write=u.apply.fire();
  assert(u.centerX.disabled&&u.centerYN.disabled);
  await u.apply.fire();await write;
  const quick=f.aboveSource();
  assert.equal(quick.name,'PRINT LAB — Concentric 4px C25/70');
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,quick.name);
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  output(u,2);await u.apply.fire();
  const layer=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer().rgba],[...e.renderPixelInk(src,p).data]);
  assert.equal(f.stats.reads,1);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick.layerID];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS Concentric controls hide the angle, and proof, quick, editable and pixel outputs agree');

  const g=setup(),v=g.els;
  set(v,'centerXN',150);assert.equal(v.centerXN.value,'100');
  set(v,'centerYN',-3);assert.equal(v.centerYN.value,'0');
  screen(v,2);assert.equal(v.angleRow.style.display,'flex');set(v,'angleN',30);
  screen(v,13);v.reset.fire();
  assert.equal(v.centerXN.value,'50');assert.equal(v.centerYN.value,'50');assert.equal(v.spacingN.value,'5');assert.equal(v.contrastN.value,'20');
  screen(v,2);assert.equal(v.angleN.value,'30');
  screen(v,13);
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  await load(g);
  set(v,'spacingN',3);set(v,'zoomSlider',100);
  for(let i=0;i<300&&g.stats.encodes<3;i++)await wait(5);
  assert.equal(v.zoomLabel.textContent,'400%');
  const detail=e.renderPreview(src,{screen:'circle',spacing:3},{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.before],[...detail.data],'the clear view, before the overview');
  assert.equal(g.stats.reads,1);
  console.log('PASS clamped centre, Reset, preserved line angle and 400% detail without rereading');

  const h=setup({cancel:'putRGBA'}),z=h.els;
  output(z,2);await load(h);await z.apply.fire();
  assert.match(z.status.textContent,/09d.*取消/);assert.deepEqual(h.state,h.initial);
  h.options.cancel=null;await z.apply.fire();
  assert.deepEqual(h.stats.commits,[false,true]);assert.equal(h.stats.allocated,h.stats.disposed);
  console.log('PASS cancelled concentric plate rolls back and accepts retry');
})().catch(e=>{console.error(e);process.exitCode=1;});
