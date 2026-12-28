'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,wait,html}=require('./fixtures/panel');
function setup(options={}){
  // A white pixel, a half-transparent dark pixel and a hole at a nonzero origin.
  return fixture({selected:[2],pixels:{w:3,h:1,n:4,bounds:{left:11,top:6,right:14,bottom:7},
    data:Uint8Array.from([255,255,255,255,0,0,0,128,140,230,40,0])},...options});
}
const index=6*20+11;
function screen(ui,solid){
  ui.screenMode.selectedIndex=solid?1:0;
  ui.screenMode.fire('change');
}
function setInk(ui,hex){ui.ink.value=hex;ui.ink.fire('change');}
function assertAlpha(mask){
  assert.equal(mask.length,320);
  assert.deepEqual(Array.from(mask,(v,i)=>[i,v]).filter(([,v])=>v),[[index,255],[index+1,128]]);
}
function rgb(data){return Array.from(data.slice(index*3,index*3+9));}
(async()=>{
  assert.match(html,/<sp-dropdown id="screenMode"[^>]*>[\s\S]*?<sp-menu-item selected>Classic Dot[\s\S]*?<sp-menu-item>Solid Ink/);
  const switching=setup(),e=switching.els;
  await load(switching);
  screen(e,true);
  assert(!e.apply.disabled && !e.zoomSlider.disabled);
  assert.equal(e.empty.style.display,'none');
  assert.equal(e.dotControls.style.display,'none');
  assert.equal(switching.stats.lastRead.layerID,2);
  assert.match(e.solidHint.textContent,/保留透明度/);
  output(e,1);
  assert(!e.apply.disabled);
  screen(e,false);
  assert(!e.apply.disabled);
  assert.equal(e.dotControls.style.display,'flex');
  assert.equal(e.empty.style.display,'none');
  assert.deepEqual(switching.stats.commits,[]);
  assert.equal(switching.stats.reads,1);
  assert.match(e.sourceInfo.textContent,/inside/);
  console.log('PASS switching between Solid Ink and Classic Dot keeps the original layer without another Read');

  const opaque=setup({pixels:{w:20,h:16,n:3,data:new Uint8Array(20*16*3)}});
  screen(opaque.els,true);
  await load(opaque);
  assert.match(opaque.els.solidHint.textContent,/完全不透明.*滿版/);
  console.log('PASS Solid Ink warns about a fully opaque source before Apply');

  const quick=setup(),q=quick.els;
  screen(q,true);
  setInk(q,'#112233');
  await load(quick);
  assert.deepEqual(rgb(quick.stats.preview),[17,34,51,136,144,153,255,255,255]);
  const writing=q.apply.fire();
  assert(q.screenMode.disabled && q.outputMode.disabled && q.ink.disabled);
  await q.apply.fire();
  await writing;
  assert.equal(quick.stats.writes,1);
  assert.deepEqual(quick.stats.lastRGB,quick.stats.preview);
  assert.equal(quick.aboveSource().name,'PRINT LAB — Solid Ink');
  assert.deepEqual(quick.stats.commits,[true]);
  assert.deepEqual(quick.state.selected,[2]);
  quick.state.selected=[quick.aboveSource().layerID];
  await q.load.fire();
  assert.equal(quick.stats.reads,1);
  assert.match(q.status.textContent,/原始像素圖層/);
  assert(q.apply.disabled);
  screen(q,false);
  await load(quick);
  screen(q,true);
  assert(q.apply.disabled);
  assert.match(q.status.textContent,/原始像素圖層/);
  assert.equal(q.empty.style.display,'block');
  console.log('PASS preview input and Quick Apply RGB agree and a generated Solid layer cannot feed a new plate');

  const editable=setup({selection:true}),u=editable.els;
  u.spacingN.value='2.5';u.spacingN.fire('change');
  u.density.value=0;u.density.fire('input');
  await load(editable);
  u.zoomSlider.value=100;u.zoomSlider.fire('input');
  const zoom=u.zoomLabel.textContent;
  screen(u,true);
  screen(u,false);
  screen(u,true);
  output(u,1);
  u.reset.fire();
  setInk(u,'#112233');
  await wait(480);
  assert.equal(editable.stats.reads,1);
  assert.equal(editable.stats.encodes,2);
  assert.equal(u.zoomLabel.textContent,zoom);
  assert.equal(u.spacingN.value,'2.5');
  assert.equal(u.densityN.value,'0');
  assert.equal(u.screenMode.selectedIndex,1);
  assert.deepEqual(rgb(editable.stats.preview),[17,34,51,136,144,153,255,255,255]);
  await u.apply.fire();
  const [paper,plate,group]=editable.state.layers.slice(-3);
  assert.equal(group.name,'PRINT LAB — Solid Ink');
  assert.deepEqual(paper.color,[255,255,255]);
  assert.deepEqual(plate.color,[17,34,51]);
  assertAlpha(plate.mask);
  assert.deepEqual(editable.state.selection,editable.initial.selection);
  assert.equal(editable.stats.allocated,editable.stats.disposed);
  console.log('PASS rapid screen changes reuse a selected layer and zoom, ignore hidden controls, and preserve alpha in Editable Group');

  for(const firstSolid of [true,false]){
    const f=setup({selection:true}),ui=f.els;
    output(ui,3);
    for(const solid of [firstSolid,!firstSolid]){
      screen(ui,solid);
      assert.equal(ui.apply.disabled,!f.stats.reads);
      if(f.stats.reads)assert.equal(ui.empty.style.display,'none');
      setInk(ui,solid?'#F47014':'#254E89');
      if(!f.stats.reads)await load(f);
      await ui.apply.fire();
      assert.match(ui.status.textContent,/已新增遮色片墨版/);
      assert.deepEqual(f.state.selected,[2]);
    }
    assert.equal(f.stats.reads,1);
    assert(!f.state.layers.some(l=>l.name==='Paper'));
    ui.paperSwatch.fire();
    await ui.applyPaper.fire();
    const [paper,a,b,group]=f.state.layers.slice(-4);
    assert.equal(group.name,'PRINT LAB');
    assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
    assert.equal(paper.mode._value,'normal');
    assert.equal(a.mode._value,'multiply');
    assert.equal(b.mode._value,'multiply');
    const [flat,dot]=firstSolid?[a,b]:[b,a];
    assert.equal(flat.name,firstSolid?'Ink 01 — #F47014':'Ink 02 — #F47014');
    assert.equal(dot.name,firstSolid?'Ink 02 — #254E89':'Ink 01 — #254E89');
    assertAlpha(flat.mask);
    assert.notDeepEqual(flat.mask,dot.mask);
    assert.equal(dot.mask[index+2],0);
    assert.deepEqual(f.stats.commits,[true,true,true]);
    assert.deepEqual(f.state.selection,f.initial.selection);
    assert.equal(f.stats.allocated,f.stats.disposed);
  }
  console.log('PASS Solid and Classic masked plates append in either order, followed by an explicit Paper in a third step');

  // Quick stays with the source. Editable sits above the title and shared group.
  const mixed=setup(),m=mixed.els,layers=mixed.state.layers;
  async function applyMode(mode){
    mixed.state.selected=[2];
    output(m,mode);
    await load(mixed);
    await m.apply.fire();
    assert.match(m.status.textContent,/Applied/);
  }
  setInk(m,'#2E805B');
  await applyMode(2);
  m.paperSwatch.fire();await m.applyPaper.fire();
  const [sharedPaper,oldInk,sharedGroup]=layers.slice(-3);
  oldInk.layerEffects={colorOverlay:true};
  layers.push({layerID:55,layerKind:3,layerSection:'layerSectionContent',name:'Title'});
  screen(m,true);
  setInk(m,'#171717');
  await applyMode(0);
  const pixel=mixed.aboveSource();
  assert.equal(layers.at(-1).name,'Title');
  assert.equal(pixel.name,'PRINT LAB — Solid Ink');
  assert.equal(pixel.layerKind,1);
  await applyMode(1);
  const [ownPaper,ownInk,ownGroup]=layers.slice(-3);
  assert.equal(ownGroup.name,pixel.name);
  assert.equal(ownGroup.layerSection._value,'layerSectionStart');
  assert.equal(ownInk.name,'Ink');
  assert.equal(ownPaper.name,'Paper');
  assert.notEqual(ownPaper.layerID,sharedPaper.layerID);
  const before=structuredClone(layers);
  await applyMode(2);
  const groupIndex=layers.indexOf(sharedGroup),added=layers[groupIndex-1];
  assert.equal(added.name,'Ink 02 — #171717');
  assert.equal(added.mode._value,'multiply');
  assert.deepEqual([...added.rgba],[23,23,23,255,23,23,23,128]);
  assert(!added.hasUserMask);
  assert.equal(layers[groupIndex-2],oldInk);
  assert.equal(layers[groupIndex-3],sharedPaper);
  assert.deepEqual(structuredClone(layers.filter(l=>l!==added)),before);
  assert.deepEqual(mixed.stats.commits,[true,true,true,true,true]);
  assert.deepEqual(mixed.state.selected,[2]);
  console.log('PASS Solid Independent Ink adds only one numbered plate below text and editable output, above the Quick layer');

  // A fill layer still asks for a pixel copy (text reads since v0.6.100).
  layers.push({layerID:57,layerKind:11,layerSection:'layerSectionContent',name:'Fill'});
  mixed.state.selected=[57];
  const reads=mixed.stats.reads;
  await m.load.fire();
  assert.match(m.status.textContent,/02e.*填色或調整圖層/);
  assert.equal(mixed.stats.reads,reads);
  assert(m.apply.disabled);
  layers.unshift({layerID:56,layerKind:1,layerSection:'layerSectionContent',name:'Other source'});
  for(const [id,reason] of [[pixel.layerID,/09a.*避免再次製版/],[56,/09a.*選取圖層已變更/]]){
    mixed.state.selected=[2];
    await load(mixed);
    mixed.state.selected=[id];
    const saved=structuredClone(mixed.state);
    await m.apply.fire();
    assert.match(m.status.textContent,reason);
    assert(m.apply.disabled);
    assert.deepEqual(structuredClone(mixed.state),saved);
  }
  assert.deepEqual(mixed.stats.commits,[true,true,true,true,true]);
  assert.equal(mixed.stats.allocated,mixed.stats.disposed);
  console.log('PASS 02e rejects text and 09a blocks a switch to either a generated result or another pixel source before writing');

  for(const option of [{fail:'write'},{cancel:'verify'},{corrupt:true}]){
    const f=setup({selection:true}),ui=f.els;
    output(ui,3);
    await load(f);
    await ui.apply.fire();
    const before=structuredClone(f.state);
    screen(ui,true);
    await load(f);
    Object.assign(f.options,option);
    await ui.apply.fire();
    assert.match(ui.status.textContent,/09[de]/);
    assert.deepEqual(f.state,before);
    assert.deepEqual(f.stats.commits,[true,false]);
    assert.equal(f.stats.allocated,f.stats.disposed);
    assert.equal(f.stats.writes,0);
  }
  console.log('PASS solid write, cancellation and corrupt readback roll back only the attempted addition');

  for(const mode of [0,1,2,3]){
    const f=setup({noHistory:true}),ui=f.els;
    output(ui,mode);screen(ui,true);
    await load(f);
    f.options.pixels.data[7]=73;
    await ui.apply.fire();
    assert(ui.apply.disabled);
    assert.match(ui.status.textContent,/來源文件已變更/);
    assert.equal(f.stats.reads,2);
    assert.deepEqual(f.stats.commits,[]);
    assert.deepEqual(f.state,f.initial);
  }
  console.log('PASS all four Solid outputs reject changed source alpha before writing when history IDs are unavailable');
})().catch(e=>{console.error(e);process.exitCode=1;});
