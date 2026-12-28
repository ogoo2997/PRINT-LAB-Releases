'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),engine=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const params={screen:'solid',ink:'#254E89'};
const stock={strength:60,render:({width,height})=>({width,height,data:new Uint8Array(width*height*3).fill(170)})};
const capture=()=>host.capture(undefined,'layer',true);
const ink=src=>host.applyInk(src,engine.renderPixelInk(src,params),params);
const masked=src=>host.applyMaskedInk(src,engine.renderMask(src,params),params);
const paper=(src,texture=stock)=>host.applyPaper(src,'#E8D5AE',undefined,texture);
const editable=src=>host.applyEditable(src,engine.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,
  {hex:'#E8D5AE',texture:stock});
function start(opts={}){
  f=photoshop({selection:true,...opts});
  return capture();
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
}
function shared(){
  assert.equal(f.state.layers.filter(l=>l.name==='PRINT LAB').length,1);
  const rows=f.state.layers.slice(0,-1);
  return rows.slice(rows.findLastIndex(l=>l.layerSection?._value==='layerSectionEnd')+1);
}
// Model possible differences between index reads, ID reads and the state
// after Imaging replaces pixels. These are simulations, not host recordings.
function simulateTexture({indexOnly=false,reset=false,metadata=false}={}){
  const action=f.ps.action,imaging=f.ps.imaging,play=action.batchPlay,put=imaging.putPixels;
  action.batchPlay=async ds=>{
    const rows=await play(ds);
    for(const [i,d] of ds.entries()){
      if(d._obj!=='get'||d._target[0]._property||rows[i].name!=='Paper Texture')continue;
      if(indexOnly&&d._target[0]._index!==undefined)delete rows[i].group;
      if(metadata&&!rows[i].layerEffects)rows[i].layerEffects={_obj:'layerEffects',scale:{_unit:'percentUnit',_value:100}};
    }
    return rows;
  };
  imaging.putPixels=async o=>{
    await put(o);
    const t=f.state.layers.find(l=>l.layerID===o.layerID);
    if(reset&&t.name==='Paper Texture')Object.assign(t,{group:false,mode:{_value:'normal'},opacity:255});
  };
}
(async()=>{
  for(const reread of [false,true]){
    let src=await editable(await start({nested:true}));
    const initial=structuredClone(f.state.layers);
    f.options.ignoreMove=true;
    if(reread)src=await capture();
    src=await ink(src);
    assert.deepEqual(f.state.layers.slice(0,initial.length),initial);
    assert.equal(shared()[0].layerKind,1);
    assert.equal(shared()[0].mode._value,'multiply');
    assert(!shared()[0].hasUserMask&&shared()[0].rgba);
    assert.deepEqual(f.stats.commits,[true,true]);
    assert.equal(f.stats.reads,reread?2:1);
    clean();
  }
  console.log('PASS an open editable group survives a first transparent ink above it even if moving out of the group is ignored, with or without Read');

  const compatible=await editable(await start({nested:true}));
  f.options.fail='selectNoLayers';
  await ink(compatible);
  assert(shared()[0].rgba);
  assert.deepEqual(f.stats.commits,[true,true]);
  clean();
  console.log('PASS a host without selectNoLayers can still use the verified move path');

  for(const opts of [{ignoreSelectNone:true,ignoreMove:true},{cancel:'selectNoLayers'}]){
    const src=await editable(await start({nested:true}));
    Object.assign(f.options,opts);
    const before=structuredClone(f.state),writes=f.stats.writes;
    await assert.rejects(ink(src),/位置|取消/);
    assert.deepEqual(f.state,before);
    assert.equal(f.stats.writes,writes);
    assert.deepEqual(f.stats.commits,[true,false]);
    clean();
  }
  console.log('PASS an unresolved group boundary or cancellation stops before RGBA and restores the original group and selection');

  for(const variant of [{indexOnly:true},{reset:true},{metadata:true},{reset:true,indexOnly:true,metadata:true}]){
    for(const first of [null,ink,masked]){
      let src=await start({background:true});
      simulateTexture(variant);
      if(first)src=await first(src);
      src=await paper(src);
      const [base,t]=shared();
      assert.equal(t.name,'Paper Texture');
      src=await ink(src);
      src=await paper(src,{...stock,strength:80});
      src=await masked(src);
      const rows=shared();
      assert.deepEqual(rows.slice(0,2).map(l=>l.layerID),[base.layerID,t.layerID]);
      assert.equal(rows[1].group,true);
      assert.equal(rows[1].mode._value,'linearLight');
      assert.equal(rows[1].opacity,204);
      assert.equal(rows.length,first?5:4);
      assert(rows.at(-2).rgba&&rows.at(-1).hasUserMask);
      assert.equal(f.stats.reads,1);
      assert.deepEqual(f.stats.commits,Array(first?5:4).fill(true));
      clean();
    }
  }
  console.log('PASS shared texture before or after either ink type, replacement and continued plates tolerate sparse index reads and post-write resets');

  for(const bad of ['id','effect','group','mode','mask']){
    const src=await paper(await start({background:true}));
    const t=shared()[1];
    if(bad==='id'){
      const play=f.ps.action.batchPlay;
      f.ps.action.batchPlay=async ds=>{
        const rows=await play(ds);
        if(ds[0]._target[0]._id===t.layerID&&ds[0]._obj==='get')rows[0].layerID=999;
        return rows;
      };
    }
    if(bad==='effect')t.layerEffects={_obj:'layerEffects',dropShadow:{enabled:false}};
    if(bad==='group')t.group=false;
    if(bad==='mode')t.mode._value='normal';
    if(bad==='mask')t.hasVectorMask=true;
    const before=structuredClone(f.state);
    await assert.rejects(ink(src),/Paper Texture/);
    await assert.rejects(paper(src),/Paper Texture/);
    assert.deepEqual(f.stats.commits,[true]);
    assert.deepEqual(f.state,before);
    clean();
  }
  console.log('PASS changed texture identity, real effects including disabled ones, unclipped stock, wrong blend and masks still block writes');

  const src=await ink(await start({background:true}));
  const before=structuredClone(f.state);
  simulateTexture({reset:true});
  f.options.ignoreClip=true;
  await assert.rejects(paper(src),/剪裁/);
  assert.deepEqual(f.state,before);
  assert.deepEqual(f.stats.commits,[true,false]);
  clean();
  console.log('PASS a host that refuses clipping rolls back Paper and its texture together without touching existing ink');

  // The real panel entry point, storage and the same operation order as
  // acceptance item 04. Both output groups have a layer named Paper Texture.
  const fs=require('node:fs'),path=require('node:path');
  const {fixture,output,load}=require('./fixtures/panel');
  const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
  const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
  f=fixture({storage,selection:true,nested:true});
  await load(f);
  const u=f.els;
  u.paperSwatch.fire();u.stock6.fire();u.paperDone.fire();
  await u.apply.fire();
  output(u,1);await u.apply.fire();
  assert.match(u.status.textContent,/可編輯群組/);
  const previous=structuredClone(f.state.layers);
  f.options.ignoreMove=true;
  output(u,2);await u.apply.fire();
  assert.match(u.status.textContent,/獨立墨版/);
  f.options.ignoreMove=false;
  simulateTexture({indexOnly:true,reset:true});
  u.paperSwatch.fire();u.stock6.fire();u.paperDone.fire();
  await u.applyPaper.fire();
  assert.match(u.paperState.textContent,/本次已套用/);
  const first=structuredClone(shared()[1]);
  output(u,3);await u.apply.fire();
  u.paperSwatch.fire();u.stock2.fire();u.paperDone.fire();
  await u.applyPaper.fire();
  assert.match(u.paperState.textContent,/本次已套用/);
  output(u,2);await u.apply.fire();
  const rows=shared();
  assert.deepEqual(structuredClone(f.state.layers.slice(0,previous.length)),previous);
  assert.equal(rows.length,5);
  assert.equal(rows[1].layerID,first.layerID);
  assert.notDeepEqual(rows[1].texture,first.texture);
  assert(rows[2].rgba&&rows[3].hasUserMask&&rows[4].rgba);
  assert.deepEqual(f.stats.commits,Array(7).fill(true));
  assert.equal(f.stats.reads,1);
  clean();
  console.log('PASS item 04 from main.js keeps Quick and Editable, shares paper across pixel and masked inks, swaps stock and continues after one Read');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=orig;});
