'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=60,H=40,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
// Two Color: Crosshatch plates equal the single Crosshatch masks, each at
// its own angle, layer count, cross angle and wave.
const plates=e.pairDefaults().map((p,i)=>({...p,screen:'hatch',spacing:5,hatchLayers:2+i,hatchAngle:[90,60][i],wave:20*i}));
const [A,B]=e.renderPairPlates(grey,plates,false).map(x=>x.result.data);
assert.deepEqual(A,e.renderMask(grey,plates[0]).data);
assert.deepEqual(B,e.renderMask(grey,plates[1]).data);
assert.notDeepEqual(A,B);
// CMYK: K of a grey layer equals the single Crosshatch mask, and crops
// agree with the full proof.
const inks=e.cmykDefaults().map((p,i)=>({...p,screen:'hatch',spacing:4,hatchLayers:i%2?2:3}));
const masks=e.processMasks(grey,inks,100);
assert.deepEqual(masks[3].result.data,e.renderMask(grey,inks[3]).data);
const proof=e.renderCmyk(grey,inks,100),crop=e.renderCmyk(grey,inks,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS Crosshatch plates match single Crosshatch masks in Two Color and CMYK, and CMYK crops match the full proof');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const ids=['shapeControls','angleRow','spacingRow','hatchControls','waveControls','dashControls','circleControls'];
const rows=u=>ids.map(id=>u[id].style.display==='none'?0:1).join('');
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  assert.equal(rows(u),'1110100');
  u.plateB.fire();select(u.plateScreen,6);
  assert.equal(rows(u),'0111100');
  u.hatchLayersN.value='2';u.hatchLayersN.fire('change');u.hatchAngleN.value='40';u.hatchAngleN.fire('change');
  u.plateA.fire();assert.equal(rows(u),'1110100');assert.equal(u.hatchAngleN.value,'90');
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,6);assert.equal(u.hatchLayersN.value,'2');assert.equal(u.hatchAngleN.value,'40');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();Object.assign(expected[1],{screen:'hatch',hatchLayers:2,hatchAngle:40});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask);
  assert.deepEqual([...layers.at(-1).mask],[...e.renderPairPlates(src,expected,false)[1].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(rows(u),'1110100');
  select(u.screenMode,7);u.process3.fire();select(u.plateScreen,6);
  assert.match(u.presetCustom.textContent,/✓/);assert.equal(rows(u),'0111100');
  u.process0.fire();assert.equal(rows(u),'1110100');
  select(u.screenMode,12);assert.equal(rows(u),'0111100');
  select(u.screenMode,0);assert.equal(rows(u),'1110100');
  console.log('PASS the Crosshatch plate screen swaps rows per plate in Two Color and CMYK, keeps layers and cross angle per plate and writes matching masks');
})().catch(e=>{console.error(e);process.exitCode=1;});
