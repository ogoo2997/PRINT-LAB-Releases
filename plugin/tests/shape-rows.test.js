'use strict';
// v0.6.173: native plates of shaped and very fine dots are drawn a row at a
// time. The colour proof still asks pixel by pixel, so the two must agree.
const assert=require('node:assert/strict');
const {renderMask,render}=require('../engine/halftone');
const W=120,H=90,luma=new Uint8Array(W*H),alpha=new Uint8Array(W*H).fill(255);
for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){luma[i]=(x*255/W+40*Math.sin(y/9)+255)%256;if(Math.hypot(x-60,y-45)>50)alpha[i]=x%3?0:140;}
const src={mode:'layer',width:W,height:H,luma,alpha};
const shapes=['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle','woven'];
let compared=0;
for(const dotShape of shapes)for(const spacing of [3.7,7,13,26])for(const more of [{},{wave:50,angle:15},{jitter:60,hybrid:35,gradient:40},{triangleFlip:true,squareRound:40,angle:0}]){
  const p={screen:'dot',dotShape,spacing,angle:33,ink:'#000000',paper:'#FFFFFF',...more},mask=renderMask(src,p).data,proof=render(src,p).data;
  for(let i=0;i<mask.length;i++)assert(Math.abs(255-mask[i]-proof[3*i])<=1,dotShape+' '+spacing+' '+JSON.stringify(more)+' at '+i);
  compared++;
}
console.log('PASS '+compared+' plates of shaped and fine dots match the proof drawn pixel by pixel');
// Nothing carries over from one plate to the next.
for(const dotShape of shapes){
  const p={screen:'dot',dotShape,spacing:13,angle:33},first=renderMask(src,p).data;
  renderMask(src,{...p,dotShape:'woven',spacing:7});
  assert(Buffer.from(first).equals(Buffer.from(renderMask(src,p).data)),dotShape);
}
console.log('PASS a plate drawn after another one comes out the same');
