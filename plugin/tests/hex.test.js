'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'hex',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({dotShape:'hex'}).dotShape,'hex');
assert.deepEqual(mask(flat(40,40,255),{}),new Uint8Array(1600));
assert(mask(flat(40,40,0),{}).every(a=>a===255));
for(const spacing of [2.5,4,7,12,16,24])for(const angle of spacing<12?[15,45,62]:[0,15,45,62]){
  const w=Math.round(spacing*26);
  for(const l of [24,80,128,176,232]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle}))-target)<.03,spacing+' '+angle+' '+l);
  }
}
console.log('PASS Hexagon dots keep paper, full ink, and coverage within 3% of tone; 0° is checked from 12 px');

// On a 0° 40 px grid a mid-light hexagon has a flat top edge and pointed
// sides: at the same offset from the centre the top is ink, the corner
// direction reaches farther than the flat edge.
const w=160,s=40,c=20,at=(m,x,y)=>m[y*w+x]>127;
const hex=mask(flat(w,w,Math.round(255*.7)),{spacing:s,angle:0});
const row=y=>{let n=0;for(let x=0;x<s;x++)n+=at(hex,x,y);return n;},col=x=>{let n=0;for(let y=0;y<s;y++)n+=at(hex,x,y);return n;};
assert(row(c)>=col(c)+2&&row(c)<=col(c)*1.2,row(c)+' '+col(c));
// Flat top and bottom: the height holds across the middle of the dot,
// then shrinks towards the pointed sides.
assert.equal(col(c-4),col(c));assert.equal(col(c+4),col(c));
assert(col(c-8)<col(c)&&col(c+8)<col(c));
// At 72% the points have met and the flat edges are still apart.
const dark=mask(flat(w,w,Math.round(255*.28)),{spacing:s,angle:0});
assert(at(dark,0,c)&&!at(dark,c,0)&&!at(dark,0,0));
console.log('PASS hexagon dots have flat tops and pointed sides, and the points join into chains before the flat edges');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'hex',spacing:5.5,angle:25},{dotShape:'hex',spacing:14,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Hexagon crops match full renders with transparency and ink texture');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.dotShape.selectedIndex=7;u.dotShape.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'hex'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Hex');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{dotShape:'hex'}).data]);
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  console.log('PASS the shape menu applies Hexagon to proofs, names and masks, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
