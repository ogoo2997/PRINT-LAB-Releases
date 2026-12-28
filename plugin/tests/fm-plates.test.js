'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=60,H=40,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
// Two identical grain plates get different patterns: plate B uses seed + 37.
const plates=e.pairDefaults().map(p=>({...p,screen:'grain',grainSize:2,seed:5,angle:15,gamma:100,density:100}));
const [A,B]=e.renderPairPlates(grey,plates,false).map(x=>x.result.data);
assert.notDeepEqual(A,B);
assert.deepEqual(A,e.renderMask(grey,{...plates[0],seed:5}).data);
assert.deepEqual(B,e.renderMask(grey,{...plates[1],seed:42}).data);
const wrap=e.pairDefaults().map(p=>({...p,screen:'grain',seed:980}));
assert.deepEqual(e.renderPairPlates(grey,wrap,false)[1].result.data,e.renderMask(grey,{...wrap[1],seed:18}).data);
// CMYK: K of a grey layer equals the single grain mask with seed + 3 x 37.
const inks=e.cmykDefaults().map(p=>({...p,screen:'grain',grainSize:1.5}));
const masks=e.processMasks(grey,inks,100);
assert.deepEqual(masks[3].result.data,e.renderMask(grey,{...inks[3],seed:112}).data);
const proof=e.renderCmyk(grey,inks,100),crop=e.renderCmyk(grey,inks,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS FM grain plates shift their seed per plate, wrap at 999, match single grain masks and crop consistently');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  u.plateB.fire();select(u.plateScreen,2);
  assert.deepEqual(['shapeControls','gridControls','grainControls'].map(id=>u[id].style.display),['none','none','flex']);
  u.grainSizeN.value='3';u.grainSizeN.fire('change');
  u.plateA.fire();
  assert.deepEqual(['shapeControls','gridControls','grainControls'].map(id=>u[id].style.display),['flex','flex','none']);
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,2);assert.equal(u.grainSizeN.value,'3');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();Object.assign(expected[1],{screen:'grain',grainSize:3});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const masks=f.state.layers.filter(l=>l.mask);
  assert.deepEqual([...masks.at(-1).mask],[...e.renderPairPlates(src,expected,false)[1].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.grainControls.style.display,'none');
  select(u.screenMode,7);u.process2.fire();select(u.plateScreen,2);
  assert.equal(u.grainControls.style.display,'flex');assert.match(u.presetCustom.textContent,/✓/);
  u.process0.fire();assert.equal(u.grainControls.style.display,'none');assert.equal(u.gridControls.style.display,'flex');
  select(u.screenMode,3);assert.equal(u.grainControls.style.display,'flex');assert.equal(u.gridControls.style.display,'none');
  console.log('PASS the Grain plate screen swaps the rows for the edited plate in Two Color and CMYK and writes an FM mask');
})().catch(e=>{console.error(e);process.exitCode=1;});
