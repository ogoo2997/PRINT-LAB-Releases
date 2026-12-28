'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'triangle',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).triangleFlip,false);assert.equal(e.settings({triangleFlip:true}).triangleFlip,true);assert.equal(e.settings({triangleFlip:'yes'}).triangleFlip,false);
// Off is the v0.5.107 triangle; other shapes ignore it.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,9,14])assert.deepEqual(mask(ramp,{spacing,triangleFlip:false}),mask(ramp,{spacing}));
assert.deepEqual(e.renderMask(ramp,{dotShape:'hex',triangleFlip:true}).data,e.renderMask(ramp,{dotShape:'hex'}).data);
for(const spacing of [3,6,12,20,30])for(const angle of spacing<12?[45]:[0,45])for(const l of [30,90,128,180,220,245]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle,triangleFlip:true}))-target)<.008,spacing+' '+angle+' '+l);
}
console.log('PASS Alternate is off by default, leaves other shapes alone and holds the mean tone within 0.8%');

// At 0° 40 px and 85% paper: the first cell points up, the next one to
// the right and the one below point down, like a checkerboard.
const m=mask(flat(120,120,Math.round(255*.85)),{spacing:40,angle:0,triangleFlip:true});
const half=(cx,cy,top)=>{let n=0;for(let y=cy*40+(top?0:20);y<cy*40+(top?20:40);y++)for(let x=cx*40;x<cx*40+40;x++)if(m[y*120+x]>127)n++;return n;};
const up=(cx,cy)=>half(cx,cy,false)>2*half(cx,cy,true),down=(cx,cy)=>half(cx,cy,true)>2*half(cx,cy,false);
assert(up(0,0)&&down(1,0)&&down(0,1)&&up(1,1)&&up(2,0),[half(0,0,true),half(0,0,false),half(1,0,true),half(1,0,false)].join());
console.log('PASS Alternate points every other triangle down in a checkerboard');

const fs=require('fs'),vm=require('vm'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'../engine/halftone.js'),'utf8').replace('reach=(triangle?2.75:','reach=(triangle?1e9:');
const mod={exports:{}};vm.runInNewContext(code,{module:mod,exports:mod.exports,require,Math,Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array,Uint8ClampedArray,Map,WeakMap,Set,Array,Object,Number,String,Error,TypeError,RangeError,JSON,Infinity,NaN,isFinite,Symbol,Date,console,Buffer});
for(const spacing of [4,7,9.5])for(const angle of [0,30,75])assert.deepEqual(mod.exports.renderMask(ramp,{dotShape:'triangle',triangleFlip:true,spacing,angle}).data,e.renderMask(ramp,{dotShape:'triangle',triangleFlip:true,spacing,angle}).data,spacing+' '+angle);
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{spacing:5.5,angle:25},{spacing:13,angle:70,jitter:40,twist:50,wave:30},{spacing:16,angle:10}]){
  const o={dotShape:'triangle',triangleFlip:true,...options},full=e.render(layer,o),crop=e.renderPreview(layer,o,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Alternate skips only where all samples agree, and crops match full renders');

(async()=>{
  assert.match(html,/id="hexRow"[^]*id="triangleRow" class="row"><div id="triangleFlip"[^>]*aria-pressed="false">⇅ 上下交錯<\/div>[^]*id="jitterControls"/);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  assert.equal(u.triangleRow.style.display,'none');
  u.dotShape.selectedIndex=9;u.dotShape.fire('change');assert.equal(u.triangleRow.style.display,'flex');assert.equal(u.hexRow.style.display,'none');
  u.triangleFlip.fire();assert.equal(u.triangleFlip.attributes['aria-pressed'],'true');assert.equal(u.triangleFlip.textContent,'✓ ⇅ 上下交錯');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'triangle',triangleFlip:true}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Triangle Alt');
  u.lookUndo.fire();assert.equal(u.triangleFlip.attributes['aria-pressed'],'false');
  u.lookRedo.fire();assert.equal(u.triangleFlip.attributes['aria-pressed'],'true');
  u.dotShape.selectedIndex=7;u.dotShape.fire('change');assert.equal(u.triangleRow.style.display,'none');
  u.dotShape.selectedIndex=9;u.dotShape.fire('change');
  u.reset.fire();assert.equal(u.triangleFlip.attributes['aria-pressed'],'false');assert.equal(u.triangleRow.style.display,'none');
  console.log('PASS the Alternate switch shows only for Triangle, drives the preview, layer name and undo, and Reset turns it off');
})().catch(e=>{console.error(e);process.exitCode=1;});
