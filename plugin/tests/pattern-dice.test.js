'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="thresholdControls"[^]*id="patternDice"[^]*id="toneControls"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  assert.equal(u.patternRow.style.display,'none');
  const pick=n=>{u.screenMode.selectedIndex=n;u.screenMode.fire('change');};
  // Grain, Threshold, Thermal, Screen Print, Xerox and Stipple each get a
  // new seed in their own field; the old value is never repeated.
  for(const [index,field,name] of [[3,'seedN','顆粒種子'],[4,'tonerSeedN','碳粉種子'],[9,'thermalSeedN','列印頭種子'],[10,'printSeedN','絲網種子'],[11,'copySeedN','影印種子'],[15,'stippleSeedN','點描種子']]){
    pick(index);
    assert.equal(u.patternRow.style.display,'flex',name);
    assert.equal(u.patternName.textContent,name+' 1');
    for(let k=0;k<5;k++){
      const old=u[field].value;
      u.patternDice.fire();
      const seed=Number(u[field].value);
      assert(Number.isInteger(seed)&&seed>=1&&seed<=999&&String(seed)!==old,name);
      assert.equal(u.patternName.textContent,name+' '+seed);
    }
  }
  pick(0);assert.equal(u.patternRow.style.display,'none');
  pick(2);assert.equal(u.patternRow.style.display,'none');
  console.log('PASS New Pattern picks a new seed for Grain, Threshold, Thermal, Screen Print, Xerox and Stipple, and hides elsewhere');
  // Two Color grain plates use their own seed; Enter works; dot plates hide it.
  pick(5);assert.equal(u.patternRow.style.display,'none');
  u.plateScreen.selectedIndex=2;u.plateScreen.fire('change');
  assert.equal(u.patternRow.style.display,'flex');
  const before=u.seedN.value;
  u.patternDice.fire('keydown',{key:'Enter'});
  assert.notEqual(u.seedN.value,before);assert.doesNotMatch(u.pairClassic.textContent,/✓/);
  u.plateScreen.selectedIndex=0;u.plateScreen.fire('change');assert.equal(u.patternRow.style.display,'none');
  pick(6);assert.equal(u.patternRow.style.display,'none');
  console.log('PASS plate grain seeds change from the same button, Enter works, and dot plates and Gradient Map hide it');
})().catch(e=>{console.error(e);process.exitCode=1;});
