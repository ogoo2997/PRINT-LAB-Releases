'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const gray=(l,w=60,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const base={screen:'line',spacing:6,angle:0,contrast:0};
const mask=(src,opts)=>e.renderMask(src,{...base,...opts}).data;
const q=e.settings({wave:140,waveLength:3});
assert.deepEqual([q.wave,q.waveLength,e.DEFAULTS.wave,e.DEFAULTS.waveLength],[100,8,0,40]);
assert.deepEqual([e.settings({wave:'x',waveLength:12.6}).wave,e.settings({waveLength:12.6}).waveLength],[0,13]);
console.log('PASS settings clamp wave to 0-100% and wavelength to 8-200 px with flat defaults');

// Wave 0 is the plain screen. A horizontal wavy line shifts each column
// sideways but keeps every column's coverage, and repeats each wavelength.
const mid=gray(128);
assert.deepEqual(mask(mid,{wave:0,waveLength:17}),mask(mid,{}));
assert.deepEqual(mask(mid,{screen:'hatch',wave:0}),mask(mid,{screen:'hatch'}));
const wavy=mask(mid,{wave:50,waveLength:30});
assert.notDeepEqual(wavy,mask(mid,{}));
const col=x=>{let s=0;for(let y=0;y<60;y++)s+=wavy[y*60+x];return s;};
const flat=col(0);
for(let x=0;x<60;x++)assert(Math.abs(col(x)-flat)<=255*1.2,x);
for(let y=0;y<60;y++)for(let x=0;x<30;x++)assert(Math.abs(wavy[y*60+x]-wavy[y*60+x+30])<=1);
console.log('PASS zero wave is unchanged, and waves shift each cross-section sideways and repeat per wavelength');

const field=gray(0,240);
for(const screen of ['line','hatch'])for(const wave of [30,100])for(const waveLength of [8,40,200])for(const angle of [0,30,90]){
  for(const l of [255,200,128,40,0]){
    field.luma.fill(l);
    const data=mask(field,{screen,wave,waveLength,angle});
    const mean=data.reduce((s,a)=>s+a,0)/data.length;
    assert(Math.abs(mean-(255-l))<2.5,[screen,wave,waveLength,angle,l,mean]+'');
    if(l===0||l===255)assert(data.every(a=>a===255-l));
  }
}
console.log('PASS 180 wavy line and crosshatch fields keep mean coverage within 2.5 steps and exact endpoints');

const layer={mode:'layer',width:131,height:83};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%131)*2+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i<200||i%23===0?0:255-(i*17)%90);
for(const view of [{left:37,top:11,width:61,height:47},{left:100,top:60,width:31,height:23}]){
  for(const options of [{...base,wave:60,waveLength:25},{...base,screen:'hatch',angle:30,wave:100,waveLength:9}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
    assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
  }
}
console.log('PASS wavy crops match full renders with transparency');
