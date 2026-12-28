'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'triangle',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({dotShape:'triangle'}).dotShape,'triangle');
// Pixel-aligned screens below 12 px round every cell alike, as for the
// other shapes, so those are checked at 45°.
for(const spacing of [3,6,12,20,30])for(const angle of spacing<12?[45]:[0,45])for(const l of [30,90,128,180,220,245]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle}))-target)<.008,spacing+' '+angle+' '+l);
}
console.log('PASS Triangle dots hold the mean tone within 0.8% from 3 to 30 px');

// At 0° 40 px and light tones: the dot is wide at the bottom, a point at
// the top, and its top half has less ink than its bottom half.
const m=mask(flat(80,80,Math.round(255*.85)),{spacing:40,angle:0});
const row=y=>{let n=0;for(let x=0;x<40;x++)if(m[y*80+x]>127)n++;return n;};
let top=0,bottom=0,first=-1,last=-1;
for(let y=0;y<40;y++){const n=row(y);if(n){if(first<0)first=y;last=y;}if(y<20)top+=n;else bottom+=n;}
assert(first>=0&&row(first+1)<row(last-1)/2,first+' '+last+' '+row(first+1)+' '+row(last-1));
assert(bottom>top*2,top+' '+bottom);
console.log('PASS a light Triangle dot points up the screen with its base below');

// Skipping the far 4x4 samples keeps every result: compare with an
// engine that always samples.
const fs=require('fs'),vm=require('vm'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'../engine/halftone.js'),'utf8').replace('reach=(triangle?2.75:','reach=(triangle?1e9:');
assert.notEqual(code,fs.readFileSync(path.join(__dirname,'../engine/halftone.js'),'utf8'));
const mod={exports:{}};vm.runInNewContext(code,{module:mod,exports:mod.exports,require,Math,Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array,Uint8ClampedArray,Map,WeakMap,Set,Array,Object,Number,String,Error,TypeError,RangeError,JSON,Infinity,NaN,isFinite,Symbol,Date,console,Buffer});
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,7,9.5])for(const angle of [0,30,75])assert.deepEqual(mod.exports.renderMask(ramp,{dotShape:'triangle',spacing,angle}).data,e.renderMask(ramp,{dotShape:'triangle',spacing,angle}).data,spacing+' '+angle);
console.log('PASS skipping far samples matches an engine that samples every Triangle pixel');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'triangle',spacing:5.5,angle:25},{dotShape:'triangle',spacing:13,angle:70,jitter:40,twist:50,wave:30},{dotShape:'triangle',spacing:16,angle:10,hybrid:20}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Triangle crops match full renders, with jitter, twist, wave and hybrid');

(async()=>{
  assert.match(html,/Star \/ 星形點<\/sp-menu-item><sp-menu-item>Triangle \/ 三角點<\/sp-menu-item>(<sp-menu-item>Woven \/ 編織點<\/sp-menu-item>)?<\/sp-menu>/);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  u.dotShape.selectedIndex=9;u.dotShape.fire('change');
  for(const id of ['ellipseRow','ringRow','crossRow','starRow','squareRow','diamondRow','hexRow'])assert.equal(u[id].style.display,'none',id);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'triangle'}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Triangle');
  u.reset.fire();assert.equal(u.dotShape.selectedIndex,0);
  console.log('PASS the panel picks Triangle, drives the preview and layer name, and Reset returns to Round');
})().catch(e=>{console.error(e);process.exitCode=1;});
