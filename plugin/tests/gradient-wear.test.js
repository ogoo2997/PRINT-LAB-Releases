'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,wait}=require('./fixtures/panel');
const W=240,H=180,n=W*H;
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>((i%W)+(i/W|0))%256),alpha:Uint8Array.from({length:n},(_,i)=>i%W<20?(i%W)*12:255)};
const g=e.gradientSettings({mottle:130,dropout:-4});
assert.deepEqual([g.mottle,g.dropout],[100,0]);
assert.deepEqual([e.gradientDefaults().mottle,e.gradientDefaults().dropout],[0,0]);
// Mottle and dropout lower the source alpha before the stops split it:
// the result equals the plain map of a source whose alpha was faded by the
// same sheet factor the CMYK plates use.
const wear=e.sheetWear(0,0,W,H,e.settings({mottle:65,dropout:35,inkSeed:1}));
const faded={...src,alpha:Uint8Array.from(src.alpha,(a,k)=>Math.round(a*wear[k]))};
for(const levels of [3,256]){
  const a=e.gradientMasks(src,{levels,mottle:65,dropout:35,grain:30}),b=e.gradientMasks(faded,{levels,grain:30});
  for(let i=0;i<3;i++)assert(Buffer.from(a[i].result.data).equals(Buffer.from(b[i].result.data)),'levels '+levels+' stop '+i);
}
// Zero leaves the map unchanged; a crop matches the full masks.
assert(Buffer.from(e.renderGradient(src,{mottle:0,dropout:0}).data).equals(Buffer.from(e.renderGradient(src,{}).data)));
const full=e.gradientMasks(src,{mottle:65,dropout:35,fold:50}),view={left:90,top:60,width:50,height:40},crop=e.gradientMasks(src,{mottle:65,dropout:35,fold:50},view);
for(let i=0;i<3;i++)for(let y=0;y<view.height;y++){
  const row=full[i].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
  assert(Buffer.from(crop[i].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(row)),'crop row '+y);
}
// A map wider than one band of rows (v0.6.36) gets the same faded alpha.
{
  const W2=2100,H2=300,n2=W2*H2,big={mode:'layer',width:W2,height:H2,luma:Uint8Array.from({length:n2},(_,i)=>(i%W2+(i/W2|0))%256),alpha:new Uint8Array(n2).fill(255)};
  const wear2=e.sheetWear(0,0,W2,H2,e.settings({mottle:65,dropout:35,inkSeed:1}));
  const faded2={...big,alpha:Uint8Array.from(big.alpha,(a,k)=>Math.round(a*wear2[k]))};
  const a=e.gradientMasks(big,{levels:256,mottle:65,dropout:35}),b=e.gradientMasks(faded2,{levels:256});
  for(let i=0;i<3;i++)assert(Buffer.from(a[i].result.data).equals(Buffer.from(b[i].result.data)),'band stop '+i);
}
console.log('PASS gradient mottle and dropout clamp, fade the source alpha by the sheet factor before the stops split it, leave zero untouched and match crops, across row bands');

(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapmottleN.value='55';u.mapmottleN.fire('change');
  u.mapdropout.value=25;u.mapdropout.fire('input');
  assert.deepEqual([u.mapmottle.value,u.mapmottleN.value,u.mapdropout.value,u.mapdropoutN.value],[55,'55',25,'25']);
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.mapdropoutN.value,'0');assert.equal(u.mapmottleN.value,'55');
  u.lookRedo.fire();assert.equal(u.mapdropoutN.value,'25');
  // Random keeps them, like the fold and the paper.
  u.lookRandom.fire();assert.deepEqual([u.mapmottleN.value,u.mapdropoutN.value],['55','25']);
  console.log('PASS the gradient mottle and dropout sliders follow Undo and Redo and survive Random');
})().catch(err=>{console.error(err);process.exitCode=1;});
