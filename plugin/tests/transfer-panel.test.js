'use strict';
const assert=require('node:assert/strict');
const {fixture,load,output,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const source={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const effect={mottle:52,dropout:32,bleed:39,inkSeed:84};
function screen(u,i){u.screenMode.selectedIndex=i;u.screenMode.fire('change');}
function set(u,id,value){u[id].value=String(value);u[id].fire('change');}
function prepare(f){
  const u=f.els;u.transferToggle.fire();
  for(const [id,value] of Object.entries(effect))set(u,id+'N',value);
  return u;
}
(async()=>{
  const f=fixture({selection:true}),u=prepare(f);
  assert.equal(u.transferState.textContent,'已啟用');
  assert.equal(u.transferControls.style.display,'flex');assert.equal(u.screenDetail.style.display,'none');
  u.screenToggle.fire();
  assert.equal(u.transferControls.style.display,'none');assert.equal(u.screenDetail.style.display,'flex');
  assert.equal(u.transferToggle.attributes['aria-expanded'],'false');
  await load(f);
  const shared=()=>f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  for(const [i,mode] of ['dot','solid','line','grain'].entries()){
    screen(u,i);
    const p={...effect,screen:mode};
    output(u,0);
    const start=u.apply.fire();
    assert(u.inkSeed.disabled&&u.transferClear.disabled&&u.bleedN.disabled);
    u.transferClear.fire();await start;
    assert.deepEqual([...f.stats.lastRGB],[...e.render(source,p).data]);
    output(u,1);await u.apply.fire();
    assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(source,p).data]);
    output(u,2);await u.apply.fire();
    assert.deepEqual([...shared().rgba],[...e.renderPixelInk(source,p).data]);
    output(u,3);await u.apply.fire();
    assert.deepEqual([...shared().mask],[...e.renderMask(source,p).data]);
  }
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.stats.commits,Array(16).fill(true));
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS 16 screen and output combinations use the same transfer, retain one source and commit once per write');

  u.transferToggle.fire();u.sheetToggle.fire();u.paperSwatch.fire();
  assert.equal(u.transferControls.style.display,'none');
  u.transferToggle.fire();
  assert.equal(u.paperPalette.style.display,'none');
  u.colorToggle.fire();u.inkSwatch.fire();
  assert.equal(u.transferControls.style.display,'none');
  u.transferToggle.fire();assert.equal(u.inkPalette.style.display,'none');
  set(u,'ink','#254E89');set(u,'seedN',73);
  u.transferClear.fire();
  assert.equal(u.transferState.textContent,'關閉');
  assert.equal(u.ink.value,'#254E89');
  assert.equal(u.seedN.value,'73');
  assert.equal(u.inkSeedN.value,'1');
  screen(u,1);set(u,'bleed',80);u.reset.fire();
  assert.equal(u.bleedN.value,'0');assert.equal(u.seedN.value,'73');
  assert.equal(f.stats.commits.length,16);
  console.log('PASS mutually exclusive palettes and ink-only clear leave color, grain seed, old plates and document intact');

  const g=fixture(),v=prepare(g);
  screen(v,1);await load(g);
  const p={...effect,screen:'solid'};
  assert.deepEqual([...g.stats.preview],[...e.render(source,p).data]);
  set(v,'zoomSlider',100);
  for(let i=0;i<300&&g.stats.encodes<2;i++)await wait(5);
  assert.equal(g.stats.encodes,2);
  assert.deepEqual([...g.stats.preview],[...e.renderPreview(source,p,{displayW:80,displayH:64}).data]);
  assert.equal(g.stats.reads,1);
  console.log('PASS textured solid ink refines at 400% using the printed alpha, without another Read');

  const bad=fixture({cancel:'putRGBA'}),b=prepare(bad);
  output(b,2);await load(bad);await b.apply.fire();
  assert.deepEqual(bad.state,bad.initial);
  bad.options.cancel=null;await b.apply.fire();
  assert.deepEqual([...bad.state.layers.at(-2).rgba],[...e.renderPixelInk(source,effect).data]);
  bad.state.selected=[3];await b.apply.fire();
  assert.match(b.status.textContent,/09a/);
  assert.deepEqual(bad.stats.commits,[false,true]);
  console.log('PASS cancelled textured plate rolls back, retry repeats the seed and a source switch stops the next write');
})().catch(err=>{console.error(err);process.exitCode=1;});
