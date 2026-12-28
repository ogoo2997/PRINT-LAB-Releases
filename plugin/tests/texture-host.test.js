'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),engine=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const texture=engine.paperTexture(engine.paperTile(engine.stocks[1],
  fs.readFileSync(path.join(__dirname,'../assets/paper/news.bin'))),125,63);
const params={ink:'#254E89',screen:'solid'};
async function start(opts={}){
  f=photoshop({selection:true,...opts});
  return host.capture(undefined,'layer',true);
}
function apply(src,tex=texture,hex='#D9D2CB'){return host.applyPaper(src,hex,undefined,tex);}
function ink(src,mask=false){
  return mask?host.applyMaskedInk(src,engine.renderMask(src,params),params):
    host.applyInk(src,engine.renderPixelInk(src,params),params);
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
}
function unchanged(before){assert.deepEqual(f.state,before);clean();}
function sheet(){return f.state.layers.find(l=>l.name==='Paper Texture');}
(async()=>{
  for(const opts of [{},{background:true,noDefaultMask:true},{nested:true,rename:true}]){
    for(const masked of [true,false]){
      let src=await apply(await start(opts));
      const layer=sheet(),saved=structuredClone(layer);
      assert.equal(layer.group,true);
      assert.equal(layer.mode._value,'linearLight');
      assert.equal(layer.opacity,161);
      assert.deepEqual(layer.texture,texture.render(src).data);
      src=await ink(src,masked);
      src=await ink(src,!masked);
      assert.deepEqual(f.state.layers.slice(-5).map(x=>x.name),
        ['Paper','Paper Texture','Ink 01 — #254E89','Ink 02 — #254E89','PRINT LAB']);
      assert.deepEqual(sheet(),saved);
      assert.deepEqual(f.state.selected,f.initial.selected);
      assert.deepEqual(f.state.selection,f.initial.selection);
      assert.deepEqual(f.stats.commits,[true,true,true]);
      assert.equal(f.stats.reads,1);
      clean();
    }
  }
  console.log('PASS paper-first stack clips a single texture to the fill and accepts either first plate above it');

  let src=await ink(await ink(await start()),true);
  const title={layerID:93,name:'Title',layerSection:'layerSectionContent',layerKind:3};
  f.state.layers.push(title);
  const old=structuredClone(f.state.layers);
  src=await apply(src);
  const first=structuredClone(sheet());
  const paper=f.state.layers.find(l=>l.name==='Paper');
  assert.deepEqual(f.state.layers.filter(l=>l!==paper&&l!==sheet()),old);
  const other=engine.paperTexture(engine.paperTile(engine.stocks[2],
    fs.readFileSync(path.join(__dirname,'../assets/paper/cold.bin'))),77,90);
  src=await apply(src,other,'#AABBDD');
  assert.equal(sheet().layerID,first.layerID);
  assert.deepEqual(sheet().texture,other.render(src).data);
  assert.deepEqual(paper.color,[170,187,221]);
  assert.deepEqual(f.state.layers.filter(l=>l!==paper&&l!==sheet()),old);
  src=await apply(src,null);
  assert.equal(sheet().opacity,0);
  assert.deepEqual(sheet().texture,other.render(src).data);
  src=await apply(src);
  assert.deepEqual(sheet(),first);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper Texture').length,1);
  assert.deepEqual(f.stats.commits,Array(6).fill(true));
  clean();
  console.log('PASS retrofitting, swapping and muting stock leave edited plates, text and all existing IDs in order');

  // Reopen with fresh IDs, a raw source beneath Paper and hidden texture.
  const layers=structuredClone(f.state.layers);
  await start();
  layers.forEach(l=>l.layerID+=300);
  layers.splice(layers.findIndex(l=>l.name==='Paper'),0,
    {layerID:72,name:'inside paper',layerSection:'layerSectionContent',layerKind:1});
  f.state.layers=layers;f.state.selected=[72];
  sheet().visible=false;
  src=await host.capture(undefined,'layer',true);
  const snapshot=structuredClone(f.state);
  await assert.rejects(apply(src),/Paper Texture/);
  unchanged(snapshot);
  await ink(src);
  assert.equal(f.state.layers.at(-3).name,'Ink 03 — #254E89');
  assert.deepEqual(f.state.layers.filter(l=>l.name!=='Ink 03 — #254E89'),snapshot.layers);
  assert.deepEqual(f.state.selected,[72]);
  clean();
  console.log('PASS simulated PSD reopen rechecks IDs, preserves hidden texture and a source below Paper, and blocks texture overwrite');

  src=await apply(await start({percentOpacity:true}));
  assert.deepEqual(sheet().opacity,{_unit:'percentUnit',_value:63});
  const active=sheet();
  f.state.selected=[active.layerID];
  await assert.rejects(host.capture(undefined,'layer',true),/剪裁|原始/);
  assert.equal(f.stats.reads,1);
  f.state.selected=[2];
  f.state.history++;
  const stale=structuredClone(f.state);
  await assert.rejects(apply(src,other),e=>e.staleSource);
  unchanged(stale);
  console.log('PASS percent opacity readback, generated texture as source and stale re-application are handled safely');

  for(const change of ['duplicate','orphan','below','between','clipping','mask','effect','blend','type']){
    const s=await apply(await ink(await start()));
    const a=f.state.layers,t=sheet(),i=a.indexOf(t);
    if(change==='duplicate')a.splice(i,0,{...t,layerID:92});
    if(change==='orphan')a.splice(i-1,1);
    if(change==='below')a.splice(i-1,0,...a.splice(i,1));
    if(change==='between')a.splice(i,0,{...a[i+1],name:'Ink 09 — #FF0000',layerID:91});
    if(change==='clipping')t.group=false;
    if(change==='mask')t.hasUserMask=true;
    if(change==='effect')t.layerEffects={dropShadow:{enabled:true}};
    if(change==='blend')t.mode._value='multiply';
    if(change==='type')t.layerKind=11;
    const before=structuredClone(f.state);
    await assert.rejects(ink(s),/PRINT LAB/);
    await assert.rejects(apply(s),/PRINT LAB/);
    assert.deepEqual(f.stats.commits,[true,true]);
    unchanged(before);
  }
  console.log('PASS duplicate, missing, misplaced, unbound or incompatible texture layers stop both operations before history');

  for(const opts of [{fail:'textureMode'},{ignoreBlend:true},{ignoreClip:true},{ignoreOpacity:true},
    {fail:'clipTexture'},{fail:'textureStart'},{cancel:'textureStart'},{badBounds:true},{fail:'restore'},{misplace:true}]){
    const s=await host.applyPaper(await start(),'#BBBBBB');
    const before=structuredClone(f.state);
    Object.assign(f.options,opts);
    await assert.rejects(apply(s));
    assert.deepEqual(f.stats.commits,[true,false]);
    unchanged(before);
  }
  for(const lock of ['protectAll','protectPosition','protectTransparency','protectComposite']){
    const s=await apply(await start());
    sheet().layerLocking={[lock]:true};
    const before=structuredClone(f.state);
    await assert.rejects(apply(s,other),/鎖定/);
    unchanged(before);
  }
  console.log('PASS clipping, placement, opacity, blend, bounds, cancellation, locks and selection failures roll back the complete paper action');

  src=await apply(await start({width:1500,height:756}));
  assert(f.stats.calls.includes('textureContinue'));
  assert.deepEqual(sheet().texture,texture.render(src).data);
  const before=structuredClone(f.state);
  f.options.fail='textureContinue';
  await assert.rejects(apply(src,other),/textureContinue/);
  unchanged(before);
  assert.deepEqual(f.stats.commits,[true,false]);
  console.log('PASS multiple bands exactly match one render and a failed subsequent band restores prior texture, color and selection');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=orig;});
