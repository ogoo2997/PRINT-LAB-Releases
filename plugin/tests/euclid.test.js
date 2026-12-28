'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'euclid',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({dotShape:'euclid'}).dotShape,'euclid');
assert.deepEqual(mask(flat(40,40,255),{}),new Uint8Array(1600));
assert(mask(flat(40,40,0),{}).every(a=>a===255));
for(const spacing of [2.5,4,7,12,16,24])for(const angle of spacing<12?[15,45,62]:[0,15,45,62]){
  const w=Math.round(spacing*26);
  for(const l of [24,80,128,176,232]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle}))-target)<.03,spacing+' '+angle+' '+l);
  }
}
console.log('PASS Euclidean dots keep paper, full ink, and coverage within 3% of tone; 0° is checked from 12 px');

// On a 0° 24 px grid: light tones print round dots, 50% prints a
// checkerboard of diamonds, and dark tones leave round paper holes.
const w=96,s=24,at=(m,x,y)=>m[y*w+x]>127;
const light=mask(flat(w,w,Math.round(255*.8)),{spacing:s,angle:0});
assert(at(light,12,12)&&!at(light,12,3)&&!at(light,3,12)&&!at(light,0,0));
const half=mask(flat(w,w,Math.round(255*.5)),{spacing:s,angle:0});
assert(at(half,12,3)&&at(half,3,12)&&at(half,12,20)&&!at(half,0,0)&&!at(half,1,4)&&!at(half,4,1));
const dark=mask(flat(w,w,Math.round(255*.2)),{spacing:s,angle:0});
assert(!at(dark,0,0)&&!at(dark,24,24)&&at(dark,12,0)&&at(dark,0,12)&&at(dark,12,12));
// The paper hole is round: points the same distance from the corner agree.
const hole=mask(flat(w,w,Math.round(255*.15)),{spacing:s,angle:0});
for(const [x,y] of [[3,0],[0,3],[2,2],[21,24],[24,21],[46,46]])assert(!at(hole,x,y),x+','+y);
console.log('PASS Euclidean dots grow round, meet as a checkerboard at 50% and close to round paper holes');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'euclid',spacing:5.5,angle:25},{dotShape:'euclid',spacing:14,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Euclidean crops match full renders with transparency and ink texture');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.dotShape.selectedIndex=5;u.dotShape.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'euclid'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Euclid');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{dotShape:'euclid'}).data]);
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  console.log('PASS the shape menu applies Euclidean to proofs, names and masks, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
