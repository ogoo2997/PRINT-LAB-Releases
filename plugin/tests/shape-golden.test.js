'use strict';
// Square, diamond and ellipse masks must stay byte-identical to the v0.5.7
// output, captured before the edge-only sampling shortcut was added.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/shape-golden.json');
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
assert.equal(n,60);
console.log('PASS 60 shaped masks match the v0.5.7 output byte for byte');
