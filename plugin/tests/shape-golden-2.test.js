'use strict';
// Cross, Euclidean, ring and hexagon masks must stay byte-identical to the
// v0.5.66 output, captured before the per-shape distance functions were
// picked once per screen (v0.5.67).
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/shape-golden-2.json');
const w=160,h=120;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<9?0:i%w<15?(i%w)*17:255)};
let n=0;
for(const [key,hash] of Object.entries(golden)){
  const [dotShape,spacing,angle]=key.split(' ');
  const mask=e.renderMask(src,{dotShape,spacing:Number(spacing),angle:Number(angle)}).data;
  assert.equal(crypto.createHash('sha256').update(mask).digest('hex').slice(0,16),hash,key);
  n++;
}
assert.equal(n,48);
console.log('PASS 48 cross, Euclidean, ring and hexagon masks match the v0.5.66 output byte for byte');
