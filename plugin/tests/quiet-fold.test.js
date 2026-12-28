'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
// The fold layout buttons only show once a fold is set, in every mode.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.foldRow.style.display,'none');
  u.fold.value=35;u.fold.fire('input');assert.equal(u.foldRow.style.display,'flex');
  u.foldThirds.fire();
  u.foldN.value='0';u.foldN.fire('change');assert.equal(u.foldRow.style.display,'none');
  // The layout stays chosen while hidden.
  u.foldN.value='20';u.foldN.fire('change');assert.equal(u.foldRow.style.display,'flex');assert.equal(u.foldThirds.attributes['aria-pressed'],'true');
  u.transferClear.fire();assert.equal(u.foldRow.style.display,'none');
  u.texturePoster.fire();assert.equal(u.foldRow.style.display,'flex');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.foldRow.style.display,'none');
  console.log('PASS the single-screen fold layout row shows only while the fold is above 0, through slider, field, presets, Clear and Undo');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.cmykFoldRow.style.display,'none');
  u.cmykFold.value=50;u.cmykFold.fire('input');assert.equal(u.cmykFoldRow.style.display,'flex');
  u.cmykFoldN.value='0';u.cmykFoldN.fire('change');assert.equal(u.cmykFoldRow.style.display,'none');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  assert.equal(u.mapFoldRow.style.display,'none');
  u.mapfold.value=45;u.mapfold.fire('input');assert.equal(u.mapFoldRow.style.display,'flex');
  u.mapfoldN.value='0';u.mapfoldN.fire('change');assert.equal(u.mapFoldRow.style.display,'none');
  console.log('PASS the CMYK and Gradient Map fold layout rows show only while their fold is above 0');
})().catch(err=>{console.error(err);process.exitCode=1;});
