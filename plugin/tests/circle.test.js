'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const gray=(l,w=60,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const base={screen:'circle',spacing:6,contrast:0};
const mask=(src,opts)=>e.renderMask(src,{...base,...opts}).data;
const q=e.settings({screen:'circle',centerX:130,centerY:-5});
assert.deepEqual([q.screen,q.centerX,q.centerY,e.DEFAULTS.centerX,e.DEFAULTS.centerY],['circle',100,0,50,50]);
console.log('PASS settings accept concentric rings and clamp the centre to 0-100%');

// Rings are symmetric about the centre, and every pixel at the same radius
// gets the same ink. A moved centre moves the pattern with it.
const mid=gray(128,61);
const ring=mask(mid,{centerX:50,centerY:50});
const at=(m,x,y)=>m[y*61+x];
for(let y=0;y<61;y++)for(let x=0;x<61;x++){
  assert.equal(at(ring,x,y),at(ring,60-x,y));
  assert.equal(at(ring,x,y),at(ring,y,x));
}
assert.equal(at(ring,30,30),255);
const shifted=mask(mid,{centerX:0,centerY:0});
assert.notDeepEqual(ring,shifted);
const big=gray(128,122);
const moved=e.renderMask(big,{...base,centerX:25,centerY:25}).data;
for(let y=0;y<61;y++)for(let x=0;x<61;x++)assert.equal(moved[y*122+x],at(ring,x,y));
console.log('PASS rings are mirror and diagonal symmetric, the centre is inked and the centre slider moves them');

const field=gray(0,240);
for(const spacing of [2,3.5,6,12,40])for(const [centerX,centerY] of [[50,50],[0,0],[100,30]]){
  for(const l of [255,220,160,128,64,16,0]){
    field.luma.fill(l);
    const data=mask(field,{spacing,centerX,centerY});
    const mean=data.reduce((s,a)=>s+a,0)/data.length;
    assert(Math.abs(mean-(255-l))<(spacing>=40?6:2.5),[spacing,centerX,centerY,l,mean]+'');
    if(l===0||l===255)assert(data.every(a=>a===255-l));
  }
}
console.log('PASS 105 uniform fields keep mean coverage close to the target with exact endpoints');

const layer={mode:'layer',width:131,height:83};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%131)*2+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i<200||i%23===0?0:255-(i*17)%90);
for(const view of [{left:37,top:11,width:61,height:47},{left:100,top:60,width:31,height:23},{left:0,top:0,width:20,height:14}]){
  for(const options of [{...base},{...base,spacing:4,centerX:10,centerY:90},{...base,spacing:9,bleed:30}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
    if(!options.bleed)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
  }
}
assert.equal(e.renderMask(layer,base).screen,'circle');
const small=e.renderPreview(layer,base,{outWidth:44,outHeight:28});
assert.deepEqual([small.width,small.height],[44,28]);
console.log('PASS crops match full renders with transparency and ink texture, and reduced proofs keep their size');
