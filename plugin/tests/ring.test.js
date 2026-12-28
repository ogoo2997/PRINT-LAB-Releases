'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'ring',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({dotShape:'ring'}).dotShape,'ring');
assert.deepEqual(mask(flat(40,40,255),{}),new Uint8Array(1600));
assert(mask(flat(40,40,0),{}).every(a=>a===255));
for(const spacing of [2.5,4,7,12,16,24])for(const angle of spacing<12?[15,45,62]:[0,15,45,62]){
  const w=Math.round(spacing*26);
  for(const l of [24,80,128,176,232]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle}))-target)<.03,spacing+' '+angle+' '+l);
  }
}
console.log('PASS Ring dots keep paper, full ink, and coverage within 3% of tone; 0° is checked from 12 px');

// On a 0° 24 px grid a light ring is hollow: ink on the ring, paper at
// the centre and the cell corner. Darker tones close the centre first.
const w=96,s=24,at=(m,x,y)=>m[y*w+x]>127;
const light=mask(flat(w,w,Math.round(255*.88)),{spacing:s,angle:0});
assert(!at(light,12,12)&&at(light,12+5,12)&&at(light,12,12-5)&&!at(light,0,0)&&!at(light,12,1));
const mid=mask(flat(w,w,Math.round(255*.3)),{spacing:s,angle:0});
assert(at(mid,12,12)&&at(mid,12+8,12)&&!at(mid,0,0));
console.log('PASS ring dots print hollow rings in light tones and close the centre before the corners');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'ring',spacing:5.5,angle:25},{dotShape:'ring',spacing:14,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Ring crops match full renders with transparency and ink texture');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.dotShape.selectedIndex=6;u.dotShape.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'ring'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Ring');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{dotShape:'ring'}).data]);
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  console.log('PASS the shape menu applies Ring to proofs, names and masks, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
