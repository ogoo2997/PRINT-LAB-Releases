'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};}
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const store=memory();
  const f=fixture({selection:true,localStorage:store,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);u.lookToggle.fire();
  u.spacingN.value='11';u.spacingN.fire('change');u.lookSave.fire();
  // Two Color has its own three slots under its own keys.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  const [A,B]=e.pairPreset('Classic');
  assert.equal(u.savedDetail.style.display,'flex');assert.equal(u.lookSlot0.textContent,'1');
  assert.equal(u.lookRecall.attributes['aria-disabled'],'true');
  u.spacingN.value='9';u.spacingN.fire('change');u.plateB.fire();u.angleN.value='20';u.angleN.fire('change');
  u.lookSave.fire();assert.match(u.status.textContent,/已儲存雙色設定 1/);assert.equal(u.lookSlot0.textContent,'1 •');
  const saved=JSON.parse(store.m.get('printlab.look.pair.1'));
  assert.equal(saved.length,2);assert.equal(saved[0].spacing,9);assert.equal(saved[1].angle,20);
  assert.equal(JSON.parse(store.m.get('printlab.look.v1')).spacing,11);
  u.reset.fire();u.plateA.fire();u.reset.fire();assert.equal(u.spacingN.value,String(A.spacing));
  u.lookRecall.fire();assert.match(u.status.textContent,/已套用儲存雙色設定 1/);
  assert.equal(u.spacingN.value,'9');u.plateB.fire();assert.equal(u.angleN.value,'20');
  // Recall is one Two Color undo step.
  u.lookUndo.fire();assert.equal(u.angleN.value,String(B.angle));
  console.log('PASS Two Color saves and recalls both plates in its own slots, and Recall is one undo step');

  // Gradient Map and CMYK slots.
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookSlot0.textContent,'1');
  u.mapmidpointN.value='30';u.mapmidpointN.fire('change');u.lookSave.fire();assert.match(u.status.textContent,/已儲存漸層設定 1/);
  u.reset.fire();assert.equal(u.mapmidpointN.value,'50');u.lookRecall.fire();assert.equal(u.mapmidpointN.value,'30');
  assert.equal(JSON.parse(store.m.get('printlab.look.gradient.1')).midpoint,30);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  u.blackGenN.value='60';u.blackGenN.fire('change');u.process3.fire();u.densityN.value='70';u.densityN.fire('change');
  u.lookSlot2.fire();u.lookSave.fire();assert.match(u.status.textContent,/已儲存四色設定 3/);
  const cmyk=JSON.parse(store.m.get('printlab.look.cmyk.3'));assert.equal(cmyk.black,60);assert.equal(cmyk.inks[3].density,70);
  u.presetNewsprint.fire();u.lookRecall.fire();
  assert.equal(u.blackGenN.value,'60');assert.equal(u.densityN.value,'70');
  console.log('PASS Gradient Map and CMYK save and recall in their own slots');

  // A look of the wrong shape is ignored; a new panel sees every mode's slots.
  store.setItem('printlab.look.cmyk.1',JSON.stringify({screen:'dot'}));
  u.lookSlot0.fire();assert.equal(u.lookRecall.attributes['aria-disabled'],'true');
  const g=fixture({selection:true,localStorage:store,pixels:{w,h,n:3,data}}),v=g.els;await load(g);
  assert.equal(v.lookSlot0.textContent,'1 •');
  v.screenMode.selectedIndex=5;v.screenMode.fire('change');await load(g);
  assert.equal(v.lookSlot0.textContent,'1 •');v.lookRecall.fire();assert.equal(v.spacingN.value,'9');
  v.screenMode.selectedIndex=7;v.screenMode.fire('change');await load(g);
  assert.deepEqual([0,1,2].map(i=>v['lookSlot'+i].textContent),['1','2','3 •']);
  console.log('PASS a look of the wrong shape is ignored and a new panel reads every mode\'s slots');
})().catch(e=>{console.error(e);process.exitCode=1;});
