'use strict';
// v0.6.98: ink texture grain fields are kept between renders. A render that
// reuses them must match a fresh engine with an empty cache, whatever came
// before: other seeds, sizes, windows, CMYK plates and single screens.
const assert=require('node:assert/strict');
const path=require.resolve('../engine/halftone');
const fresh=()=>{delete require.cache[path];return require(path);};
const e=fresh();
let state=11;const rnd=()=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state/4294967296;};
const pick=a=>a[Math.floor(rnd()*a.length)];
const W=700,H=520,n=W*H;
const luma=Uint8Array.from({length:n},(_,i)=>((i%W)*3+(i/W|0)*5+(i>>9))%256);
const alpha=new Uint8Array(n);for(let y=20;y<500;y++)for(let x=30;x<680;x++)alpha[y*W+x]=255;
const color={left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*n},(_,i)=>(i*29+(i>>10))%256)};
const src={mode:'layer',width:W,height:H,luma,alpha,color};
let checks=0;
for(let t=0;t<40;t++){
  const o={mottle:pick([0,35]),bleed:pick([0,45]),dropout:pick([0,25]),scum:pick([0,30]),inkSeed:pick([1,2,7])};
  const view=pick([{},{left:100,top:80,width:300,height:200},{outWidth:233,outHeight:173},{left:0,top:300,width:700,height:220,outWidth:350,outHeight:110}]);
  const cmyk=rnd()<.4,q={screen:pick(['dot','line','solid']),...o};
  const run=m=>cmyk?m.renderCmyk(src,m.cmykPreset('Classic').inks.map(p=>({...p,...o})),100,view).data:m.render(src,q,view).data;
  const cached=run(e),clean=run(fresh());
  assert(Buffer.from(cached).equals(Buffer.from(clean)),JSON.stringify({t,o,view,cmyk}));
  checks++;
}
console.log('PASS '+checks+' renders that reuse ink texture fields match a fresh engine across seeds, windows, CMYK and single screens');
