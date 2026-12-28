'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html,wait}=require('./fixtures/panel');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};}
async function frame(f,n){for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);await wait(10);}
(async()=>{
  assert.match(html,/id="lookToggle"[^]*id="screenMode"[^]*id="pairControls"[^]*id="lookSave"[^]*id="lookRecall"/);
  const store=memory(),w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*29%256);
  const f=fixture({selection:true,localStorage:store,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  assert.equal(u.lookRecall.attributes['aria-disabled'],'true');
  // Save a Line Screen look with texture, then change everything.
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.spacingN.value='9';u.spacingN.fire('change');u.waveN.value='30';u.waveN.fire('change');
  u.ink.value='#254E89';u.ink.fire('change');u.mottleN.value='40';u.mottleN.fire('change');
  await frame(f,f.stats.encodes+1);await wait(60);
  const proof=[...f.stats.preview];
  u.lookSave.fire();
  const saved=JSON.parse(store.m.get('printlab.look.v1'));
  assert.equal(saved.screen,'line');assert.equal(saved.spacing,9);assert.equal(saved.wave,30);assert.equal(saved.ink,'#254E89');assert.equal(saved.mottle,40);
  assert.notEqual(u.lookRecall.attributes['aria-disabled'],'true');assert.match(u.status.textContent,/已儲存設定/);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');u.reset.fire();
  assert.equal(u.spacingN.value,'5');
  const before=f.stats.encodes;
  u.lookRecall.fire('keydown',{key:'Enter'});
  assert.equal(u.screenMode.selectedIndex,2);assert.equal(u.spacingN.value,'9');assert.equal(u.waveN.value,'30');assert.equal(u.ink.value,'#254E89');assert.equal(u.mottleN.value,'40');
  assert.equal(u.dashControls.style.display,'flex');
  await frame(f,before+1);
  assert.deepEqual([...f.stats.preview],proof);
  console.log('PASS Save Look stores the single screen, ink and texture; Recall restores the screen menu, controls and preview');
  // A new panel reads the same storage; Two Color has slots of its own
  // (v0.5.105), so a single-screen look is not recalled there; a broken or
  // missing store is harmless.
  const g=fixture({selection:true,localStorage:store}),v=g.els;
  await load(g);v.lookToggle.fire();
  assert.notEqual(v.lookRecall.attributes['aria-disabled'],'true');
  v.screenMode.selectedIndex=5;v.screenMode.fire('change');assert.equal(v.savedDetail.style.display,'flex');
  assert.equal(v.lookRecall.attributes['aria-disabled'],'true');v.lookRecall.fire();assert.equal(v.screenMode.selectedIndex,5);assert.match(v.status.textContent,/尚未儲存雙色設定 1/);
  v.screenMode.selectedIndex=3;v.screenMode.fire('change');assert.equal(v.savedDetail.style.display,'flex');
  v.lookRecall.fire();assert.equal(v.screenMode.selectedIndex,2);
  const broken={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  const k=fixture({selection:true,localStorage:broken}),x=k.els;
  await load(k);
  x.spacingN.value='7';x.spacingN.fire('change');x.lookSave.fire();
  x.reset.fire();x.lookRecall.fire();assert.equal(x.spacingN.value,'7');
  const none=fixture({selection:true}),y=none.els;await load(none);
  assert.equal(y.lookRecall.attributes['aria-disabled'],'true');y.lookRecall.fire();assert.equal(y.spacingN.value,'5');
  console.log('PASS a new panel recalls the stored look, Two Color keeps its own slots, and missing or failing storage falls back to the session');
})().catch(e=>{console.error(e);process.exitCode=1;});
