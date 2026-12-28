'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
const set=(u,id,v)=>{u[id].value=String(v);u[id].fire('change');};
(async()=>{
  assert.match(html,/id="plateCopy"[^]*id="moireNote"[^]*id="shapeControls"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  assert.equal(u.moireNote.style.display,'none');
  // CMYK Classic angles 15/75/0/45 stay quiet; moving C to 5 degrees warns about C/Y.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.moireNote.style.display,'none');assert.equal(u.moireNote.textContent,'');
  u.process0.fire();set(u,'angleN',5);
  assert.equal(u.moireNote.textContent,'⚠ 角度相近，可能撞網：C/Y 5°');assert.equal(u.moireNote.style.display,'block');
  // Dots repeat every 90 degrees: K at 82 is 7 from C at 165 = 75 + 90.
  set(u,'angleN',15);u.process3.fire();set(u,'angleN',82);
  assert.equal(u.moireNote.textContent,'⚠ 角度相近，可能撞網：M/K 7°、Y/K 8°');
  // The slider path updates the note as well.
  u.angle.value=45;u.angle.fire('input');assert.equal(u.moireNote.style.display,'none');
  // A grain plate or an empty plate never counts.
  u.process2.fire();set(u,'angleN',10);assert.match(u.moireNote.textContent,/C\/Y 5°/);
  u.plateScreen.selectedIndex=2;u.plateScreen.fire('change');assert.equal(u.moireNote.style.display,'none');
  console.log('PASS the moire note warns when CMYK dot plates sit within 15 degrees modulo 90 and ignores other screens');
  // Two Color: A and B both at 30 degrees warn; lines repeat every 180 degrees.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  assert.equal(u.moireNote.style.display,'none');
  u.plateB.fire();set(u,'angleN',22);assert.equal(u.moireNote.textContent,'⚠ 角度相近，可能撞網：A/B 7°');
  u.plateScreen.selectedIndex=1;u.plateScreen.fire('change');assert.equal(u.moireNote.style.display,'none');
  u.plateA.fire();u.plateScreen.selectedIndex=1;u.plateScreen.fire('change');set(u,'angleN',112);
  assert.equal(u.moireNote.style.display,'none');
  set(u,'angleN',180);u.plateB.fire();set(u,'angleN',170);assert.equal(u.moireNote.textContent,'⚠ 角度相近，可能撞網：A/B 10°');
  // 100 and 10 coincide for dots but sit 90 degrees apart for lines.
  set(u,'angleN',10);u.plateA.fire();set(u,'angleN',100);assert.equal(u.moireNote.style.display,'none');
  u.plateScreen.selectedIndex=0;u.plateScreen.fire('change');u.plateB.fire();u.plateScreen.selectedIndex=0;u.plateScreen.fire('change');
  assert.equal(u.moireNote.textContent,'⚠ 角度相近，可能撞網：A/B 0°');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.moireNote.style.display,'none');
  console.log('PASS the moire note covers Two Color plates, repeats line plates every 180 degrees and hides for single screens');
})().catch(e=>{console.error(e);process.exitCode=1;});
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  // CMYK: Spread Angles restores C15 M75 Y0 K45, keeps spacing and marks Classic.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.moireFix.style.display,'none');
  u.process0.fire();set(u,'angleN',5);u.process3.fire();set(u,'angleN',82);
  assert.equal(u.moireFix.style.display,'flex');assert.doesNotMatch(u.presetClassic.textContent,/✓/);
  u.moireFix.fire();
  assert.equal(u.angleN.value,'45');assert.equal(u.moireNote.style.display,'none');assert.equal(u.moireFix.style.display,'none');
  assert.match(u.presetClassic.textContent,/^✓ /);
  u.process0.fire();assert.equal(u.angleN.value,'15');u.process2.fire();assert.equal(u.angleN.value,'0');
  // Spacing changes survive; only angles move.
  set(u,'spacingN',8);set(u,'angleN',12);u.moireFix.fire('keydown',{key:'Enter'});
  assert.equal(u.angleN.value,'0');assert.equal(u.spacingN.value,'8');
  // Two Color: 15 and 75.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.plateB.fire();set(u,'angleN',20);assert.equal(u.moireFix.style.display,'flex');
  u.moireFix.fire();assert.equal(u.angleN.value,'75');u.plateA.fire();assert.equal(u.angleN.value,'15');
  assert.match(u.pairClassic.textContent,/^✓ /);
  console.log('PASS Spread Angles restores the classic plate angles, keeps other settings and hides the warning');
})().catch(e=>{console.error(e);process.exitCode=1;});
