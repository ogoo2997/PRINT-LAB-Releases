'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};}
(async()=>{
  assert.match(html,/id="lookRow"[^]*id="lookSlot0"[^]*id="lookSlot1"[^]*id="lookSlot2"[^]*id="lookSave"/);
  // A look saved by v0.5.72-v0.5.86 sits in slot 1.
  const store=memory();store.setItem('printlab.look.v1',JSON.stringify({screen:'grain',grainSize:4}));
  const f=fixture({selection:true,localStorage:store}),u=f.els;
  await load(f);
  assert.equal(u.lookSlot0.attributes['aria-pressed'],'true');assert.equal(u.lookSlot1.attributes['aria-pressed'],'false');
  assert.equal(u.lookSlot0.textContent,'1 •');assert.equal(u.lookSlot1.textContent,'2');assert.equal(u.lookSlot2.textContent,'3');
  // Slot 2 is empty: Recall is off until a look is saved there.
  u.lookSlot1.fire();
  assert.equal(u.lookSlot1.attributes['aria-pressed'],'true');assert.equal(u.lookSlot0.attributes['aria-pressed'],'false');
  assert.equal(u.lookSlot1.style.borderColor,'#59A8FF');
  assert.equal(u.lookRecall.attributes['aria-disabled'],'true');
  u.lookRecall.fire();assert.equal(u.screenMode.selectedIndex,0);assert.match(u.status.textContent,/尚未儲存設定 2/);
  u.spacingN.value='11';u.spacingN.fire('change');u.lookSave.fire();
  assert.equal(JSON.parse(store.m.get('printlab.look.v1.2')).spacing,11);
  assert.equal(JSON.parse(store.m.get('printlab.look.v1')).screen,'grain');
  assert.equal(u.lookSlot1.textContent,'2 •');assert.match(u.status.textContent,/已儲存設定 2/);
  console.log('PASS slot 1 keeps the earlier saved look, and each slot saves under its own key');

  // Recall reads the picked slot only.
  u.reset.fire();assert.equal(u.spacingN.value,'5');
  u.lookSlot0.fire('keydown',{key:'Enter'});u.lookRecall.fire();
  assert.equal(u.screenMode.selectedIndex,3);assert.equal(u.grainSizeN.value,'4');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  u.lookSlot1.fire();u.lookRecall.fire();assert.equal(u.spacingN.value,'11');assert.match(u.status.textContent,/已套用儲存設定 2/);
  u.lookSlot2.fire();assert.equal(u.lookRecall.attributes['aria-disabled'],'true');
  // A new panel shows which slots hold a look; without storage the slots
  // still work for the session.
  const g=fixture({selection:true,localStorage:store}),v=g.els;await load(g);
  assert.deepEqual([0,1,2].map(i=>v['lookSlot'+i].textContent),['1 •','2 •','3']);
  const k=fixture({selection:true}),x=k.els;await load(k);
  x.lookSlot2.fire();x.spacingN.value='8';x.spacingN.fire('change');x.lookSave.fire();
  x.lookSlot0.fire();assert.equal(x.lookRecall.attributes['aria-disabled'],'true');
  x.lookSlot2.fire();x.reset.fire();x.lookRecall.fire();assert.equal(x.spacingN.value,'8');
  console.log('PASS Recall uses the picked slot, a new panel marks the filled slots, and the session fallback keeps three slots');
})().catch(e=>{console.error(e);process.exitCode=1;});
