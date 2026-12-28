'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const defaults=e.cmykDefaults();
assert.deepEqual(defaults.map(p=>p.angle),[15,75,0,45]);
function source(width,height,pixel){
  const n=width*height,luma=new Uint8Array(n),alpha=new Uint8Array(n),data=new Uint8Array(n*3);
  for(let i=0;i<n;i++){
    const [r,g,b,a=255]=pixel(i);
    data.set([r,g,b],i*3);alpha[i]=a;luma[i]=Math.round(.2126*r+.7152*g+.0722*b);
  }
  return {width,height,mode:'layer',luma,alpha,color:{left:0,top:0,width,height,data}};
}
for(const [input,output] of [
  [[255,255,255],[0,0,0,0]],[[0,0,0],[0,0,0,255]],[[255,0,0],[0,255,255,0]],
  [[0,255,0],[255,0,255,0]],[[0,0,255],[255,255,0,0]],[[0,255,255],[255,0,0,0]],
  [[255,0,255],[0,255,0,0]],[[255,255,0],[0,0,255,0]],[[255,0,0,86],[0,86,86,0]]]){
  const src=source(37,27,()=>input);
  const plates=e.processMasks(src,defaults);
  for(let i=0;i<4;i++)assert(plates[i].result.data.every(v=>v===output[i]));
}
console.log('PASS pure primaries, black, white and translucent red separate into the expected CMYK plates');

const gray=source(251,213,()=>[128,128,128]);
delete gray.color;
const mean=d=>d.reduce((a,b)=>a+b,0)/d.length;
for(const black of [0,40,100]){
  const masks=e.processMasks(gray,defaults,black);
  const k=127*black/100,rest=255*(1-128/(255-k));
  for(let i=0;i<4;i++){
    const expected=i===3?k:rest;
    assert(Math.abs(mean(masks[i].result.data)-expected)<6);
    if(!expected)assert(masks[i].result.data.every(v=>!v));
  }
}
const dark=source(50,50,()=>[0,0,0]);
assert.deepEqual(e.processMasks(dark,defaults,0).map(m=>mean(m.result.data)),[255,255,255,0]);
console.log('PASS black generation redistributes neutral tone, including pure black with no K and grayscale-only snapshots');

const src=source(173,119,i=>[i%239,(i*17)%256,i%29, i%9?i%256:0]);
const plates=e.processMasks(src,defaults,65);
const quick=e.renderCmyk(src,defaults,65);
const colors=defaults.map(p=>[1,3,5].map(i=>parseInt(p.ink.slice(i,i+2),16)));
for(let i=0;i<src.luma.length;i++){
  for(let c=0;c<3;c++){
    let v=255;
    for(let j=0;j<4;j++){
      const cover=plates[j].result.data[i];
      assert(cover<=src.alpha[i]);
      v*=1-(cover/255)*(1-colors[j][c]/255);
    }
    assert(Math.abs(v-quick.data[i*3+c])<=.501);
  }
}
const changed=e.cmykDefaults();changed[2].density=0;
const suppressed=e.processMasks(src,changed,65);
for(let i=0;i<4;i++){
  if(i===2)assert(suppressed[i].result.data.every(v=>v===0));
  else assert.deepEqual(suppressed[i],plates[i]);
}
console.log('PASS per-ink density is isolated and white RGB proof matches independent Multiply compositing');

for(const pitch of [2,3.5,5,14.3,40]){
  const inks=defaults.map(p=>({...p,spacing:pitch}));
  const full=e.renderCmyk(src,inks,81);
  for(const [left,top] of [[0,0],[60,52],[142,91]]){
    const view={left,top,width:31,height:28};
    const crop=e.renderCmyk(src,inks,81,view);
    for(let y=0;y<view.height;y++){
      const j=3*((top+y)*src.width+left),w=3*view.width;
      assert.deepEqual(crop.data.subarray(y*w,y*w+w),full.data.subarray(j,j+w));
    }
  }
}
console.log('PASS document-anchored crops preserve all four angles at five pitches and three positions');

const cyan=source(122,82,()=>[128,255,255]);
const overview=e.renderCmyk(cyan,defaults,100,{outWidth:15,outHeight:11});
assert(overview.data.every((v,i)=>v===[128,208,242][i%3]));
const dot=e.processMasks(cyan,defaults)[0].result.data;
assert(dot.includes(0)&&dot.includes(255));
assert.throws(()=>e.processMasks(cyan,defaults.slice(1)),/四個/);
console.log('PASS an unresolved screen uses continuous coverage only in reduced proofs, keeping native dots on output');
