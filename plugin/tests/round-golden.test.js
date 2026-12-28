'use strict';
// Rounded squares and diamonds must stay byte-identical to the v0.5.92
// output, captured before their p-norm came from a lookup table (v0.5.93).
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/round-golden.json');
const w=160,h=120;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<9?0:i%w<15?(i%w)*17:255)};
let n=0;
for(const [key,hash] of Object.entries(golden)){
  const [dotShape,spacing,round,twist]=key.split(' ').map((v,i)=>i?Number(v):v);
  const mask=e.renderMask(src,{dotShape,spacing,angle:spacing===6?0:37,squareRound:round,diamondRound:round,twist,jitter:spacing===14?40:0}).data;
  assert.equal(crypto.createHash('sha256').update(mask).digest('hex').slice(0,16),hash,key);
  n++;
}
assert.equal(n,48);
console.log('PASS 48 rounded square and diamond masks match v0.5.92 byte for byte');
