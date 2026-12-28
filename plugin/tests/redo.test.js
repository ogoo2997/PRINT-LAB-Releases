'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="lookUndo"[^]*id="lookRedo"[^]*id="pairControls"/);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  assert.equal(u.lookRedo.attributes['aria-disabled'],'true');
  u.spacingN.value='9';u.spacingN.fire('change');
  u.screenMode.selectedIndex=3;u.screenMode.fire('change');u.grainSizeN.value='6';u.grainSizeN.fire('change');
  u.lookUndo.fire();u.lookUndo.fire();u.lookUndo.fire();
  assert.equal(u.screenMode.selectedIndex,0);assert.equal(u.spacingN.value,'5');
  assert.equal(u.lookRedo.attributes['aria-disabled'],'false');
  u.lookRedo.fire();assert.equal(u.spacingN.value,'9');assert.match(u.status.textContent,/已重做（還可重做 2 步）/);
  u.lookRedo.fire();assert.equal(u.screenMode.selectedIndex,3);
  u.lookRedo.fire();assert.equal(u.grainSizeN.value,'6');assert.equal(u.lookRedo.attributes['aria-disabled'],'true');
  assert.match(u.status.textContent,/已重做$/);
  console.log('PASS Redo walks forward through undone steps, screen changes included');

  // A new change after Undo drops the redo steps.
  u.lookUndo.fire();assert.equal(u.grainSizeN.value,'2.5');assert.equal(u.lookRedo.attributes['aria-disabled'],'false');
  u.seedN.value='7';u.seedN.fire('change');
  assert.equal(u.lookRedo.attributes['aria-disabled'],'true');u.lookRedo.fire();assert.equal(u.grainSizeN.value,'2.5');
  // Undo after Redo still steps back one at a time.
  u.lookUndo.fire();assert.equal(u.seedN.value,'1');u.lookRedo.fire();assert.equal(u.seedN.value,'7');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.lookRedo.attributes['aria-disabled'],'true');
  console.log('PASS a new change clears Redo, Undo and Redo alternate, and multi-plate modes turn Redo off');
})().catch(e=>{console.error(e);process.exitCode=1;});
