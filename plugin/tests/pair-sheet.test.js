'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
// Two Color prints both plates on one sheet (v0.6.43).
const w=60,h=48,n=w*h;
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:n},(_,i)=>(i*7)%256),alpha:new Uint8Array(n).fill(255)};
const same=(a,b)=>Buffer.from(e.renderMask(src,a).data).equals(Buffer.from(e.renderMask(src,b).data));
// PS1: a sheet seed places the fold, torn edge and sun fade; 0 keeps the
// ink seed; mottle and dropout keep following the ink seed.
for(const sheet of [{fold:80},{torn:70},{sun:90}]){
  assert(same({...sheet,inkSeed:3,sheetSeed:7},{...sheet,inkSeed:7}),JSON.stringify(sheet));
  assert(!same({...sheet,inkSeed:3,sheetSeed:7},{...sheet,inkSeed:3}),JSON.stringify(sheet));
  assert(same({...sheet,inkSeed:3,sheetSeed:0},{...sheet,inkSeed:3}));
}
assert(same({mottle:60,dropout:30,inkSeed:3,sheetSeed:7},{mottle:60,dropout:30,inkSeed:3}));
assert.equal(e.settings({}).sheetSeed,0);assert.equal(e.settings({sheetSeed:5000}).sheetSeed,999);
assert.deepEqual(e.paperTear(src,{torn:60,inkSeed:2,sheetSeed:9}),e.paperTear(src,{torn:60,inkSeed:9}));
console.log('PASS a sheet seed places the fold, torn edge and sun fade, 0 keeps the ink seed, and mottle and dropout keep the ink seed');
// PS2: in the panel the sheet effects are shared by both plates, and both
// plates take plate A's ink seed for them.
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);u.pairClassic.fire();
  const set=(el,v)=>{el.value=String(v);el.fire('change');};
  set(u.foldN,50);set(u.inkSeedN,5);set(u.mottleN,20);
  u.plateB.fire();assert.equal(u.foldN.value,'50');assert.equal(u.mottleN.value,'0');assert.equal(u.inkSeedN.value,'1');
  set(u.sunN,40);set(u.foldShiftN,6);u.foldThirds.fire();set(u.inkSeedN,9);
  u.plateA.fire();assert.equal(u.sunN.value,'40');assert.equal(u.foldShiftN.value,'6');assert.equal(u.inkSeedN.value,'5');
  assert.match(u.foldThirds.textContent,/✓/);
  // Clearing the texture on one plate clears the sheet for both.
  u.plateB.fire();u.transferClear.fire();u.plateA.fire();
  assert.deepEqual(['fold','sun','torn'].map(k=>u[k+'N'].value),['0','0','0']);assert.equal(u.mottleN.value,'20');
  // The proof places plate B's torn edge with plate A's seed.
  set(u.tornN,60);
  const before=f.stats.encodes;for(let i=0;i<300&&f.stats.encodes===before;i++)await wait(5);await wait(20);
  const luma=new Uint8Array(320).fill(128);
  const plates=e.pairPreset('Classic');
  plates[0]={...plates[0],mottle:20,inkSeed:5,torn:60,foldLayout:'thirds',foldShift:6,sheetSeed:5};
  plates[1]={...plates[1],inkSeed:9,torn:60,foldLayout:'thirds',foldShift:6,sheetSeed:5};
  const page={mode:'layer',width:20,height:16,luma,alpha:new Uint8Array(320).fill(255)};
  // The paper is torn like plate A (the tie goes to A), with the sheet seed.
  const tear=(frame,seed)=>e.tearFrame(frame,page,{},{torn:60,inkSeed:seed,paper:'#FFFFFF'}).data;
  const proof=tear(e.renderPair(page,plates),5);
  const loose=tear(e.renderPair(page,plates.map(q=>({...q,sheetSeed:0}))),5);
  const got=[...f.stats.preview];
  assert.deepEqual(got,[...proof]);
  assert.notDeepEqual([...proof],[...loose]);
  console.log('PASS Two Color shares the fold, fold layout and shift, torn edge and sun fade across both plates and places them with plate A\'s seed');
})().catch(err=>{console.error(err);process.exitCode=1;});
