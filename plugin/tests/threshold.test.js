'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const base={screen:'threshold',ink:'#000000'};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
const ramp={width:256,height:1,luma:Uint8Array.from({length:256},(_,i)=>i)};
assert.equal(e.settings(base).threshold,128);
assert.equal(e.settings({toner:101}).toner,100);
assert.equal(e.settings({tonerSeed:0}).tonerSeed,1);
for(const threshold of [-9,1,2,127,128,128.6,254,255,300]){
  const cutoff=Math.min(255,Math.max(1,Math.round(threshold)));
  assert.deepEqual(mask(ramp,{threshold,angle:30,density:0,contrast:-50,gamma:40}),
    ramp.luma.map(v=>v<cutoff?255:0));
}
assert.deepEqual(mask(ramp,{toner:0}),mask(ramp,{tonerSeed:222}));
console.log('PASS hard threshold uses raw luma, clamps integer cutoffs, and leaves equal levels unprinted');

const w=513,h=132;
const flat={width:w,height:h,luma:new Uint8Array(w*h).fill(128)};
const p={...base,toner:70,tonerSeed:78};
let last=new Uint8Array(w*h);
for(const threshold of [1,57,100,128,144,202,255]){
  const m=mask(flat,{...p,threshold});
  assert(m.every((a,i)=>(a===0||a===255)&&a>=last[i]));
  const ratio=m.reduce((a,b)=>a+b,0)/(255*m.length);
  if(threshold<=57)assert.equal(ratio,0);
  if(threshold===128)assert(Math.abs(ratio-.5)<.02);
  if(threshold>=202)assert.equal(ratio,1);
  last=m;
}
assert.notDeepEqual(mask(flat,p),mask(flat,{...p,tonerSeed:79}));
for(const n of [0,255]){
  const src={...flat,luma:flat.luma.map(()=>n)};
  assert(mask(src,{threshold:n||1,toner:100}).every(a=>a===255-n));
}
console.log('PASS toner preserves black, white, seeded monotonic growth and binary coverage near the cutoff');

const src={mode:'layer',width:2220,height:29};
src.luma=Uint8Array.from({length:src.width*src.height},(_,i)=>i%213);
src.alpha=src.luma.map((v,i)=>i<2355||i%7===0?0:(i*73)%256);
const view={left:1831,top:2,width:314,height:16};
for(const options of [base,p,{...p,bleed:55,mottle:38,dropout:18}]){
  const full=mask(src,options),rgb=e.render(src,options);
  if(!options.bleed)assert(full.every((v,i)=>v===0||v===src.alpha[i]));
  const plate=e.renderPixelInk(src,options),back=new Uint8Array(full.length);
  for(let i=0;i<plate.data.length/4;i++){
    back[(plate.top+Math.floor(i/plate.width))*src.width+plate.left+i%plate.width]=plate.data[i*4+3];
  }
  assert.deepEqual(back,full);
  assert(full.every((a,i)=>rgb.data[3*i]===255-a));
  const avg=e.renderPreview(src,options,{outWidth:1,outHeight:1});
  assert.equal(avg.data[0],255-Math.round(full.reduce((a,b)=>a+b,0)/full.length));
  const crop=e.renderPreview(src,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*src.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),rgb.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS opaque and partial pixels agree across masks, tight RGBA, area proofs, cached crops and wet ink');

const cropDark=mask(flat,p);
e.renderPreview(flat,{...p,tonerSeed:60},{outWidth:40,outHeight:32});
assert.deepEqual(mask(flat,p),cropDark);
e.renderPreview(flat,p,{outWidth:40,outHeight:32});
assert(mask({...flat,luma:new Uint8Array(w*h)},p).every(a=>a===255));
assert.throws(()=>e.renderPixelInk({...src,luma:src.luma.map(()=>255)},p),/沒有可輸出/);
console.log('PASS cached toner responds to source and seed changes, and empty pixel plates fail before writing');

const edge={mode:'layer',width:6000,height:4000,alpha:new Uint8Array(24000000),luma:new Uint8Array(24000000)};
edge.alpha[23999999]=104;
const plate=e.renderPixelInk(edge,p);
assert.deepEqual([plate.left,plate.top,plate.width,plate.height,...plate.data],[5999,3999,1,1,0,0,0,104]);
console.log('PASS a 24 MP corner sample retains one pixel and its exact alpha');
