'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.deepEqual(['atkinson','floyd','nope'].map(v=>e.settings({ditherPattern:v}).ditherPattern),['atkinson','floyd','bayer']);
// Floyd-Steinberg keeps every error, so a flat field averages to its tone;
// Atkinson drops a quarter, which pushes light and dark tones apart.
for(const l of [30,90,128,170,230]){
  const t=e.tone(l/255,e.settings({contrast:0}));
  const fs=mean(e.renderMask(flat(128,128,l),{screen:'dither',ditherPattern:'floyd',contrast:0}).data);
  assert(Math.abs(fs-t)<.01,l+' '+fs+' '+t);
  const at=mean(e.renderMask(flat(128,128,l),{screen:'dither',ditherPattern:'atkinson',contrast:0}).data);
  assert(Math.abs(at-t)<.15,l+' '+at);
}
assert(e.renderMask(flat(64,64,255),{screen:'dither',ditherPattern:'floyd'}).data.every(v=>v===0));
assert(e.renderMask(flat(64,64,0),{screen:'dither',ditherPattern:'atkinson'}).data.every(v=>v===255));
const light=mean(e.renderMask(flat(128,128,242),{screen:'dither',ditherPattern:'atkinson',contrast:0}).data);
assert(light<e.tone(242/255,e.settings({contrast:0})),'Atkinson keeps highlights clean');
console.log('PASS Floyd-Steinberg holds flat tones within 1%, Atkinson stays within 15% of tone and clears highlights, and both keep paper and solid');

// Error runs across the document: a crop equals the same window of the
// full render, also for cells, transparency, thermal wear and ink texture.
const layer={mode:'layer',width:257,height:61};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:24,width:88,height:29};
for(const options of [{screen:'dither',ditherPattern:'floyd'},{screen:'dither',ditherPattern:'atkinson',ditherCell:3},
  {screen:'thermal',ditherPattern:'floyd',fade:40,streaks:20},{screen:'dither',ditherPattern:'atkinson',mottle:40,bleed:20}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify(options));
  }
}
const ramp={width:64,height:40,luma:Uint8Array.from({length:2560},(_,i)=>(i%64)*4)};
const two=e.renderMask(ramp,{screen:'dither',ditherPattern:'floyd',ditherCell:2}).data;
for(let y=0;y<40;y+=2)for(let x=0;x<64;x+=2)assert(two[y*64+x]===two[(y+1)*64+x+1]);
const a=e.renderMask(ramp,{screen:'dither',ditherPattern:'floyd'}).data,b=e.renderMask(ramp,{screen:'dither',ditherPattern:'floyd',contrast:40}).data;
assert.notDeepEqual(a,b);assert.deepEqual(e.renderMask(ramp,{screen:'dither',ditherPattern:'floyd'}).data,a);
assert.deepEqual(e.renderMask(ramp,{screen:'dither',ditherPattern:'atkinson',invert:true}).data,e.renderMask({...ramp,luma:ramp.luma.map(v=>255-v)},{screen:'dither',ditherPattern:'atkinson'}).data);
console.log('PASS diffused crops match full renders with cells, alpha, thermal wear and ink texture; cached bits follow tone changes');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  u.ditherPattern.selectedIndex=3;u.ditherPattern.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'dither',ditherPattern:'atkinson'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Dither 1px Atkinson');
  u.ditherPattern.selectedIndex=4;u.ditherPattern.fire('change');
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,'PRINT LAB — Dither 1px Floyd');
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'dither',ditherPattern:'floyd'}).data]);
  u.reset.fire();assert.equal(u.ditherPattern.selectedIndex,0);
  console.log('PASS the Atkinson and Floyd-Steinberg patterns drive proofs, names and masks, and Reset returns to Bayer');
})().catch(e=>{console.error(e);process.exitCode=1;});
