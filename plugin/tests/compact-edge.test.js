'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
function select(el,n){el.selectedIndex=n;el.fire('change');}
function set(el,n){el.value=String(n);el.fire('change');}
async function proof(f){
  for(let i=0;i<300&&f.els.previewState.textContent;i++)await wait(5);
  assert.equal(f.els.previewState.textContent,'');
  return [...f.stats.preview];
}
(async()=>{
  const slots=new Map([['printlab.look.v1',JSON.stringify({screen:'line',spacing:8,angle:15})]]);
  const localStorage={getItem:key=>slots.get(key),setItem:(key,value)=>slots.set(key,value)};
  const f=fixture({localStorage,selection:true}),u=f.els;
  await load(f);
  select(u.screenMode,2);u.screenToggle.fire();set(u.lineEdgeN,65);
  u.lookToggle.fire();u.lookRecall.fire();
  assert.equal(u.lineEdgeN.value,'0');assert.equal(u.spacingN.value,'8');
  u.lookUndo.fire();assert.equal(u.lineEdgeN.value,'65');
  u.lookRedo.fire();assert.equal(u.lineEdgeN.value,'0');
  u.screenToggle.fire();set(u.lineEdgeN,73);u.screenToggle.fire();
  const saved=await proof(f);
  u.lookToggle.fire();u.lookSlot1.fire();u.lookSave.fire();u.lookToggle.fire();
  u.styleLockScreen.fire();u.lookRandom.fire();
  assert.equal(u.screenMode.selectedIndex,2);assert.equal(u.savedDetail.style.display,'flex');
  assert.notEqual(u.lineEdgeN.value,'73');
  u.lookUndo.fire();assert.deepEqual(await proof(f),saved);
  u.lookRedo.fire();u.lookToggle.fire();u.lookRecall.fire();u.lookToggle.fire();
  assert.equal(u.lineEdgeN.value,'73');assert.deepEqual(await proof(f),saved);
  await u.apply.fire();
  assert.match(f.aboveSource().name,/Line 8px 15° Edge73$/);
  assert.deepEqual([...f.stats.lastRGB],saved);
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true]);
  console.log('PASS older slots default to centered lines and compact Keep, Undo, Redo and Recall preserve the source-relative Quick proof');

  for(const [screen,arms] of [[13,4],[14,0]]){
    select(u.screenMode,screen);u.screenToggle.fire();
    if(arms)set(u.armsN,arms);
    set(u.lineEdgeN,90);u.screenToggle.fire();
    const before=await proof(f);
    await u.apply.fire();
    assert.match(f.aboveSource().name,arms?/Spiral .* A4 Edge90$/:/Sunburst .* Edge90$/);
    assert.deepEqual([...f.stats.lastRGB],before);
    u.reset.fire();assert.equal(u.lineEdgeN.value,'0');
  }
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true,true,true]);
  assert.deepEqual(f.state.selected,[2]);assert.deepEqual(f.state.selection,f.initial.selection);
  console.log('PASS collapsed spiral and sunburst preserve their edge, layer name and Quick RGB then reset to centered');

  for(const [mode,kind,screen,plates] of [[5,4,'circle',['plateA','plateB']],[7,5,'ray',['process0','process1','process2','process3']]]){
    const g=fixture({width:80,height:64,selection:true}),v=g.els;
    select(v.screenMode,mode);v.screenToggle.fire();v[plates[0]].fire();
    select(v.plateScreen,kind);set(v.lineEdgeN,84);
    v[plates[1]].fire();assert.equal(v.lineEdgeN.value,'0');
    v[plates[0]].fire();assert.equal(v.lineEdgeN.value,'84');
    v.plateCopy.fire();
    for(const id of plates){v[id].fire();assert.equal(v.lineEdgeN.value,'84');assert.equal(v.edgeControls.style.display,'flex');}
    if(mode===5)select(v.outputMode,1);
    v.screenToggle.fire();await load(g);await v.apply.fire();
    const src={mode:'layer',width:80,height:64,luma:new Uint8Array(5120).fill(128),alpha:new Uint8Array(5120).fill(255)};
    const {inks,black}=e.cmykPreset('Classic');
    const configs=mode===5?e.pairDefaults():inks;
    for(const plate of configs)Object.assign(plate,{screen,lineEdge:84});
    const expected=mode===5?e.renderPairPlates(src,configs,false):e.processMasks(src,configs,black);
    const masks=g.state.layers.filter(l=>l.mask);
    assert.equal(masks.length,plates.length);
    expected.forEach(({result},i)=>assert.deepEqual([...masks[i].mask],[...result.data]));
    assert.deepEqual(g.stats.commits,[true]);assert.equal(g.stats.allocated,g.stats.disposed);
  }
  console.log('PASS two-color and CMYK edge stays per plate until explicitly copied, with matching editable masks after collapse');
})().catch(e=>{console.error(e);process.exitCode=1;});
