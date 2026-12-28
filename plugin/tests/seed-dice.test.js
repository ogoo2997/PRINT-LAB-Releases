'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
const source={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
(async()=>{
  assert.match(html,/id="inkSeed"[^]*id="inkSeedDice"[^]*id="transferClear"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.transferToggle.fire();u.textureWorn.fire();
  const seen=new Set();
  for(let i=0;i<40;i++){
    const before=u.inkSeedN.value;
    if(i%2)u.inkSeedDice.fire('keydown',{key:'Enter'});else u.inkSeedDice.fire();
    const v=Number(u.inkSeedN.value);
    assert(Number.isInteger(v)&&v>=1&&v<=999,String(v));assert.notEqual(u.inkSeedN.value,before);
    assert.equal(u.inkSeed.value,v);seen.add(v);
  }
  assert(seen.size>30,String(seen.size));
  // The amounts stay and Worn stays checked, since the seed is not part of a preset.
  assert.equal(u.dropoutN.value,'30');assert.match(u.textureWorn.textContent,/^✓ /);
  for(let i=0;i<300&&f.stats.encodes<3;i++)await wait(5);
  await wait(30);
  assert.deepEqual([...f.stats.preview],[...e.render(source,{dropout:30,mottle:35,hickey:40,scratch:30,inkSeed:Number(u.inkSeedN.value)}).data]);
  console.log('PASS New Seed draws a different ink seed from 1 to 999, keeps the amounts and preset check, and drives the proof');
})().catch(e=>{console.error(e);process.exitCode=1;});
