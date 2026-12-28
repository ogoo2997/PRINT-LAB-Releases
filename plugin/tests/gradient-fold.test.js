'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const g=e.gradientSettings({fold:130,foldLayout:'thirds'});
assert.deepEqual([g.fold,g.foldLayout],[100,'thirds']);
assert.deepEqual([e.gradientSettings({fold:-3,foldLayout:'x'}).fold,e.gradientSettings({foldLayout:'x'}).foldLayout],[0,'cross']);
assert.deepEqual([e.gradientDefaults().fold,e.gradientDefaults().foldLayout],[0,'cross']);
console.log('PASS gradient fold clamps to 0-100 and validates its layout');

// The fold lowers the source alpha near the creases; the three stops still
// add up to that alpha, and nothing changes elsewhere.
const W=220,H=160,n=W*H;
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/W),alpha:Uint8Array.from({length:n},(_,i)=>i%W<6?0:255)};
const flat=e.gradientMasks(src,{levels:256}).map(m=>m.result.data);
const fold=e.gradientMasks(src,{levels:256,fold:90}).map(m=>m.result.data);
const cover=(planes,k)=>{let a=0;for(let s=0;s<3;s++)a=planes[s][k]+a*(255-planes[s][k])/255;return a;};
let creased=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=y*W+x,a=cover(flat,k),b=cover(fold,k);
  assert(b<=a+1.5,x+','+y);
  if(a-b>2){creased++;assert(Math.abs(x+.5-W/2)<=11||Math.abs(y+.5-H/2)<=11,'crease at '+x+','+y);}
}
assert(creased>100,String(creased));
// Zero is the old gradient; the layout moves the creases; crops match.
assert(Buffer.from(e.renderGradient(src,{fold:0}).data).equals(Buffer.from(e.renderGradient(src,{}).data)));
assert(!Buffer.from(e.renderGradient(src,{fold:90,foldLayout:'thirds'}).data).equals(Buffer.from(e.renderGradient(src,{fold:90}).data)));
const full=e.gradientMasks(src,{fold:90,grain:40}),view={left:90,top:60,width:50,height:40},crop=e.gradientMasks(src,{fold:90,grain:40},view);
for(let s=0;s<3;s++)for(let y=0;y<view.height;y++){
  const row=full[s].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
  assert(Buffer.from(crop[s].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(row)),'stop '+s+' row '+y);
}
console.log('PASS the gradient fold lowers coverage only along the creases, keeps the stops summed, follows the layout and matches crops');

(async()=>{
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  assert.equal(u.mapFoldCross.attributes['aria-pressed'],'true');
  u.mapfoldN.value='75';u.mapfoldN.fire('change');assert.equal(u.mapfold.value,75);
  u.mapFoldVertical.fire();assert.equal(u.mapFoldVertical.textContent,'✓ 直摺');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.mapFoldCross.attributes['aria-pressed'],'true');assert.equal(u.mapfoldN.value,'75');
  u.lookRedo.fire();assert.equal(u.mapFoldVertical.attributes['aria-pressed'],'true');
  // Random keeps the fold, like the paper.
  u.lookRandom.fire();assert.equal(u.mapfoldN.value,'75');assert.equal(u.mapFoldVertical.attributes['aria-pressed'],'true');
  console.log('PASS the gradient fold slider and layout follow Undo and Redo and survive Random');
})().catch(err=>{console.error(err);process.exitCode=1;});
