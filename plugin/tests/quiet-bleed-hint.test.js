'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
// The bleed note only shows with some Bleed, and keeps its place in the row.
(async()=>{
  assert.match(html,/<div class="row"><span id="transferState" class="muted">關閉<\/span><span id="bleedHint" class="muted">暈染向外最多 2 px<\/span><sp-button id="transferClear"/);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.bleedHint.style.visibility,'hidden');assert.notEqual(u.bleedHint.style.display,'none');
  u.bleed.value=30;u.bleed.fire('input');assert.equal(u.bleedHint.style.visibility,'visible');
  u.bleedN.value='0';u.bleedN.fire('change');assert.equal(u.bleedHint.style.visibility,'hidden');
  u.textureWet.fire();assert.equal(u.bleedHint.style.visibility,'visible');
  u.transferClear.fire();assert.equal(u.bleedHint.style.visibility,'hidden');
  console.log('PASS the bleed note shows only while Bleed is above 0 and keeps its place beside Clear Texture');
})().catch(err=>{console.error(err);process.exitCode=1;});
