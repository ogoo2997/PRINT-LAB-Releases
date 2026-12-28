'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const base={screen:'dither',ditherPattern:'blue',contrast:0};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
assert.deepEqual([e.DEFAULTS.ditherPattern,e.settings({ditherPattern:'blue'}).ditherPattern,e.settings({ditherPattern:'x'}).ditherPattern],['bayer','blue','bayer']);
assert.deepEqual(e.renderMask(flat(64,64,100),{screen:'dither',contrast:0}).data,e.renderMask(flat(64,64,100),{screen:'dither',contrast:0,ditherPattern:'bayer'}).data);
console.log('PASS the pattern defaults to Bayer and rejects unknown names');

// Each of the 4096 ranks appears once, so every tone is exact to 1/4096
// on one tile, and coverage only grows with darkness.
const tile=flat(64,64,0);
let last=null;
for(let l=255;l>=0;l--){
  tile.luma.fill(l);
  const m=mask(tile,{});
  const n=m.reduce((s,a)=>s+(a>0),0),t=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(n/4096-t)<=1/4096+1e-9,l+' '+n);
  if(last)for(let k=0;k<4096;k++)assert(m[k]>=last[k]);
  last=m;
}
assert(mask(flat(64,64,255),{}).every(a=>a===0));
assert(mask(flat(64,64,0),{}).every(a=>a===255));
console.log('PASS 256 tones are exact to one rank on a 64 px tile and grow monotonically');

// Blue noise: at 50% no two inked pixels form long runs, and the low
// frequency energy is far below Bayer-free white noise of the same mean.
const half=mask(flat(128,128,128),{});
let run=0,longest=0;
for(let y=0;y<128;y++){run=0;for(let x=0;x<128;x++){run=half[y*128+x]?run+1:0;longest=Math.max(longest,run);}}
assert(longest<=6,longest);
const blur=m=>{let v=0;for(let y=0;y<128;y+=8)for(let x=0;x<128;x+=8){let s=0;for(let j=0;j<8;j++)for(let i=0;i<8;i++)s+=m[(y+j)*128+x+i]>0;v+=(s-32)**2;}return v/256;};
const white=Uint8Array.from({length:128*128},(_,k)=>((k*2654435761)>>>0)%1000<500?255:0);
assert(blur(half)<blur(white)/4,blur(half)+' '+blur(white));
const two=mask(flat(128,128,128),{ditherCell:2});
for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=2)assert(two[y*128+x]===two[(y+1)*128+x+1]);
console.log('PASS 50% blue noise has short runs and low block variance, and cells enlarge it');

const layer={mode:'layer',width:211,height:93};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%211)*3+(i/211|0)*5)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%19===0?0:255-(i*31)%96);
for(const view of [{left:57,top:21,width:101,height:47},{left:180,top:70,width:31,height:23}]){
  for(const options of [{...base},{...base,ditherCell:3,mottle:30},{...base,screen:'thermal',fade:50,streaks:40}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
  }
}
console.log('PASS blue noise crops match full renders for dither and thermal paper with transparency');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  u.ditherPattern.selectedIndex=1;u.ditherPattern.fire('change');
  await load(f);
  const p={screen:'dither',ditherPattern:'blue'};
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Dither 1px Blue');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  u.screenMode.selectedIndex=9;u.screenMode.fire('change');
  assert.equal(u.ditherPattern.selectedIndex,1);
  output(u,0);await u.apply.fire();
  assert.match(f.aboveSource().name,/^PRINT LAB — Thermal 1px Blue F0/);
  u.reset.fire();assert.equal(u.ditherPattern.selectedIndex,0);
  console.log('PASS the panel pattern menu drives proofs, names and masks for dither and thermal, and Reset returns to Bayer');
})().catch(e=>{console.error(e);process.exitCode=1;});
