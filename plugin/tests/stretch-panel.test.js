'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const width=20,height=16,n=width*height;
const rgb=Uint8Array.from({length:n*3},(_,i)=>i*43%256);
const luma=Uint8Array.from({length:n},(_,i)=>Math.round(.2126*rgb[3*i]+.7152*rgb[3*i+1]+.0722*rgb[3*i+2]));
const src={mode:'layer',width,height,luma,alpha:new Uint8Array(n).fill(255),
  color:{left:0,top:0,width,height,data:rgb}};
const select=(el,index)=>{el.selectedIndex=index;el.fire('change');};
const set=(el,v)=>{el.value=String(v);el.fire('change');};
const make=()=>fixture({selection:true,pixels:{w:width,h:height,n:3,data:rgb}});
async function encodes(f,count){
  for(let i=0;i<300&&f.stats.encodes<count;i++)await wait(5);
  assert.equal(f.stats.encodes,count);
}
(async()=>{
  const f=make(),u=f.els;
  select(u.screenMode,7);
  assert.equal(u.stretchRow.style.display,'flex');assert.equal(u.stretch.value,'0');
  u.presetNewsprint.fire();u.process3.fire();
  set(u.stretch,35);assert.equal(u.stretch.value,'20');
  assert.equal(u.presetCustom.attributes['aria-pressed'],'true');
  u.stretch.fire('keydown',{key:'ArrowDown',shiftKey:true,preventDefault(){}});assert.equal(u.stretch.value,'15');
  set(u.stretch,'abc');assert.equal(u.stretch.value,'15');
  const manual=e.cmykPreset('Newsprint');manual.inks[3].stretch=15;
  await load(f);await encodes(f,1);
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,manual.inks,manual.black).data]);
  u.reset.fire();assert.equal(u.stretch.value,'0');
  assert.equal(u.presetNewsprint.attributes['aria-pressed'],'true');
  set(u.stretch,-8);u.process1.fire();assert.equal(u.stretch.value,'0');
  u.process3.fire();assert.equal(u.stretch.value,'-8');
  u.zeroOffset.fire();assert.deepEqual([u.stretch.value,u.offsetX.value,u.offsetY.value],['0','0','0']);
  console.log('PASS CMYK plates keep their own clamped stretch, mark Custom and reset with the plate');

  const g=make(),v=g.els;
  select(v.screenMode,5);v.plateB.fire();set(v.stretch,12);set(v.offsetX,2);
  await load(g);await encodes(g,1);
  const plates=e.pairDefaults();Object.assign(plates[1],{stretch:12,offsetX:2});
  const proofPair=e.renderPair(src,plates).data;assert(g.stats.preview.every((v,i)=>v===proofPair[i]),'pair proof');
  select(v.outputMode,2);await v.apply.fire();
  const group=g.state.layers.findIndex(l=>l.name==='PRINT LAB');
  const pixels=e.renderPairPlates(src,plates,true);
  assert.deepEqual([...g.state.layers[group-1].rgba],[...pixels[1].result.data]);
  select(v.screenMode,0);assert.equal(v.stretchRow.style.display,'none');
  select(v.screenMode,5);assert.equal(v.stretch.value,'12');
  assert.equal(g.stats.reads,1);assert.equal(g.stats.allocated,g.stats.disposed);
  console.log('PASS two-color B stretch drives the proof and the transparent plate, and hides for single screens');
})().catch(e=>{console.error(e);process.exitCode=1;});
