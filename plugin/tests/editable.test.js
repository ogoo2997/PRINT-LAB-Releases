'use strict';
const assert = require('node:assert/strict');
const Module = require('node:module');
const photoshop = require('./fixtures/photoshop');
const {renderMask} = require('../engine/halftone');
const host = require('../host/photoshop');
const load = Module._load;
let f;
Module._load = function(name,...args){
  if(name==='photoshop')return f.ps;
  return load.call(this,name,...args);
};
const colors = {ink:'#254E89',paper:'#F4E9D1'};
const name='PRINT LAB — Classic 8px 45°';
const stages=[];
async function prepare(options={}){
  f=photoshop(options);
  const src=await host.capture();
  const mask=renderMask(src);
  stages.length=0;
  return {src,mask,apply:()=>host.applyEditable(src,mask,colors,name,s=>stages.push(s.slice(0,3)))};
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
}
function untouched(before=f.initial){
  assert.deepEqual(f.state,before);
  clean();
}
function checkOutput(mask){
  const {state,initial,stats}=f;
  const [end,paper,ink,group]=state.layers.slice(-4);
  assert.deepEqual(state.layers.slice(0,-4),initial.layers);
  assert.equal(end.layerSection._value,'layerSectionEnd');
  assert.equal(group.layerSection._value,'layerSectionStart');
  assert.equal(group.name,name);
  assert.equal(paper.name,'Paper');
  assert.equal(paper.hasUserMask,false);
  assert.deepEqual(paper.color,[244,233,209]);
  assert.equal(ink.name,'Ink');
  assert.deepEqual(ink.color,[37,78,137]);
  assert.deepEqual(ink.mask,mask.data);
  assert.deepEqual(state.selection,initial.selection);
  assert.equal(stats.writes,0);
  assert.equal(stats.encodes,0);
  assert.equal(stats.commits.at(-1),true);
  clean();
}
(async()=>{
  for(const options of [{background:true,noDefaultMask:true},{selection:true,rename:true,nested:true}]){
    const {apply,mask}=await prepare(options);
    await apply();
    checkOutput(mask);
    assert.deepEqual(f.stats.commits,[true]);
    assert.deepEqual(stages,options.selection?['08a','08b','08c','08d','08e','08f','08g']:['08a','08b','08c','08d','08e','08f']);
  }
  console.log('PASS verified Ink, Paper, group and selection for background and expanded group');
  for(const fail of ['deselect','Paper','move','removeMask','Ink','gray','write','verify','group','name','restore']){
    const {apply}=await prepare({fail,selection:true,nested:true,rename:true});
    await assert.rejects(apply,new RegExp('mock '+fail));
    assert.deepEqual(f.stats.commits,[false]);
    untouched();
  }
  console.log('PASS rollback and resource cleanup at 11 injected failure points');
  for(const cancel of ['suspend','Paper','Ink','write','verify','group','restore']){
    const {apply}=await prepare({cancel,selection:true});
    await assert.rejects(apply,/已取消/);
    assert.deepEqual(f.stats.commits,[false]);
    untouched();
  }
  console.log('PASS seven in-flight cancellations restore the stack and selection');
  for(const [options,re] of [[{corrupt:true},/讀回不符/],[{badType:'Ink'},/純色填滿/],
    [{wrongID:'Paper'},/新圖層 ID/],[{wrongOrder:true},/群組/],[{missingMask:true},/遮色片/]]){
    const {apply}=await prepare(options);
    await assert.rejects(apply,re);
    assert.deepEqual(f.stats.commits,[false]);
    untouched();
  }
  console.log('PASS corrupt masks, wrong fill types, IDs, order and missing masks rejected');
  for(const mutation of ['id','history','luma','dimensions','length','api']){
    const {mask,apply}=await prepare({noHistory:mutation==='luma'});
    if(mutation==='id')f.state.id++;
    if(mutation==='history')f.state.history++;
    if(mutation==='luma')f.options.tone=0;
    if(mutation==='dimensions')mask.width++;
    if(mutation==='length')mask.data=new Uint8Array(5);
    if(mutation==='api')delete f.ps.imaging.putLayerMask;
    const before=structuredClone(f.state);
    await assert.rejects(apply,/來源文件|輸出尺寸|遮色片/);
    untouched(before);
    assert.deepEqual(f.stats.commits,[]);
    assert.equal(f.stats.writes,0);
  }
  console.log('PASS preflight rejects stale sources, invalid masks and missing APIs without fallback');
  const retry=await prepare({fail:'write'});
  await assert.rejects(retry.apply,/mock write/);
  f.options.fail=null;
  await retry.apply();
  checkOutput(retry.mask);
  assert.deepEqual(f.stats.commits,[false,true]);
  console.log('PASS retry after editable write failure');
  const large=await prepare({width:1333,height:880});
  await large.apply();
  checkOutput(large.mask);
  assert.equal(f.stats.checks,2);
  console.log('PASS full mask verified in bounded readback strips');
  const {apply,src}=await prepare();
  await Promise.all([host.preview({width:1,height:1,data:new Uint8Array(3)}),apply(),host.capture()]);
  assert.equal(f.stats.encodes,1);
  assert.equal(f.stats.reads,2);
  assert.equal(src.id,f.state.id);
  clean();
  console.log('PASS editable output shares the preview and capture modal queue');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=load;});
