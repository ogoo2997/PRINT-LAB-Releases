'use strict';
const assert=require('node:assert/strict');
const {fixture,load,output,html,wait}=require('./fixtures/panel');
const engine=require('../engine/halftone');
function screen(ui,n){ui.screenMode.selectedIndex=n;ui.screenMode.fire('change');}
function set(ui,id,value){ui[id].value=String(value);ui[id].fire('change');}
const src={width:20,height:16,mode:'layer',alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(128)};
const p={screen:'line',spacing:3.5,angle:32,ink:'#254E89'};
const expected=engine.renderMask(src,p);
function setup(options={}){
  const f=fixture({selection:true,...options}),ui=f.els;
  screen(ui,2);set(ui,'spacingN',p.spacing);set(ui,'angleN',p.angle);set(ui,'ink',p.ink);
  return f;
}
(async()=>{
  assert.match(html,/Classic Dot[^<]*<[\s\S]+Solid Ink[^<]*<[\s\S]+Line Screen \/ 線條網版/);
  const f=setup(),u=f.els;
  await load(f);
  assert.match(u.previewLabel.textContent,/線條/);
  assert.equal(u.dotControls.style.display,'flex');
  assert.deepEqual([...f.stats.preview],[...engine.render(src,p).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Line 3.5px 32°');
  assert.deepEqual(f.stats.preview,f.stats.lastRGB);
  const quick=f.aboveSource().layerID;
  output(u,1);await u.apply.fire();
  const [paper,ink,group]=f.state.layers.slice(-3);
  assert.equal(group.name,'PRINT LAB — Line 3.5px 32°');
  assert.deepEqual(paper.color,[255,255,255]);
  assert.deepEqual(ink.color,[37,78,137]);
  assert.deepEqual([...ink.mask],[...expected.data]);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.reads,1);
  console.log('PASS Line Screen preview, white RGB output and editable mask share one selection and the same coverage');

  output(u,2);await u.apply.fire();
  const pixel=f.state.layers.at(-2),data=engine.renderPixelInk(src,p);
  assert.equal(pixel.name,'Ink 01 — #254E89');
  assert.deepEqual([...pixel.rgba],[...data.data]);
  output(u,3);await u.apply.fire();
  const masked=f.state.layers.at(-2);
  assert.deepEqual([...masked.mask],[...expected.data]);
  assert.equal(masked.name,'Ink 02 — #254E89');
  assert.deepEqual(f.stats.commits,[true,true,true,true]);
  assert.equal(f.stats.reads,1);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.equal(f.stats.allocated,f.stats.disposed);
  f.state.selected=[quick];
  await u.load.fire();
  assert.match(u.status.textContent,/02e.*原始/);
  assert.equal(f.stats.reads,1);
  console.log('PASS independent and masked lines append with shared numbering, no automatic paper and generated-source protection');

  const g=setup(),v=g.els;
  output(v,2);await load(g);
  set(v,'zoomSlider',90);
  const zoom=v.zoomLabel.textContent;
  for(const index of [0,1,2]){
    screen(v,index);
    assert.equal(v.dotControls.style.display,index===1?'none':'flex');
    assert.equal(v.spacingN.value,'3.5');
    assert.equal(v.zoomLabel.textContent,zoom);
    await v.apply.fire();
    const plate=g.state.layers.at(-2);
    const spec={...p,screen:['dot','solid','line'][index]};
    assert.deepEqual([...plate.rgba],[...engine.renderPixelInk(src,spec).data]);
  }
  v.paperSwatch.fire();assert.equal(v.paperPalette.style.display,'flex');
  v.paperDone.fire();assert.equal(v.paperPalette.style.display,'none');
  v.reset.fire();
  assert.equal(v.screenMode.selectedIndex,2);
  assert.equal(v.spacingN.value,'5');
  assert.equal(v.angleN.value,'45');
  await v.apply.fire();
  assert.deepEqual([...g.state.layers.at(-2).rgba],[...engine.renderPixelInk(src,{screen:'line'}).data]);
  assert.equal(g.stats.reads,1);
  assert.equal(g.state.layers.filter(l=>l.name==='PRINT LAB').length,1);
  assert.equal(g.state.layers.filter(l=>l.name==='Paper').length,0);
  console.log('PASS switching Dot, Solid and Line retains zoom and source and Reset leaves the active line screen in place');

  const detail=setup(),w=detail.els;
  await load(detail);
  set(w,'zoomSlider',100);
  for(let i=0;i<200&&detail.stats.encodes<2;i++)await wait(5);
  assert.equal(detail.stats.encodes,2);
  assert.equal(detail.stats.reads,1);
  assert.equal(w.zoomLabel.textContent,'400%');
  assert.deepEqual([...detail.stats.preview],[...engine.renderPreview(src,p,{displayW:80,displayH:64}).data]);
  console.log('PASS 400% fine-line detail uses the same document pixels and a second JPEG without recapturing');

  const bad=setup({cancel:'putRGBA'}),x=bad.els;
  output(x,2);await load(bad);await x.apply.fire();
  assert.match(x.status.textContent,/09d.*取消/);
  assert.deepEqual(bad.state,bad.initial);
  bad.options.cancel=null;
  await x.apply.fire();
  assert.deepEqual(bad.stats.commits,[false,true]);
  const before=structuredClone(bad.state.layers);
  bad.state.selected=[3];
  await x.apply.fire();
  assert.match(x.status.textContent,/09a/);
  assert.deepEqual(structuredClone(bad.state.layers),before);
  assert.deepEqual(bad.stats.commits,[false,true]);
  assert.equal(bad.stats.allocated,bad.stats.disposed);
  console.log('PASS cancelled line plates roll back and retry on the cached input, while a layer switch blocks the next write');
})().catch(e=>{console.error(e);process.exitCode=1;});
