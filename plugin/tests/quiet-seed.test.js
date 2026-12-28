'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
// Ink Seed and New Seed only show once some ink texture is on.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  const shown=()=>[u.inkSeedRow.style.display,u.inkSeedDiceRow.style.display].join();
  assert.equal(shown(),'none,none');
  u.mottle.value=20;u.mottle.fire('input');assert.equal(shown(),'flex,flex');
  u.inkSeedN.value='42';u.inkSeedN.fire('change');
  u.mottleN.value='0';u.mottleN.fire('change');assert.equal(shown(),'none,none');
  // The seed stays set while hidden.
  assert.equal(u.inkSeedN.value,'42');
  u.tornN.value='10';u.tornN.fire('change');assert.equal(shown(),'flex,flex');assert.equal(u.inkSeedN.value,'42');
  u.transferClear.fire();assert.equal(shown(),'none,none');
  u.textureWorn.fire();assert.equal(shown(),'flex,flex');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(shown(),'none,none');
  console.log('PASS Ink Seed and New Seed show only while an ink texture is on, through sliders, fields, presets, Clear and Undo, and keep the seed while hidden');
})().catch(err=>{console.error(err);process.exitCode=1;});
