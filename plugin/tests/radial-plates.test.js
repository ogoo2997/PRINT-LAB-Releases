'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=60,H=40,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
// A single Concentric screen ignores the angle; a Concentric plate turns
// its angle into a ring shift of angle / 180 spacings.
assert.deepEqual(e.renderMask(grey,{screen:'circle',angle:0}).data,e.renderMask(grey,{screen:'circle',angle:120}).data);
const flat={mode:'layer',width:80,height:80,luma:new Uint8Array(6400).fill(170),alpha:new Uint8Array(6400).fill(255)};
// Plate A of a pair, with its angle replaced: the rendered Concentric plate.
const ring=angle=>e.renderPairPlates(flat,e.pairDefaults().map(p=>({...p,screen:'circle',spacing:8,contrast:0,gamma:100,density:100,angle})),false)[0].result.data;
const plain=e.renderMask(flat,{screen:'circle',spacing:8,contrast:0}).data;
assert.deepEqual(ring(0),plain);
assert.deepEqual(ring(180),plain);
assert.notDeepEqual(ring(90),plain);
assert.deepEqual(ring(90),e.renderMask(flat,{screen:'circle',spacing:8,contrast:0,ringPhase:.5}).data);
// Along the row through the centre, angle 90 moves every ring by half a spacing.
const row=m=>[...m.subarray(40*80+40,40*80+80)].map(v=>v>127?1:0);
const a=row(ring(0)),b=row(ring(90));
let best=0,shift=-1;
for(let s=0;s<8;s++){let same=0;for(let i=0;i<30;i++)same+=a[i+s]===b[i];if(same>best){best=same;shift=s;}}
assert.equal(shift,4);assert(best>=28,best);
// Sunburst plates keep using the angle to turn their rays.
assert.deepEqual(e.renderPairPlates(flat,e.pairDefaults().map(p=>({...p,screen:'ray',angle:33})),false)[1].result.data,
  e.renderMask(flat,{...e.pairDefaults()[1],screen:'ray',angle:33}).data);
console.log('PASS Concentric plates shift their rings by angle / 180 spacings, and single Concentric screens still ignore the angle');

// Two Color: a Concentric and a Sunburst plate match the single masks with
// the plate settings, and CMYK crops agree with the full proof.
const plates=e.pairDefaults().map((p,i)=>({...p,screen:['circle','ray'][i],spacing:4,rays:60,arms:i,wave:30}));
const [A,B]=e.renderPairPlates(grey,plates,false).map(x=>x.result.data);
assert.deepEqual(A,e.renderMask(grey,{...plates[0],ringPhase:15/180}).data);
assert.deepEqual(B,e.renderMask(grey,plates[1]).data);
const inks=e.cmykDefaults().map((p,i)=>({...p,screen:i%2?'ray':'circle',spacing:3,rays:90,centerX:30+10*i}));
const masks=e.processMasks(grey,inks,100);
assert.deepEqual(masks[3].result.data,e.renderMask(grey,{...inks[3]}).data);
const proof=e.renderCmyk(grey,inks,100),crop=e.renderCmyk(grey,inks,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS Concentric and Sunburst plates match single masks in Two Color and CMYK, and CMYK crops match the full proof');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const ids=['shapeControls','angleRow','spacingRow','circleControls','armsRow','rayControls','waveControls','dashControls','stippleControls'];
const rows=u=>ids.map(id=>u[id].style.display==='none'?0:1).join('');
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);
  assert.equal(rows(u),'111000100');
  u.plateB.fire();select(u.plateScreen,4);
  assert.equal(rows(u),'011110100');
  u.armsN.value='2';u.armsN.fire('change');u.centerXN.value='30';u.centerXN.fire('change');
  u.plateA.fire();select(u.plateScreen,5);
  assert.equal(rows(u),'010101100');
  u.raysN.value='48';u.raysN.fire('change');
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,4);assert.equal(u.armsN.value,'2');assert.equal(u.centerXN.value,'30');
  u.plateA.fire();assert.equal(u.raysN.value,'48');assert.equal(u.centerXN.value,'50');
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const expected=e.pairDefaults();
  Object.assign(expected[0],{screen:'ray',rays:48});Object.assign(expected[1],{screen:'circle',arms:2,centerX:30});
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask),want=e.renderPairPlates(src,expected,false);
  assert.deepEqual([...layers.at(-2).mask],[...want[0].result.data]);
  assert.deepEqual([...layers.at(-1).mask],[...want[1].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(rows(u),'111000100');
  select(u.screenMode,7);u.process2.fire();select(u.plateScreen,4);
  assert.match(u.presetCustom.textContent,/✓/);assert.equal(rows(u),'011110100');
  u.process0.fire();assert.equal(rows(u),'111000100');
  select(u.screenMode,13);assert.equal(rows(u),'001110100');
  select(u.screenMode,14);assert.equal(rows(u),'010101100');
  select(u.screenMode,0);assert.equal(rows(u),'111000100');
  console.log('PASS the Concentric and Sunburst plate screens swap rows per plate in Two Color and CMYK, keep their settings and write matching masks');
})().catch(e=>{console.error(e);process.exitCode=1;});
