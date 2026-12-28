'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
assert.deepEqual([e.settings({slur:130}).slur,e.settings({slur:-2}).slur,e.settings({slur:'x'}).slur,e.DEFAULTS.slur],[100,0,0,0]);
assert.equal(e.hasTransfer(e.settings({slur:1})),true);
console.log('PASS slur clamps to 0-100, defaults to 0 and turns ink texture on');

// A one-pixel stroke drags a fading trail of ceil(slur * 6%) pixels right.
const w=40,h=6,line={width:w,height:h,mode:'layer',luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h)};
for(let y=0;y<h;y++)line.alpha[y*w+10]=255;
for(const slur of [10,50,100]){
  const m=e.renderMask(line,{screen:'solid',slur}).data,L=Math.ceil(slur*.06);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const s=x-10,want=s===0?255:s>0&&s<=L?Math.round(255*slur/100*.85*(1-s/(L+1))):0;
    assert.equal(m[y*w+x],want,`${slur} ${x}`);
  }
  for(let s=2;s<=L;s++)assert(m[10+s]<m[9+s]);
}
const ramp={width:64,height:8,mode:'layer',luma:Uint8Array.from({length:512},(_,i)=>(i%64)*4),alpha:new Uint8Array(512).fill(255)};
const plain=e.renderMask(ramp,{spacing:5}).data,smeared=e.renderMask(ramp,{spacing:5,slur:70}).data;
assert(smeared.every((a,i)=>a>=plain[i])&&smeared.some((a,i)=>a>plain[i]));
console.log('PASS the smear fades over up to six pixels to the right and only adds ink');

const layer={mode:'layer',width:131,height:57};
layer.luma=Uint8Array.from({length:131*57},(_,i)=>((i%131)*5+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i%131<6?0:i%23===0?90:255);
for(const options of [{spacing:6,slur:100},{screen:'solid',slur:60,ghost:50,ghostShift:8,bleed:40},{screen:'xerox',slur:35,dropout:30}]){
  const full=e.render(layer,options);
  for(const view of [{left:0,top:0,width:20,height:15},{left:4,top:9,width:40,height:30},{left:90,top:30,width:41,height:27}]){
    const crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*131+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
  }
}
const card={mode:'layer',width:60,height:20,luma:new Uint8Array(1200),alpha:new Uint8Array(1200)};
for(let y=5;y<15;y++)for(let x=20;x<30;x++)card.alpha[y*60+x]=255;
const ink=e.renderPixelInk(card,{screen:'solid',slur:100});
assert.deepEqual([ink.left,ink.top,ink.width,ink.height],[20,5,16,10]);
console.log('PASS slurred crops match full renders with doubling and bleed, and pixel plates hold the trail');
