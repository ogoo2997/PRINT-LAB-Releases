'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,output,wait}=require('./fixtures/panel');
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const color={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),
  color:{left:0,top:0,width:w,height:h,data}};
const gray={mode:'layer',width:20,height:16,alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
function pick(u,id,n){u[id].selectedIndex=n;u[id].fire('change');}
async function frames(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);await wait(10);
}
(async()=>{
  // Engine: plate shapes reach every separation and are not reset by pairSettings.
  const inks=e.cmykDefaults();inks[3].dotShape='square';inks[1].dotShape='ellipse';
  const masks=e.processMasks(color,inks),round=e.processMasks(color,e.cmykDefaults());
  assert.deepEqual(masks[0].result.data,round[0].result.data);
  assert.notDeepEqual(masks[3].result.data,round[3].result.data);
  assert.notDeepEqual(masks[1].result.data,round[1].result.data);
  const plates=e.pairDefaults();plates[1].dotShape='diamond';
  const big={mode:'layer',width:80,height:60,alpha:new Uint8Array(4800).fill(255),luma:new Uint8Array(4800).fill(110)};
  assert.notDeepEqual(e.renderPair(big,plates).data,e.renderPair(big,e.pairDefaults()).data);
  console.log('PASS engine keeps per-plate dot shapes for CMYK separations and two-color plates');

  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  pick(u,'screenMode',7);await load(f);
  assert.equal(u.shapeControls.style.display,'flex');
  u.process3.fire();pick(u,'dotShape',1);
  await frames(f,2);
  const expected=e.cmykDefaults();expected[3].dotShape='square';
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(color,expected).data]);
  assert.match(u.presetCustom.textContent,/✓ 自訂/);
  u.process0.fire();assert.equal(u.dotShape.selectedIndex,0);
  u.process3.fire();assert.equal(u.dotShape.selectedIndex,1);
  await u.apply.fire();
  const layers=f.state.layers.slice(-6);
  for(const [i,plate] of e.processMasks(color,expected).entries())assert.deepEqual([...layers[i+1].mask],[...plate.result.data]);
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  console.log('PASS CMYK edits one plate shape, marks the preset Custom, writes matching masks and resets per plate');

  const g=fixture({selection:true}),v=g.els;
  pick(v,'screenMode',5);output(v,2);await load(g);
  assert.equal(v.shapeControls.style.display,'flex');
  v.plateB.fire();pick(v,'dotShape',2);
  v.plateA.fire();assert.equal(v.dotShape.selectedIndex,0);
  v.plateB.fire();assert.equal(v.dotShape.selectedIndex,2);
  await frames(g,2);
  const pair=e.pairDefaults();pair[1].dotShape='diamond';
  assert.deepEqual([...g.stats.preview],[...e.renderPair(gray,pair).data]);
  pick(v,'screenMode',6);assert.equal(v.shapeControls.style.display,'none');
  pick(v,'screenMode',0);assert.equal(v.dotShape.selectedIndex,0);
  assert.equal(g.stats.reads,1);
  console.log('PASS two-color plates keep separate shapes, gradient hides the menu and Classic Dot keeps its own');
})().catch(e=>{console.error(e);process.exitCode=1;});
