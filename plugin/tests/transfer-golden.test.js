'use strict';
// Ink Texture on seven screens must stay byte-identical to v0.5.9, captured
// before the per-pixel factors became lookup tables.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/transfer-golden.json');
const w=233,h=171;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<9?0:i%w<15?(i%w)*17:255)};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const screens=[{},{screen:'line',spacing:4},{screen:'grain'},{screen:'solid'},{screen:'threshold',toner:40},{screen:'dither',ditherCell:2},{screen:'print',printLevels:3,printSpread:1}];
const textures=[{dropout:35},{mottle:60},{bleed:70},{dropout:20,mottle:40,bleed:50,inkSeed:7},{dropout:100,mottle:100,bleed:100,inkSeed:999}];
const out={};
screens.forEach((s,i)=>textures.forEach((t,j)=>{
  out[`m${i}-${j}`]=H(e.renderMask(src,{...s,...t}).data);
  out[`c${i}-${j}`]=H(e.renderPreview(src,{...s,...t},{left:40,top:30,width:90,height:60,displayW:360,displayH:240}).data);
  out[`p${i}-${j}`]=H(e.renderPreview(src,{...s,...t},{outWidth:101,outHeight:74}).data);
}));
assert.equal(Object.keys(golden).length,105);
assert.deepEqual(out,golden);
console.log('PASS 105 ink-texture masks, crops and overviews across seven screens match v0.5.9 byte for byte');
