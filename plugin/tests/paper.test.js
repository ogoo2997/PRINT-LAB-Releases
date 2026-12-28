'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop');
const engine=require('../engine/halftone');
const original=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:original.call(this,name,...args);};
const params={screen:'solid',ink:'#F47014'};
async function start(opts={}){
  f=photoshop({selection:true,pixels:{w:3,h:1,n:4,bounds:{left:5,top:7},
    data:Uint8Array.of(10,30,90,128,170,6,20,0,255,255,255,255)},...opts});
  return host.capture(undefined,'layer',true);
}
function print(src){
  return host.applyInk(src,engine.renderPixelInk(src,params),params);
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
}
function unchanged(before=f.initial){assert.deepEqual(f.state,before);clean();}
(async()=>{
  for(const opts of [{},{background:true,noDefaultMask:true},{nested:true,rename:true}]){
    const src=await start(opts);
    const again=await print(src);
    const [ink,group]=f.state.layers.slice(-2);
    assert.equal(f.state.layers.length,f.initial.layers.length+3);
    assert.equal(group.name,'PRINT LAB');
    assert.equal(ink.layerKind,1);
    assert.equal(ink.name,'Ink 01 — #F47014');
    assert.equal(ink.mode._value,'multiply');
    assert(!ink.hasUserMask&&!ink.linkedLayerIDs);
    assert.deepEqual([...ink.rgba],[244,112,20,128,0,0,0,0,244,112,20,255]);
    assert.deepEqual(Object.values(ink.bounds).map(n=>n._value),[5,7,8,8]);
    assert.deepEqual(f.state.layers.slice(0,-3),f.initial.layers);
    assert.deepEqual(f.state.selection,f.initial.selection);
    assert.deepEqual(f.state.selected,f.initial.selected);
    assert.equal(again.alpha,src.alpha);
    assert.deepEqual(f.stats.commits,[true]);
    assert(!f.state.layers.some(l=>l.name==='Paper'));
    clean();
  }
  console.log('PASS one unlinked transparent Multiply plate preserves its offset, holes, alpha and marquee with no Paper or mask');

  let src=await start();
  f.state.layers[1].linkedLayerIDs=[3];
  src=await print(src);
  const first=f.state.layers.at(-2);
  first.rgba[3]=77;
  first.opacity=71;
  const saved=structuredClone(first);
  src=await host.applyMaskedInk(src,engine.renderMask(src,params),params);
  const masked=f.state.layers.at(-2);
  assert(masked.hasUserMask);
  assert(!f.state.layers.some(l=>l.name==='Paper'));
  src=await print(src);
  assert.deepEqual(f.state.layers.at(-4),saved);
  assert.equal(f.state.layers.at(-2).name,'Ink 03 — #F47014');
  assert.deepEqual(f.state.layers[1].linkedLayerIDs,[3]);
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true,true]);
  clean();
  console.log('PASS transparent and masked plates share numbering, preserving painted pixels, opacity and any existing source links');

  const before=structuredClone(f.state.layers);
  src=await host.applyPaper(src,'#DDCCAA');
  const paper=f.state.layers.at(-5);
  assert.equal(paper.name,'Paper');
  assert.deepEqual(paper.color,[221,204,170]);
  assert.equal(paper.mode._value,'normal');
  assert(!paper.hasUserMask);
  assert.deepEqual(f.state.layers.filter(l=>l!==paper),before);
  src=await host.applyPaper(src,'#F7F7F0');
  assert.deepEqual(paper.color,[247,247,240]);
  assert.deepEqual(f.state.layers.filter(l=>l!==paper),before);
  src=await print(src);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
  assert.equal(f.state.layers.at(-6),paper);
  assert.deepEqual(paper.color,[247,247,240]);
  assert.deepEqual(f.state.selected,[2]);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true,true,true,true,true]);
  clean();
  console.log('PASS add Paper below three inks, recolor it in place, then add another transparent ink without a second Read');

  for(const maskedFirst of [false,true]){
    const original=await start({nested:true,rename:true});
    const primed=await host.applyPaper(original,'#FFFFFF');
    const sheet=f.state.layers.at(-2);
    assert.equal(sheet.name,'Paper');
    assert.deepEqual(f.state.layers.slice(0,-3),f.initial.layers);
    const title={name:'title',layerKind:3,layerSection:'layerSectionContent',layerID:97};
    f.state.layers.push(title);
    const next=maskedFirst?await host.applyMaskedInk(primed,engine.renderMask(primed),params):await print(primed);
    await host.applyPaper(next,'#AABBCC');
    assert.equal(f.state.layers.at(-1),title);
    assert.equal(f.state.layers.at(-2).name,'PRINT LAB');
    assert.equal(f.state.layers.at(-3).name,'Ink 01 — #F47014');
    assert.equal(f.state.layers.at(-4),sheet);
    assert.deepEqual(sheet.color,[170,187,204]);
    assert.equal(f.stats.reads,1);
    assert.deepEqual(f.stats.commits,[true,true,true]);
    clean();
  }
  console.log('PASS Paper can start a group before the first pixel or mask plate, staying below existing text and ink');

  for(const opts of [{fail:'rgba'},{fail:'putRGBA'},{fail:'multiply'},{fail:'restore'},{ignoreBlend:true},
    {badBounds:true},{cancel:'putRGBA'},{cancel:'group'},{ignoreSelectID:2}]){
    const s=await start(opts);
    await assert.rejects(print(s));
    unchanged();
    assert.deepEqual(f.stats.commits,[false]);
  }
  console.log('PASS RGBA, bounds, blend, cancellation and restore failures roll back all changes and release images');

  for(const opts of [{misplace:true},{ignoreMove:true},{fail:'move'},{fail:'removeMask'},{cancel:'append'},{fail:'restore'}]){
    const s=await print(await start());
    const before=structuredClone(f.state);
    Object.assign(f.options,opts);
    await assert.rejects(host.applyPaper(s,'#FFAA00'));
    unchanged(before);
    assert.deepEqual(f.stats.commits,[true,false]);
  }
  for(const opts of [{fail:'recolor'},{ignoreRecolor:true},{cancel:'recolor'},{fail:'restore'}]){
    const s=await host.applyPaper(await start(),'#FFFFFF');
    const before=structuredClone(f.state);
    Object.assign(f.options,opts);
    await assert.rejects(host.applyPaper(s,'#FFAA00'));
    unchanged(before);
    assert.deepEqual(f.stats.commits,[true,false]);
  }
  console.log('PASS paper insertion, placement, color readback and selection failures preserve the existing document');

  for(const change of ['history','alpha','selection','bounds','buffer']){
    const s=await start({noHistory:change==='alpha'});
    const frame=engine.renderPixelInk(s,params);
    if(change==='history')f.state.history++;
    if(change==='alpha')f.options.pixels.data[3]=65;
    if(change==='selection')f.state.selected=[3];
    if(change==='bounds')frame.left=s.width;
    if(change==='buffer')frame.data=new Uint8Array(1);
    const before=structuredClone(f.state);
    await assert.rejects(host.applyInk(s,frame,params),/已變更|像素圖層|尺寸/);
    if(!['buffer','bounds'].includes(change))await assert.rejects(host.applyPaper(s,'#FFAA00'),e=>e.staleSource);
    assert.deepEqual(f.stats.commits,[]);
    unchanged(before);
  }
  console.log('PASS stale history, alpha or target and malformed RGBA bounds or bytes stop before mutation');

  for(const prop of [{visible:false},{layerLocking:{protectAll:true}}]){
    const s=await host.applyPaper(await start(),'#FFFFFF');
    Object.assign(f.state.layers.at(-2),prop);
    const before=structuredClone(f.state);
    await assert.rejects(host.applyPaper(s,'#FFAA00'),/Paper/);
    unchanged(before);
  }
  // Since v0.6.31 a masked Paper (a torn sheet, or the user's own mask) is
  // recolored and its mask is kept.
  {
    const s=await host.applyPaper(await start(),'#FFFFFF'),paper=f.state.layers.at(-2);
    const mask=new Uint8Array(paper.mask?.length||320).fill(77);
    Object.assign(paper,{hasUserMask:true,mask});
    await host.applyPaper(s,'#FFAA00');
    assert(paper.hasUserMask);assert.deepEqual([...paper.mask],[...mask]);
  }
  console.log('PASS hidden or locked papers cannot be silently recolored, and a masked Paper keeps its mask');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=original;});
