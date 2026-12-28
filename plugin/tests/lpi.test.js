'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="lpiRow"[^]*id="rulingNote"[^]*id="lpiN"/);
  // Typing lines per inch sets the spacing from the document resolution.
  const f=fixture({selection:true,resolution:300}),u=f.els;
  await load(f);
  assert.equal(u.lpiRow.style.display,'flex');assert.equal(u.lpiN.value,'60');
  u.lpiN.value='85';u.lpiN.fire('change');
  assert.equal(u.spacingN.value,'3.5');assert.equal(u.lpiN.value,'85.7');
  assert.equal(u.rulingNote.textContent,'圖片 300 ppi');
  u.lpiN.value=' 20 ';u.lpiN.fire('change');assert.equal(u.spacingN.value,'15');assert.equal(u.lpiN.value,'20');
  console.log('PASS the LPI field sets the spacing from the document resolution and shows the rounded ruling');
  // Out of range values stop at the 2-40 px spacing range; bad input keeps the spacing.
  u.lpiN.value='175';u.lpiN.fire('change');assert.equal(u.spacingN.value,'2');assert.equal(u.lpiN.value,'150');
  u.lpiN.value='1';u.lpiN.fire('change');assert.equal(u.spacingN.value,'40');assert.equal(u.lpiN.value,'7.5');
  for(const bad of ['0','-5','x','']){u.lpiN.value=bad;u.lpiN.fire('change');assert.equal(u.spacingN.value,'40');assert.equal(u.lpiN.value,'7.5');}
  // Spacing edits update the field, and Two Color plates keep their own ruling.
  u.spacingN.value='5';u.spacingN.fire('change');assert.equal(u.lpiN.value,'60');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.plateB.fire();u.lpiN.value='100';u.lpiN.fire('change');assert.equal(u.spacingN.value,'3');
  u.plateA.fire();assert.notEqual(u.spacingN.value,'3');
  u.plateB.fire();assert.equal(u.lpiN.value,'100');
  console.log('PASS the LPI field clamps to the spacing range, ignores bad input and follows Two Color plates');
  // Without a resolution the field stays hidden and does nothing.
  const g=fixture({selection:true}),v=g.els;
  await load(g);
  assert.equal(v.lpiRow.style.display,'none');
  v.lpiN.value='85';v.lpiN.fire('change');assert.equal(v.spacingN.value,'5');
  console.log('PASS the LPI field hides and ignores input without a document resolution');
})().catch(e=>{console.error(e);process.exitCode=1;});
