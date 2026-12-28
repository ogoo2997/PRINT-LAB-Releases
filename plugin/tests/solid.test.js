'use strict';
const assert=require('node:assert/strict');
const {settings,DEFAULTS,render,renderMask,renderPreview}=require('../engine/halftone');
const solid={screen:'solid',ink:'#254E89',paper:'#F4E9D1'};
const width=256,height=4,n=width*height;
const src={width,height,mode:'layer',alpha:Uint8Array.from({length:n},(_,i)=>i%256),
  luma:Uint8Array.from({length:n},(_,i)=>Math.floor(i/256)*85)};
const mask=renderMask(src,solid);
assert.equal(mask.screen,'solid');
assert.deepEqual(mask.data,src.alpha);
mask.data.fill(0);
assert.equal(src.alpha[255],255);
const frame=render(src,solid);
assert.equal(frame.screen,'solid');
for(let i=0;i<n;i++){
  const ink=[37,78,137],paper=[244,233,209],a=src.alpha[i]/255;
  for(let c=0;c<3;c++)assert.equal(frame.data[3*i+c],Math.round(paper[c]*(1-a)+ink[c]*a));
}
console.log('PASS all 256 opacity levels map to independent mask bytes and exact paper/ink RGB, regardless of luma');

for(const opts of [{spacing:2,angle:90,contrast:-50,density:0,gamma:40},
  {spacing:40,angle:180,contrast:80,density:150,gamma:200}]){
  const params={...solid,...opts};
  assert.deepEqual(render(src,params),frame);
  assert.deepEqual(renderMask(src,{...params,ink:'#FFFF00',paper:'#FFFF00'}).data,src.alpha);
  assert.deepEqual(renderPreview(src,params,{displayW:1024,displayH:16}),frame);
}
assert.equal(DEFAULTS.screen,'dot');
assert.equal(settings({screen:'unknown'}).screen,'dot');
assert.deepEqual(render(src),render(src,{screen:'dot'}));
console.log('PASS Solid ignores dot controls and fine interpolation while Classic Dot remains the default');

const crop={left:53,top:1,width:40,height:2};
const local=renderPreview(src,solid,crop);
for(let y=0;y<crop.height;y++){
  const offset=((y+crop.top)*width+crop.left)*3;
  assert.deepEqual(local.data.slice(y*120,(y+1)*120),frame.data.slice(offset,offset+120));
}
const shape={width:5,height:3,luma:new Uint8Array(15),alpha:Uint8Array.from([
  0,0,255,0,0, 0,0,255,0,0, 0,0,255,0,0])};
const black={screen:'solid',ink:'#000000'};
const pixels=view=>[...renderPreview(shape,black,view).data].filter((_,i)=>i%3===0);
assert.deepEqual(pixels({outWidth:2,outHeight:1}),[204,204]);
assert.deepEqual(pixels({outWidth:1,outHeight:1}),[204]);
assert.deepEqual(pixels({left:1,top:1,width:3,height:2,outWidth:1,outHeight:1}),[170]);
shape.alpha=shape.alpha.map(a=>255-a);
assert.deepEqual(pixels({outWidth:2,outHeight:2}),[51,51,51,51]);
console.log('PASS Solid matches document crops and area-averages single-pixel strokes and holes at fractional scales');

for(const input of [{...src,alpha:undefined},{...src,mode:'composite'},{...src,alpha:new Uint8Array(1)}]){
  for(const fn of [renderMask,render,renderPreview])assert.throws(()=>fn(input,solid),/選取圖層|Invalid alpha/);
}
const opaque={...src,alpha:new Uint8Array(n).fill(255)};
assert(renderMask(opaque,solid).data.every(a=>a===255));
assert(render(opaque,black).data.every(v=>v===0));
console.log('PASS missing, composite and truncated alpha are rejected and opaque layers make a full sheet');
