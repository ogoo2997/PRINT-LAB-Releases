'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
// Negative Sharpen softens: l + s/50 (l - mean), down to the 5 x 5 box mean.
const W=61,H=37,luma=Uint8Array.from({length:W*H},(_,i)=>((i*7919)%251+(i%W)*2)%256),src={width:W,height:H,luma};
function manual(amount){
  const out=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let s=0,n=0;
    for(let yy=Math.max(0,y-2);yy<=Math.min(H-1,y+2);yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(W-1,x+2);xx++){s+=luma[yy*W+xx];n++;}
    const l=luma[y*W+x];out[y*W+x]=Math.max(0,Math.min(255,Math.round(l+amount/50*(l-s/n))));
  }
  return {width:W,height:H,luma:out};
}
for(const amount of [-50,-20])for(const screen of ['threshold','dither','dot']){
  const p={screen,ditherPattern:'atkinson'};
  assert.deepEqual(e.renderMask(src,{...p,sharpen:amount}).data,e.renderMask(manual(amount),p).data,screen+' '+amount);
}
// Softening a noisy grey removes threshold speckle: fewer isolated ink pixels.
const noisy={width:80,height:80,luma:Uint8Array.from({length:6400},(_,i)=>128+((i*2654435761>>>24)%41)-20)};
const isolated=m=>{let n=0;for(let y=1;y<79;y++)for(let x=1;x<79;x++){const k=y*80+x;if(m[k]!==m[k-1]&&m[k]!==m[k+1]&&m[k]!==m[k-80]&&m[k]!==m[k+80])n++;}return n;};
const rough=e.renderMask(noisy,{screen:'threshold',contrast:0}).data,soft=e.renderMask(noisy,{screen:'threshold',contrast:0,sharpen:-50}).data;
assert(isolated(soft)*2<isolated(rough),isolated(soft)+' '+isolated(rough));
console.log('PASS negative Sharpen softens to the box mean, matching a hand blur on three screens and clearing threshold speckle');
(async()=>{
  const f=fixture({selection:true}),u=f.els;await load(f);
  u.sharpenN.value='-70';u.sharpenN.fire('change');assert.equal(u.sharpenN.value,'-50');
  u.reset.fire();assert.equal(u.sharpenN.value,'0');
  console.log('PASS the slider accepts soften values down to -50 and Reset returns to 0');
})().catch(e=>{console.error(e);process.exitCode=1;});
