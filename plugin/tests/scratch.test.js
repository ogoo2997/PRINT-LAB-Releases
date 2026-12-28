'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({scratch:130}).scratch,e.settings({scratch:-2}).scratch,e.settings({scratch:'x'}).scratch,e.settings({scratch:12.5}).scratch,e.DEFAULTS.scratch],[100,0,0,13,0]);
assert.equal(e.hasTransfer(e.settings({scratch:1})),true);
console.log('PASS scratches clamp to 0-100, default to 0 and turn ink texture on');

// A white card with a transparent strip: scratches print thin ink lines on
// paper inside the silhouette, never in the transparent strip.
const W=400,H=300,n=W*H;
const card={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(255),alpha:new Uint8Array(n).fill(255)};
for(let y=0;y<H;y++)for(let x=320;x<W;x++)card.alpha[y*W+x]=0;
const ink=m=>m.reduce((s,v)=>s+(v>0),0);
const plain=e.renderMask(card,{scratch:0}).data;assert.equal(ink(plain),0);
const m=e.renderMask(card,{scratch:100,inkSeed:2}).data;
assert(ink(m)>200,String(ink(m)));
for(let y=0;y<H;y++)for(let x=320;x<W;x++)assert.equal(m[y*W+x],0);
// Lines are thin: no inked pixel has inked neighbours on all four sides.
let thick=0;for(let y=1;y<H-1;y++)for(let x=1;x<319;x++){const i=y*W+x;const d=j=>m[j]>127;if(d(i)&&d(i-1)&&d(i+1)&&d(i-W)&&d(i+W))thick++;}
assert(thick<ink(m)*.05,String(thick));
// More at 100 than at 30; another seed moves them; existing ink only gains.
assert(ink(e.renderMask(card,{scratch:30,inkSeed:2}).data)<ink(m));
assert.notDeepEqual(e.renderMask(card,{scratch:100,inkSeed:3}).data,m);
const ramp={...card,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/W)};
const a=e.renderMask(ramp,{spacing:6}).data,b=e.renderMask(ramp,{spacing:6,scratch:100}).data;
assert(b.every((v,i)=>v>=a[i])&&b.some((v,i)=>v>a[i]));
console.log('PASS scratches print thin lines inside the silhouette only, scale with the amount, follow the seed and only add ink');

// Crops match full renders; pixel plates keep the silhouette.
for(const options of [{spacing:6,scratch:100},{screen:'solid',scratch:80,hickey:50,slur:30},{screen:'grain',scratch:60,dropout:20,inkSeed:7}]){
  const src=options.screen==='solid'?{...ramp,alpha:Uint8Array.from({length:n},(_,i)=>i%W<320&&(i/W|0)%50<40?255:0)}:ramp;
  const full=e.render(src,options);
  for(const view of [{left:0,top:0,width:60,height:50},{left:150,top:97,width:91,height:80},{left:300,top:250,width:100,height:50}]){
    const crop=e.renderPreview(src,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify([options,view]));
    }
  }
}
const small={mode:'layer',width:200,height:200,luma:new Uint8Array(40000).fill(255),alpha:new Uint8Array(40000)};
for(let y=50;y<150;y++)for(let x=50;x<150;x++)small.alpha[y*200+x]=255;
const plate=e.renderPixelInk(small,{screen:'line',scratch:100,inkSeed:2});
assert(plate.left>=50&&plate.top>=50&&plate.left+plate.width<=150&&plate.top+plate.height<=150);
const inks=e.cmykDefaults().map(q=>({...q,scratch:100}));
// Since v0.6.94 CMYK plates take scratches too, on their own dots (cmyk-plate-wear.test.js).
assert(!Buffer.from(e.renderCmyk(ramp,inks,100).data).equals(Buffer.from(e.renderCmyk(ramp,e.cmykDefaults(),100).data)));
console.log('PASS scratch crops match full renders, pixel plates keep the silhouette and CMYK takes them since v0.6.94');

(async()=>{
  assert.match(html,/id="scratch" min="0" max="100"[^]*id="textureMore"[^]*id="hickey"[^]*id="inkSeed"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.scratchN.value='70';u.scratchN.fire('change');
  assert.equal(u.scratch.value,70);assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.scratchN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Scratches slider turns ink texture on and Clear Texture resets it');
})().catch(e=>{console.error(e);process.exitCode=1;});
