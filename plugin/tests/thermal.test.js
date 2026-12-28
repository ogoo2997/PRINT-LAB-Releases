'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{screen:'thermal',contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
const q=e.settings({screen:'thermal',fade:140,streaks:-3,thermalSeed:0});
assert.deepEqual([q.screen,q.fade,q.streaks,q.thermalSeed],['thermal',100,0,1]);
const ramp={width:256,height:40,luma:Uint8Array.from({length:256*40},(_,i)=>i%256)};
for(const ditherCell of [1,3])assert.deepEqual(mask(ramp,{ditherCell}),e.renderMask(ramp,{screen:'dither',contrast:0,ditherCell}).data);
console.log('PASS settings clamp, and zero fade and dead dots equal Bitmap Dither');

const black=flat(400,600,0);
const faded=mask(black,{fade:100,thermalSeed:5});
// Rows fade as whole lines: every pixel in a row shares one level.
for(let y=0;y<600;y++){const row=faded.subarray(y*400,(y+1)*400);assert(row.every(a=>a===row[0]));}
const levels=[...Array(600)].map((_,y)=>faded[y*400]);
assert(Math.min(...levels)>=Math.floor(255*.25)&&Math.max(...levels)<=255);
assert(Math.max(...levels)-Math.min(...levels)>60);
// Bands are smooth: neighbouring rows differ by little.
for(let y=1;y<600;y++)assert(Math.abs(levels[y]-levels[y-1])<=12);
assert(mean(mask(black,{fade:40,thermalSeed:5}))>mean(faded));
assert.notDeepEqual(faded,mask(black,{fade:100,thermalSeed:6}));
console.log('PASS fade forms smooth horizontal bands, scales with strength and follows the seed');

const dead=mask(black,{streaks:100,thermalSeed:9,ditherCell:2});
const cols=[...Array(400)].map((_,x)=>dead[x]===0);
for(let x=0;x<400;x++)for(let y=0;y<600;y+=37)assert.equal(dead[y*400+x]===0,cols[x]);
for(let x=0;x<400;x+=2)assert.equal(cols[x],cols[x+1]);
const share=cols.filter(Boolean).length/400;
assert(share>.02&&share<.12,String(share));
assert(mask(black,{streaks:30,thermalSeed:9,ditherCell:2}).filter((a,i)=>i<400&&a===0).length<cols.filter(Boolean).length);
console.log('PASS dead heating elements leave whole white columns one cell wide');

const layer={mode:'layer',width:333,height:120};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*13)%256);
layer.alpha=layer.luma.map((v,i)=>i<500||i%17===0?0:(i*29)%256);
const view={left:80,top:31,width:150,height:70};
for(const options of [{screen:'thermal',fade:70,streaks:40,thermalSeed:3},{screen:'thermal',ditherCell:2,fade:30,streaks:80,bleed:25}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
  if(!options.bleed)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
}
console.log('PASS crops match full renders with transparency, and alpha never exceeds the source');
