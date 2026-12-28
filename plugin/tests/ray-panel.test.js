'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const p={screen:'ray',rays:36,angle:10,centerX:30,centerY:0,contrast:-10,density:90,gamma:120,ink:'#B8432F'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
function setup(opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,14);
  for(const k of ['rays','angle','centerX','centerY','contrast','density','gamma'])set(u,k+'N',p[k]);
  set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Concentric \/ 同心圓[^<]*<[^]*Sunburst \/ 放射線/);
  const f=setup(),u=f.els;
  for(const id of ['spacingRow','hatchControls','shapeControls'])assert.equal(u[id].style.display,'none');
  for(const id of ['rayControls','circleControls','waveControls','angleRow','gridControls','toneControls'])assert.equal(u[id].style.display,'flex');
  await load(f);
  assert.match(u.previewLabel.textContent,/放射線/);
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Sunburst 36 rays 10° C30/0');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  output(u,2);await u.apply.fire();
  const layer=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer().rgba],[...e.renderPixelInk(src,p).data]);
  assert.equal(f.stats.reads,1);assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS Sunburst hides spacing, shares the centre, and proof, quick, editable and pixel outputs agree');

  set(u,'raysN',2);assert.equal(u.raysN.value,'8');
  screen(u,13);
  assert.equal(u.centerXN.value,'30');assert.equal(u.spacingRow.style.display,'flex');assert.equal(u.angleRow.style.display,'none');assert.equal(u.rayControls.style.display,'none');
  screen(u,14);u.reset.fire();
  assert.equal(u.raysN.value,'120');assert.equal(u.angleN.value,'45');assert.equal(u.centerXN.value,'50');assert.equal(u.centerYN.value,'50');
  screen(u,0);
  for(const id of ['spacingRow','angleRow'])assert.equal(u[id].style.display,'flex');
  console.log('PASS clamped rays, shared centre with Concentric, Reset and restored rows for dots');
})().catch(e=>{console.error(e);process.exitCode=1;});
