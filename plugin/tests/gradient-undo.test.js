'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  const d=e.gradientDefaults();
  assert.equal(u.historyRow.style.display,'flex');assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  // Stop colours, sliders and the levels menu are steps; picking a stop is not.
  u.stop1.fire();u.ink.value='#336699';u.ink.fire('change');
  u.mapmidpointN.value='30';u.mapmidpointN.fire('change');
  u.mapLevels.selectedIndex=2;u.mapLevels.fire('change');
  u.stop2.fire();
  u.lookUndo.fire();assert.equal(u.mapLevels.selectedIndex,0);assert.equal(u.mapmidpointN.value,'30');
  u.lookUndo.fire();assert.equal(u.mapmidpointN.value,String(d.midpoint));
  u.lookUndo.fire();assert.equal(u.stop1Mark.style.backgroundColor,d.colors[1]);assert.equal(u.ink.value,d.colors[2]);
  assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  u.lookRedo.fire();assert.equal(u.stop1Mark.style.backgroundColor,'#336699');
  u.lookRedo.fire();u.lookRedo.fire();assert.equal(u.mapmidpointN.value,'30');assert.equal(u.mapLevels.selectedIndex,2);
  console.log('PASS Gradient Map undo and redo step through stop colours, sliders and levels');

  // Reverse and Reset are single steps.
  u.mapReverse.fire();assert.equal(u.stop0Mark.style.backgroundColor,d.colors[2]);
  u.lookUndo.fire();assert.equal(u.stop0Mark.style.backgroundColor,d.colors[0]);
  u.reset.fire();assert.equal(u.mapmidpointN.value,String(d.midpoint));
  u.lookUndo.fire();assert.equal(u.mapmidpointN.value,'30');assert.equal(u.stop1Mark.style.backgroundColor,'#336699');
  console.log('PASS Reverse Stops and Reset are single Gradient Map steps');
})().catch(e=>{console.error(e);process.exitCode=1;});
