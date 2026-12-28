'use strict';
// Native line and dot layer masks and CMYK separations at several black
// generations must stay byte-identical to v0.5.14, captured before the
// v0.5.15 closure-free mask loop and separation tables.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const golden=require('./fixtures/mask-golden.json');
const w=197,h=143;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*5+(i/w|0)*3)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<7?0:i%w<13?(i%w)*19:i%31===0?120:255)};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const out={};
for(const spacing of [2.5,4,6,11,23])for(const angle of [0,30,45,90,135]){
  out[`line ${spacing} ${angle}`]=H(e.renderMask(src,{screen:'line',spacing,angle}).data);
  out[`line crop ${spacing} ${angle}`]=H(e.render(src,{screen:'line',spacing,angle},{left:40,top:30,width:61,height:47}).data);
  out[`dot ${spacing} ${angle}`]=H(e.renderMask(src,{spacing,angle,contrast:-15,gamma:130}).data);
}
src.color={left:0,top:0,width:w,height:h,data:Uint8Array.from({length:w*h*3},(_,i)=>(i*53+(i>>4))%256)};
for(const black of [0,37,82,100])for(const name of ['Classic','Vintage','Graphic','Newsprint']){
  const preset=e.cmykPreset(name);
  e.processMasks(src,preset.inks,black).forEach((m,i)=>out[`cmyk ${name} ${black} ${i}`]=H(m.result.data));
}
out['cmyk tiny']=H(e.renderCmyk(src,e.cmykDefaults(),64,{outWidth:40,outHeight:29}).data);
if(process.argv[2]==='--write'){require('node:fs').writeFileSync(__dirname+'/fixtures/mask-golden.json',JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.equal(Object.keys(golden).length,140);
assert.deepEqual(out,golden);
console.log('PASS 140 native line, dot and CMYK masks, line crops and a reduced CMYK proof match v0.5.14 byte for byte');
