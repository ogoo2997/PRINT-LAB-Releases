'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const p={screen:'stipple',spacing:4,stippleSeed:9,contrast:-10,density:90,gamma:120,ink:'#6B2D5C'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function screen(u,index){u.screenMode.selectedIndex=index;u.screenMode.fire('change');}
function setup(opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,15);
  for(const k of ['spacing','stippleSeed','contrast','density','gamma'])set(u,k+'N',p[k]);
  set(u,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Sunburst \/ 放射線[^<]*<[^]*Stipple \/ 點描/);
  const f=setup(),u=f.els;
  for(const id of ['angleRow','shapeControls','jitterControls','grainControls','circleControls','waveControls','dashControls'])assert.equal(u[id].style.display,'none',id);
  for(const id of ['stippleControls','gridControls','spacingRow','toneControls','negativeRow'])assert.equal(u[id].style.display,'flex',id);
  await load(f);
  assert.match(u.previewLabel.textContent,/點描/);
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  await u.apply.fire();
  const quick=f.aboveSource();
  assert.equal(quick.name,'PRINT LAB — Stipple 4px S9');
  assert.deepEqual(f.stats.lastRGB,f.stats.preview);
  output(u,1);await u.apply.fire();
  assert.equal(f.state.layers.at(-1).name,quick.name);
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  output(u,2);await u.apply.fire();
  const layer=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer().rgba],[...e.renderPixelInk(src,p).data]);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick.layerID];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS Stipple controls hide the angle and shapes, and proof, quick, editable and pixel outputs agree');

  const g=setup(),v=g.els;
  set(v,'stippleSeedN',2000);assert.equal(v.stippleSeedN.value,'999');
  screen(v,2);assert.equal(v.angleRow.style.display,'flex');assert.equal(v.stippleControls.style.display,'none');
  screen(v,15);v.reset.fire();
  assert.equal(v.stippleSeedN.value,'1');assert.equal(v.spacingN.value,'5');assert.equal(v.contrastN.value,'20');
  v.previewBox.clientWidth=40;v.previewBox.clientHeight=32;
  await load(g);
  set(v,'spacingN',3);set(v,'zoomSlider',100);
  for(let i=0;i<300&&g.stats.encodes<3;i++)await wait(5);
  assert.equal(v.zoomLabel.textContent,'400%');
  const detail=e.renderPreview(src,{screen:'stipple',spacing:3},{left:5,top:4,width:10,height:8,displayW:40,displayH:32});
  assert.deepEqual([...g.stats.before],[...detail.data],'the clear view, before the overview');
  assert.equal(g.stats.reads,1);
  console.log('PASS clamped seed, Reset, preserved line angle and 400% detail without rereading');
})().catch(e=>{console.error(e);process.exitCode=1;});
