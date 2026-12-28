'use strict';
// v0.6.104 Group Source: a group, several selected layers, or a single layer
// with a mask or layer effects is read from a temporary merged copy made in a
// rolled-back history. The document, its layers and history stay unchanged.
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop');
const {render,renderMask,DEFAULTS}=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const pixels={w:2,h:2,n:4,bounds:{left:3,top:2,right:5,bottom:4},
  data:new Uint8Array([0,0,0,192, 255,255,255,255, 128,128,128,128, 55,44,33,0])};
function setup(options={}){f=photoshop({width:8,height:7,pixels,...options});}
const capture=()=>host.capture();
const quick=src=>host.apply(src,render(src),'Quick');
const editable=src=>host.applyEditable(src,renderMask(src),DEFAULTS,'Editable');
function clean(){assert.equal(f.stats.allocated,f.stats.disposed);assert.equal(f.stats.active,0);}
(async()=>{
  // GS1: a group reads from a merged copy that is rolled back.
  for(const [label,selected,extra,anchor,list] of [
    ['group',[3],null,3,[3]],
    ['group and its layer',[2,3],null,3,[2,3]],
    ['masked layer',[2],{hasUserMask:true},2,[2]],
    ['layer with effects',[2],{layerEffects:{dropShadow:{}}},2,[2]],
    ['text with a shadow',[2],{layerKind:3,layerEffects:{dropShadow:{}}},2,[2]],
    ['masked fill',[2],{layerKind:11,hasUserMask:true},2,[2]],
  ]){
    setup({selected});
    if(extra)Object.assign(f.state.layers[1],extra);
    const before=structuredClone(f.state);
    const src=await capture();
    assert.equal(src.composite,true,label);
    assert.equal(src.layerID,anchor,label);assert.deepEqual(src.layerIDs,list,label);
    assert.equal(f.stats.reads,1);
    assert(!before.layers.some(l=>l.layerID===f.stats.lastRead.layerID),label+': read the copy');
    assert(f.stats.calls.includes('merge'));
    // Merge Layers takes no single layer: it goes into a group of its own first.
    assert.equal(f.stats.calls.includes('wrap'),!!extra,label);
    assert.deepEqual(f.stats.commits,[false],label+': copy rolled back');
    assert.deepEqual(f.state.layers,before.layers,label);
    assert.deepEqual([...f.state.selected].sort(),[...selected].sort(),label);
    assert.equal(f.state.history,before.history);
    assert.equal(src.alpha[2*8+3],192);
    clean();
  }
  console.log('PASS groups, several layers, masked or styled layers and text with effects read from a rolled-back merged copy');

  // GS2: Quick and Editable outputs from a group source write once and leave
  // the group selected; Quick lands directly above the group.
  for(const write of [quick,editable]){
    setup({selected:[3],nested:true});
    const src=await capture();
    await write(src);
    assert(f.stats.calls.includes(write===quick?'putPixels':'write'));
    assert.deepEqual(f.stats.commits,[false,true]);
    assert.deepEqual(f.state.selected,[3]);
    // The original group keeps its contents.
    const start=f.state.layers.findIndex(l=>l.layerID===3);
    assert.equal(f.state.layers[start-1].layerID,2);
    clean();
  }
  {
    // With another layer above the group, Quick still lands between them.
    setup({selected:[3],nested:true});
    f.state.layers.push({layerID:9,name:'above',layerKind:1,layerSection:'layerSectionContent'});
    const src=await capture();
    await quick(src);
    const at=f.state.layers.findIndex(l=>l.layerID===3);
    assert.equal(f.state.layers[at+2].layerID,9);
    assert.equal(f.state.layers[at+1].layerKind,1);
    assert(f.state.layers[at+1].layerID>=100);
    assert.equal(f.state.layers[at-1].layerID,2);
    assert.deepEqual(f.state.selected,[3]);
    clean();
  }
  console.log('PASS Quick and Editable outputs from a group write once, sit above the group and reselect it');

  // GS3: several layers stay selected after output.
  setup({selected:[2,3],nested:true});
  let src=await capture();
  await quick(src);
  assert.deepEqual([...f.state.selected].sort(),[2,3]);
  clean();
  console.log('PASS several selected layers are selected again after output');

  // GS4: a refused merge or a cancel leaves the document untouched.
  for(const opts of [{fail:'merge'},{cancel:'merge'},{fail:'read'},{fail:'wrap',selected:[2]},{cancel:'wrap',selected:[2]},{fail:'merge',selected:[2]}]){
    setup({selected:[3],...opts});
    if(opts.selected)f.state.layers[1].layerEffects={dropShadow:{}};
    const before=structuredClone(f.state);
    await assert.rejects(capture(),opts.fail==='merge'||opts.fail==='wrap'?/無法合併/:/取消|mock/);
    assert.deepEqual(f.state.layers,before.layers);
    assert.deepEqual(f.stats.commits,[false]);
    assert.equal(f.stats.writes,0);
    clean();
  }
  console.log('PASS a refused merge, a cancel or a failed read roll back the copy and write nothing');

  // GS5: a changed selection after Read blocks every output.
  for(const change of [s=>{s.selected=[2];},s=>{s.selected=[2,3];}]){
    setup({selected:[3]});
    src=await capture();
    change(f.state);
    await assert.rejects(quick(src),/已變更/);
    assert.equal(f.stats.writes,0);
    clean();
  }
  console.log('PASS selecting other layers after Read blocks the output before writing');

  // GS7: PRINT LAB's own groups and plates are outputs, not sources.
  for(const name of ['PRINT LAB','PRINT LAB — Classic 5px 45°','PRINT LAB — Two Color Riso']){
    setup({selected:[3]});
    f.state.layers[2].name=name;
    await assert.rejects(capture(),/PRINT LAB 輸出的圖層/);
    assert.equal(f.stats.reads,0);
    clean();
  }
  setup({selected:[2,3]});
  f.state.layers[1].name='Ink 01 — #FF48B0';
  await assert.rejects(capture(),/PRINT LAB 輸出的圖層/);
  clean();
  console.log('PASS PRINT LAB groups and plates are refused as sources, alone or in a multi-selection');
  // GS6: without history IDs, Apply re-reads the merged copy and compares it.
  setup({selected:[3],noHistory:true});
  src=await capture();
  await quick(src);
  assert.equal(f.stats.reads,2);
  assert.deepEqual(f.stats.commits,[false,false,true]);
  assert.equal(f.stats.writes,1);
  clean();
  setup({selected:[3],noHistory:true});
  src=await capture();
  f.options.pixels={...pixels,data:pixels.data.map((v,i)=>i===1?v+1:v)};
  await assert.rejects(quick(src),/已變更/);
  assert.equal(f.stats.writes,0);
  clean();
  console.log('PASS without history IDs Apply re-reads the merged copy and stops if it changed');
})().catch(e=>{console.error(e);process.exitCode=1;});
