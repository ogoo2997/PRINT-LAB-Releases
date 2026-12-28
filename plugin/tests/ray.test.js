'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const gray=(l,w=61,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const base={screen:'ray',rays:24,angle:0,contrast:0};
const mask=(src,opts)=>e.renderMask(src,{...base,...opts}).data;
const q=e.settings({screen:'ray',rays:3});
assert.deepEqual([q.screen,q.rays,e.settings({rays:1e4}).rays,e.DEFAULTS.rays],['ray',8,720,120]);
console.log('PASS settings accept sunburst rays and clamp the count to 8-720');

// Rays point at the centre: ink is constant along each ray far enough out,
// the angle rotates them, and the pattern has the rays' rotational symmetry.
const mid=gray(128,121);
const sun=mask(mid,{});
const at=(m,x,y)=>m[y*121+x];
for(let y=0;y<121;y++)for(let x=0;x<121;x++){
  assert.equal(at(sun,x,y),at(sun,y,x));
  assert.equal(at(sun,x,y),at(sun,120-x,y));
}
assert.equal(at(sun,110,60),255);
assert.equal(at(sun,60+50,60+Math.round(50*Math.tan(Math.PI/24))),0);
const turned=mask(mid,{angle:7.5});
assert.notDeepEqual(sun,turned);
assert.deepEqual(mask(mid,{angle:15}),sun);
console.log('PASS rays are symmetric, pass through the centre and rotate with the angle');

const field=gray(0,240);
for(const rays of [48,120,720])for(const [centerX,centerY] of [[50,50],[0,100]])for(const angle of [0,33]){
  for(const l of [255,220,128,64,0]){
    field.luma.fill(l);
    const data=mask(field,{rays,centerX,centerY,angle});
    const mean=data.reduce((s,a)=>s+a,0)/data.length;
    assert(Math.abs(mean-(255-l))<3,[rays,centerX,centerY,angle,l,mean]+'');
    if(l===0||l===255)assert(data.every(a=>a===255-l));
  }
}
console.log('PASS 60 uniform fields keep mean coverage within 3 steps, including the dense centre, with exact endpoints');

const layer={mode:'layer',width:131,height:83};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%131)*2+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i<200||i%23===0?0:255-(i*17)%90);
for(const view of [{left:37,top:11,width:61,height:47},{left:100,top:60,width:31,height:23}]){
  for(const options of [{...base},{...base,rays:300,angle:20,centerX:10,centerY:90},{...base,bleed:30}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
    if(!options.bleed)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
  }
}
assert.equal(e.renderMask(layer,base).screen,'ray');
console.log('PASS sunburst crops match full renders with transparency and ink texture');
