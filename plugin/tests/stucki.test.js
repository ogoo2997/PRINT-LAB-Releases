'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
const mask=(src,p)=>e.renderMask(src,{screen:'dither',ditherPattern:'stucki',contrast:0,...p}).data;
assert.equal(e.settings({ditherPattern:'stucki'}).ditherPattern,'stucki');
// Stucki keeps every error, so flat fields average to their tone, and
// paper and solid stay clean.
for(const l of [20,70,128,190,240]){
  const t=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(128,128,l)))-t)<.01,String(l));
}
assert(mask(flat(64,64,255)).every(v=>v===0));assert(mask(flat(64,64,0)).every(v=>v===255));
// It differs from Floyd-Steinberg, and at 25% its dots spread more evenly:
// fewer horizontally touching ink pairs than Floyd-Steinberg.
const q=flat(160,160,Math.round(255*.75)),st=mask(q),fs=e.renderMask(q,{screen:'dither',ditherPattern:'floyd',contrast:0}).data;
assert.notDeepEqual(st,fs);
const pairs=m=>{let n=0;for(let y=0;y<160;y++)for(let x=0;x<159;x++)if(m[y*160+x]&&m[y*160+x+1])n++;return n;};
assert(pairs(st)<=pairs(fs),pairs(st)+' '+pairs(fs));
console.log('PASS Stucki holds flat tones within 1%, keeps paper and solid, and differs from Floyd-Steinberg');
const layer={mode:'layer',width:257,height:61};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:24,width:88,height:29};
for(const options of [{screen:'dither',ditherPattern:'stucki'},{screen:'dither',ditherPattern:'stucki',ditherCell:3,blackPoint:30},{screen:'thermal',ditherPattern:'stucki',fade:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify(options));
  }
}
// Plates fall back to blue noise like the other diffusion patterns.
const [A,B]=e.pairPreset('Classic');
assert.deepEqual(e.renderPair(flat(30,30,128),[{...A,screen:'dither',ditherPattern:'stucki'},B]).data,e.renderPair(flat(30,30,128),[{...A,screen:'dither',ditherPattern:'blue'},B]).data);
console.log('PASS Stucki crops match full renders with cells, levels and thermal wear, and plates fall back to blue noise');
(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  u.ditherPattern.selectedIndex=6;u.ditherPattern.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'dither',ditherPattern:'stucki'}).data]);
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,'PRINT LAB — Dither 1px Stucki');
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'dither',ditherPattern:'stucki'}).data]);
  u.reset.fire();assert.equal(u.ditherPattern.selectedIndex,0);
  console.log('PASS the Stucki pattern drives proofs, names and masks, and Reset returns to Bayer');
})().catch(e=>{console.error(e);process.exitCode=1;});
