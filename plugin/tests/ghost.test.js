'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const q=e.settings({ghost:140,ghostShift:0.2});
assert.deepEqual([q.ghost,q.ghostShift],[100,1]);
assert.deepEqual([e.settings({ghostShift:9.6}).ghostShift,e.settings({ghost:'x'}).ghost],[8,0]);
assert.deepEqual([e.DEFAULTS.ghost,e.DEFAULTS.ghostShift],[0,3]);
assert.equal(e.hasTransfer(e.settings({ghost:1})),true);
assert.equal(e.hasTransfer(e.settings({ghostShift:7})),false);
console.log('PASS doubling clamps strength and shift and turns ink texture on only when above zero');

// A one-pixel stroke gains a weaker copy exactly ghostShift pixels right.
const w=40,h=12,line={width:w,height:h,mode:'layer',luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h)};
for(let y=0;y<h;y++)line.alpha[y*w+10]=255;
for(const ghost of [25,60,100])for(const ghostShift of [1,3,8]){
  const m=e.renderMask(line,{screen:'solid',ghost,ghostShift}).data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const want=x===10?255:x===10+ghostShift?Math.round(255*ghost/100*.7):0;
    assert.equal(m[y*w+x],want,`${ghost} ${ghostShift} ${x}`);
  }
}
// Overprinting never lightens ink and never exceeds full coverage.
const ramp={width:64,height:8,mode:'layer',luma:Uint8Array.from({length:512},(_,i)=>(i%64)*4),alpha:new Uint8Array(512).fill(255)};
const plain=e.renderMask(ramp,{screen:'grain'}).data,doubled=e.renderMask(ramp,{screen:'grain',ghost:80,ghostShift:2}).data;
assert(doubled.every((a,i)=>a>=plain[i]&&a<=255));
assert(doubled.some((a,i)=>a>plain[i]));
console.log('PASS the second impression lands ghostShift pixels right at 70% of the strength and only adds ink');

// Crops agree with full renders, including windows that start within the
// shift of the left edge and a solid plate.
const layer={mode:'layer',width:131,height:57};
layer.luma=Uint8Array.from({length:131*57},(_,i)=>((i%131)*5+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i%131<6?0:i%23===0?90:255);
for(const options of [{spacing:6,ghost:60,ghostShift:8},{screen:'solid',ghost:100,ghostShift:5,bleed:40},{screen:'threshold',ghost:45,dropout:30,mottle:20}]){
  const full=e.render(layer,options);
  for(const view of [{left:0,top:0,width:20,height:15},{left:3,top:9,width:40,height:30},{left:90,top:30,width:41,height:27}]){
    const crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*131+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
  }
}
console.log('PASS doubled crops match full renders near the left edge, with bleed, dropout and mottle');

// Transparent pixel plates grow to hold the ghost to the right of the art.
const card={mode:'layer',width:60,height:20,luma:new Uint8Array(1200),alpha:new Uint8Array(1200)};
for(let y=5;y<15;y++)for(let x=20;x<30;x++)card.alpha[y*60+x]=255;
const ink=e.renderPixelInk(card,{screen:'solid',ghost:50,ghostShift:6,ink:'#123456'});
assert.deepEqual([ink.left,ink.top,ink.width,ink.height],[20,5,16,10]);
const mask=e.renderMask(card,{screen:'solid',ghost:50,ghostShift:6}).data;
for(let y=0;y<10;y++)for(let x=0;x<16;x++)assert.equal(ink.data[(y*16+x)*4+3],mask[(y+5)*60+x+20]);
console.log('PASS transparent plates extend to the ghost and match the mask');
