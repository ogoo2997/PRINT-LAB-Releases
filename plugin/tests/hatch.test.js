'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const params={screen:'hatch',spacing:6,angle:45,contrast:0,ink:'#000000'};
const gray=(l,w=48,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const mask=(src,opts)=>e.renderMask(src,{...params,...opts}).data;
const q=e.settings({screen:'hatch',hatchLayers:7});
assert.deepEqual([q.screen,q.hatchLayers,e.DEFAULTS.hatchLayers],['hatch',3,3]);
assert.equal(e.settings({hatchLayers:1.2}).hatchLayers,2);
assert.equal(e.settings({hatchLayers:'x'}).hatchLayers,3);
console.log('PASS settings accept the crosshatch screen and clamp layers to 2-3');

// Light tones are plain Line Screen stripes. Darker tones add crossing lines.
const light=gray(230,60);
for(const angle of [0,45,90,135]){
  const lines=e.renderMask(light,{...params,screen:'line',angle}).data,hatch=mask(light,{angle});
  const covered=m=>m.reduce((s,a)=>s+a,0)/m.length;
  assert(Math.abs(covered(lines)-covered(hatch))<1,angle);
}
const horizontal=mask(gray(80,60),{angle:0,hatchLayers:2});
const rowInk=y=>horizontal.slice(y*60,y*60+60).reduce((s,a)=>s+a,0);
const colInk=x=>{let s=0;for(let y=0;y<60;y++)s+=horizontal[y*60+x];return s;};
assert(Math.max(...[0,1,2,3,4,5].map(rowInk))-Math.min(...[0,1,2,3,4,5].map(rowInk))>2000);
assert(Math.max(...[0,1,2,3,4,5].map(colInk))-Math.min(...[0,1,2,3,4,5].map(colInk))>2000);
for(let y=0;y<54;y++)for(let x=0;x<54;x++)assert.equal(horizontal[y*60+x],horizontal[(y+6)*60+x+6]);
console.log('PASS light tones match single lines, and mid tones cross horizontal and vertical stripes on one period');

const field=gray(0,240);
for(const hatchLayers of [2,3])for(const spacing of [2,3.5,6,12])for(const angle of [0,30,45,90,135,180]){
  let last=-1;
  for(const l of [255,240,200,160,128,96,64,32,8,0]){
    field.luma.fill(l);
    const data=mask(field,{spacing,angle,hatchLayers});
    const mean=data.reduce((s,a)=>s+a,0)/data.length;
    assert(Math.abs(mean-(255-l))<1.5,'tone '+[hatchLayers,spacing,angle,l,mean]);
    assert(mean>=last-0.01);last=mean;
    if(l===0||l===255)assert(data.every(a=>a===255-l));
  }
}
console.log('PASS 480 uniform fields keep mean coverage within 1.5 8-bit steps, grow with darkness and hit exact endpoints');

const layer={mode:'layer',width:131,height:83};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%131)*2+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i<200||i%23===0?0:255-(i*17)%90);
for(const view of [{left:37,top:11,width:61,height:47},{left:0,top:0,width:20,height:14},{left:100,top:60,width:31,height:23}]){
  for(const options of [{...params},{...params,spacing:9,angle:30,hatchLayers:2},{...params,spacing:4,bleed:30}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
    if(!options.bleed)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
  }
}
const m=e.renderMask(layer,params),r=e.render(layer,params);
assert.equal(m.screen,'hatch');assert.equal(r.screen,'hatch');
const small=e.renderPreview(layer,params,{outWidth:44,outHeight:28});
assert.equal(small.width,44);assert.equal(small.height,28);
console.log('PASS crops match full renders with transparency and ink texture, results carry the hatch screen tag');
