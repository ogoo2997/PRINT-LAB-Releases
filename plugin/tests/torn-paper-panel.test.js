'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
const change=(u,id,value)=>{u[id].value=value;u[id].fire('change');};
async function ready(f){
  for(let i=0;i<400;i++){
    if(!f.els.previewState.textContent)return;
    await wait(5);
  }
  assert.fail(f.els.status.textContent);
}
// Torn Edge tears the paper in the proof (white past the tear), in Quick
// Apply and in the editable Paper's mask.
(async()=>{
  const W=20,H=16,data=Uint8Array.from({length:W*H*3},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:W,h:H,n:3,data}}),u=f.els;
  await load(f);
  change(u,'paper','#deb981');u.paperDone.fire();
  await ready(f);
  const corner=()=>[...f.stats.preview.slice(0,3)].join();
  assert.notEqual(corner(),'255,255,255');
  change(u,'tornN','60');await ready(f);
  assert.equal(corner(),'255,255,255');
  // The middle of the sheet is not torn.
  const mid=3*((H>>1)*W+(W>>1));
  assert.notEqual([...f.stats.preview.slice(mid,mid+3)].join(),'255,255,255');
  change(u,'tornN','0');await ready(f);assert.notEqual(corner(),'255,255,255');
  console.log('PASS the proof turns the paper white past the tear only while Torn Edge is on');

  change(u,'tornN','60');change(u,'inkSeedN','7');await ready(f);
  await u.apply.fire();
  assert.deepEqual([...f.stats.lastRGB],[...f.stats.preview]);
  output(u,1);await u.apply.fire();
  const paper=f.state.layers.findLast(l=>l.name==='Paper');
  const src={width:W,height:H};
  assert(paper.hasUserMask);assert.deepEqual([...paper.mask],[...e.paperTear(src,{torn:60,inkSeed:7})]);
  change(u,'tornN','0');await u.apply.fire();
  assert(!f.state.layers.findLast(l=>l.name==='Paper').hasUserMask);
  console.log('PASS Quick Apply matches the torn proof and Editable tears the new Paper with the ink seed, and only with a torn edge');

  // CMYK and Gradient Map tear their Paper with the sheet values.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  change(u,'cmykTornN','50');
  await u.apply.fire();
  assert.deepEqual([...f.state.layers.findLast(l=>l.name==='Paper').mask],[...e.paperTear(src,{torn:50,inkSeed:1})]);
  console.log('PASS CMYK tears its Paper with the sheet torn edge');
})().catch(err=>{console.error(err);process.exitCode=1;});
