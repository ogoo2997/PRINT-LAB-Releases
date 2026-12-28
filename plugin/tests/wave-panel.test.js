'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  screen(u,2);assert.equal(u.waveControls.style.display,'flex');
  screen(u,12);assert.equal(u.waveControls.style.display,'flex');
  for(const i of [3,4,11])screen(u,i),assert.equal(u.waveControls.style.display,'none');
  screen(u,0);assert.equal(u.waveControls.style.display,'flex');
  screen(u,2);
  set(u,'spacingN',4);set(u,'angleN',0);set(u,'waveN',60);set(u,'waveLengthN',24);
  await load(f);
  const p={screen:'line',spacing:4,angle:0,wave:60,waveLength:24};
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Line 4px 0° W60/24');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  console.log('PASS wave controls show for Line and Crosshatch only, drive the proof, layer name and editable mask');

  screen(u,12);assert.equal(u.waveN.value,'60');
  set(u,'hatchLayersN',2);output(u,0);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Crosshatch 4px 0° L2 W60/24');
  set(u,'waveN',0);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Crosshatch 4px 0° L2');
  set(u,'waveN',250);assert.equal(u.waveN.value,'100');
  set(u,'waveLengthN',1);assert.equal(u.waveLengthN.value,'8');
  u.reset.fire();
  assert.equal(u.waveN.value,'0');assert.equal(u.waveLengthN.value,'40');assert.equal(u.hatchLayersN.value,'3');
  screen(u,0);set(u,'spacingN',9);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 9px 45°');
  assert.equal(f.stats.reads,1);
  console.log('PASS shared wave settings, names without a flat wave, clamping, Reset and dots unaffected');
})().catch(e=>{console.error(e);process.exitCode=1;});
