'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=64,H=48,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(160),alpha:new Uint8Array(n).fill(255)};
const pair=(pattern,cell=1)=>e.pairDefaults().map(p=>({...p,screen:'dither',ditherPattern:pattern,ditherCell:cell,gamma:100,density:100,contrast:0}));
for(const pattern of ['bayer','cluster','blue']){
  const plates=pair(pattern,2),[A,B]=e.renderPairPlates(grey,plates,false).map(x=>x.result.data);
  // Plate A has no shift and equals the single Bitmap Dither mask.
  assert.deepEqual(A,e.renderMask(grey,plates[0]).data,pattern);
  assert.deepEqual(B,e.renderMask(grey,{...plates[1],ditherShift:1}).data,pattern);
  // On a flat tone both plates print the same coverage, within 1% where the
  // 64-cell blue tile is cut, on different pixels.
  const [a,b]=e.renderPairPlates(flat,pair(pattern),false).map(x=>x.result.data);
  const count=m=>m.reduce((s,v)=>s+(v>127),0);
  assert(Math.abs(count(a)-count(b))<=n/100,pattern);
  let both=0;for(let i=0;i<n;i++)both+=a[i]>127&&b[i]>127;
  assert(both<count(a),pattern+' '+both);
}
// Error diffusion needs the whole plane, so plates fall back to blue noise.
for(const pattern of ['atkinson','floyd']){
  assert.deepEqual(e.renderPairPlates(grey,pair(pattern),false).map(x=>x.result.data),e.renderPairPlates(grey,pair('blue'),false).map(x=>x.result.data));
}
// A single Bitmap Dither screen is unchanged.
assert.deepEqual(e.renderMask(grey,{screen:'dither',ditherShift:0}).data,e.renderMask(grey,{screen:'dither'}).data);
// CMYK: K equals the single mask shifted three plates; crops match the proof.
const inks=e.cmykDefaults().map(p=>({...p,screen:'dither',ditherPattern:'cluster',ditherCell:2}));
const masks=e.processMasks(grey,inks,100);
assert.deepEqual(masks[3].result.data,e.renderMask(grey,{...inks[3],ditherShift:3}).data);
const proof=e.renderCmyk(grey,inks,100),crop=e.renderCmyk(grey,inks,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS dither plates shift the Bayer, cluster and blue-noise tiles per plate, use blue noise for error diffusion and match single masks and crops');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const ids=['shapeControls','gridControls','ditherControls','grainControls'];
const rows=u=>ids.map(id=>u[id].style.display==='none'?0:1).join('');
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  assert.equal(rows(u),'1100');
  u.plateB.fire();select(u.plateScreen,7);
  assert.equal(rows(u),'0010');
  select(u.ditherPattern,2);u.ditherCellN.value='3';u.ditherCellN.fire('change');
  u.plateA.fire();assert.equal(rows(u),'1100');
  u.plateB.fire();assert.equal(u.ditherPattern.selectedIndex,2);assert.equal(u.ditherCellN.value,'3');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();Object.assign(expected[1],{screen:'dither',ditherPattern:'cluster',ditherCell:3});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask);
  assert.deepEqual([...layers.at(-1).mask],[...e.renderPairPlates(src,expected,false)[1].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(rows(u),'1100');
  select(u.screenMode,7);u.process1.fire();select(u.plateScreen,7);
  assert.match(u.presetCustom.textContent,/✓/);assert.equal(rows(u),'0010');
  u.plateCopy.fire('click');u.process2.fire();assert.equal(u.plateScreen.selectedIndex,7);assert.equal(rows(u),'0010');
  u.process0.fire();assert.equal(u.plateScreen.selectedIndex,7);
  select(u.screenMode,8);assert.equal(rows(u),'0010');
  select(u.screenMode,0);assert.equal(rows(u),'1100');
  console.log('PASS the Dither plate screen swaps rows per plate in Two Color and CMYK, keeps pattern and cell per plate, copies to all plates and writes matching masks');
})().catch(e=>{console.error(e);process.exitCode=1;});
