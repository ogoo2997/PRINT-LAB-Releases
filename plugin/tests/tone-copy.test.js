'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="toneControls"[^]*<div id="toneTools"[^]*id="toneCopy"[^]*id="sharpenRow"/);
  assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'../styles.css'),'utf8'),/#toneCopyRow\{display:none;/);
  const W=20,H=16,data=Uint8Array.from({length:W*H*3},(_,i)=>70+(i/3|0)%W*6);
  const f=fixture({selection:true,pixels:{w:W,h:H,n:3,data}}),u=f.els;
  await load(f);
  // Two Color: B gets Auto Levels, sharpen and tone, then copies them to A.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');assert.equal(u.toneCopyRow.style.display,'flex');
  const [A]=e.pairPreset('Classic');
  u.plateB.fire();u.autoLevels.fire();
  for(const [id,v] of [['sharpenN','40'],['contrastN','35'],['gammaN','120'],['dotGainN','8'],['maxInkN','90']]){u[id].value=v;u[id].fire('change');}
  u.spacingN.value='9';u.spacingN.fire('change');
  u.toneCopy.fire('keydown',{key:'Enter'});assert.match(u.status.textContent,/色調已套用/);
  u.plateA.fire();
  assert.equal(u.blackPointN.value,'70');assert.equal(u.sharpenN.value,'40');assert.equal(u.contrastN.value,'35');assert.equal(u.gammaN.value,'120');assert.equal(u.dotGainN.value,'8');assert.equal(u.maxInkN.value,'90');
  assert.equal(u.spacingN.value,String(A.spacing));assert.equal(u.ink.value,A.ink);assert.equal(u.angleN.value,String(A.angle));
  assert.doesNotMatch(u.pairClassic.textContent,/✓/);
  console.log('PASS Copy Tone to All gives the other Two Color plate the levels, sharpen and tone, and keeps its screen, ink and angle');
  // CMYK: K's tone goes to C, M and Y.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.toneCopyRow.style.display,'flex');
  u.process3.fire();u.contrastN.value='50';u.contrastN.fire('change');u.densityN.value='80';u.densityN.fire('change');
  u.toneCopy.fire();
  for(const i of [0,1,2]){u['process'+i].fire();assert.equal(u.contrastN.value,'50');assert.equal(u.densityN.value,'80');}
  assert.doesNotMatch(u.presetClassic.textContent,/✓/);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.toneCopyRow.style.display,'none');
  console.log('PASS CMYK copies the edited plate tone to the other three plates and the row hides for single screens');
})().catch(e=>{console.error(e);process.exitCode=1;});
