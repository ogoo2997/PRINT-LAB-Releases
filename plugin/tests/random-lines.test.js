'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  // Keep holds Line Screen, so every Random Look varies its options.
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');u.styleLockScreen.fire();
  const seen={dash:new Set(),relief:new Set(),lineEdge:new Set(),wave:new Set()};
  for(let k=0;k<60;k++){
    u.lookRandom.fire();
    assert.equal(u.screenMode.selectedIndex,2);assert.equal(u.dashControls.style.display,'flex');
    for(const [key,allowed] of [['dash',[0,30,60]],['relief',[0,20,50]],['lineEdge',[0,50,100]],['wave',[0,20,40]]]){
      const v=Number(u[key+'N'].value);assert(allowed.includes(v),key+' '+v);seen[key].add(v);
    }
    const length=Number(u.waveLengthN.value);assert(length>=20&&length<=80,String(length));
  }
  for(const [key,values] of Object.entries(seen))assert(values.size>=2,key+' '+[...values].join());
  console.log('PASS Random Look varies dash, relief, line edge and wave on Line Screen');
  // One step back restores all of them.
  const before=['dash','relief','lineEdge','wave','waveLength'].map(k=>u[k+'N'].value);
  u.lookRandom.fire();u.lookUndo.fire();
  assert.deepEqual(['dash','relief','lineEdge','wave','waveLength'].map(k=>u[k+'N'].value),before);
  console.log('PASS one Random Look on lines is one undo step');
})().catch(e=>{console.error(e);process.exitCode=1;});
