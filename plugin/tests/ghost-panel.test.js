'use strict';
const assert=require('node:assert/strict');
const {fixture,load,output,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const source={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
function screen(u,i){u.screenMode.selectedIndex=i;u.screenMode.fire('change');}
function set(u,id,value){u[id].value=String(value);u[id].fire('change');}
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  u.transferToggle.fire();
  assert.equal(u.ghostN.value,'0');assert.equal(u.ghostShiftN.value,'3');
  set(u,'ghostShiftN',5);assert.equal(u.transferState.textContent,'關閉');
  set(u,'ghostN',70);assert.equal(u.transferState.textContent,'已啟用');
  set(u,'ghostShiftN',12);assert.equal(u.ghostShiftN.value,'8');
  set(u,'ghostShiftN','bad');assert.equal(u.ghostShiftN.value,'8');
  set(u,'slurN',40);
  const p={ghost:70,ghostShift:8,slur:40};
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(source,p).data]);
  assert.notDeepEqual([...f.stats.preview],[...e.render(source,{}).data]);
  const start=u.apply.fire();
  assert(u.ghost.disabled&&u.ghostShiftN.disabled);
  await start;
  assert.deepEqual([...f.stats.lastRGB],[...e.render(source,p).data]);
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(source,p).data]);
  console.log('PASS doubling controls clamp, enable ink texture and drive preview, quick and editable output');

  screen(u,3);assert.equal(u.ghostN.value,'70');
  u.transferClear.fire();
  assert.equal(u.transferState.textContent,'關閉');
  assert.deepEqual([u.ghostN.value,u.ghostShiftN.value],['0','3']);
  set(u,'ghostN',40);u.reset.fire();
  assert.deepEqual([u.ghostN.value,u.ghostShiftN.value],['0','3']);
  assert.equal(f.stats.reads,1);assert.equal(f.stats.allocated,f.stats.disposed);
  set(u,'slurN',140);assert.equal(u.slurN.value,'100');assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.slurN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS Clear and Reset restore doubling and slur with the other ink texture controls');
})().catch(e=>{console.error(e);process.exitCode=1;});
