'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop');
const {render,renderMask,DEFAULTS}=require('../engine/halftone');
const load=Module._load;
let f;
Module._load=function(name,...args){
  if(name==='photoshop')return f.ps;
  return load.call(this,name,...args);
};
function setup(options={}){
  f=photoshop({selected:options.background?[4]:[2],pixels:{
    w:2,h:1,n:4,bounds:{left:3,top:2,right:5,bottom:3},
    data:Uint8Array.from([0,0,0,128,0,0,0,255])
  },...options});
}
const capture=()=>host.capture(undefined,'layer',true);
const stages=[];
async function prepare(ink='#254e89'){
  const src=await capture(),colors={ink,paper:'#ABCAFE'},mask=renderMask(src,{spacing:2.5});
  stages.length=0;
  return ()=>host.applyMaskedInk(src,mask,colors,s=>stages.push(s.slice(0,3)));
}
async function add(ink){await (await prepare(ink))();}
// Simulate an existing Alpha 5 PSD, including its original white paper.
function legacyPaper(){
  const paper={layerID:60,name:'Paper',layerKind:11,layerSection:'layerSectionContent',
    mode:{_value:'normal'},visible:true,hasUserMask:false,color:[255,255,255]};
  f.state.layers.splice(-2,0,paper);
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.equal(f.stats.writes,0);
}
function intact(before,commits){
  assert.deepEqual(f.state,before);
  assert.deepEqual(f.stats.commits,commits);
  clean();
}
function pixel(id,name){
  return {layerID:id,name,layerKind:1,layerSection:'layerSectionContent'};
}
(async()=>{
  for(const options of [{background:true,noDefaultMask:true},{selection:true,nested:true,rename:true}]){
    setup(options);
    await add();
    const [end,ink,group]=f.state.layers.slice(-3);
    assert.deepEqual(f.state.layers.slice(0,-3),f.initial.layers);
    assert.equal(end.layerSection._value,'layerSectionEnd');
    assert.equal(group.name,'PRINT LAB');
    assert(!f.state.layers.some(l=>l.name==='Paper'));
    assert.equal(ink.name,'Ink 01 — #254E89');
    assert.deepEqual(ink.color,[37,78,137]);
    assert.equal(ink.mode._value,'multiply');
    assert.deepEqual([...ink.mask.entries()].filter(([,a])=>a),[[43,128],[44,255]]);
    assert.deepEqual(f.state.selected,f.initial.selected);
    assert.deepEqual(f.state.selection,f.initial.selection);
    assert.deepEqual(f.stats.commits,[true]);
    assert(stages.every(s=>s.startsWith('09')));
    clean();
  }
  console.log('PASS first masked plate creates a checked Multiply fill without paper and restores the source');

  setup({selection:true});
  await add();
  legacyPaper();
  const [paper,ink,group]=f.state.layers.slice(-3);
  Object.assign(paper,{color:[210,190,170],visible:false});
  Object.assign(ink,{opacity:83,color:[4,22,5],visible:false});
  ink.mask[99]=11;
  group.layerSectionExpanded=false;
  const title={...pixel(14,'Title'),layerKind:3};
  f.state.layers.push(title);
  f.state.layers.unshift(pixel(12,'Second source'));
  f.state.selected=[12];
  f.options.pixels.bounds={left:6,top:1,right:8,bottom:2};
  const before=structuredClone(f.state);
  await add('#f47014');
  const second=f.state.layers.at(-3);
  assert.equal(second.name,'Ink 02 — #F47014');
  assert.deepEqual(second.color,[244,112,20]);
  assert.equal(second.mode._value,'multiply');
  assert.deepEqual([...second.mask.entries()].filter(([,a])=>a),[[26,128],[27,255]]);
  assert.deepEqual(f.state.layers.filter(l=>l!==second),before.layers);
  assert.deepEqual(f.state.selected,[12]);
  assert.deepEqual(f.state.selection,before.selection);
  assert.deepEqual(f.stats.commits,[true,true]);
  assert.equal(f.stats.lastRead.layerID,12);
  assert.equal(f.stats.reads,2);
  assert.equal(f.stats.checks,2);
  clean();
  console.log('PASS second source adds only one mask inside the group below text and preserves edited, hidden plates and paper');

  // Simulate reopening a PSD with new IDs, a reordered stack and a number gap.
  const reopened=structuredClone(f.state.layers);
  setup();
  f.state.layers=reopened;
  for(const l of f.state.layers)l.layerID+=300;
  f.state.selected=[302];
  const layers=f.state.layers;
  layers.at(-3).name='Ink 08 — #F47014';
  layers.splice(-4,2,layers.at(-3),layers.at(-4));
  for(let i=0;i<36;i++)layers.push(pixel(500+i,'Other '+i));
  await add();
  await add();
  assert.equal(layers.filter(l=>l.name==='Paper').length,1);
  assert.equal(layers.filter(l=>l.name==='PRINT LAB').length,1);
  assert.deepEqual(layers.filter(l=>/^Ink /.test(l.name)).map(l=>l.name.slice(4,6)),['08','01','09','10']);
  assert.deepEqual(f.stats.commits,[true,true]);
  clean();
  console.log('PASS fresh document IDs, reordered plates, a number gap and a group beyond 32 layers use max number plus one');

  setup({selection:true});
  const original=await capture(),originalState=original.state;
  const first=await host.applyMaskedInk(original,renderMask(original),{ink:'#254E89'});
  assert.equal(original.state,originalState);
  assert.notEqual(first.state,originalState);
  assert.equal(first.state,f.state.history);
  assert.equal(first.alpha,original.alpha);
  assert.equal(first.luma,original.luma);
  await assert.rejects(host.applyMaskedInk(original,renderMask(original),{ink:'#171717'}),e=>e.staleSource);
  const next=await host.applyMaskedInk(first,renderMask(first,{screen:'solid'}),{ink:'#F47014'});
  assert.notEqual(next.state,first.state);
  assert.equal(next.state,f.state.history);
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true]);
  assert.deepEqual(f.state.selected,[2]);
  assert.deepEqual(f.state.selection,f.initial.selection);
  clean();
  console.log('PASS committed ink returns a new history token sharing only the original source planes; the old token stays stale');

  for(const options of [{noHistory:true},{staticHistory:true}]){
    setup(options);
    const current=await capture();
    const keep=await host.applyMaskedInk(current,renderMask(current),{ink:'#254E89'});
    assert.equal(keep.state,null);
    f.options.pixels.data[3]=64;
    const before=structuredClone(f.state);
    await assert.rejects(host.applyMaskedInk(keep,renderMask(keep),{ink:'#F47014'}),e=>e.staleSource);
    intact(before,[true]);
    assert.equal(f.stats.reads,options.noHistory?3:2);
  }
  console.log('PASS missing or unchanged post-commit history requires an alpha and luma check before another plate');

  // Photoshop can place a previous cutout inside PRINT LAB, below Paper.
  // Input for the next plate may be a different layer outside that group.
  setup({selection:true});
  await add('#254E89');
  legacyPaper();
  await add('#E9863F');
  const cutout=pixel(70,'test-layer'),third=pixel(71,'圖層 70 拷貝');
  f.state.layers.splice(-4,0,cutout);
  f.state.layers.unshift(third);
  f.state.selected=[third.layerID];
  f.state.layers.at(-2).mask[5]=42;
  const withCutout=structuredClone(f.state);
  const plateSource=await capture();
  await host.applyMaskedInk(plateSource,renderMask(plateSource,{screen:'solid'}),{ink:'#666666'});
  const grey=f.state.layers.at(-2);
  assert.equal(grey.name,'Ink 03 — #666666');
  assert.deepEqual(grey.mask,plateSource.alpha);
  assert.deepEqual(f.state.layers.filter(l=>l!==grey),withCutout.layers);
  assert.deepEqual(f.state.selected,withCutout.selected);
  assert.deepEqual(f.state.selection,withCutout.selection);
  assert.deepEqual(f.stats.commits,[true,true,true]);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
  clean();
  console.log('PASS 09b regression: add third solid plate with a previous pixel source below Paper and a new external source');

  f.state.layers.splice(f.state.layers.indexOf(cutout),0,{...pixel(72,'Other source'),visible:false});
  f.state.selected=[cutout.layerID];
  const inside=structuredClone(f.state);
  f.options.corrupt=true;
  await assert.rejects(add(),/讀回不符/);
  intact(inside,[true,true,true,false]);
  f.options.corrupt=false;
  await add();
  assert.deepEqual(f.state.layers.filter(l=>l.name!=='Ink 04 — #254E89'),inside.layers);
  assert.deepEqual(f.state.selected,[70]);
  clean();
  const beforeReorder=structuredClone(f.state),nextSource=await capture();
  await assert.rejects(host.applyMaskedInk(nextSource,renderMask(nextSource),{ink:'#254E89'},stage=>{
    if(stage.startsWith('09f')){
      const layers=f.state.layers,i=layers.findIndex(l=>l.layerID===72);
      [layers[i],layers[i+1]]=[layers[i+1],layers[i]];
    }
  }),/圖層順序/);
  intact(beforeReorder,[true,true,true,false,true,false]);
  console.log('PASS multiple sources below Paper keep order, visibility and selection on failure and retry');

  for(const [change,reason] of [
    [a=>a.push(pixel(80,'PRINT LAB')),/同名圖層/],
    [a=>a.push({...a.at(-4),layerID:79},{...a.at(-1),layerID:80}),/多個同名群組/],
    [a=>a.splice(-2,0,pixel(80,'Photo')),/Photo/],
    [a=>a.splice(-3,0,{...a.at(-3),layerID:80}),/多個 Paper/],
    [a=>a.splice(-3,0,{...pixel(80,'Title'),layerKind:3}),/Title/],
    [a=>a.splice(-3,0,{...pixel(80,'Clipped'),group:true}),/Clipped/],
    [a=>a.splice(-3,0,pixel(80,'Ink 09 — #123456')),/Ink 09/],
    [a=>a.splice(-3,0,pixel(a.at(-2).layerID,'Bad ID')),/ID/],
    [a=>a.at(-2).mode='normal',/Multiply/],
    [a=>a.at(-2).hasUserMask=false,/遮色片/],
    [a=>a.splice(-3,2),/沒有可辨識/]
  ]){
    setup();await add();legacyPaper();
    change(f.state.layers);
    const apply=await prepare(),snapshot=structuredClone(f.state);
    await assert.rejects(apply,reason);
    intact(snapshot,[true]);
  }
  console.log('PASS 09b identifies same-name, layer, mask, mode and ID conflicts without modifying user content');

  for(const change of [
    a=>a.push(pixel(80,'PRINT LAB')),
    a=>a.push({...a.at(-1),layerID:80}),
    a=>a.push({...a.at(-1),name:'Outer',layerID:80}),
    a=>a.at(-1).visible=false,
    a=>a.at(-1).layerLocking={protectAll:true},
    a=>a.at(-1).hasUserMask=true,
    a=>a.at(-2).name='User ink',
    a=>a.at(-2).layerKind=1,
    a=>a.at(-2).hasUserMask=false,
    a=>a.at(-2).mode='normal',
    // Since v0.6.31 a masked Paper is a torn sheet, not a conflict.
    a=>a.at(-3).mode='multiply',
    a=>a.splice(-2,0,{...a.at(-2),layerID:80}),
    a=>a.splice(-2,0,pixel(80,'Extra')),
    a=>a.splice(-3,2)
  ]){
    setup();await add();legacyPaper();
    change(f.state.layers);
    const apply=await prepare(),snapshot=structuredClone(f.state);
    await assert.rejects(apply,/群組|純色填滿/);
    intact(snapshot,[true]);
  }
  console.log('PASS ambiguous, nested, locked, hidden or malformed stacks fail before writing to the document');

  for(const options of [{fail:'multiply'},{ignoreBlend:true},{unlinked:true},{fail:'restore'},{cancel:'group'}]){
    setup({selection:true,...options});
    await assert.rejects(add(),/mock|群組|取消|遮色片/);
    intact(f.initial,[false]);
  }
  console.log('PASS initial blend, mask, selection and grouping failures roll back the fill and group');

  for(const options of [{misplace:true},{ignoreBlend:true},{unlinked:true},{corrupt:true},
    {wrongID:'Ink 02 — #254E89'},{badType:'Ink 02 — #254E89'},
    ...['append','multiply','write','verify','restore'].flatMap(key=>[{fail:key},{cancel:key}])]){
    setup({selection:true});await add();
    Object.assign(f.options,options);
    const snapshot=structuredClone(f.state);
    await assert.rejects(add(),/mock|群組|取消|遮色片|圖層/);
    intact(snapshot,[true,false]);
  }
  console.log('PASS append rollback keeps the previous plate, paper, marquee and target at 16 failure or cancellation points');

  for(const [noHistory,change] of [
    [false,()=>f.state.history++],
    [false,()=>f.state.id++],
    [false,()=>{f.state.layers.push(pixel(88,'Other'));f.state.selected=[88];}],
    [true,()=>f.options.pixels.data[3]=44],
    [true,()=>f.state.layers[1].name='PRINT LAB — Classic 2.5px 45°']
  ]){
    setup({noHistory});
    const apply=await prepare();
    change();
    const before=structuredClone(f.state);
    await assert.rejects(apply,e=>e.staleSource===true);
    intact(before,[]);
  }
  console.log('PASS stale history, document, target, alpha and generated layer name invalidate the source without a write');

  setup();
  await assert.rejects(host.capture(undefined,'composite',true),/像素圖層/);
  assert.equal(f.stats.reads,0);
  const composite={width:20,height:16,mode:'composite',luma:new Uint8Array(320)};
  await assert.rejects(host.applyMaskedInk(composite,renderMask(composite),DEFAULTS),/像素圖層/);
  intact(f.initial,[]);
  const source=await capture();
  await host.apply(source,render(source),'PRINT LAB — Classic 2.5px 45°');
  assert.deepEqual(f.state.selected,[source.layerID]);
  f.state.selected=[f.aboveSource().layerID];
  const reads=f.stats.reads;
  await assert.rejects(capture(),/原始像素圖層/);
  assert.equal(f.stats.reads,reads);
  const quick=await host.capture(undefined,'layer');
  await assert.rejects(host.applyMaskedInk(quick,renderMask(quick),DEFAULTS),/原始像素圖層/);
  assert.deepEqual(f.stats.commits,[true]);
  console.log('PASS Independent Ink rejects composites and recognizable Quick output both at Read and after a mode switch');

  setup();
  const src=await capture();
  await host.applyEditable(src,renderMask(src),DEFAULTS,'PRINT LAB — Classic 2.5px 45°');
  const old=structuredClone(f.state.layers);
  f.state.selected=[2];
  await add();
  assert.deepEqual(f.state.layers.slice(0,-3),old);
  legacyPaper();
  for(const l of f.state.layers.slice(-3)){
    f.state.selected=[l.layerID];
    await assert.rejects(capture(),/一般像素圖層/);
  }
  assert.equal(f.stats.reads,2);
  clean();
  console.log('PASS Classic editable groups remain separate and generated Ink, Paper and groups cannot be read as sources');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=load;});
