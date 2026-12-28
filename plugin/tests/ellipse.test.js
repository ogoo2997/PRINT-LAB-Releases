'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'ellipse',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({dotShape:'ellipse'}).dotShape,'ellipse');
assert.deepEqual(mask(flat(40,40,255),{}),new Uint8Array(1600));
assert(mask(flat(40,40,0),{}).every(a=>a===255));
for(const spacing of [2.5,4,7,12,16])for(const angle of spacing<7?[15,45,62]:[0,15,45,62]){
  const w=Math.round(spacing*26);
  for(const l of [24,80,128,176,232]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle}))-target)<.03,spacing+' '+angle+' '+l);
  }
}
console.log('PASS ellipse dots keep paper, full ink, and coverage within 3% of tone; 0° is checked from 7 px');

// At 0 degrees chains run along x: they join horizontally before vertically.
const w=96,s=24;
const gaps=l=>{
  const m=mask(flat(w,w,l),{spacing:s,angle:0});
  const between=(x,y)=>m[y*w+x];
  return {along:between(0,12),across:between(12,0)};
};
const light=gaps(Math.round(255*(1-.4))),mid=gaps(Math.round(255*(1-.6))),dark=gaps(Math.round(255*(1-.95)));
const inked=v=>v>127;
assert.deepEqual([inked(light.along),inked(light.across)],[false,false]);
assert.deepEqual([inked(mid.along),inked(mid.across)],[true,false]);
assert.deepEqual([inked(dark.along),inked(dark.across)],[true,true]);
const round=e.renderMask(flat(w,w,Math.round(255*(1-.6))),{contrast:0,spacing:s,angle:0}).data;
assert(!inked(round[12*w]));
console.log('PASS chains join along the screen near 50% and across it near 90%, while round dots stay apart at 60%');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'ellipse',spacing:5.5,angle:25},{dotShape:'ellipse',spacing:14,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS ellipse crops match full renders with transparency and ink texture');
