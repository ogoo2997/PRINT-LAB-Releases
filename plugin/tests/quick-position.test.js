'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');

const title={layerID:90,name:'Title',layerKind:3,layerSection:'layerSectionContent'};
const source={layerID:2,name:'Source',layerKind:1,layerSection:'layerSectionContent'};
const ids=f=>f.state.layers.map(layer=>layer.layerID);
async function apply(f){
  const before=structuredClone(f.state),i=before.layers.findIndex(l=>l.layerID===before.selected[0]);
  await f.els.apply.fire();
  assert.match(f.els.status.textContent,/已新增.*來源正上方/);
  const layer=f.aboveSource();
  assert.equal(layer.layerKind,1);
  assert.match(layer.name,/^PRINT LAB — /);
  assert(!before.layers.some(l=>l.layerID===layer.layerID));
  before.layers.splice(i+1,0,layer);
  before.history++;
  assert.deepEqual(f.state,before);
  assert.equal(f.stats.commits.at(-1),true);
  assert.equal(f.stats.allocated,f.stats.disposed);
  return layer;
}

(async()=>{
  const f=fixture({selection:true});
  f.state.layers.splice(0,3,{...source},{...title});
  await load(f);
  const first=await apply(f);
  f.els.screenMode.selectedIndex=1;f.els.screenMode.fire('change');
  const second=await apply(f);
  assert.deepEqual(ids(f),[2,second.layerID,first.layerID,90]);
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,[true,true]);
  assert(!f.stats.calls.includes('move'));
  console.log('PASS repeated Quick Apply puts each new result immediately above the same source and below prior results and text');

  for(const background of [false,true]){
    const g=fixture({background,selected:[2],selection:true,indicesOnly:true});
    g.state.layers.splice(background?1:0,3,
      {layerID:5,layerSection:'layerSectionEnd'},
      {layerID:6,layerSection:'layerSectionEnd'},{...source},
      {layerID:7,name:'Inner',layerSection:'layerSectionStart'},
      {layerID:8,name:'Outer',layerSection:'layerSectionStart'},{...title});
    await load(g);
    const result=await apply(g);
    assert.deepEqual(ids(g),[...(background?[4]:[]),5,6,2,result.layerID,7,8,90]);
  }
  console.log('PASS nested sources keep Quick layers within both group boundaries with or without a Background');

  const b=fixture({background:true,selected:[0]});
  b.state.layers[0].layerID=0;
  b.state.layers.push({...title});
  await load(b);
  const bg=await apply(b);
  assert.deepEqual(ids(b),[0,bg.layerID,90]);
  console.log('PASS Background at index zero with ID zero accepts output below a title');

  const a=fixture({selection:true,pixels:{w:2,h:1,n:4,bounds:{left:4,top:3},
    data:Uint8Array.of(0,0,0,255,0,0,0,128)}});
  a.els.screenMode.selectedIndex=1;a.els.screenMode.fire('change');
  a.els.clearPaper.fire();
  await load(a);
  const cutout=await apply(a);
  assert.deepEqual([cutout.bounds.left._value,cutout.bounds.top._value,cutout.rgba[3],cutout.rgba[7]],[4,3,255,128]);
  assert.deepEqual(ids(a),[1,2,cutout.layerID,3]);
  console.log('PASS transparent Quick preserves the cropped artwork position, alpha, original group and marquee');

  for(const problem of ['top','other group','wrong index']){
    const g=fixture({misplace:problem==='top',selection:true});
    g.state.layers.push({...title});
    const original=g.ps.action.batchPlay;
    g.ps.action.batchPlay=async ds=>{
      const rows=await original(ds);
      if(problem==='other group'&&ds[0]._obj==='make'){
        const layers=g.state.layers;
        layers.splice(3,0,...layers.splice(2,1));
      }
      if(problem==='wrong index'&&ds[0]._target[0]._property==='itemIndex')rows[0].itemIndex=4;
      return rows;
    };
    await load(g);
    const before=structuredClone(g.state);
    await g.els.apply.fire();
    assert.match(g.els.status.textContent,/07a.*無法確認/);
    assert.deepEqual(g.state,before);
    assert.deepEqual(g.stats.commits,[false]);
    assert.equal(g.stats.writes,0);
    assert.equal(g.stats.allocated,g.stats.disposed);
  }
  console.log('PASS invalid source index, top-level misplacement or a group boundary in the gap abort before writing pixels');
})().catch(e=>{console.error(e);process.exitCode=1;});
