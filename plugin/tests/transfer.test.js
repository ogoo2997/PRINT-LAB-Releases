'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const modes=['dot','solid','line','grain'];
const opt={ink:'#000000',spacing:3.7,angle:32,grainSize:3.2,seed:12,dropout:34,mottle:47,bleed:61,inkSeed:25};
const field=(width,height,l=128)=>({width,height,mode:'layer',luma:new Uint8Array(width*height).fill(l),alpha:new Uint8Array(width*height).fill(255)});
const mask=(src,p)=>e.renderMask(src,p).data;
const clean=field(201,105);
const check=e.settings({bleed:-1,mottle:200,dropout:NaN,inkSeed:2000});
assert.deepEqual([check.bleed,check.mottle,check.dropout,check.inkSeed],[0,100,0,999]);
for(const screen of modes){
  const p={screen,grainSize:1.6,spacing:2.5};
  const noOp={...p,inkSeed:830,dropout:0,bleed:0,mottle:0};
  for(const key of ['render','renderPreview','renderMask','renderPixelInk'])assert.deepEqual(e[key](clean,p),e[key](clean,noOp));
}
console.log('PASS all transfer strengths default to zero, seed alone preserves the four original rendering paths');

const solid={screen:'solid'},d=mask(clean,{...solid,dropout:63}),m=mask(clean,{...solid,mottle:63});
assert(d.includes(0)&&d.includes(255));
assert(m.every(v=>v>110)&&new Set(m).size>70);
for(const k of ['dropout','mottle']){
  const low=mask(clean,{...solid,[k]:30}),high=mask(clean,{...solid,[k]:95});
  assert(low.every((v,i)=>high[i]<=v));
  assert.notDeepEqual(low,mask(clean,{...solid,[k]:30,inkSeed:2}));
}
assert.deepEqual(mask(clean,{...solid,bleed:100}),clean.alpha);
console.log('PASS clustered pinholes, gentle mottle and edge growth are distinct, seeded and independently adjustable');

const isolated=field(19,17);
isolated.alpha.fill(0);isolated.alpha[9*19+10]=173;
const bleed={...solid,bleed:100};
const halo=mask(isolated,bleed);
assert.equal(halo[9*19+10],173);
for(let i=0;i<halo.length;i++){
  const dist=Math.hypot(i%19-10,Math.floor(i/19)-9);
  assert.equal(halo[i]>0,dist<=2);
  assert(halo[i]<=173);
}
const single=e.renderPixelInk(isolated,bleed);
assert.deepEqual([single.left,single.top,single.width,single.height],[8,7,5,5]);
assert.equal(mask(isolated,{...solid,mottle:70,dropout:10}).filter(Boolean).length,1);
console.log('PASS wet ink reaches only the first two pixels, includes the new crop bounds and never propagates in-place');

const src=field(1119,481);
for(let y=0,i=0;y<src.height;y++)for(let x=0;x<src.width;x++,i++){
  src.luma[i]=(i*13+x*11)%256;
  src.alpha[i]=x>20&&x<1101&&y>7&&y<479&&x%17?(i*37)%256:0;
}
const view={left:75,top:437,width:392,height:43};
for(const screen of modes){
  const p={...opt,screen},full=mask(src,p),frame=e.render(src,p),crop=e.renderPreview(src,p,view);
  const a=e.renderPixelInk(src,p),back=new Uint8Array(full.length);
  for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++)back[(y+a.top)*src.width+x+a.left]=a.data[(y*a.width+x)*4+3];
  assert.deepEqual(back,full);
  for(let i=0;i<full.length;i++)assert.equal(frame.data[i*3],255-full[i]);
  for(let y=0;y<view.height;y++){
    const k=((view.top+y)*src.width+view.left)*3,w=view.width*3;
    assert.deepEqual(crop.data.subarray(y*w,(y+1)*w),frame.data.subarray(k,k+w));
  }
  assert.deepEqual(mask(src,{...p,ink:'#F47014',paper:'#E9E7E7'}),full);
  assert.deepEqual(mask({...src,luma:src.luma.map((v,i)=>src.alpha[i]?v:255-v)},p),full);
  assert.notDeepEqual(mask(src,{...p,inkSeed:26}),full);
}
console.log('PASS all four screens match across transfer bands, native crops, masks, colors and tightly bounded pixel plates');

const edge=field(6000,4000,0);
edge.alpha.fill(0);edge.alpha[23999999]=255;
for(const screen of modes){
  const plate=e.renderPixelInk(edge,{screen,bleed:90});
  assert.deepEqual([plate.left,plate.top,plate.width,plate.height],[5997,3997,3,3]);
  assert.equal(plate.data.at(-1),255);
}
console.log('PASS 24 MP corner plate clips the two-pixel halation to the canvas in every screen');
