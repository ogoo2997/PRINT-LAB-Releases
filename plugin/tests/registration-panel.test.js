'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,output,wait}=require('./fixtures/panel');
const src={mode:'layer',width:20,height:16,alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
function set(u,id,n){u[id].value=String(n);u[id].fire('change');}
function screen(u,i){u.screenMode.selectedIndex=i;u.screenMode.fire('change');}
async function frames(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);await wait(10);
}
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  screen(u,5);output(u,2);
  assert.equal(u.registration.style.display,'flex');
  set(u,'offsetX',2.7);set(u,'offsetY',-1);
  assert.equal(u.offsetX.value,'3');
  u.plateB.fire();assert.equal(u.offsetX.value,'0');
  set(u,'offsetX',-88);assert.equal(u.offsetX.value,'-64');
  set(u,'offsetX','-');assert.equal(u.offsetX.value,'-64');
  u.zeroOffset.fire();
  u.offsetX.fire('keydown',{key:'ArrowDown',preventDefault(){}});
  u.offsetY.fire('keydown',{key:'ArrowUp',shiftKey:true,preventDefault(){}});
  assert.equal(u.offsetX.value,'-1');assert.equal(u.offsetY.value,'10');
  set(u,'offsetY',2);
  screen(u,0);assert.equal(u.registration.style.display,'none');
  screen(u,5);assert.equal(u.offsetX.value,'-1');
  await load(f);
  const [a,b]=e.pairDefaults(),pair=[{...a,offsetX:3,offsetY:-1},{...b,offsetX:-1,offsetY:2}];
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,pair).data]);
  console.log('PASS offset fields, arrow steps, bounds and separate A/B settings survive a switch to single mode');

  const write=u.apply.fire();
  assert(u.offsetX.disabled&&u.offsetY.disabled&&u.zeroOffset.disabled);
  u.zeroOffset.fire();await write;
  assert.equal(u.offsetX.value,'-1');
  const inks=f.state.layers.slice(-3,-1);
  for(const [i,{result}] of e.renderPairPlates(src,pair,true).entries()){
    assert.equal(inks[i].bounds.left._value,result.left);assert.equal(inks[i].bounds.top._value,result.top);
    assert.deepEqual([...inks[i].rgba],[...result.data]);
  }
  const masks=e.renderPairPlates(src,pair,false);
  for(const i of [3,1]){
    output(u,i);await u.apply.fire();
    for(let k=0;k<2;k++)assert.deepEqual([...f.state.layers.at(k-3).mask],[...masks[k].result.data]);
  }
  output(u,0);await u.apply.fire();
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  assert.deepEqual(f.stats.commits,[true,true,true,true]);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS all four outputs use the preview offsets, with one history state and one original selection');

  u.previewBox.clientWidth=40;u.previewBox.clientHeight=32;
  set(u,'zoomSlider',100);await frames(f,2);
  const view={left:5,top:4,width:10,height:8,displayW:40,displayH:32};
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,pair,view).data]);
  set(u,'angleN',32);u.zeroOffset.fire();
  assert.equal(u.angleN.value,'32');
  u.plateA.fire();assert.equal(u.offsetX.value,'3');
  u.reset.fire();assert.equal(u.offsetX.value,'0');assert.equal(u.offsetY.value,'0');
  u.plateB.fire();assert.equal(u.angleN.value,'32');
  assert.equal(f.stats.reads,1);
  console.log('PASS 400% preview follows the shifted source window and zeroing one offset preserves angle and the other plate');

  const g=fixture(),v=g.els;screen(v,5);output(v,2);await load(g);
  v.plateB.fire();set(v,'offsetX',22);await v.apply.fire();
  assert.match(v.status.textContent,/Ink B.*超出畫布/);
  output(v,3);await v.apply.fire();
  assert.match(v.status.textContent,/Ink B.*歸零/);
  assert.deepEqual(g.state,g.initial);assert.deepEqual(g.stats.commits,[]);
  v.zeroOffset.fire();await v.apply.fire();
  assert.deepEqual(g.stats.commits,[true]);assert.equal(g.stats.reads,1);
  console.log('PASS completely off-canvas output fails before both layer writes and zero recovers without Read');
})().catch(e=>{console.error(e);process.exitCode=1;});
