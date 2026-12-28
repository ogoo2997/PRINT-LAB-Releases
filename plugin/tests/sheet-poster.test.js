'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait,html}=require('./fixtures/panel');
// Poster for the whole sheet in CMYK and Gradient Map: fold 60, torn edge
// 40, mottle 25 and dropout 15 in one press, cleared by a second press.
(async()=>{
  assert.match(html,/<div id="cmykSheet"[^>]*>\s*<div class="row"><div id="cmykPoster"[^]*?id="cmykDropoutN"/);
  assert.match(html,/<div id="mapSheet"[^>]*>\s*<div class="row"><div id="mapPoster"[^]*?id="mapdropoutN"/);
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  const cmyk=()=>['Fold','Torn','Pins','Mottle','Dropout'].map(k=>u['cmyk'+k+'N'].value).join();
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.cmykPoster.textContent,'舊海報');
  u.cmykFoldThirds.fire();
  u.cmykPoster.fire('keydown',{key:'Enter'});
  assert.equal(cmyk(),'60,40,50,25,15');assert.equal(u.cmykPoster.textContent,'✓ 舊海報');
  assert.equal(u.cmykPoster.attributes['aria-pressed'],'true');assert.equal(u.cmykFoldThirds.attributes['aria-pressed'],'true');
  // Editing one value unmarks it; Vintage keeps the sheet.
  u.cmykMottleN.value='26';u.cmykMottleN.fire('change');assert.equal(u.cmykPoster.attributes['aria-pressed'],'false');
  u.cmykMottleN.value='25';u.cmykMottleN.fire('change');assert.equal(u.cmykPoster.attributes['aria-pressed'],'true');
  u.presetVintage.fire();assert.equal(cmyk(),'60,40,50,25,15');
  for(let i=0;i<20;i++)await wait(5);
  u.cmykPoster.fire();assert.equal(cmyk(),'0,0,0,0,0');assert.equal(u.cmykPoster.attributes['aria-pressed'],'false');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(cmyk(),'60,40,50,25,15');assert.equal(u.cmykPoster.attributes['aria-pressed'],'true');
  console.log('PASS CMYK Poster sets the sheet fold, torn edge, mottle and dropout, keeps the layout, toggles off and follows Undo');
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const inks=e.cmykPreset('Vintage').inks.map(q=>({...q,fold:60,foldLayout:'thirds',torn:40,pins:50,mottle:25,dropout:15}));
  const masks=e.processMasks(srcSmall,inks,e.cmykPreset('Vintage').black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS Editable CMYK writes the Poster plates');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  const map=()=>['fold','torn','pins','mottle','dropout'].map(k=>u['map'+k+'N'].value).join();
  u.mapPoster.fire();assert.equal(map(),'60,40,50,25,15');assert.equal(u.mapPoster.attributes['aria-pressed'],'true');
  assert.equal(u.mapFoldRow.style.display,'flex');
  u.lookRandom.fire();assert.equal(map(),'60,40,50,25,15');
  u.mapPoster.fire();assert.equal(map(),'0,0,0,0,0');assert.equal(u.mapFoldRow.style.display,'none');
  console.log('PASS Gradient Map Poster sets and clears the sheet, shows the fold layout row and survives Random');
})().catch(err=>{console.error(err);process.exitCode=1;});
