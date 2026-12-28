'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,output,wait}=require('./fixtures/panel');
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const src={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),
  color:{left:0,top:0,width:w,height:h,data}};
function pick(u,id,n){u[id].selectedIndex=n;u[id].fire('change');}
function set(u,id,n){u[id].value=String(n);u[id].fire('change');}
async function ready(options={}){
  const f=fixture({selection:true,pixels:{w,h,n:3,data},...options});
  pick(f.els,'screenMode',7);await load(f);return f;
}
async function frames(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);await wait(10);
}
(async()=>{
  const f=await ready(),u=f.els;
  assert.match(u.previewLabel.textContent,/RGB/);
  assert.equal(u.processOutput.style.display,'flex');assert.equal(u.outputMode.style.display,'none');
  assert.equal(u.transferRow.style.display,'flex');assert.equal(u.mapControls.style.display,'none');
  assert.equal(u.angleN.value,'15');assert.equal(u.contrastN.value,'0');
  const inks=e.cmykDefaults();
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,inks).data]);
  set(u,'blackGenN',63);set(u,'densityN',82);inks[0].density=82;
  u.process1.fire();set(u,'ink','#FF48B0');inks[1].ink='#FF48B0';
  u.process2.fire();set(u,'angleN',9);inks[2].angle=9;
  u.process3.fire();set(u,'spacingN',3.4);inks[3].spacing=3.4;
  u.process0.fire();assert.equal(u.densityN.value,'82');
  await frames(f,2);
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,inks,63).data]);
  const write=u.apply.fire();assert(u.blackGen.disabled&&u.processOutput.disabled);
  u.process1.fire();await u.apply.fire();await write;
  assert.match(u.status.textContent,/已新增四色/);
  const layers=f.state.layers.slice(-6);
  assert.deepEqual(layers.map(l=>l.name),['Paper','C · Cyan','M · Magenta','Y · Yellow','K · Black','PRINT LAB — CMYK Custom']);
  assert.deepEqual(layers[0].color,[255,255,255]);assert(!layers[0].hasUserMask);
  for(const [i,plate] of e.processMasks(src,inks,63).entries()){
    const layer=layers[i+1];
    assert.equal(layer.mode._value,'multiply');
    assert.deepEqual(layer.color,[1,3,5].map(k=>parseInt(inks[i].ink.slice(k,k+2),16)));
    assert.deepEqual([...layer.mask],[...plate.result.data]);
  }
  assert.deepEqual(f.stats.commits,[true]);
  assert.deepEqual(f.state.selected,f.initial.selected);assert.deepEqual(f.state.selection,f.initial.selection);
  console.log('PASS four independently adjusted Multiply fills plus white paper are verified in one history state');

  pick(u,'processOutput',1);await u.apply.fire();
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  assert.equal(f.stats.reads,1);assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[f.aboveSource().layerID];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS Quick Apply matches pre-JPEG proof after one Read and generated RGB output is rejected as a source');

  const g=await ready(),v=g.els;
  set(v,'blackGen',42);set(v,'angleN',39);
  v.process2.fire();set(v,'ink','#FFE100');v.reset.fire();
  assert.equal(v.ink.value,'#FFED00');assert.equal(v.blackGenN.value,'42');
  v.process0.fire();assert.equal(v.angleN.value,'39');
  pick(v,'screenMode',5);output(v,2);set(v,'offsetX',4);
  pick(v,'screenMode',6);v.stop1.fire();set(v,'ink','#D3673A');
  pick(v,'screenMode',7);assert.equal(v.angleN.value,'39');assert.equal(v.blackGenN.value,'42');
  pick(v,'screenMode',5);assert.equal(v.offsetX.value,'4');assert.equal(v.outputMode.selectedIndex,2);
  pick(v,'screenMode',6);assert.equal(v.ink.value,'#D3673A');
  pick(v,'screenMode',7);v.reset.fire();set(v,'blackGenN',103);assert.equal(v.blackGenN.value,'100');
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  set(v,'zoomSlider',100);await frames(g,3);
  const expected=e.renderCmyk(src,e.cmykDefaults(),100,{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.before],[...expected.data],'the clear view, before the overview');assert.equal(g.stats.reads,1);
  console.log('PASS separate CMYK controls, plate-only reset and 400% detail survive Riso and gradient changes');

  for(const opts of [{fail:'write',at:4},{cancel:'write',at:3},{wrongOrder:true},{ignoreBlend:true},{corrupt:true}]){
    const h=await ready({nested:true,...opts}),z=h.els;
    await z.apply.fire();assert.match(z.status.textContent,/Error/);
    assert.deepEqual(h.state,h.initial);assert.deepEqual(h.stats.commits,[false]);
    assert.equal(h.stats.allocated,h.stats.disposed);
    for(const k of Object.keys(opts))h.options[k]=null;
    await z.apply.fire();assert.deepEqual(h.stats.commits,[false,true]);
    h.state.selected=[3];await z.apply.fire();assert.match(z.status.textContent,/08a/);
    assert.deepEqual(h.stats.commits,[false,true]);
  }
  console.log('PASS fourth-mask failure, cancellation, ignored blend, wrong order and readback errors restore the entire document');
})().catch(e=>{console.error(e);process.exitCode=1;});
