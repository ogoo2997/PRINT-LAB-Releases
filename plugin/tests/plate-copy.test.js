'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait,html}=require('./fixtures/panel');
const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
(async()=>{
  assert.match(html,/id="plateScreen"[^]*id="plateCopy"[^]*id="shapeControls"/);
  // Two Color: B becomes a two-layer Crosshatch, then copies its screen to A.
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  u.plateB.fire();select(u.plateScreen,6);
  u.hatchLayersN.value='2';u.hatchLayersN.fire('change');
  u.spacingN.value='9';u.spacingN.fire('change');
  u.waveN.value='30';u.waveN.fire('change');
  u.plateCopy.fire('click');
  u.plateA.fire();
  assert.equal(u.plateScreen.selectedIndex,6);assert.equal(u.hatchLayersN.value,'2');assert.equal(u.waveN.value,'30');
  assert.equal(u.spacingN.value,'9');
  // A keeps its own angle, ink and tone.
  assert.equal(u.angleN.value,'15');assert.equal(u.gammaN.value,'68');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();
  for(const plate of expected)Object.assign(plate,{screen:'hatch',hatchLayers:2,spacing:9,wave:30});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask),want=e.renderPairPlates(src,expected,false);
  assert.deepEqual([...layers.at(-2).mask],[...want[0].result.data]);
  assert.deepEqual([...layers.at(-1).mask],[...want[1].result.data]);
  console.log('PASS Copy Screen to All gives the other Two Color plate the screen, spacing and structure, keeps its angle, ink and tone, and writes matching masks');

  // CMYK: K becomes Concentric with two arms; Enter on the button copies it.
  const g=fixture({selection:true}),v=g.els;
  select(v.screenMode,7);
  v.process3.fire();select(v.plateScreen,4);
  v.armsN.value='2';v.armsN.fire('change');
  v.plateCopy.fire('keydown',{key:'Enter'});
  assert.match(v.presetCustom.textContent,/✓/);
  for(const [i,angle] of [[0,'15'],[1,'75'],[2,'0']]){
    v['process'+i].fire();
    assert.equal(v.plateScreen.selectedIndex,4);assert.equal(v.armsN.value,'2');assert.equal(v.angleN.value,angle);
    assert.equal(v.armsRow.style.display,'flex');
  }
  assert.match(g.els.status.textContent,/已套用到全部版/);
  v.reset.fire();
  // Reset still clears only the edited ink.
  assert.equal(v.plateScreen.selectedIndex,0);
  v.process3.fire();assert.equal(v.plateScreen.selectedIndex,4);
  console.log('PASS Copy Screen to All copies the CMYK plate screen to every ink with each ink keeping its angle, marks Custom and answers Enter; Reset clears only the edited ink');
})().catch(e=>{console.error(e);process.exitCode=1;});
