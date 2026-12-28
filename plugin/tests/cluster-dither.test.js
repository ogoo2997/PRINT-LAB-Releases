'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const base={screen:'dither',ditherPattern:'cluster',contrast:0};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
assert.equal(e.settings({ditherPattern:'cluster'}).ditherPattern,'cluster');
// Each 8x8 tile uses all 64 ranks once: tones are exact to 1/64 and grow.
const tile=flat(8,8,0);
let last=null;
for(let l=255;l>=0;l--){
  tile.luma.fill(l);
  const m=mask(tile,{});
  const n=m.reduce((s,a)=>s+(a>0),0),t=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(n/64-t)<=.5/64+1e-9,l+' '+n);
  if(last)for(let k=0;k<64;k++)assert(m[k]>=last[k]);
  last=m;
}
console.log('PASS 256 tones are exact to one rank on an 8 px tile and grow monotonically');

// Clustered: in light tones each 8 px tile holds two dots on a 45° lattice,
// and at 50% the ink is a checkerboard of 4 px squares.
const blobs=m=>{
  const w=32,seen=new Uint8Array(m.length);let count=0;
  for(let k=0;k<m.length;k++){
    if(!m[k]||seen[k])continue;count++;
    const stack=[k];seen[k]=1;
    while(stack.length){const q=stack.pop(),x=q%w,y=(q/w)|0;
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const xx=(nx+w)%w,yy=(ny+w)%w,n=yy*w+xx;if(m[n]&&!seen[n]){seen[n]=1;stack.push(n);}}}
  }
  return count;
};
for(const l of [240,200,170])assert.equal(blobs(mask(flat(32,32,l),{})),32,l);
const half=mask(flat(32,32,128),{});
assert.equal(half.reduce((s,a)=>s+(a>0),0),512);
for(let y=0;y<32;y++)for(let x=0;x<32;x++)assert.equal(half[y*32+x],half[((y+4)%32)*32+(x+4)%32]),assert.notEqual(half[y*32+x],half[y*32+(x+4)%32]);
const two=mask(flat(64,64,150),{ditherCell:2});
for(let y=0;y<64;y+=2)for(let x=0;x<64;x+=2)assert(two[y*64+x]===two[(y+1)*64+x+1]);
assert.notDeepEqual(mask(flat(32,32,150),{}),mask(flat(32,32,150),{ditherPattern:'bayer'}));
console.log('PASS cluster dither prints two dots per 8 px tile at 45°, a 50% checkerboard, and cells enlarge it');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  u.ditherPattern.selectedIndex=2;u.ditherPattern.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'dither',ditherPattern:'cluster'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Dither 1px Cluster');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'dither',ditherPattern:'cluster'}).data]);
  u.screenMode.selectedIndex=9;u.screenMode.fire('change');
  assert.equal(u.ditherPattern.selectedIndex,2);
  output(u,0);await u.apply.fire();
  assert.match(f.aboveSource().name,/^PRINT LAB — Thermal 1px Cluster /);
  u.reset.fire();assert.equal(u.ditherPattern.selectedIndex,0);
  console.log('PASS the Cluster pattern drives dither and thermal proofs, names and masks, and Reset returns to Bayer');
})().catch(e=>{console.error(e);process.exitCode=1;});
