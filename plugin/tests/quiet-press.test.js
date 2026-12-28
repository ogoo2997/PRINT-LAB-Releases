'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
// Vertical Press only shows once Doubling or Slur is above 0.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.pressRow.style.display,'none');
  u.slur.value=40;u.slur.fire('input');assert.equal(u.pressRow.style.display,'flex');
  u.pressDown.fire();assert.equal(u.pressDown.attributes['aria-pressed'],'true');
  u.slurN.value='0';u.slurN.fire('change');assert.equal(u.pressRow.style.display,'none');
  // The switch stays on while hidden.
  u.ghostN.value='20';u.ghostN.fire('change');assert.equal(u.pressRow.style.display,'flex');assert.equal(u.pressDown.attributes['aria-pressed'],'true');
  u.transferClear.fire();assert.equal(u.pressRow.style.display,'none');
  u.textureWet.fire();assert.equal(u.pressRow.style.display,'flex');
  u.textureStencil.fire();assert.equal(u.pressRow.style.display,'none');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.pressRow.style.display,'flex');
  console.log('PASS Vertical Press shows only while Doubling or Slur is above 0, through sliders, fields, presets, Clear and Undo, and keeps its state while hidden');
})().catch(err=>{console.error(err);process.exitCode=1;});
