'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=60,H=40,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
// Two identical stipple plates get different dots: plate B uses seed + 37.
const plates=e.pairDefaults().map(p=>({...p,screen:'stipple',spacing:4,stippleSeed:5,gamma:100,density:100}));
const [A,B]=e.renderPairPlates(grey,plates,false).map(x=>x.result.data);
assert.notDeepEqual(A,B);
assert.deepEqual(A,e.renderMask(grey,{...plates[0],stippleSeed:5}).data);
assert.deepEqual(B,e.renderMask(grey,{...plates[1],stippleSeed:42}).data);
const wrap=e.pairDefaults().map(p=>({...p,screen:'stipple',stippleSeed:990}));
assert.deepEqual(e.renderPairPlates(grey,wrap,false)[1].result.data,e.renderMask(grey,{...wrap[1],stippleSeed:28}).data);
// CMYK: K of a grey layer equals the single stipple mask with seed + 3 x 37.
const inks=e.cmykDefaults().map(p=>({...p,screen:'stipple',spacing:3}));
const masks=e.processMasks(grey,inks,100);
assert.deepEqual(masks[3].result.data,e.renderMask(grey,{...inks[3],stippleSeed:112}).data);
const proof=e.renderCmyk(grey,inks,100),crop=e.renderCmyk(grey,inks,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS stipple plates shift their seed per plate, wrap at 999, match single stipple masks and crop consistently');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const rows=u=>['shapeControls','gridControls','angleRow','stippleControls','grainControls'].map(id=>u[id].style.display);
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  u.plateB.fire();select(u.plateScreen,3);
  assert.deepEqual(rows(u),['none','flex','none','flex','none']);
  u.stippleSeedN.value='8';u.stippleSeedN.fire('change');
  u.plateA.fire();
  assert.deepEqual(rows(u),['flex','flex','flex','none','none']);
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,3);assert.equal(u.stippleSeedN.value,'8');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();Object.assign(expected[1],{screen:'stipple',stippleSeed:8});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask);
  assert.deepEqual([...layers.at(-1).mask],[...e.renderPairPlates(src,expected,false)[1].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.stippleControls.style.display,'none');assert.equal(u.angleRow.style.display,'flex');
  select(u.screenMode,7);u.process1.fire();select(u.plateScreen,3);
  assert.equal(u.stippleControls.style.display,'flex');assert.match(u.presetCustom.textContent,/✓/);
  u.process0.fire();assert.equal(u.stippleControls.style.display,'none');assert.equal(u.angleRow.style.display,'flex');
  select(u.screenMode,15);assert.equal(u.stippleControls.style.display,'flex');assert.equal(u.angleRow.style.display,'none');
  select(u.screenMode,2);assert.equal(u.stippleControls.style.display,'none');assert.equal(u.angleRow.style.display,'flex');
  console.log('PASS the Stipple plate screen swaps the rows for the edited plate in Two Color and CMYK and writes a stipple mask');
})().catch(e=>{console.error(e);process.exitCode=1;});
