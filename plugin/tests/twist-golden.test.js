'use strict';
// Twisted and waved shaped dots must stay byte-identical to the v0.5.84
// output, captured before the turn of each cell was kept between pixels
// (v0.5.85).
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/twist-golden.json');
const w=160,h=120;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<9?0:i%w<15?(i%w)*17:255)};
let n=0;
for(const [key,hash] of Object.entries(golden)){
  const [dotShape,spacing,twist,wave]=key.split(' ').map((v,i)=>i?Number(v):v);
  const mask=e.renderMask(src,{dotShape,spacing,angle:spacing===6?0:37,twist,wave,waveLength:30,jitter:spacing===14?40:0}).data;
  assert.equal(crypto.createHash('sha256').update(mask).digest('hex').slice(0,16),hash,key);
  n++;
}
assert.equal(n,72);
console.log('PASS 72 twisted and waved shaped-dot masks match v0.5.84 byte for byte');
