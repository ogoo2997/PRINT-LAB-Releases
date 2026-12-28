'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
// Thumbprint (v0.6.71): an inky thumb that held the sheet by its edge left
// its ridges. Ink adds to the picture; one print, two past 60 %; CMYK puts
// it on the black plate, Gradient Map in the first stop.
const W=240,H=180,n=W*H;
const make=l=>({mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(l),alpha:new Uint8Array(n).fill(255)});
const white=make(255),grey=make(170);
// Count groups of inked pixels, joining any two within 6 px of each other.
const blobs=d=>{const seen=new Uint8Array(n);let count=0;
  for(let k=0;k<n;k++){if(!d[k]||seen[k])continue;count++;seen[k]=1;const stack=[k];
    while(stack.length){const j=stack.pop(),x=j%W,y=(j-x)/W;
      for(let ny=Math.max(0,y-6);ny<=Math.min(H-1,y+6);ny++)for(let nx=Math.max(0,x-6);nx<=Math.min(W-1,x+6);nx++){const q=ny*W+nx;if(d[q]&&!seen[q]){seen[q]=1;stack.push(q);}}}}
  return count;};
// TH1: ink only near the edges, more ink never less, one print or two.
const one=e.renderMask(white,{thumb:40,inkSeed:2}).data,two=e.renderMask(white,{thumb:80,inkSeed:2}).data;
assert.equal(blobs(one),1,'one print');assert.equal(blobs(two),2,'two prints');
const short=Math.min(W,H),reach=short*.09*1.35+short*.09*.65+2;
for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(two[y*W+x])assert(Math.min(x,y,W-1-x,H-1-y)<reach,`ink at ${x},${y}`);
const values=new Set(one);assert(values.size>20,'ridges and pressure vary');
const base=e.renderMask(grey,{inkSeed:2}).data,marked=e.renderMask(grey,{thumb:80,inkSeed:2}).data;
let more=0;for(let k=0;k<n;k++){assert(marked[k]>=base[k]-1);if(marked[k]>base[k])more++;}assert(more>100);
assert(Buffer.from(e.renderMask(white,{thumb:80,inkSeed:9,sheetSeed:2}).data).equals(Buffer.from(two)));
assert(!Buffer.from(e.renderMask(white,{thumb:80,inkSeed:2,sheetSeed:7}).data).equals(Buffer.from(two)));
const full=e.render(grey,{thumb:80,inkSeed:2}).data,crop=e.render(grey,{thumb:80,inkSeed:2},{left:0,top:0,width:120,height:90}).data;
for(let y=0;y<90;y++)for(let x=0;x<120;x++)for(let c=0;c<3;c++)assert.equal(crop[3*(y*120+x)+c],full[3*(y*W+x)+c]);
console.log('PASS Thumbprint adds ridged ink near the edges, one print or two past 60 %, follows the sheet seed and matches a crop');
// TH2: CMYK only on the black plate; Gradient Map in the first stop.
const color={...white,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(255)}};
const plates=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,thumb:80,inkSeed:2})),100).map(q=>q.result.data);
assert(plates.slice(0,3).every(d=>d.every(v=>v===0)));assert(plates[3].some(v=>v>0));
const g=e.gradientMasks(white,{...e.gradientDefaults(),thumb:80,sheetSeed:2}).map(q=>q.result.data),g0=e.gradientMasks(white,{...e.gradientDefaults(),sheetSeed:2}).map(q=>q.result.data);
let firstMore=0;for(let k=0;k<n;k++)if(g[0][k]>g0[0][k])firstMore++;assert(firstMore>100);
console.log('PASS CMYK puts the thumbprint on the black plate only and Gradient Map in its first stop');
// TH3: the panel puts it under Proof Marks in all three places; Poster clears it.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.thumbN.value='60';u.thumbN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<400&&u.previewState.textContent;i++)await wait(5);
  output(u,1);await u.apply.fire();
  const layer=f.state.layers.findLast(l=>l.name==='Paper');assert(layer&&!layer.hasUserMask,'paper stays whole');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykThumbN.value='30';u.cmykThumbN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.cmykPoster.fire();assert.equal(u.cmykThumbN.value,'0');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapthumbN.value='30';u.mapthumbN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Thumbprint sits under Proof Marks in all three places, lights Old Sheet and Poster clears it');
})().catch(err=>{console.error(err);process.exitCode=1;});
