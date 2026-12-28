'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const base={screen:'dither',contrast:0,ink:'#000000'};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
assert.equal(e.settings({screen:'dither'}).screen,'dither');
assert.equal(e.settings({ditherCell:0}).ditherCell,1);
assert.equal(e.settings({ditherCell:9.6}).ditherCell,8);
assert.equal(e.settings({ditherCell:2.4}).ditherCell,2);
// Recover each pixel's rank from the lightest level that still prints it.
const ranks=[];
for(let k=0;k<64;k++){
  let r=64;
  for(let l=0;l<256;l++)if(!mask(flat(8,8,l),{})[k]){r=Math.round(64*(1-l/255));break;}
  ranks.push(r);
}
assert.deepEqual(ranks.slice(0,8),[0,32,8,40,2,34,10,42]);
assert.deepEqual([...ranks].sort((a,b)=>a-b),Array.from({length:64},(_,i)=>i));
console.log('PASS ordered matrix is the 8x8 Bayer pattern with 64 distinct ranks');

const w=64,h=40;
let last=new Uint8Array(w*h);
for(let l=255;l>=0;l--){
  const m=mask(flat(w,h,l),{});
  assert(m.every((a,i)=>(a===0||a===255)&&a>=last[i]));
  const ratio=m.reduce((a,b)=>a+b,0)/(255*m.length);
  assert(Math.abs(ratio-(1-l/255))<=1/64+1e-9,l+' '+ratio);
  last=m;
}
assert(mask(flat(w,h,255),{}).every(a=>a===0));
assert(mask(flat(w,h,0),{}).every(a=>a===255));
assert(mask(flat(w,h,0),{density:0}).every(a=>a===0));
console.log('PASS binary coverage follows tone within one matrix step and grows monotonically into the shadows');

for(const cell of [2,3,8]){
  const big=mask(flat(8*cell,8*cell,140),{ditherCell:cell}),one=mask(flat(8,8,140),{});
  for(let y=0;y<8*cell;y++)for(let x=0;x<8*cell;x++){
    assert.equal(big[y*8*cell+x],one[Math.floor(y/cell)*8+Math.floor(x/cell)]);
  }
}
assert.notDeepEqual(mask(flat(16,16,90),{ditherCell:1}),mask(flat(16,16,90),{ditherCell:2}));
console.log('PASS cell size scales each matrix entry into an exact square');

const src={mode:'layer',width:1331,height:37};
src.luma=Uint8Array.from({length:src.width*src.height},(_,i)=>(i*29)%256);
src.alpha=src.luma.map((v,i)=>i<1500||i%11===0?0:(i*53)%256);
const view={left:977,top:3,width:211,height:19};
for(const options of [base,{...base,ditherCell:3,contrast:35,gamma:80},{...base,ditherCell:2,bleed:40,mottle:25,dropout:12}]){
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
console.log('PASS masks, tight RGBA, area proofs and cropped previews agree, including transparency and wet ink');

const edge={mode:'layer',width:6000,height:4000,alpha:new Uint8Array(24000000),luma:new Uint8Array(24000000)};
edge.alpha[23999999]=97;
const plate=e.renderPixelInk(edge,base);
assert.deepEqual([plate.left,plate.top,plate.width,plate.height,...plate.data],[5999,3999,1,1,0,0,0,97]);
assert.throws(()=>e.renderPixelInk({...src,luma:src.luma.map(()=>255)},base),/沒有可輸出/);
console.log('PASS a 24 MP corner sample keeps its alpha, and an empty plate fails before writing');
