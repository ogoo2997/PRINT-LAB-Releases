'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="spacingN"[^]*id="rulingNote"/);
  // 300 ppi at the default 5 px is 60 lpi; the label follows the spacing.
  const f=fixture({selection:true,resolution:300}),u=f.els;
  assert.notEqual(u.lpiRow.style.display,'flex');
  await load(f);
  assert.equal(u.lpiN.value,'60');assert.equal(u.rulingNote.textContent,'圖片 300 ppi');assert.equal(u.lpiRow.style.display,'flex');
  u.spacingN.value='7';u.spacingN.fire('change');
  assert.equal(u.lpiN.value,'42.9');assert.equal(u.rulingNote.textContent,'圖片 300 ppi');
  u.spacingN.value='2.5';u.spacingN.fire('change');
  assert.equal(u.lpiN.value,'120');assert.equal(u.rulingNote.textContent,'圖片 300 ppi');
  // Two Color plates show their own spacing.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.plateB.fire();u.spacingN.value='4';u.spacingN.fire('change');
  assert.equal(u.lpiN.value,'75');assert.equal(u.rulingNote.textContent,'圖片 300 ppi');
  u.plateA.fire();assert.equal(u.rulingNote.textContent,'圖片 300 ppi');assert.notEqual(u.lpiN.value,'75');
  console.log('PASS the ruling note shows lines per inch from the document resolution and follows spacing and Two Color plates');
  // Without a resolution in the descriptor the note stays hidden.
  const g=fixture({selection:true}),v=g.els;
  await load(g);
  assert.equal(v.lpiRow.style.display,'none');assert.equal(v.rulingNote.textContent,'');
  const h=fixture({selection:true,resolution:72}),w=h.els;
  await load(h);assert.equal(w.lpiN.value,'14.4');assert.equal(w.rulingNote.textContent,'圖片 72 ppi');
  console.log('PASS the ruling note hides without a resolution and rounds 72 ppi at 5 px to 14.4 lpi');
})().catch(e=>{console.error(e);process.exitCode=1;});
