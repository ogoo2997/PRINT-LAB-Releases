'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fixture,output,load,wait,html}=require('./fixtures/panel');
const engine=require('../engine/halftone');
const order=[...html.matchAll(/<img id="([^"]+)" class="previewFrame"/g)].map(m=>m[1]);
const names=['image','imageBack'];
const switchTo=(u,index)=>{u.screenMode.selectedIndex=index;u.screenMode.fire('change');};
const visible=el=>el.style.display==='block'&&el.style.opacity==='1';
async function until(test){
  for(let i=0;i<400;i++){if(test())return;await wait(5);}
  assert.fail('Timed out waiting for a preview frame');
}
function setup(options={}){
  const f=fixture({tone:100,...options}),u=f.els;
  const encode=f.ps.imaging.encodeImageData;
  f.ps.imaging.encodeImageData=async params=>{
    await encode(params);
    return 'FRAME'+f.stats.encodes;
  };
  // Some hosts composite in document order regardless of dynamic z-index.
  const shown=()=>order.filter(id=>visible(u[id]));
  const top=()=>u[shown().at(-1)]?.src;
  const check=n=>{
    assert.equal(top(),'data:image/jpeg;base64,FRAME'+n);
    assert.equal(names.filter(id=>visible(u[id])).length,1);
  };
  return {...f,u,top,check};
}
async function encoded(f,n){
  await until(()=>f.stats.encodes>=n);
  await wait(12);
  assert.equal(f.stats.encodes,n);
}
(async()=>{
  const f=setup(),u=f.u;
  await load(f);f.check(1);
  switchTo(u,4);await encoded(f,2);assert.match(f.top(),/FRAME2$/);
  assert(f.stats.preview.every(x=>x===23));
  switchTo(u,5);await encoded(f,3);
  const src={width:20,height:16,mode:'layer',alpha:new Uint8Array(320).fill(255),luma:new Uint8Array(320).fill(100)};
  assert.deepEqual([...f.stats.preview],[...engine.renderPair(src,engine.pairDefaults()).data]);
  f.check(3);
  let count=3;
  for(const mode of [4,5,7,6,3,2,1,0]){
    switchTo(u,mode);
    assert.match(u.previewState.textContent,/更新中/);
    f.check(count);
    await encoded(f,++count);f.check(count);
    assert.equal(u.previewState.textContent,'');
  }
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[]);
  console.log('PASS Threshold to Two Color Riso and all eight screens show the newest JPEG in document order');

  const g=setup(),v=g.u;
  await load(g);
  let staged;
  g.options.onImage=el=>{staged=el;};
  switchTo(v,4);await until(()=>staged);
  g.check(1);
  switchTo(v,2);switchTo(v,6);switchTo(v,5);
  staged.fire('load');g.options.onImage=null;
  await wait(15);g.check(1);
  await encoded(g,3);g.check(3);
  assert.deepEqual([...g.stats.preview],[...engine.renderPair(src,engine.pairDefaults()).data]);
  assert.equal(g.stats.reads,1);
  console.log('PASS delayed load during rapid switching keeps the prior frame until the final selection is ready');

  g.options.onImage=el=>el.fire('error');
  switchTo(v,4);await encoded(g,4);g.check(3);
  assert.match(v.status.textContent,/05c.*JPEG preview display failed/);
  assert.match(v.previewState.textContent,/未更新/);
  g.options.onImage=()=>{};
  switchTo(v,6);await encoded(g,5);g.check(3);
  await until(()=>v.previewState.textContent==='');g.check(5);
  assert.match(v.status.textContent,/Preview ready/);
  assert.equal(v.readStatus.style.display,'none');
  console.log('PASS display error preserves the old proof with a warning, then an eventless update recovers');

  const h=setup({fail:'putRGBA'}),z=h.u;
  output(z,2);await load(h);switchTo(z,5);
  await z.apply.fire();
  assert.match(z.status.textContent,/09d.*putRGBA/);
  await encoded(h,2);h.check(2);
  assert.deepEqual([...h.stats.preview],[...engine.renderPair(src,engine.pairDefaults()).data]);
  assert.match(z.status.textContent,/09d.*putRGBA/);
  assert.equal(z.previewState.textContent,'');
  assert.deepEqual(h.stats.commits,[false]);assert.deepEqual(h.state,h.initial);
  assert.equal(h.stats.reads,1);
  console.log('PASS a failed immediate Add Ink restores the interrupted preview without retrying writes or losing the diagnostic');

  const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
  const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
  for(const mode of [2,3]){
    const m=setup({storage}),a=m.u;
    output(a,mode);await load(m);
    a.inkSwatch.fire();a.inkPreset10.fire();await encoded(m,2);m.check(2);
    const white=m.stats.preview;
    a.paperSwatch.fire();a.stock6.fire();await encoded(m,3);m.check(3);
    assert.notDeepEqual(m.stats.preview,white);
    assert.deepEqual(m.state,m.initial);
    a.stock2.fire();await a.applyPaper.fire();
    await encoded(m,4);m.check(4);
    assert.match(a.status.textContent,/已套用紙張.*新聞紙/);
    assert.equal(m.state.layers.filter(l=>l.name==='Paper Texture').length,1);
    assert.deepEqual(m.stats.commits,[true]);
    output(a,0);await encoded(m,5);m.check(5);
    assert.deepEqual(m.stats.preview,white);
    assert.equal(m.stats.reads,1);
  }
  console.log('PASS ink and paper switches refresh both shared modes and a resumed proof retains Apply Paper confirmation');

  const k=setup(),w=k.u;
  w.previewBox.clientWidth=40;w.previewBox.clientHeight=32;
  switchTo(w,4);await load(k);
  w.zoomSlider.value=100;w.zoomSlider.fire('input');
  await encoded(k,2);k.check(2);
  assert(visible(w.detailImage));
  // v0.6.175 (SM1): the last clear view stays until the new one is drawn,
  // which comes before the overview behind it; and it is drawn once.
  switchTo(w,5);k.check(2);assert.match(w.previewState.textContent,/更新中/);
  await until(()=>k.stats.encodes>=3);await until(()=>/FRAME3$/.test(k.top()));
  await encoded(k,4);k.check(3);await wait(260);assert.equal(k.stats.encodes,4);assert.equal(w.previewState.textContent,'');
  w.fit.fire();k.check(4);
  assert.equal(k.stats.reads,1);
  console.log('PASS zoomed in, a change draws the clear view first and once, then the overview that fit returns to');

  // v0.6.176: the device test of v0.6.175 saw the soft overview come back at
  // once and the clear view last. A panel event that changes nothing did it.
  const events={},n=setup({window:{devicePixelRatio:1,addEventListener:(name,fn)=>{events[name]=fn;}}}),z2=n.u;
  z2.previewBox.clientWidth=40;z2.previewBox.clientHeight=32;
  switchTo(z2,4);await load(n);
  z2.zoomSlider.value=100;z2.zoomSlider.fire('input');z2.zoomSlider.fire('change');
  await encoded(n,2);n.check(2);
  const clear=()=>['detailImage','detailBack'].filter(id=>visible(z2[id])).map(id=>z2[id].src.slice(-1)).join();
  switchTo(z2,5);events.resize();z2.zoomSlider.fire('change');
  // v0.6.179: without effects the clear view needs no pause before it.
  assert.equal(clear(),'2','the last clear view stays');
  await until(()=>n.stats.encodes>=3);await until(()=>clear()==='3');
  await encoded(n,4);assert.equal(clear(),'3','the clear view came first');
  assert.match(z2.status.textContent,/Preview ready.*局部 \d+\.\d 秒，全景 \d+\.\d 秒/);
  await wait(260);assert.equal(n.stats.encodes,4);
  console.log('PASS a resize or slider event that changes nothing keeps the clear view, which still comes first');

  // The panel really got wider: the clear view keeps its place meanwhile.
  z2.previewBox.clientWidth=60;const was=[z2.detailImage,z2.detailBack].find(visible),left=parseFloat(was.style.left);
  events.resize();await wait(115);
  assert(visible(was));assert.notEqual(parseFloat(was.style.left),NaN);assert(Math.abs(parseFloat(was.style.left)-left)<=20);
  await encoded(n,5);assert.equal(clear(),'5');
  // Zooming while a change is still to be drawn: that view goes first too.
  switchTo(z2,4);z2.zoomSlider.value=95;z2.zoomSlider.fire('input');
  await until(()=>n.stats.encodes>=6);await until(()=>clear()==='6');
  await encoded(n,7);await wait(260);assert.equal(n.stats.encodes,7);
  console.log('PASS a real resize keeps the clear view until the new one, and a new zoom during a change goes first');

  // 100% from a double click does not sit on a slider tick. The slider
  // reporting that tick again must not move the zoom.
  z2.previewBox.getBoundingClientRect=()=>({left:0,top:0});
  z2.fit.fire();
  for(const t of [0,150]){await wait(t?90:0);z2.previewBox.fire('pointerdown',{button:0,pointerId:1,clientX:20,clientY:16});z2.previewBox.fire('pointerup',{button:0,pointerId:1,clientX:20,clientY:16});}
  const label=z2.zoomLabel.textContent;z2.zoomSlider.fire('change');assert.equal(z2.zoomLabel.textContent,label);
  console.log('PASS the zoom slider reporting where it already is leaves the zoom alone');
  await wait(300);process.exit(0);
})().catch(e=>{console.error(e);process.exitCode=1;});
