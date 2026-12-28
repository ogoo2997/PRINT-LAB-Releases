'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
const src={mode:'layer',width:20,height:16,alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
const defaults=e.pairDefaults();
function set(u,id,value){u[id].value=String(value);u[id].fire('change');}
function screen(u,i){u.screenMode.selectedIndex=i;u.screenMode.fire('change');}
async function setup(mode,opts={}){
  const f=fixture({selection:true,...opts}),u=f.els;
  screen(u,5);output(u,mode);
  await load(f);
  return f;
}
async function frames(f,n){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);
  await wait(10);
}
(async()=>{
  const f=await setup(2),u=f.els;
  assert.equal(u.pairControls.style.display,'flex');
  assert.match(u.apply.textContent,/新增兩版/);
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,defaults).data]);
  set(u,'angleN',33);set(u,'gammaN',76);set(u,'ink','#00838A');
  u.plateB.fire('keydown',{key:'Enter'});
  assert.equal(u.angleN.value,'75');
  set(u,'densityN',89);u.transferToggle.fire();set(u,'dropoutN',34);u.transferToggle.fire();
  u.plateA.fire();
  assert.equal(u.angleN.value,'33');assert.equal(u.dropoutN.value,'0');
  assert.equal(u.ink.value,'#00838A');
  const edited=[{...defaults[0],angle:33,gamma:76,ink:'#00838A'},{...defaults[1],density:89,dropout:34}];
  await frames(f,2);
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,edited).data]);
  const writing=u.apply.fire();
  u.plateB.fire();await u.apply.fire();await writing;
  assert.equal(u.plateA.attributes['aria-pressed'],'true');
  assert.match(u.status.textContent,/已新增雙色/);
  assert.deepEqual(f.stats.commits,[true]);
  const inks=f.state.layers.slice(-3,-1);
  const pixel=e.renderPairPlates(src,edited,true);
  for(let i=0;i<2;i++){
    assert.equal(inks[i].name,'Ink 0'+(i+1)+' — '+edited[i].ink);
    assert.equal(inks[i].mode._value,'multiply');
    assert.deepEqual([...inks[i].rgba],[...pixel[i].result.data]);
  }
  assert(!f.state.layers.some(l=>l.name==='Paper'));
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
  console.log('PASS A/B editing, per-plate color and wear, live proof and two transparent inks share a single history commit');

  u.reset.fire();assert.equal(u.ink.value,defaults[0].ink);
  u.plateB.fire();assert.equal(u.dropoutN.value,'34');
  assert.equal(u.densityN.value,'89');u.reset.fire();
  screen(u,0);assert.equal(u.ink.value,'#171717');
  set(u,'spacingN',3.2);set(u,'ink','#F15060');
  screen(u,5);assert.equal(u.spacingN.value,'5');
  screen(u,0);assert.equal(u.spacingN.value,'3.2');assert.equal(u.ink.value,'#F15060');
  screen(u,5);
  await u.applyPaper.fire();
  output(u,0);await u.apply.fire();
  assert.deepEqual([...f.stats.lastRGB],[...e.renderPair(src,defaults).data]);
  const quick=f.aboveSource().layerID;
  output(u,1);await u.apply.fire();
  const [paper,a,b,group]=f.state.layers.slice(-4);
  assert.equal(group.name,'PRINT LAB — Two Color Riso');
  assert.equal(paper.name,'Paper');
  for(const [i,plate] of [a,b].entries()){
    assert.equal(plate.mode._value,'multiply');
    assert.deepEqual([...plate.mask],[...e.renderMask(src,defaults[i]).data]);
  }
  output(u,3);await u.apply.fire();
  const j=f.state.layers.findIndex(l=>l.name==='PRINT LAB');
  assert.deepEqual(f.state.layers.slice(j-5,j).map(l=>l.name),
    ['Paper','Ink 01 — #00838A','Ink 02 — #254E89','Ink 03 — #F47014','Ink 04 — #254E89']);
  assert.deepEqual(f.state.layers[j-2].mask,a.mask);assert.deepEqual(f.state.layers[j-1].mask,b.mask);
  assert.deepEqual(f.stats.commits,[true,true,true,true,true]);
  assert.equal(f.stats.reads,1);assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick];await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  console.log('PASS Reset only changes the active plate, single mode is retained, and shared and editable outputs coexist');

  for(const [mode,action] of [[1,'write'],[2,'putRGBA'],[3,'write']]){
    for(const fault of ['fail','cancel']){
      const g=await setup(mode,{[fault]:action,at:2}),v=g.els;
      await v.apply.fire();
      assert.match(v.status.textContent,/Error/);
      assert.deepEqual(g.state,g.initial);
      assert.deepEqual(g.stats.commits,[false]);
      assert.equal(g.stats.calls.filter(k=>k===action).length,2);
      assert.equal(g.stats.allocated,g.stats.disposed);
      await v.apply.fire();
      assert.deepEqual(g.stats.commits,[false,true]);
      assert.deepEqual(g.state.selected,g.initial.selected);
      assert.deepEqual(g.state.selection,g.initial.selection);
    }
  }
  console.log('PASS failures and cancellation on the second write roll back both inks, paper, selection and history, then retry');

  const g=await setup(2,{background:true,nested:true}),v=g.els;
  v.plateB.fire();set(v,'densityN',0);await v.apply.fire();
  assert.match(v.status.textContent,/Ink B.*沒有可輸出/);assert.deepEqual(g.stats.commits,[]);
  v.reset.fire();await v.apply.fire();const snapshot=structuredClone(g.state);
  g.options.at=4;g.options.fail='putRGBA';await v.apply.fire();
  assert.deepEqual(structuredClone(g.state),snapshot);
  assert.deepEqual(g.stats.commits,[true,false]);
  g.state.selected=[g.state.layers.at(-2).layerID];await v.apply.fire();
  assert.match(v.status.textContent,/09a/);
  assert.deepEqual(g.stats.commits,[true,false]);
  console.log('PASS background, empty plate, existing pair rollback and stale source leave previous work intact');

  const h=await setup(2),z=h.els;
  z.previewBox.clientWidth=40;z.previewBox.clientHeight=32;
  set(z,'zoomSlider',100);await frames(h,2);
  assert.deepEqual([...h.stats.preview],[...e.renderPair(src,defaults,{left:5,top:4,width:10,height:8,displayW:40,displayH:32}).data]);
  z.plateB.fire();z.plateA.fire();await wait(200);
  assert.equal(h.stats.encodes,2);assert.equal(h.stats.reads,1);
  console.log('PASS 400% pair proof is registered to the document and switching plate controls does not request a JPEG');
})().catch(e=>{console.error(e);process.exitCode=1;});
