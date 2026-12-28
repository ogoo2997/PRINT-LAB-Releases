'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),engine=require('../engine/halftone');
const load=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:load.call(this,name,...args);};
const params={screen:'hatch',ink:'#FF48B0'};
const sample={strength:50,render:({width,height})=>({width,height,data:new Uint8Array(width*height*3).fill(130)})};
const capture=()=>host.capture(undefined,'layer',true);
const paper=(src,s=sample)=>host.applyPaper(src,'#EFE7DD',undefined,s);
const ink=src=>host.applyInk(src,engine.renderPixelInk(src,params),params);
const masked=src=>host.applyMaskedInk(src,engine.renderMask(src,params),params);
const texture=()=>f.state.layers.find(l=>l.name==='Paper Texture');
function clean(){
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.equal(f.stats.active,0);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
}
// Model alternate descriptors after setting Linear Light and clipping.
// These shapes are simulations. The 10d screenshots show no raw BatchPlay data.
async function start(fx){
  f=photoshop({selection:true});
  const play=f.ps.action.batchPlay;
  f.ps.action.batchPlay=async ds=>{
    const rows=await play(ds);
    for(const l of rows){
      if(l.name==='Paper Texture'&&l.group===true&&l.layerEffects===undefined)l.layerEffects=fx;
    }
    return rows;
  };
  return capture();
}
(async()=>{
  for(const first of [null,ink,masked]){
    for(const fx of [{},{scale:{_value:100}},{_obj:'layerEffects',masterFXSwitch:true,scale:{_value:100}},
      {_obj:'layerEffects',layerFXVisible:false,dropShadowMulti:[]},
      {_obj:'layerEffects',dropShadow:{present:false,enabled:false},solidFillMulti:[{present:false}]}]){
      let src=await start(fx);
      if(first)src=await first(src);
      src=await paper(src);
      assert.equal(texture().opacity,128);
      assert.equal(texture().group,true);
      assert.equal(texture().mode._value,'linearLight');
      const id=texture().layerID;
      src=await ink(src);
      src=await paper(src,{...sample,strength:75});
      assert.equal(texture().opacity,191);
      src=await masked(src);
      assert.equal(texture().layerID,id);
      assert.equal(f.state.layers.filter(l=>l.name==='Paper Texture').length,1);
      assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
      assert.equal(f.stats.reads,1);
      assert.deepEqual(f.stats.commits,Array(first?5:4).fill(true));
      clean();
    }
  }
  console.log('PASS 04B/C paper-first and ink-first accept empty effect headers and absent styles, reuse the texture and keep adding inks');

  // Freshly styled layers can report additional host fields. There was no
  // user texture to overwrite. Never cache this as permission to write again.
  for(const first of [null,ink]){
    let src=await start({_obj:'layerEffects',unrecognizedField:{value:1}});
    if(first)src=await first(src);
    src=await paper(src);
    assert.equal(texture().group,true);
    assert.equal(texture().opacity,128);
    const before=structuredClone(f.state);
    await assert.rejects(paper(src),/unrecognizedField/);
    assert.deepEqual(f.state,before);
    assert.deepEqual(f.stats.commits,first?[true,true]:[true]);
    clean();
  }
  console.log('PASS first placement checks clipping independently of host FX metadata, and unknown fields on existing stock stop replacement');

  for(const [key,effect] of [['dropShadow',{enabled:true}],['frameFX',{enabled:false}],
    ['solidFillMulti',[{present:false},{present:true,enabled:false}]],['patternFill',{present:true}],
    ['outerGlow',{}]]){
    let src=await paper(await start());
    texture().layerEffects={_obj:'layerEffects',masterFXSwitch:false,[key]:effect};
    src=await capture();
    const before=structuredClone(f.state),writes=f.stats.writes;
    await assert.rejects(paper(src),new RegExp('Paper Texture.*'+key));
    await assert.rejects(paper(src,null),new RegExp('Paper Texture.*'+key));
    await assert.rejects(ink(src),new RegExp('Paper Texture.*'+key));
    assert.deepEqual(f.stats.commits,[true]);
    assert.equal(f.stats.writes,writes);
    assert.deepEqual(f.state,before);
    clean();
  }
  console.log('PASS real and disabled effects, including multi-effects, still protect existing paper before history even after another Read');

  for(const opts of [{ignoreClip:true},{ignoreOpacity:true},{ignoreBlend:true},{badBounds:true}]){
    const src=await start({masterFXSwitch:true});
    Object.assign(f.options,opts);
    await assert.rejects(paper(src),/剪裁|不透明度|線性光源|畫布/);
    assert.deepEqual(f.stats.commits,[false]);
    assert.deepEqual(f.state,f.initial);
    clean();
  }
  console.log('PASS metadata cannot hide a missing clip, wrong opacity or blend, or incomplete pixel bounds, and failure rolls back the sheet');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=load;});
