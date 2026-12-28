'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait,html}=require('./fixtures/panel');
// Ghost Shift only shows once Doubling is above 0.
(async()=>{
  assert.match(html,/id="ghostShiftRow" class="param line"><div class="paramLabel" title="Ghost Shift[^"]*">重影距離 px/);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.ghostShiftRow.style.display,'none');
  u.ghost.value=30;u.ghost.fire('input');assert.equal(u.ghostShiftRow.style.display,'flex');
  u.ghostShiftN.value='6';u.ghostShiftN.fire('change');
  u.ghostN.value='0';u.ghostN.fire('change');assert.equal(u.ghostShiftRow.style.display,'none');
  // The distance stays set while hidden.
  assert.equal(u.ghostShiftN.value,'6');
  u.ghostN.value='15';u.ghostN.fire('change');assert.equal(u.ghostShiftRow.style.display,'flex');assert.equal(u.ghostShiftN.value,'6');
  u.transferClear.fire();assert.equal(u.ghostShiftRow.style.display,'none');
  u.textureWet.fire();assert.equal(u.ghostShiftRow.style.display,'flex');assert.equal(u.ghostShiftN.value,'2');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.ghostShiftRow.style.display,'none');
  console.log('PASS Ghost Shift shows only while Doubling is above 0, through slider, field, presets, Clear and Undo, and keeps its distance while hidden');
})().catch(err=>{console.error(err);process.exitCode=1;});
