'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="lookUndo"[^]*id="pairControls"[^]*id="lookRecall"/);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.lookUndo.fire();assert.equal(u.spacingN.value,'5');
  // A drag sends many input events and a change for one slider: one step
  // brings back the start. Typed values are a step each.
  for(const v of ['50','60','70'])u.angle.value=v,u.angle.fire('input');
  u.angle.fire('change');
  u.spacingN.value='9';u.spacingN.fire('change');
  assert.equal(u.lookUndo.attributes['aria-disabled'],'false');
  u.lookUndo.fire();assert.equal(u.spacingN.value,'5');assert.equal(u.angleN.value,'70');assert.match(u.status.textContent,/已復原（還可復原 1 步）/);
  u.lookUndo.fire();assert.equal(u.angleN.value,'45');assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  // A second drag of the same slider after a typed value is a new step.
  u.lookRedo.fire();u.lookRedo.fire();
  u.angle.value='80';u.angle.fire('input');u.angle.fire('change');
  u.lookUndo.fire();assert.equal(u.angleN.value,'70');assert.equal(u.spacingN.value,'9');
  u.lookUndo.fire();u.lookUndo.fire();assert.equal(u.angleN.value,'45');assert.equal(u.spacingN.value,'5');
  // Two drags of one slider are two steps.
  u.angle.value='20';u.angle.fire('input');u.angle.fire('change');
  u.angle.value='25';u.angle.fire('input');u.angle.fire('change');
  u.lookUndo.fire();assert.equal(u.angleN.value,'20');u.lookUndo.fire();assert.equal(u.angleN.value,'45');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render({width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'},{}).data]);
  console.log('PASS Undo steps back through changes, merging one slider drag into a single step, and refreshes the preview');

  // Reset and a screen change are steps too; undo returns the screen menu.
  u.dotShape.selectedIndex=1;u.dotShape.fire('change');u.squareRoundN.value='40';u.squareRoundN.fire('change');
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  u.lookUndo.fire();assert.equal(u.dotShape.selectedIndex,1);assert.equal(u.squareRoundN.value,'40');
  u.screenMode.selectedIndex=3;u.screenMode.fire('change');u.grainSizeN.value='6';u.grainSizeN.fire('change');
  u.lookUndo.fire();u.lookUndo.fire();assert.equal(u.screenMode.selectedIndex,0);assert.equal(u.squareRoundN.value,'40');
  console.log('PASS Reset and screen changes undo, and undo returns the screen menu');

  // Gradient Map keeps its own history (v0.5.101): Undo there leaves the
  // single screen alone, and the single screen history resumes on return.
  u.spacingN.value='8';u.spacingN.fire('change');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  assert.equal(u.historyRow.style.display,'flex');u.lookUndo.fire();
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  assert.equal(u.spacingN.value,'8');assert.equal(u.lookUndo.attributes['aria-disabled'],'false');
  u.lookUndo.fire();assert.equal(u.screenMode.selectedIndex,0);assert.equal(u.spacingN.value,'5');
  console.log('PASS Gradient Map has its own history and the single screen history resumes');
})().catch(e=>{console.error(e);process.exitCode=1;});
