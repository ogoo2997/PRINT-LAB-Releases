'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop');
const e=require('../engine/halftone');
const load=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:load.call(this,name,...args);};
function setup(data){
  f=photoshop({width:12,height:9,noHistory:true,pixels:{w:3,h:2,n:4,bounds:{left:3,top:4},data}});
}
(async()=>{
  const input=Uint8Array.of(20,20,20,255,255,0,0,192,0,0,255,0,0,0,0,255,72,72,72,255,0,0,255,255);
  setup(input);
  const src=await host.capture();
  assert.deepEqual(src.color,{left:4,top:4,width:2,height:2,data:Uint8Array.of(255,0,0,0,0,0,72,72,72,0,0,255)});
  assert.equal(src.luma[52],54);assert.equal(src.alpha[52],192);
  input[8]=149;
  const next=await host.apply(src,e.render(src),'Output');
  assert.equal(next.color,src.color);assert.deepEqual(f.stats.commits,[true]);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS compact RGB snapshot preserves straight color and cropped origin, ignoring hidden pixels');

  input.set([0,76,0],4);
  const recolored=await host.capture();
  assert.deepEqual(recolored.luma,next.luma);
  assert.deepEqual(recolored.alpha,next.alpha);
  await assert.rejects(host.apply(next,e.render(next),'Changed'),err=>err.staleSource&&/來源文件已變更/.test(err.message));
  assert.deepEqual(f.stats.commits,[true]);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS equal-luminance red to green edits fail before a write when history IDs are missing');

  input.set([54,54,54],4);input.set([18,18,18],20);
  setup(input);
  const gray=await host.capture();
  assert.equal(gray.color,undefined);
  input.set([255,0,0],4);
  await assert.rejects(host.apply(gray,e.render(gray),'Changed'),/來源文件已變更/);
  assert.deepEqual(f.stats.commits,[]);
  console.log('PASS grayscale keeps two planes only, and an equal-luminance switch to color invalidates the snapshot');
})().finally(()=>{Module._load=load;}).catch(err=>{console.error(err);process.exitCode=1;});
