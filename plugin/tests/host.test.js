'use strict';
const assert=require('assert'),Module=require('module');
let modal=false,appReads=0,state=5,docID=1,failWrite=false,failGet=false,failMove=false,cancel=false,disposed=0,commits=[],put=null,historyAvailable=true,changedPixel=false;
let layers=[2],selected=2;
const action={async batchPlay(ds){assert(modal);assert.equal(ds.length,1);const d=ds[0],t=d._target||[],ref=t[t.length-1],prop=t[0]&&t[0]._property;
  if(d._obj==='get'){
    if(ref._ref==='document'){
      if(failGet)return [{_obj:'error',message:'mock document error',result:-1}];
      if(prop==='targetLayersIDs')return [{targetLayersIDs:[{_id:selected}]}];
      if(prop==='numberOfLayers')return [{numberOfLayers:layers.length}];
      return [{documentID:docID,title:'Test',width:{_unit:'distanceUnit',_value:1.92},height:{_unit:'distanceUnit',_value:1.44},resolution:{_value:150},mode:{_value:'RGBColor'},depth:8}];
    }
    if(ref._ref==='historyState')return historyAvailable?[{ID:state}]:[{_obj:'error',message:'history unavailable'}];
    if(ref._ref==='layer')return [{layerKind:1,layerID:ref._index!==undefined?layers[ref._index-1]:selected}];
  }
  if(d._obj==='select'){selected=ref._id;return [{}];}
  if(d._obj==='make'){selected=3;layers.unshift(3);return [{layerID:3}];}
  if(d._obj==='move'){if(!failMove){layers=layers.filter(x=>x!==ref._id);layers.push(ref._id);}return [{}];}
  throw Error('Unhandled descriptor '+JSON.stringify(d));
}};
const imaging={async getPixels(o){assert(modal);assert.equal(o.layerID,2);assert.equal(o.applyAlpha,false);assert.deepEqual(o.sourceBounds,{left:0,top:0,right:4,bottom:3});return {level:0,sourceBounds:{left:1,top:1},imageData:{width:2,height:2,components:3,async getData(){return new Uint8Array([changedPixel?10:0,0,0,255,255,255,128,128,128,0,0,0]);},dispose(){disposed++;}}};},async createImageDataFromBuffer(data,o){assert.equal(data.length,o.width*o.height*o.components);return {dispose(){disposed++;}};},async encodeImageData(){assert(modal);return 'TEST';},async putPixels(o){assert(modal);if(failWrite)throw Error('write failed');put=o;}};
const ps={action,imaging,core:{async executeAsModal(fn){assert(!modal);modal=true;const snapshot=layers.slice(),sel=selected;try{await fn({isCancelled:cancel,hostControl:{async suspendHistory(){return 1;},async resumeHistory(id,commit){commits.push(commit);if(!commit){layers=snapshot;selected=sel;}}}});}finally{modal=false;}}}};
for(const k of ['app','constants'])Object.defineProperty(ps,k,{get(){appReads++;throw Error('NAPI API failure: Invalid argument');}});
const original=Module._load;Module._load=function(name,...args){if(name==='photoshop')return ps;return original.call(this,name,...args);};
const host=require('../host/photoshop');
(async()=>{let src=await host.capture();assert.equal(src.width,4);assert.equal(src.height,3);assert.equal(src.state,5);assert.deepEqual([...src.luma],[0,0,0,0,0,0,255,0,0,128,0,0]);assert.deepEqual([...src.alpha],[0,0,0,0,0,255,255,0,0,255,255,0]);console.log('PASS DOM unavailable; 150ppi conversion and cropped pixels');
const frame={width:4,height:3,data:new Uint8Array(36)};assert.equal(await host.preview(frame),'data:image/jpeg;base64,TEST');console.log('PASS preview without DOM');
state=6;await assert.rejects(host.apply(src,frame,'stale'),/來源文件已變更/);state=5;docID=2;await assert.rejects(host.apply(src,frame,'stale'),/來源文件已變更/);docID=1;console.log('PASS changed history/document rejected');
await host.apply(src,frame,'Test');assert.equal(put.layerID,3);assert.equal(commits.at(-1),true);assert.equal(layers.at(-1),3);console.log('PASS create and move verified layer, commit');layers=[2];selected=2;
failWrite=true;await assert.rejects(host.apply(src,frame,'Test'),/write failed/);assert.deepEqual(layers,[2]);assert.equal(commits.at(-1),false);failWrite=false;console.log('PASS write failure rollback');
failMove=true;await assert.rejects(host.apply(src,frame,'Test'),/無法確認/);assert.deepEqual(layers,[2]);failMove=false;console.log('PASS incorrect top layer rollback');
failGet=true;await assert.rejects(host.capture(),/mock document error/);failGet=false;cancel=true;await assert.rejects(host.capture(),/取消/);cancel=false;await host.capture();console.log('PASS descriptor error, cancellation, retry');
historyAvailable=false;src=await host.capture();assert.equal(src.state,null);changedPixel=true;await assert.rejects(host.apply(src,frame,'Test'),/來源文件已變更/);changedPixel=false;await host.apply(src,frame,'Test');console.log('PASS fallback source pixel comparison');
await Promise.all([host.capture(),host.preview(frame),host.capture()]);assert.equal(appReads,0);assert(!modal);console.log('PASS serialized operations; no DOM/constant getter calls');})().catch(e=>{console.error(e);process.exitCode=1;});
