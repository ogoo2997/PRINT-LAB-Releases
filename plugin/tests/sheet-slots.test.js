'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};}
// The sheet effects (fold, fold shift, torn edge, sun fade, mottle,
// dropout) travel with saved looks and Undo in every mode.
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const store=memory();
  const f=fixture({selection:true,localStorage:store,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);u.lookToggle.fire();
  const single=()=>['fold','foldShift','torn','sun'].map(k=>u[k+'N'].value).join();
  const cmyk=()=>['Fold','FoldShift','Torn','Sun','Mottle','Dropout'].map(k=>u['cmyk'+k+'N'].value).join();
  const map=()=>['fold','foldShift','torn','sun','mottle','dropout'].map(k=>u['map'+k+'N'].value).join();
  // SL1: single screen.
  for(const [k,v] of [['fold',40],['foldShift',-6],['torn',30],['sun',55]]){u[k+'N'].value=String(v);u[k+'N'].fire('change');}
  u.lookSave.fire();u.transferClear.fire();assert.equal(single(),'0,0,0,0');
  u.lookRecall.fire();assert.equal(single(),'40,-6,30,55');
  u.lookUndo.fire();assert.equal(single(),'0,0,0,0');u.lookRedo.fire();assert.equal(single(),'40,-6,30,55');
  // SL2: CMYK.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  for(const [k,v] of [['Fold',50],['FoldShift',8],['Torn',20],['Sun',65],['Mottle',15],['Dropout',5]]){u['cmyk'+k+'N'].value=String(v);u['cmyk'+k+'N'].fire('change');}
  u.lookSave.fire();u.cmykPoster.fire();assert.equal(cmyk(),'60,8,40,0,25,15');
  u.lookRecall.fire();assert.equal(cmyk(),'50,8,20,65,15,5');
  u.lookUndo.fire();assert.equal(cmyk(),'60,8,40,0,25,15');u.lookRedo.fire();assert.equal(cmyk(),'50,8,20,65,15,5');
  assert.equal(JSON.parse(store.m.get('printlab.look.cmyk.1')).fold.sun,65);
  // SL3: Gradient Map.
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  for(const [k,v] of [['fold',35],['foldShift',-3],['torn',10],['sun',45],['mottle',20],['dropout',4]]){u['map'+k+'N'].value=String(v);u['map'+k+'N'].fire('change');}
  u.lookSave.fire();u.mapFaded.fire();assert.equal(map(),'0,-3,0,70,30,10');
  u.lookRecall.fire();assert.equal(map(),'35,-3,10,45,20,4');
  u.lookUndo.fire();assert.equal(map(),'0,-3,0,70,30,10');u.lookRedo.fire();assert.equal(map(),'35,-3,10,45,20,4');
  console.log('PASS fold, fold shift, torn edge, sun fade, mottle and dropout travel with saved looks, Undo and Redo on single screens, CMYK and Gradient Map');
})().catch(err=>{console.error(err);process.exitCode=1;});
