'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  const inks=e.cmykDefaults();
  assert.equal(u.historyRow.style.display,'flex');assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  // Edits on two plates and black generation are steps; undo returns each.
  u.spacingN.value='9';u.spacingN.fire('change');
  u.process3.fire();u.densityN.value='70';u.densityN.fire('change');
  u.blackGenN.value='40';u.blackGenN.fire('change');
  u.lookUndo.fire();assert.equal(u.blackGenN.value,'100');assert.equal(u.densityN.value,'70');
  u.lookUndo.fire();assert.equal(u.densityN.value,String(inks[3].density));
  u.process0.fire();assert.equal(u.spacingN.value,'9');
  u.lookUndo.fire();assert.equal(u.spacingN.value,String(inks[0].spacing));assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.lookRedo.fire();u.lookRedo.fire();u.lookRedo.fire();
  assert.equal(u.spacingN.value,'9');assert.equal(u.blackGenN.value,'40');
  u.process3.fire();assert.equal(u.densityN.value,'70');
  console.log('PASS CMYK undo and redo step through plate edits and black generation');

  // A preset is one step; undo brings back the inks, black generation and
  // the preset mark.
  u.presetNewsprint.fire();assert.match(u.presetNewsprint.textContent,/^✓ /);
  u.lookUndo.fire();assert.equal(u.densityN.value,'70');assert.equal(u.blackGenN.value,'40');
  assert.doesNotMatch(u.presetNewsprint.textContent,/✓/);
  u.process3.fire();u.reset.fire();assert.equal(u.densityN.value,String(inks[3].density));
  u.lookUndo.fire();assert.equal(u.densityN.value,'70');
  console.log('PASS a CMYK preset and a plate Reset are single steps');

  // CMYK, Two Color and the single screen keep separate histories.
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'false');
  u.lookUndo.fire();assert.equal(u.blackGenN.value,'100');u.process3.fire();assert.equal(u.densityN.value,'70');
  console.log('PASS CMYK keeps its own history across a screen change');
})().catch(e=>{console.error(e);process.exitCode=1;});
