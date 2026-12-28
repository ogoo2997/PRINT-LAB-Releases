'use strict';
const assert=require('node:assert/strict');
const {render,renderMask}=require('../engine/halftone');
const width=132,height=108,size=width*height;
const opts={spacing:6,angle:90,contrast:-12,density:100,gamma:100};
const alpha=Uint8Array.from({length:size},(_,i)=>{
  const x=i%width,y=Math.floor(i/width);
  if(x<18||x>=114||y<24||y>=84||x>=60&&x<72)return 0;
  return x<42?128:255;
});
const white={width,height,luma:new Uint8Array(size).fill(255),alpha};
const mask=renderMask(white,opts).data;
assert(mask.some(v=>v>0));
assert(mask.every((v,i)=>v<=alpha[i]));
assert(renderMask(white,{...opts,contrast:0}).data.every(v=>!v));
assert.throws(()=>renderMask({...white,alpha:new Uint8Array(1)}),/alpha/);
console.log('PASS 6px 90deg -12: opaque white screens, empty margins and interior holes stay clear');

const black={width,height,luma:new Uint8Array(size),alpha};
for(const angle of [0,15,45,90,137]){
  const dirty={...black,luma:Uint8Array.from(alpha,a=>a?0:255)};
  assert.deepEqual(renderMask(black,{angle}).data,alpha);
  assert.deepEqual(renderMask(dirty,{angle}).data,alpha);
  assert.deepEqual(render(black,{angle}),render(dirty,{angle}));
}
const thin={...black,alpha:new Uint8Array(size)};
thin.alpha[width*5+3]=111;
assert.deepEqual(renderMask(thin,{angle:0,spacing:40}).data,thin.alpha);
console.log('PASS hidden RGB never bleeds into partial edges and a sparse stroke keeps alpha exactly once');

const varied={...white,luma:Uint8Array.from(alpha,(_,i)=>(i*17)%256)};
for(const settings of [opts,{spacing:9,angle:27,gamma:140,density:115}]){
  const frame=render(varied,settings);
  const ink=renderMask(varied,settings).data;
  for(let i=0;i<size;i++){
    assert(ink[i]<=alpha[i]);
    assert(Math.abs(frame.data[i*3]-Math.round(255-232*ink[i]/255))<=1);
  }
  const crop=render(varied,settings,{left:17,top:13,width:79,height:67});
  for(let y=0;y<67;y++){
    const pos=((13+y)*width+17)*3;
    assert.deepEqual(crop.data.subarray(y*79*3,(y+1)*79*3),frame.data.subarray(pos,pos+79*3));
  }
}
console.log('PASS native crop, full RGB and Ink mask agree in document coordinates');
for(const scale of [2,6,12]){
  const frame=render(black,opts,{outWidth:width/scale,outHeight:height/scale});
  const half={...black,alpha:new Uint8Array(size).fill(128)};
  assert(frame.data.slice(0,frame.width*3).every(v=>v===255));
  const preview=render(half,{},{outWidth:width/scale,outHeight:height/scale});
  assert(preview.data.every(v=>v===139));
}
console.log('PASS reduced overview and tiny-dot preview composite on white without doubling alpha');

const plain={width,height,luma:varied.luma};
const opaque={...plain,alpha:new Uint8Array(size).fill(255)};
for(const settings of [opts,{angle:33,spacing:13},{spacing:3,angle:45,density:45}]){
  assert.deepEqual(renderMask(plain,settings),renderMask(opaque,settings));
}
console.log('PASS full opaque layer and composite masks match for the same source');
