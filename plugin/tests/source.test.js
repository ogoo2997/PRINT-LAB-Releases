'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop');
const {renderPixelInk,renderMask,render,DEFAULTS}=require('../engine/halftone');
const load=Module._load;
let f;
Module._load=function(name,...args){
  if(name==='photoshop')return f.ps;
  return load.call(this,name,...args);
};
function setup(options={}){
  f=photoshop({width:8,height:7,selected:[2],pixels:{
    w:2,h:2,n:4,bounds:{left:3,top:2,right:5,bottom:4},
    data:new Uint8Array([0,0,0,192, 255,255,255,255, 128,128,128,128, 55,44,33,0])
  },...options});
}
const capture=()=>host.capture();
const outputs=[
  src=>host.apply(src,render(src),'Quick'),
  src=>host.applyEditable(src,renderMask(src),DEFAULTS,'Editable')
];
function clean(){
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.equal(f.stats.active,0);
}
function noWrites(){
  clean();
  assert.equal(f.stats.writes,0);
  assert.deepEqual(f.stats.commits,[]);
  assert(!f.stats.calls.includes('suspend'));
}
(async()=>{
  setup();
  await assert.rejects(host.capture(undefined,'composite'),/像素圖層/);
  assert.equal(f.stats.reads,0);
  assert.equal(f.stats.active,0);
  noWrites();
  console.log('PASS obsolete composite capture is rejected before reading pixels');

  const src=await capture();
  assert.equal(f.stats.lastRead.layerID,2);
  assert.equal(f.stats.lastRead.applyAlpha,false);
  assert.equal(src.layerID,2);
  assert.equal(src.layerName,'inside');
  assert.equal(src.mode,'layer');
  assert.deepEqual(f.stats.lastRead.sourceBounds,{left:0,top:0,right:8,bottom:7});
  assert.deepEqual([...src.alpha.entries()].filter(([,a])=>a),[[19,192],[20,255],[27,128]]);
  assert.equal(src.luma[19],0);
  assert.equal(src.luma[20],255);
  assert.equal(src.luma[27],128);
  assert.equal(src.luma[28],0);
  noWrites();
  console.log('PASS default capture reads only the selected layer and maps straight RGBA to its trimmed origin');

  for(const stale of [{...src,mode:'composite'}, {...src,layerID:undefined}]){
    for(const apply of [...outputs,source=>host.applyMaskedInk(source,renderMask(source),DEFAULTS),
      source=>host.applyInk(source,renderPixelInk(src),DEFAULTS),source=>host.applyPaper(source,'#FFFFFF')]){
      await assert.rejects(apply(stale),/像素圖層/);
      noWrites();
    }
  }
  console.log('PASS all four outputs and paper reject composite snapshots or missing layer IDs before writing');

  setup({indicesOnly:true,pixels:{w:2,h:1,n:3,bounds:{left:-1,top:4},data:new Uint8Array([55,55,55,20,20,20])}});
  const rgb=await capture();
  assert.equal(rgb.luma[32],20);
  assert.deepEqual([...rgb.alpha.entries()].filter(([,a])=>a),[[32,255]]);
  noWrites();
  console.log('PASS fallback selection count, cropped RGB, out-of-canvas clipping and transparent padding');

  // v0.6.104: nothing selected, a lone fill or adjustment layer, and a lone
  // clipped layer still stop before reading; groups, several layers, masks
  // and effects read from a merged copy (group-source.test.js).
  setup({selected:[]});
  await assert.rejects(capture(),/選取要製版的圖層/);
  assert.equal(f.stats.reads,0);noWrites();
  for(const [extra,message] of [[{layerKind:11},/填色或調整圖層/],[{layerKind:2},/填色或調整圖層/],[{layerKind:2,hasUserMask:true},/填色或調整圖層/],[{group:true},/剪裁圖層/],[{group:true,layerEffects:{dropShadow:{}}},/剪裁圖層/]]){
    setup();
    Object.assign(f.state.layers[1],extra);
    await assert.rejects(capture(),message);
    assert.equal(f.stats.reads,0);
    noWrites();
  }
  console.log('PASS an empty selection, a lone fill or adjustment layer and a lone clipped layer stop before capture');
  // v0.6.100: text, shape and smart object layers read their own pixels.
  for(const layerKind of [3,4,5]){
    setup();
    Object.assign(f.state.layers[1],{layerKind});
    const read=await capture();
    assert.equal(read.layerKind,layerKind);assert.equal(read.layerID,2);
    assert.equal(f.stats.reads,1);assert.equal(f.stats.lastRead.layerID,2);
    assert.equal(read.alpha[2*8+3],192);
    noWrites();
    // If Photoshop can't hand over its pixels, suggest a pixel copy.
    setup({fail:'read'});
    Object.assign(f.state.layers[1],{layerKind});
    await assert.rejects(capture(),/無法直接讀取，請先另製像素副本/);
    noWrites();
    // Apply checks the same layer again before writing.
    setup();
    Object.assign(f.state.layers[1],{layerKind});
    const src=await capture();
    await outputs[0](src);
    assert.equal(f.stats.writes,1);
    clean();
  }
  console.log('PASS text, shape and smart object layers are read as their own pixels, with a pixel-copy hint when Photoshop refuses');
  for(const bad of [{bounds:undefined},{bounds:{left:0,top:0,right:8,bottom:7}},{data:new Uint8Array(16)},{data:new Uint8Array(1)}]){
    setup();
    Object.assign(f.options.pixels,bad);
    await assert.rejects(capture(),/sourceBounds|可見像素|buffer length/);
    noWrites();
  }
  setup({cancel:'read'});
  await assert.rejects(capture(),/取消/);
  noWrites();
  console.log('PASS missing coordinates, wrong bounds, empty or invalid pixels and cancellation release native data');
  const switchLayer=state=>{
    state.layers[2]={layerID:8,layerKind:1,name:'inside'};
    state.selected=[8];
  };
  setup({afterRead:switchLayer});
  await assert.rejects(capture(),/選取圖層已變更/);
  noWrites();
  for(const apply of outputs){
    for(const change of [switchLayer,state=>{state.selected=[3,2];},state=>{state.selected=[];}]){
      setup();
      const src=await capture();
      change(f.state);
      await assert.rejects(apply(src),/已變更|一般像素圖層|選取要製版/);
      noWrites();
    }
  }
  console.log('PASS changed active ID or selection rejected at read and before either write despite unchanged history');
  for(const apply of outputs){
    for(const index of [0,3]){
      setup({noHistory:true});
      const src=await capture();
      f.options.pixels.data[index]=100;
      await assert.rejects(apply(src),/來源文件已變更/);
      assert.equal(f.stats.reads,2);
      assert.equal(f.stats.lastRead.layerID,2);
      noWrites();
    }
    setup({noHistory:true,selection:true});
    const src=await capture();
    await apply(src);
    assert.equal(f.stats.reads,2);
    assert.deepEqual(f.stats.commits,[true]);
    assert.deepEqual(f.state.selection,f.initial.selection);
    assert.deepEqual(f.state.layers.filter(row=>f.initial.layers.some(original=>original.layerID===row.layerID)),f.initial.layers);
    if(f.stats.writes)assert.deepEqual(f.stats.lastRGB,render(src).data);
    else assert.deepEqual(f.state.layers.at(-2).mask,renderMask(src).data);
    clean();
  }
  console.log('PASS history fallback compares selected luma and alpha, both outputs preserve the original stack and marquee');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=load;});
