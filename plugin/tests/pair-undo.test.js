'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  const [A,B]=e.pairPreset('Classic');
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  // Edits on either plate are steps; undo returns to the plate as it was,
  // whichever plate is being edited.
  u.spacingN.value='9';u.spacingN.fire('change');
  u.plateB.fire();u.angleN.value='20';u.angleN.fire('change');
  u.lookUndo.fire();assert.equal(u.angleN.value,String(B.angle));
  u.plateA.fire();assert.equal(u.spacingN.value,'9');
  u.lookUndo.fire();assert.equal(u.spacingN.value,String(A.spacing));assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.lookRedo.fire();assert.equal(u.spacingN.value,'9');
  u.lookRedo.fire();u.plateB.fire();assert.equal(u.angleN.value,'20');
  console.log('PASS Two Color undo and redo step through edits on both plates');

  // Swap is one step; undo puts each plate back on its side.
  u.plateA.fire();u.plateSwap.fire();assert.equal(u.ink.value,B.ink);
  u.lookUndo.fire();assert.equal(u.ink.value,A.ink);assert.equal(u.spacingN.value,'9');
  u.plateB.fire();assert.equal(u.ink.value,B.ink);assert.equal(u.angleN.value,'20');
  // A preset is one step too.
  u.pairPop.fire();assert.notEqual(u.ink.value,B.ink);
  u.lookUndo.fire();assert.equal(u.ink.value,B.ink);assert.equal(u.angleN.value,'20');
  await load(f);
  console.log('PASS swap and presets are single Two Color steps');

  // The single screen keeps its own history across a Two Color visit.
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.spacingN.value='7';u.spacingN.fire('change');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'false');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');await load(f);
  u.lookUndo.fire();assert.equal(u.spacingN.value,'5');assert.equal(u.screenMode.selectedIndex,0);
  console.log('PASS single screen and Two Color keep separate histories');
})().catch(e=>{console.error(e);process.exitCode=1;});
