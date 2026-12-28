'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,wait}=require('./fixtures/panel');

function setup(options={}){
  const f=fixture({selected:[2],selection:true,pixels:{
    w:2,h:1,n:4,bounds:{left:3,top:2},data:Uint8Array.of(0,0,0,255,0,0,0,128)
  },...options});
  const ui=f.els;
  ui.previewBox.clientWidth=12;
  ui.previewBox.clientHeight=10;
  output(ui,2);
  return f;
}
function screen(ui,index){ui.screenMode.selectedIndex=index;ui.screenMode.fire('change');}
function set(el,value,event='change'){el.value=value;el.fire(event);}
function clean(f){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
}
async function submit(f){
  const ui=f.els,count=f.stats.commits.length;
  assert(!ui.apply.disabled);
  const pending=ui.apply.fire();
  assert(ui.apply.disabled && ui.load.disabled);
  await ui.apply.fire();
  await pending;
  assert.match(ui.status.textContent,/Applied.*換層請按 Read/);
  assert.equal(f.stats.commits.length,count+1);
  assert.equal(f.stats.commits.at(-1),true);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert(!ui.apply.disabled && !ui.zoomSlider.disabled && !ui.load.disabled);
  clean(f);
}

(async()=>{
  const f=setup(),ui=f.els;
  await load(f);
  const label=ui.sourceInfo.textContent;
  set(ui.zoomSlider,100,'input');
  ui.previewBox.fire('pointerdown',{button:0,pointerId:7,clientX:8,clientY:8});
  ui.previewBox.fire('pointermove',{pointerId:7,clientX:3,clientY:6});
  ui.previewBox.fire('pointerup',{pointerId:7});
  const position=()=>[ui.image.style.left,ui.image.style.top,ui.zoomLabel.textContent,ui.zoomSlider.value];
  const view=position();
  for(const mode of [2,0,1,3]){
    output(ui,mode);
    await submit(f);
    assert.equal(ui.sourceInfo.textContent,label);
    assert.deepEqual(position(),view);
  }
  await wait(280);
  assert.equal(f.stats.reads,1);
  assert.equal(f.stats.encodes,1);
  assert.equal(f.stats.writes,2);
  assert.equal(f.state.layers.filter(l=>l.name==='PRINT LAB').length,1);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);
  assert.equal(f.state.layers.filter(l=>/^Ink [0-9]/.test(l.name)).length,2);
  assert.equal(f.state.history,f.initial.history+4);
  clean(f);
  console.log('PASS one Read feeds four separate writes across all output modes without recapture, re-encoding or losing the viewport');

  const color=setup(),c=color.els;
  screen(c,1);
  await load(color);
  await submit(color);
  set(c.ink,'#F47014');
  await submit(color);
  await wait(330);
  assert.equal(color.stats.encodes,2);
  assert.deepEqual(Array.from(color.stats.preview.slice(43*3,43*3+3)),[244,112,20]);
  const orange=color.state.layers.at(-2);
  assert.equal(orange.name,'Ink 02 — #F47014');
  assert.equal(orange.rgba[7],128);
  screen(c,0);
  set(c.ink,'#254E89');
  set(c.spacingN,'3.5');
  await submit(color);
  const blue=color.state.layers.at(-2);
  assert.equal(blue.name,'Ink 03 — #254E89');
  assert.equal(color.state.layers.at(-3),orange);
  assert.equal(color.stats.reads,1);
  assert.equal(color.state.layers.filter(l=>l.name==='Paper').length,0);
  console.log('PASS immediate Add Ink preserves pending preview changes and supports recoloring and screen changes on the same source');

  for(const change of ['selection','document','history']){
    const item=setup(),e=item.els;
    await load(item);
    await submit(item);
    if(change==='selection'){
      item.state.layers.unshift({layerID:55,name:'New source',layerKind:1,layerSection:'layerSectionContent'});
      item.state.selected=[55];
    }else if(change==='document')item.state.id++;
    else item.state.history++;
    const before=structuredClone(item.state);
    await e.apply.fire();
    assert.match(e.status.textContent,/09a.*已變更/);
    assert(e.apply.disabled && e.zoomSlider.disabled);
    assert.equal(e.empty.style.display,'block');
    assert.equal(item.stats.reads,1);
    assert.deepEqual(item.stats.commits,[true]);
    assert.deepEqual(structuredClone(item.state),before);
    if(change==='selection'){
      await load(item);
      assert.equal(item.stats.lastRead.layerID,55);
      assert.match(e.sourceInfo.textContent,/New source/);
    }
    clean(item);
  }
  console.log('PASS changed layer, document and history invalidate continued output; a manual Read selects the next source');

  // v0.6.174: the history goes back to a state this very source was read or
  // continued at, so the output can go on. Any other state still stops.
  {
    const item=setup(),e=item.els;
    await load(item);
    const read=item.state.history,fresh=structuredClone(item.state.layers);
    await submit(item);
    item.state.history=read;item.state.layers=structuredClone(fresh);item.state.selected=[item.stats.lastRead.layerID];
    await submit(item);
    assert.equal(item.stats.reads,1);assert.deepEqual(item.stats.commits,[true,true]);
    // Undo ours, then paint: a state never seen with this source.
    item.state.history=read+50;item.state.layers=structuredClone(fresh);item.state.selected=[item.stats.lastRead.layerID];
    await e.apply.fire();
    assert.match(e.status.textContent,/09a.*來源文件已變更/);assert.deepEqual(item.stats.commits,[true,true]);
    clean(item);
  }
  console.log('PASS after an Undo of our own output the next one goes on without a new Read; an edit still stops it');

  for(const opts of [{noHistory:true},{staticHistory:true}]){
    const item=setup(opts);
    await load(item);
    await submit(item);
    await submit(item);
    item.options.pixels.data[7]=1;
    await item.els.apply.fire();
    assert.match(item.els.status.textContent,/09a.*來源文件已變更/);
    assert(item.els.apply.disabled);
    assert.deepEqual(item.stats.commits,[true,true]);
    clean(item);
  }
  console.log('PASS fallback pixel verification stays active across multiple plates when history IDs are unreliable');

  for(const mode of [0,1,2,3]){
    const item=setup({ignoreSelectID:2});
    output(item.els,mode);
    await load(item);
    await item.els.apply.fire();
    assert.deepEqual(item.stats.commits,[false]);
    assert.deepEqual(item.state,item.initial);
    assert(!item.els.apply.disabled);
    item.options.ignoreSelectID=null;
    await submit(item);
    assert.equal(item.stats.reads,1);
    clean(item);
  }
  console.log('PASS a failed original layer restore rolls back each output and allows a verified retry');

  for(const mode of [0,1,2,3]){
    const item=setup({fail:'resume'});
    output(item.els,mode);
    await load(item);
    await item.els.apply.fire();
    assert.match(item.els.status.textContent,/提交歷史紀錄失敗/);
    assert(item.els.apply.disabled);
    await item.els.apply.fire();
    assert.deepEqual(item.stats.commits,[true]);
    clean(item);
  }
  console.log('PASS uncertain history commits disable further writes and release the source');

  for(const mode of [0,1,2,3])for(const kind of [0,1]){
    const item=setup(),e=item.els;
    output(e,mode);
    screen(e,kind);
    assert(e.apply.disabled);
    assert.equal(item.stats.reads,0);
    await load(item);
    assert.equal(item.stats.lastRead.layerID,2);
    assert.equal(item.stats.lastRead.applyAlpha,false);
    await submit(item);
    output(e,(mode+1)%4);
    screen(e,1-kind);
    await submit(item);
    assert.equal(item.stats.reads,1);
    assert.deepEqual(item.stats.commits,[true,true]);
  }
  console.log('PASS all eight screen and output combinations start from the selected layer and keep it on mode changes');

  for(const mode of [0,1,2,3]){
    const item=setup(),e=item.els;
    output(e,mode);
    await load(item);
    item.state.layers.push({layerID:55,layerKind:1,name:'Merged copy',layerSection:'layerSectionContent'});
    item.state.selected=[55];
    screen(e,1);
    await wait(280);
    assert.equal(item.stats.reads,1);
    assert.match(e.sourceInfo.textContent,/inside/);
    await load(item);
    assert.equal(item.stats.reads,2);
    assert.equal(item.stats.lastRead.layerID,55);
    assert.match(e.sourceInfo.textContent,/Merged copy/);
    assert.deepEqual(item.stats.commits,[]);
    clean(item);
  }
  console.log('PASS manual Read alone switches the preview to another pixel layer without writing or merging anything');
})().catch(e=>{console.error(e);process.exitCode=1;});
