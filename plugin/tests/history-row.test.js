'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  // Random stays above the disclosures. The two compact arrows retain accessible names.
  const look=html.slice(html.indexOf('id="lookRow"'),html.indexOf('id="styleFileRow"'));
  assert.match(look,/id="lookSlot0"[^]*id="lookSave"[^]*id="lookRecall"/);
  assert.doesNotMatch(look,/lookUndo|lookRedo|lookRandom/);
  // The way back sits over the pages, so it is in reach from every one (v0.6.178).
  assert.match(html,/<div id="historyRow" class="row">[^]*?id="stylePrev"[^]*?id="styleState"[^]*?id="styleNext"[^]*?<div id="lookUndo"[^>]*aria-label="Undo \/ 復原"[^>]*>↶<\/div>\s*<div id="lookRedo"[^>]*aria-label="Redo \/ 重做"[^>]*>↷<\/div>\s*<\/div>\s*<div id="pageBar"/);
  assert.match(html,/id="styleActions"[^>]*>\s*<div id="styleRandom"[^>]*>🎲 隨機風格<\/div>\s*<div id="styleVary"[^>]*>變化<\/div>\s*<div id="lockToggle"/);
  assert.match(html,/id="screenLine"[^>]*><sp-dropdown id="screenMode"[^]*?<\/sp-dropdown><div id="lookRandom"[^>]*>🎲 隨機網版<\/div>/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  assert.equal(u.historyRow.style.display,'flex');
  assert.equal(u.savedDetail.style.display,'none');u.lookToggle.fire();
  // Two Color (v0.5.99), CMYK (v0.5.100) and Gradient Map (v0.5.101) have
  // their own history, so the row stays; Random Look also works for Two
  // Color (v0.5.102), Gradient Map (v0.5.103) and CMYK (v0.5.104). From v0.5.105 the
  // look row stays available in every mode too.
  for(const [index,history,look] of [[5,'flex','flex'],[6,'flex','flex'],[7,'flex','flex'],[3,'flex','flex'],[0,'flex','flex']]){
    u.screenMode.selectedIndex=index;u.screenMode.fire('change');
    assert.equal(u.historyRow.style.display,history,String(index));assert.equal(u.savedDetail.style.display,look,String(index));
    if(index>=5&&index<=7)assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  }
  console.log('PASS Undo and Redo sit over the pages and Random Look beside the screen, shown in every mode');
})().catch(e=>{console.error(e);process.exitCode=1;});
