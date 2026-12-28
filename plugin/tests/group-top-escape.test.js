'use strict';
// v0.6.101 (04B retest): after an editable group, a new independent ink or
// paper first lands under the open group's header. Some hosts keep it there
// on an index move to the top; Bring Forward then takes it out of the group.
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),engine=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const params={screen:'solid',ink:'#FF48B0'};
const stock={strength:50,render:({width,height})=>({width,height,data:new Uint8Array(width*height*3).fill(170)})};
const capture=()=>host.capture(undefined,'layer',true);
const ink=src=>host.applyInk(src,engine.renderPixelInk(src,params),params);
const paper=src=>host.applyPaper(src,'#EFE7DD',undefined,stock);
const editable=src=>host.applyEditable(src,engine.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,
  {hex:'#EFE7DD',texture:stock});
async function start(opts){
  f=photoshop({selection:true,nested:true,...opts});
  return editable(await capture());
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
const host04B={stuckInGroup:true,fail:'selectNoLayers'};
(async()=>{
  for(const [label,write,check] of [
    ['ink',ink,rows=>{assert.equal(rows[0].layerKind,1);assert(rows[0].rgba);}],
    ['paper',paper,rows=>{assert.deepEqual(rows.map(l=>l.name),['Paper','Paper Texture']);}],
  ]){
    for(const reread of [false,true]){
      let src=await start();
      const initial=structuredClone(f.state.layers);
      Object.assign(f.options,host04B);
      if(reread)src=await capture();
      await write(src);
      // The editable group, its members and the source keep their place.
      assert.deepEqual(f.state.layers.slice(0,initial.length),initial);
      assert.equal(f.state.layers.at(-1).name,'PRINT LAB');
      check(shared());
      assert(f.stats.forward>=1);
      assert.deepEqual(f.stats.commits,[true,true]);
      clean();
    }
    console.log('PASS 04B '+label+': a first independent '+label+' made inside an open editable group leaves it by Bring Forward, with or without Read');
  }

  for(const [label,write] of [['ink',ink],['paper',paper]]){
    const src=await start();
    Object.assign(f.options,host04B,{ignoreForward:true});
    const before=structuredClone(f.state),writes=f.stats.writes;
    await assert.rejects(write(src),/位置|順序/);
    assert.deepEqual(f.state,before);
    assert.equal(f.stats.writes,writes);
    assert.deepEqual(f.stats.commits,[true,false]);
    clean();
    console.log('PASS 04B '+label+': a host that keeps the '+label+' in the group on both moves stops and restores the document');
  }

  // A second independent ink after the first escaped goes above the new
  // shared group, not into either group.
  {
    let src=await start();
    Object.assign(f.options,host04B);
    src=await ink(src);
    src=await paper(src);
    const rows=shared();
    assert.deepEqual(rows.slice(0,2).map(l=>l.name),['Paper','Paper Texture']);
    assert.equal(rows.at(-1).layerKind,1);
    assert.deepEqual(f.stats.commits,[true,true,true]);
    clean();
    console.log('PASS 04B ink then paper share one PRINT LAB group above the editable group');
  }
})().catch(e=>{console.error(e);process.exit(1);});
