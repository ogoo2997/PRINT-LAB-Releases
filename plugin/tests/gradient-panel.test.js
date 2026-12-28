'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
const src={mode:'layer',width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255)};
function pick(u,id,n){u[id].selectedIndex=n;u[id].fire('change');}
function set(u,id,n){u[id].value=String(n);u[id].fire('change');}
async function ready(options={}){
  const f=fixture({selection:true,...options});pick(f.els,'screenMode',6);await load(f);return f;
}
async function frames(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);await wait(10);
}
(async()=>{
  const f=await ready(),u=f.els;
  assert.match(u.apply.textContent,/三色群組/);
  assert.equal(u.outputMode.style.display,'none');
  assert.equal(u.mapOutput.style.display,'flex');
  assert.equal(u.mapControls.style.display,'flex');
  assert.equal(u.transferRow.style.display,'none');assert.equal(u.dotControls.style.display,'none');
  assert.equal(u.ink.value,'#20394A');
  u.stop1.fire();u.inkSwatch.fire();u.inkPreset10.fire();u.inkDone.fire();
  u.stop2.fire();set(u,'ink','#FAEED2');
  u.stop0.fire();assert.equal(u.ink.value,'#20394A');
  set(u,'mapmidpointN',60);set(u,'mapgrain',40);set(u,'mapseedN',32);pick(u,'mapLevels',1);
  const p={colors:['#20394A','#F47014','#FAEED2'],midpoint:60,grain:40,seed:32,levels:5};
  await frames(f,2);
  assert.deepEqual([...f.stats.preview],[...e.renderGradient(src,p).data]);
  const write=u.apply.fire();
  assert(u.mapseed.disabled&&u.mapOutput.disabled&&u.mapLevels.disabled);
  u.stop1.fire();await u.apply.fire();await write;
  assert.match(u.status.textContent,/已新增三色/);
  assert.equal(u.ink.value,p.colors[0]);
  assert.deepEqual(f.stats.commits,[true]);
  const layers=f.state.layers.slice(-4);
  assert.deepEqual(layers.map(l=>l.name),['Shadows · 暗部','Midtones · 中間調','Highlights · 亮部','PRINT LAB — Gradient Map']);
  for(const [i,{ink,result}] of e.gradientMasks(src,p).entries()){
    assert.deepEqual(layers[i].color,[1,3,5].map(start=>parseInt(ink.slice(start,start+2),16)));
    assert.equal(layers[i].mode._value,'normal');
    assert.deepEqual([...layers[i].mask],[...result.data]);
  }
  assert.deepEqual(f.state.selected,f.initial.selected);assert.deepEqual(f.state.selection,f.initial.selection);
  console.log('PASS three editable Normal fills use the selected swatches and masks with one history step and no paper');

  pick(u,'mapOutput',1);await u.apply.fire();
  assert.deepEqual(f.stats.preview,f.stats.lastRGB);
  const quick=f.aboveSource().layerID;
  assert.equal(f.stats.reads,1);assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS the white Quick Apply output matches pre-JPEG RGB and cannot be reused as gradient input');

  const g=fixture(),v=g.els;
  output(v,2);set(v,'ink','#254E89');set(v,'contrastN',35);
  pick(v,'screenMode',5);v.plateB.fire();set(v,'offsetX',3);
  v.transferToggle.fire();set(v,'dropoutN',19);
  pick(v,'screenMode',6);v.stop1.fire();set(v,'ink','#00838A');
  set(v,'mapmidpointN',124);assert.equal(v.mapmidpointN.value,'95');
  pick(v,'mapLevels',3);set(v,'mapgrainN',67);
  pick(v,'screenMode',5);assert.equal(v.offsetX.value,'3');assert.equal(v.dropoutN.value,'19');
  assert.equal(v.outputMode.selectedIndex,2);assert.equal(v.paperSection.style.display,'flex');
  assert.equal(v.mapOutput.style.display,'none');assert.equal(v.mapControls.style.display,'none');
  assert.equal(v.outputMode.style.display,'flex');
  pick(v,'screenMode',0);assert.equal(v.ink.value,'#254E89');assert.equal(v.contrastN.value,'35');
  v.paperSwatch.fire();pick(v,'screenMode',6);
  assert.equal(v.paperSection.style.display,'flex');assert.equal(v.paperPalette.style.display,'none');assert.equal(v.ink.value,'#00838A');
  assert.equal(v.mapLevels.selectedIndex,3);assert.equal(v.mapgrainN.value,'67');
  v.reset.fire();assert.equal(v.mapLevels.selectedIndex,0);assert.equal(v.mapgrainN.value,'0');
  assert.equal(v.ink.value,'#20394A');
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  set(v,'mapgrainN',28);await load(g);
  set(v,'zoomSlider',100);await frames(g,2);
  const expected=e.renderGradient(src,{grain:28},{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.preview],[...expected.data]);
  console.log('PASS mode transitions keep separate plate settings and 400% detail, and Reset only resets the gradient');

  for(const opts of [{fail:'write',at:3},{cancel:'write',at:2},{wrongOrder:true},{corrupt:true}]){
    const h=await ready({nested:true,...opts}),z=h.els;
    await z.apply.fire();assert.match(z.status.textContent,/Error/);
    assert.deepEqual(h.state,h.initial);
    assert.deepEqual(h.stats.commits,[false]);assert.equal(h.stats.allocated,h.stats.disposed);
    for(const k of Object.keys(opts))h.options[k]=null;
    await z.apply.fire();assert.deepEqual(h.stats.commits,[false,true]);
    h.state.selected=[3];await z.apply.fire();assert.match(z.status.textContent,/08a/);
    assert.deepEqual(h.stats.commits,[false,true]);
  }
  console.log('PASS last-mask failures, cancel, bad grouping and corrupt readback roll back fully, retry and reject a changed layer');
})().catch(e=>{console.error(e);process.exitCode=1;});
