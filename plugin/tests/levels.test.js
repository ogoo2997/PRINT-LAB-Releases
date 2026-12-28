'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
const q=e.settings({contrast:0});
assert.equal(e.settings({blackPoint:300}).blackPoint,250);assert.equal(e.settings({whitePoint:2}).whitePoint,5);
assert.equal(e.settings({blackPoint:120,whitePoint:100}).whitePoint,125);
// Defaults keep every tone; black and white points stretch before the rest.
for(let l=0;l<=255;l+=17)assert.equal(e.tone(l/255,{...q,blackPoint:0,whitePoint:255}),e.tone(l/255,q));
const lv={...q,blackPoint:40,whitePoint:200};
assert.equal(e.tone(40/255,lv),1);assert.equal(e.tone(20/255,lv),1);assert.equal(e.tone(200/255,lv),0);assert.equal(e.tone(230/255,lv),0);
assert(Math.abs(e.tone(120/255,lv)-e.tone(.5,q))<1e-12);
// Invert applies after levels: the black point still prints as paper then.
assert.equal(e.tone(30/255,{...lv,invert:true}),0);
console.log('PASS black and white points stretch the source before invert, contrast and the rest, and defaults change nothing');

// Auto levels ignore 0.5 % specks and transparent pixels.
const w=100,h=40,luma=new Uint8Array(w*h),alpha=new Uint8Array(w*h).fill(255);
for(let i=0;i<w*h;i++)luma[i]=60+Math.round(140*(i%w)/(w-1));
luma[0]=0;luma[1]=255;for(let i=w;i<2*w;i++){luma[i]=5;alpha[i]=0;}
assert.deepEqual(e.autoLevels({width:w,height:h,luma,alpha}),{blackPoint:60,whitePoint:200});
assert.deepEqual(e.autoLevels({width:2,height:1,luma:Uint8Array.from([128,128])}),{blackPoint:128,whitePoint:133});
assert.deepEqual(e.autoLevels({width:2,height:1,luma:Uint8Array.from([0,9]),alpha:new Uint8Array(2)}),{blackPoint:0,whitePoint:255});
// Masks with levels match the plain mask of a pre-stretched source.
const flat=l=>({width:60,height:60,luma:new Uint8Array(3600).fill(l)});
for(const screen of ['dot','line','grain','dither','stipple'])
  assert.deepEqual(e.renderMask(flat(72),{screen,ditherPattern:'floyd',blackPoint:40,whitePoint:200}).data,e.renderMask(flat(51),{screen,ditherPattern:'floyd'}).data,screen);
console.log('PASS Auto Levels skips specks and transparency, and every screen follows the stretched tone');

(async()=>{
  assert.match(html,/id="toneControls"[^]*id="blackPoint"[^]*id="whitePoint"[^]*id="autoLevels"[^]*id="contrast"/);
  const W=20,H=16,data=Uint8Array.from({length:W*H*3},(_,i)=>80+(i/3|0)%W*5);
  const f=fixture({selection:true,pixels:{w:W,h:H,n:3,data}}),u=f.els;
  u.autoLevels.fire();assert.equal(u.blackPointN.value,'0');
  await load(f);
  u.autoLevels.fire('keydown',{key:'Enter'});
  assert.equal(u.blackPointN.value,'80');assert.equal(u.whitePointN.value,'175');assert.match(u.status.textContent,/80–175/);
  u.whitePointN.value='60';u.whitePointN.fire('change');assert.equal(u.whitePointN.value,'85');
  u.reset.fire();assert.equal(u.blackPointN.value,'0');assert.equal(u.whitePointN.value,'255');
  // Two Color: each plate keeps its own levels.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.plateB.fire();u.autoLevels.fire();assert.equal(u.blackPointN.value,'80');
  u.plateA.fire();assert.equal(u.blackPointN.value,'0');
  console.log('PASS Auto Levels needs a source, sets the sliders, keeps white above black, resets, and stays per plate');
})().catch(e=>{console.error(e);process.exitCode=1;});
