'use strict';
// Round dots, previews, crops, CMYK separations and two-color proofs must
// stay byte-identical to v0.5.8, captured before the square-root shortcut.
// v0.5.11 deliberately changed four entries (mask, flat and prev at 5 px 75°
// and pair): each lost one stray edge pixel from a zero-radius white dot.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/dot-golden.json');
const w=211,h=150;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<9?0:i%w<15?(i%w)*17:255)};
const flat={width:w,height:h,luma:src.luma};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const out={};
for(const sp of [2,3.5,5,6,9,17,40])for(const a of [0,15,45,75]){
  out[`mask ${sp} ${a}`]=H(e.renderMask(src,{spacing:sp,angle:a}).data);
  out[`flat ${sp} ${a}`]=H(e.renderMask(flat,{spacing:sp,angle:a}).data);
  out[`prev ${sp} ${a}`]=H(e.renderPreview(src,{spacing:sp,angle:a},{outWidth:97,outHeight:69}).data);
  out[`crop ${sp} ${a}`]=H(e.renderPreview(src,{spacing:sp,angle:a},{left:31,top:17,width:60,height:40,displayW:240,displayH:160}).data);
}
src.color={left:0,top:0,width:w,height:h,data:Uint8Array.from({length:w*h*3},(_,i)=>i*47%256)};
e.processMasks(src,e.cmykDefaults()).forEach((m,i)=>out['cmyk'+i]=H(m.result.data));
out.pair=H(e.renderPair(src,e.pairDefaults()).data);
assert.equal(Object.keys(golden).length,117);
assert.deepEqual(out,golden);
console.log('PASS 117 round-dot masks, proofs, crops, CMYK and two-color outputs match v0.5.8 byte for byte, except the v0.5.11 stray-dot fix');
