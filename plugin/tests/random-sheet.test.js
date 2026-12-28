'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
// Random Sheet (v0.6.51): 🎲 in each Old Sheet draws fold, layout, shift,
// torn edge, pin and punch holes, sun fade and water stain (plus mottle and dropout
// in CMYK and Gradient Map), never all off, as one Undo step.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  const single=()=>['fold','foldShift','torn','pins','sun','stain','dogEar','tape','thumb','punch'].map(k=>Number(u[k+'N'].value));
  u.bleedN.value='30';u.bleedN.fire('change');
  for(let i=0;i<20;i++)await wait(5);
  for(let draw=0;draw<12;draw++){
    u.singleSheetDice.fire();
    const v=single();
    assert(v[0]||v[2]||v[3]||v[4]||v[5]||v[6]||v[7]||v[8]||v[9],'something is on');assert(v[9]===0||(v[9]>=30&&v[9]<=90));assert(v[8]===0||(v[8]>=30&&v[8]<=70));assert(v[6]===0||(v[6]>=30&&v[6]<=80));assert(v[7]===0||(v[7]>=30&&v[7]<=80));
    assert(v[0]===0||(v[0]>=40&&v[0]<=90));assert(Math.abs(v[1])<=15);if(!v[0])assert.equal(v[1],0);
    assert(v[2]===0||(v[2]>=20&&v[2]<=70));assert(v[3]===0||(v[3]>=40&&v[3]<=80));
    assert(v[4]===0||(v[4]>=30&&v[4]<=80));assert(v[5]===0||(v[5]>=40&&v[5]<=90));
    assert.equal(u.bleedN.value,'30','other textures stay');
    assert.match(u.status.textContent,/隨機舊紙/);
  }
  for(let i=0;i<20;i++)await wait(5);
  u.transferClear.fire();for(let i=0;i<20;i++)await wait(5);
  u.singleSheetDice.fire();for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.deepEqual(single(),[0,0,0,0,0,0,0,0,0,0]);
  console.log('PASS 🎲 on single screens draws an old sheet in range, never all off, keeps the other textures and undoes in one step');
  for(const [index,pre,keys] of [[7,'cmyk',['Fold','Torn','Pins','DogEar','Tape','Sun','Stain','Mottle','Dropout','Thumb','Punch']],[6,'map',['fold','torn','pins','dogEar','tape','sun','stain','mottle','dropout','thumb','punch']]]){
    u.screenMode.selectedIndex=index;u.screenMode.fire('change');
    for(let draw=0;draw<8;draw++){
      u[pre+'SheetDice'].fire();
      const v=keys.map(k=>Number(u[pre+k+'N'].value));
      assert(v.some(x=>x>0));assert(v[10]===0||(v[10]>=30&&v[10]<=90));assert(v[7]===0||(v[7]>=10&&v[7]<=40));assert(v[8]===0||(v[8]>=5&&v[8]<=20));
      assert.equal(u.sheetToggle.textContent.endsWith('•'),true);
    }
  }
  console.log('PASS 🎲 in the CMYK and Gradient Map Old Sheet draws the sheet with mottle and dropout and lights the dot');
})().catch(err=>{console.error(err);process.exitCode=1;});
