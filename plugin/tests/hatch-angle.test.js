'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.DEFAULTS.hatchAngle,90);
assert.deepEqual([5,'x',45.6,120].map(v=>e.settings({hatchAngle:v}).hatchAngle),[20,90,46,90]);
// Non-parallel stripe sets overlap by the product of their inks, so every
// cross angle keeps the crosshatch on tone.
for(const hatchAngle of [20,35,60,90])for(const spacing of [4,8])for(const hatchLayers of [2,3]){
  const w=Math.round(spacing*30);
  for(const l of [40,90,128,170,220]){
    const t=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(e.renderMask(flat(w,w,l),{screen:'hatch',contrast:0,spacing,angle:15,hatchAngle,hatchLayers}).data)-t)<.006,hatchAngle+' '+spacing+' '+l);
  }
}
const src=flat(80,80,60);
assert.deepEqual(e.renderMask(src,{screen:'hatch',hatchAngle:90}).data,e.renderMask(src,{screen:'hatch'}).data);
assert.notDeepEqual(e.renderMask(src,{screen:'hatch',hatchAngle:40}).data,e.renderMask(src,{screen:'hatch'}).data);
assert.deepEqual(e.renderMask(src,{screen:'line',hatchAngle:40}).data,e.renderMask(src,{screen:'line'}).data);
console.log('PASS cross angles from 20° to 90° keep two- and three-layer crosshatch within 0.6% of tone');

// The cross angle changes the pattern, and crops still match full renders.
const w=120,m=e.renderMask(flat(w,w,150),{screen:'hatch',contrast:0,spacing:12,angle:0,hatchAngle:60,hatchLayers:2}).data;
const control=e.renderMask(flat(w,w,150),{screen:'hatch',contrast:0,spacing:12,angle:0,hatchLayers:2}).data;
assert.notDeepEqual(m,control);
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{screen:'hatch',hatchAngle:30,spacing:5.5,angle:25},{screen:'hatch',hatchAngle:70,wave:30,spacing:7,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS the cross angle changes the pattern and crops consistently with waves and ink texture');

(async()=>{
  assert.match(html,/id="hatchLayers"[^]*id="hatchAngle" min="20" max="90"/);
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=12;u.screenMode.fire('change');
  u.hatchAngleN.value='60';u.hatchAngleN.fire('change');
  await load(f);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Crosshatch 5px 45° L3 X60');
  output(u,1);await u.apply.fire();
  const expected=e.renderMask({width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255)},{screen:'hatch',hatchAngle:60}).data;
  assert.deepEqual([...f.state.layers.at(-2).mask],[...expected]);
  u.reset.fire();assert.equal(u.hatchAngleN.value,'90');
  console.log('PASS the Cross Angle slider drives names and masks, and Reset returns to 90°');
})().catch(e=>{console.error(e);process.exitCode=1;});
