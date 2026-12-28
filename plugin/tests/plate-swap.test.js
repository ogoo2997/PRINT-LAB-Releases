'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="plateB"[^]*id="plateSwap"[^]*id="pairPresets"/);
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  const [A,B]=e.pairPreset('Classic');
  u.plateB.fire();u.spacingN.value='9';u.spacingN.fire('change');
  u.plateA.fire();assert.equal(u.ink.value,A.ink);
  u.plateSwap.fire();
  // A now holds the old B, spacing 9 included, and B the old A.
  assert.equal(u.ink.value,B.ink);assert.equal(u.spacingN.value,'9');assert.equal(u.angleN.value,String(B.angle));
  assert.match(u.plateAText.textContent,/A 下層/);assert.doesNotMatch(u.pairClassic.textContent,/✓/);
  u.plateB.fire();assert.equal(u.ink.value,A.ink);assert.equal(u.spacingN.value,String(A.spacing));
  // Swapping twice restores the order; Enter works; Reset A/B labels stay.
  u.plateSwap.fire('keydown',{key:'Enter'});assert.equal(u.ink.value,B.ink);assert.equal(u.spacingN.value,'9');
  assert.equal(u.reset.textContent,'Reset B 版');
  u.plateB.fire();u.spacingN.value=String(B.spacing);u.spacingN.fire('change');assert.match(u.pairClassic.textContent,/^✓ /);
  console.log('PASS Swap trades every setting between Two Color plates, keeps the edited side and restores on a second press');
  // The swatches follow the swapped plates.
  u.plateSwap.fire();
  assert.equal(u.plateAMark.style.backgroundColor,B.ink);assert.equal(u.plateBMark.style.backgroundColor,A.ink);
  console.log('PASS the swatches follow the swapped plates');
})().catch(e=>{console.error(e);process.exitCode=1;});
