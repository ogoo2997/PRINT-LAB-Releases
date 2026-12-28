'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
const read=u=>['dropout','mottle','bleed','ghost','ghostShift','slur','hickey','scratch','scum','hollow','inkSeed'].map(k=>u[k+'N'].value).join();
(async()=>{
  assert.match(html,/id="inkSeed"[^]*id="textureCopyRow"[^]*id="textureCopy"[^]*id="inkSeedDice"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  assert.notEqual(u.textureCopyRow.style.display,'flex');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  assert.equal(u.textureCopyRow.style.display,'flex');
  // B gets Wet with seed 9 and a vertical press, then copies it to A.
  u.plateB.fire();u.transferToggle.fire();u.textureWet.fire();
  u.inkSeedN.value='9';u.inkSeedN.fire('change');u.pressDown.fire();
  const b=read(u);
  u.plateA.fire();assert.equal(read(u),'0,0,0,0,3,0,0,0,0,0,1');
  u.plateB.fire();u.textureCopy.fire();
  u.plateA.fire();assert.equal(read(u),b);assert.match(u.textureWet.textContent,/^✓ /);assert.match(u.pressDown.textContent,/^✓ /);
  // Screen, angle and ink stay per plate; a later change on A leaves B alone.
  assert.notEqual(u.angleN.value,'75');
  u.mottleN.value='5';u.mottleN.fire('change');u.plateB.fire();assert.equal(u.mottleN.value,'20');
  // Enter works; CMYK and single screens hide the button.
  u.plateA.fire();u.textureCopy.fire('keydown',{key:'Enter'});u.plateB.fire();assert.equal(u.mottleN.value,'5');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.textureCopyRow.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.textureCopyRow.style.display,'none');
  console.log('PASS Texture to Other Plate copies the whole Two Color ink texture with seed and press direction, and hides elsewhere');
})().catch(e=>{console.error(e);process.exitCode=1;});
