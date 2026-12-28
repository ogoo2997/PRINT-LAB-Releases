'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),e=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const tile=e.paperTile(e.stocks[5],fs.readFileSync(path.join(__dirname,'../assets/paper/handmade.bin')));
const stock={hex:'#DCB982',texture:e.paperTexture(tile,155,73)};
const params={ink:'#254E89',screen:'solid'};
async function start(opts={}){
  f=photoshop({selection:true,...opts});
  return host.capture(undefined,'layer',true);
}
function editable(src,paper,pair=false){
  if(pair)return host.applyPair(src,e.renderPairPlates(src,e.pairDefaults(),false),'editable',undefined,paper);
  return host.applyEditable(src,e.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,paper);
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.selection,f.initial.selection);
  assert.deepEqual(f.state.layers.slice(0,f.initial.layers.length),f.initial.layers);
}
(async()=>{
  const sample={width:63,height:49,mode:'layer',luma:new Uint8Array(3087),alpha:new Uint8Array(3087)};
  for(let y=6;y<46;y++)for(let x=3;x<54;x++){
    sample.alpha[y*63+x]=(x*9+y*21)%256;sample.luma[y*63+x]=(x*13+y)%256;
  }
  const pair=e.pairDefaults();pair[0].offsetX=-6;pair[1].offsetY=7;pair[1].bleed=42;
  const out=e.renderClearPair(sample,pair),white=e.renderPair(sample,pair);
  const [a,b]=e.renderPairPlates(sample,pair,false).map(p=>p.result.data);
  for(let i=0;i<a.length;i++){
    const x=i%63-out.left,y=Math.floor(i/63)-out.top;
    if(x<0||x>=out.width||y<0||y>=out.height){assert.equal(a[i]+b[i],0);continue;}
    const j=4*(y*out.width+x),alpha=out.data[j+3];
    assert.equal(alpha,Math.round(a[i]+b[i]-a[i]*b[i]/255));
    for(let c=0;c<3;c++){
      const flat=Math.round(out.data[j+c]*alpha/255+255-alpha);
      assert(Math.abs(flat-white.data[3*i+c])<=1);
    }
  }
  pair[0].offsetX=64;
  assert.throws(()=>e.renderClearPair(sample,pair),/Ink A/);
  assert.throws(()=>e.renderClearPair(sample,e.pairDefaults().map(p=>({...p,density:0}))),/沒有可輸出/);
  console.log('PASS transparent Two Color Riso uses the shifted union, blends once within one RGB level of white proof and rejects empty output');

  const big={width:2049,height:525,mode:'layer',alpha:new Uint8Array(2049*525),luma:new Uint8Array(2049*525)};
  const bands=[],texture={strength:73,render(view){bands.push(view);return stock.texture.render(view);}};
  const rgb=e.renderPreview(big,{screen:'solid',paper:stock.hex},{},texture);
  assert.equal(bands.length,2);
  assert(bands.every(v=>v.width*v.height<=1048576));
  const ref=stock.texture.render(big).data;
  for(let i=0;i<ref.length;i++){
    const base=[220,185,130][i%3],lit=Math.min(255,Math.max(0,base+2*(ref[i]-128)));
    assert.equal(rgb.data[i],Math.round(base+(lit-base)*.73));
  }
  console.log('PASS full-size paper uses bounded bands with no repeated or missing texture rows across a 2049 px sheet');

  for(const pair of [false,true])for(const opt of [{background:true,noDefaultMask:true},{nested:true,rename:true}]){
    let src=await start(opt);
    src=await editable(src,stock,pair);
    const layers=f.state.layers.slice(f.initial.layers.length+1,-1);
    assert.deepEqual(layers.map(l=>l.name),['Paper','Paper Texture',...pair?['Ink 01 — #F47014','Ink 02 — #254E89']:['Ink']]);
    assert.deepEqual(layers[0].color,[220,185,130]);assert(!layers[0].hasUserMask);
    const t=layers[1];
    assert(t.group);assert.equal(t.mode._value,'linearLight');assert.equal(t.opacity,186);
    assert.deepEqual(t.texture,stock.texture.render(src).data);
    assert(layers.slice(2).every(l=>l.mode._value==='multiply'&&l.hasUserMask));
    const original=structuredClone(f.state.layers);
    await editable(src,{clear:true},pair);
    assert.deepEqual(f.state.layers.slice(0,original.length),original);
    assert.deepEqual(f.state.layers.slice(original.length+1,-1).map(l=>l.name),layers.slice(2).map(l=>l.name));
    assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true,true]);clean();
  }
  console.log('PASS standalone groups verify clipped stock below one or two Multiply fills and allow paperless groups above previous work');

  for(const opt of [{ignoreClip:true},{lostClip:true},{ignoreOpacity:true},{badBounds:true},{fail:'textureStart'},
    {cancel:'textureStart'},{fail:'write',at:2},{fail:'restore'},{wrongOrder:true},{missingMask:true}]){
    const src=await start(opt);
    await assert.rejects(editable(src,stock,true));
    assert.deepEqual(f.stats.commits,[false]);assert.deepEqual(f.state,f.initial);clean();
  }
  for(const opt of [{missingMask:true},{wrongID:'Ink'}]){
    const src=await start(opt);
    await assert.rejects(editable(src,{clear:true}));
    assert.deepEqual(f.state,f.initial);clean();
  }
  console.log('PASS clip loss during grouping, bad bounds, second mask, cancellation and failed marquee restore roll back the entire group');

  for(const opt of [{badBounds:true},{fail:'putRGBA'},{fail:'restore'},{cancel:'putRGBA'}]){
    const src=await start(opt),frame={...e.renderPixelInk(src,params),components:4};
    await assert.rejects(host.apply(src,frame,'PRINT LAB — Solid Ink'));
    assert.deepEqual(f.stats.commits,[false]);assert.deepEqual(f.state,f.initial);clean();
  }
  const src=await start(),frame={...e.renderPixelInk(src,params),components:4};
  await assert.rejects(host.apply(src,{...frame,left:-1},'test'),/尺寸/);
  await assert.rejects(editable(src,{...stock,texture:{...texture,strength:101}}),/參數/);
  f.state.history++;
  await assert.rejects(host.apply(src,frame,'test'),/重新讀取/);
  assert.deepEqual(f.stats.commits,[]);clean();
  console.log('PASS transparent Quick Apply restores selection and aborts on stale source, invalid crop, cancellation or write failure');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Module._load=orig;});
