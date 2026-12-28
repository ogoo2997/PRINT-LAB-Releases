'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,wait,html}=require('./fixtures/panel');

const processColors=['#00A1E4','#E60C80','#FFED00','#2B2B2A','#E41E25','#009847','#383286','#9E9F9F'];
const channels=['inkR','inkG','inkB'];
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function checkColor(ui,hex){
  assert.equal(ui.ink.value,hex);
  assert.equal(ui.inkSwatch.style.backgroundColor,hex);
  assert.deepEqual(channels.map(id=>Number(ui[id].value)),rgb(hex));
  assert.deepEqual(channels.map(id=>Number(ui[id+'Value'].textContent)),rgb(hex));
}
function input(el,value,event='change'){
  el.value=value;
  el.fire(event);
}
function solid(ui){
  ui.screenMode.selectedIndex=1;
  ui.screenMode.fire('change');
}
(async()=>{
  const f=fixture(),ui=f.els;
  const chips=Object.keys(ui).filter(k=>/^inkPreset\d+$/.test(k)).map(k=>ui[k]);
  assert.equal(chips.length,16);
  assert.match(html,/CMYK.*RGB 近似色[\s\S]*RISO/);
  assert.deepEqual(chips.slice(0,8).map(chip=>chip.style.backgroundColor),processColors);
  assert.equal(new Set(chips.map(chip=>chip.style.backgroundColor)).size,16);
  assert.equal(ui.inkPalette.style.display,'none');
  ui.inkPreset0.fire();
  checkColor(ui,'#171717');
  // The palette opens at the top of the page (v0.6.178).
  ui.adjustPage.offsetTop=300;ui.inkRow.offsetTop=410;
  ui.inkSwatch.fire('keydown',{key:'Enter'});
  await wait(5);
  assert.equal(ui.adjustPage.scrollTop,110);
  assert.equal(ui.inkPalette.style.display,'flex');
  assert.equal(ui.inkSwatch.attributes['aria-expanded'],'true');
  assert.equal(ui.inkRGB.style.display,'none');
  for(const chip of chips){
    const hex=chip.style.backgroundColor;
    assert.match(hex,/^#[0-9A-F]{6}$/);
    chip.fire('keydown',{key:' '});
    checkColor(ui,hex);
    assert.equal(chip.attributes['aria-pressed'],'true');
    assert.equal(chip.attributes['aria-label'],ui.inkName.textContent+' '+hex);
    assert.equal(chips.filter(c=>c.textContent==='✓').length,1);
  }
  assert.deepEqual(f.stats.calls,[]);
  assert.equal(f.stats.encodes,0);
  console.log('PASS 16 print swatches support mouse and keyboard before Read without accessing Photoshop');

  ui.inkRGBToggle.fire();
  assert.equal(ui.inkRGB.style.display,'flex');
  input(ui.ink,' #ff008a ');
  checkColor(ui,'#FF008A');
  assert.equal(ui.inkName.textContent,'自訂');
  assert(chips.every(c=>!c.textContent));
  input(ui.ink,'#ABCD');
  checkColor(ui,'#FF008A');
  assert.match(ui.status.textContent,/RRGGBB/);
  input(ui.inkR,1,'input');
  input(ui.inkG,255);
  input(ui.inkB,0);
  checkColor(ui,'#01FF00');
  ui.reset.fire();
  checkColor(ui,'#171717');
  ui.inkPalette.fire('keydown',{key:'Escape'});
  assert.equal(ui.inkSwatch.attributes['aria-expanded'],'false');
  assert(ui.inkSwatch.focused);
  ui.inkSwatch.fire();
  assert.equal(ui.inkRGB.style.display,'none');
  ui.inkDone.fire();
  assert.equal(ui.inkPalette.style.display,'none');
  assert.deepEqual(f.state,f.initial);
  console.log('PASS RGB fine tuning, HEX validation, Reset and closing the palette keep the same color state');

  const quick=fixture({tone:0}),q=quick.els;
  await load(quick);
  input(q.zoomSlider,50,'input');
  const zoom=q.zoomLabel.textContent;
  q.inkSwatch.fire();
  q.inkRGBToggle.fire();
  await wait(240);
  assert.equal(quick.stats.encodes,1);
  q.inkPreset0.fire();
  q.inkPreset1.fire();
  q.inkPreset10.fire();
  input(q.inkR,233,'input');
  input(q.inkG,134,'input');
  input(q.inkB,63,'input');
  input(q.inkB,63);
  await wait(270);
  checkColor(q,'#E9863F');
  assert.deepEqual([...quick.stats.preview.slice(0,3)],[233,134,63]);
  input(q.ink,'#e9863f');
  q.inkDone.fire();
  await wait(240);
  assert.equal(quick.stats.encodes,2);
  assert.equal(quick.stats.reads,1);
  assert.equal(q.zoomLabel.textContent,zoom);
  await q.apply.fire();
  assert.deepEqual(quick.stats.lastRGB,quick.stats.preview);
  console.log('PASS rapid color changes coalesce, preserve zoom and feed Quick Apply the same RGB as the preview');

  const editable=fixture(),e=editable.els;
  output(e,1);
  e.inkSwatch.fire();
  e.inkRGBToggle.fire();
  e.inkPreset0.fire();
  const reading=load(editable);
  e.inkPreset1.fire();
  assert(e.inkR.disabled && e.inkDone.disabled);
  await reading;
  const writing=e.apply.fire();
  e.inkPreset2.fire();
  e.inkSwatch.fire();
  assert.equal(e.inkSwatch.attributes['aria-disabled'],'true');
  await writing;
  checkColor(e,processColors[0]);
  assert.equal(e.inkSwatch.attributes['aria-disabled'],'false');
  assert.deepEqual(editable.state.layers.at(-2).color,rgb(processColors[0]));
  assert.deepEqual(editable.state.layers.at(-3).color,[255,255,255]);
  assert.deepEqual(editable.stats.commits,[true]);
  console.log('PASS Read and editable Apply lock the palette, keep the selected process color and leave Paper white');

  const layerInput=()=>fixture({selected:[2],pixels:{w:1,h:1,n:4,bounds:{left:3,top:2},data:Uint8Array.of(0,0,0,128)}});
  for(const inside of [true,false]){
    const plates=layerInput();
    const p=plates.els;
    output(p,2);
    p.inkSwatch.fire();
    p.inkPreset14.fire();
    await load(plates);
    await p.apply.fire();
    p.paperSwatch.fire();
    await p.applyPaper.fire();
    p.inkSwatch.fire();
    solid(p);
    p.inkPreset10.fire();
    await load(plates);
    await p.apply.fire();
    const layers=plates.state.layers;
    const source={layerID:70,name:'test-layer',layerKind:1,layerSection:'layerSectionContent'};
    layers.splice(inside?-4:-5,0,source);
    layers.unshift({...source,layerID:71,name:'圖層 70 拷貝'});
    plates.state.selected=[71];
    const before=structuredClone(layers);
    if(!inside){
      p.screenMode.selectedIndex=0;p.screenMode.fire('change');
      input(p.spacingN,'7.8');
    }
    input(p.ink,'#666666');
    await load(plates);
    await p.apply.fire();
    assert.match(p.status.textContent,/已新增獨立墨版/);
    const [paper,blue,orange,grey]=layers.slice(-5);
    assert.deepEqual([paper.name,blue.name,orange.name,grey.name],
      ['Paper','Ink 01 — #254E89','Ink 02 — #F47014','Ink 03 — #666666']);
    assert.deepEqual(structuredClone(layers.filter(l=>l!==grey)),before);
    assert.deepEqual(plates.state.selected,[71]);
    assert.deepEqual(plates.stats.commits,[true,true,true,true]);
    assert.equal(plates.stats.allocated,plates.stats.disposed);
  }
  console.log('PASS Independent Ink appends a third plate with a pixel source inside or outside the shared group');

  const conflict=layerInput(),c=conflict.els;
  output(c,2);
  await load(conflict);
  await c.apply.fire();
  c.paperSwatch.fire();await c.applyPaper.fire();
  conflict.state.layers.splice(-2,0,{name:'test-layer',layerID:71,layerKind:1,layerSection:'layerSectionContent'});
  c.inkSwatch.fire();
  c.inkPreset3.fire();
  await load(conflict);
  const saved=structuredClone(conflict.state);
  await c.apply.fire();
  for(const status of [c.readStatus,c.status])assert.match(status.textContent,/09b.*test-layer.*群組外/);
  checkColor(c,processColors[3]);
  assert.deepEqual(structuredClone(conflict.state),saved);
  assert.deepEqual(conflict.stats.commits,[true,true]);
  assert(!c.load.disabled && !c.ink.disabled);
  console.log('PASS 09b identifies a misplaced layer above Paper, retaining the chosen ink and all prior output');
})().catch(e=>{console.error(e);process.exitCode=1;});
