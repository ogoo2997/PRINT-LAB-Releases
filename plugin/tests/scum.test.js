'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({scum:130}).scum,e.settings({scum:-2}).scum,e.settings({scum:'x'}).scum,e.settings({scum:40.4}).scum,e.DEFAULTS.scum],[100,0,0,40,0]);
assert.equal(e.hasTransfer(e.settings({scum:1})),true);
console.log('PASS scumming clamps to 0-100, defaults to 0 and turns ink texture on');

// White paper inside the silhouette takes a blotchy tint up to 30 %;
// transparent areas stay clean and solids stay solid.
const W=200,H=120,n=W*H;
const card={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>i%W<60?0:255),alpha:Uint8Array.from({length:n},(_,i)=>i%W<160?255:0)};
const mean=(m,f)=>{let s=0,c=0;for(let i=0;i<n;i++)if(f(i%W)){s+=m[i];c++;}return s/c/255;};
for(const [scum,lo,hi] of [[0,0,0],[50,.08,.12],[100,.16,.24]]){
  const m=e.renderMask(card,{screen:'threshold',scum,inkSeed:5}).data;
  const paper=mean(m,x=>x>=60&&x<160);
  assert(paper>=lo&&paper<=hi,scum+' '+paper);
  assert.equal(mean(m,x=>x<60),1);assert.equal(mean(m,x=>x>=160),0);
  if(scum){let max=0,min=255;for(let i=0;i<n;i++)if(i%W>=60&&i%W<160){max=Math.max(max,m[i]);min=Math.min(min,m[i]);}
    assert(max<=Math.ceil(255*.3*scum/100)&&max-min>10,scum+' '+min+'-'+max);}
}
// The film follows the ink seed and only adds ink.
assert.notDeepEqual(e.renderMask(card,{screen:'threshold',scum:80,inkSeed:5}).data,e.renderMask(card,{screen:'threshold',scum:80,inkSeed:6}).data);
const ramp={...card,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/W)};
const a=e.renderMask(ramp,{spacing:6}).data,b=e.renderMask(ramp,{spacing:6,scum:60}).data;
assert(b.every((v,i)=>v>=a[i])&&b.some((v,i)=>v>a[i]));
console.log('PASS scumming tints open paper inside the silhouette up to 30 %, keeps solids and transparency, follows the seed and only adds ink');

// Crops match the full render; pixel plates keep the silhouette.
for(const options of [{spacing:6,scum:100},{screen:'line',scum:60,scratch:80,hickey:40,ghost:30}]){
  const full=e.render(ramp,options);
  for(const view of [{left:0,top:0,width:50,height:40},{left:77,top:31,width:90,height:70}]){
    const crop=e.renderPreview(ramp,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify([options,view]));
    }
  }
}
const plate=e.renderPixelInk(card,{screen:'threshold',scum:100});
assert(plate.left===0&&plate.width===160&&plate.height===H);
const inks=e.cmykDefaults().map(q=>({...q,scum:100}));
// Since v0.6.94 CMYK plates take scumming too, on their own dots (cmyk-plate-wear.test.js).
assert(!Buffer.from(e.renderCmyk(ramp,inks,100).data).equals(Buffer.from(e.renderCmyk(ramp,e.cmykDefaults(),100).data)));
console.log('PASS scummed crops match full renders, pixel plates keep the silhouette and CMYK takes it since v0.6.94');

(async()=>{
  assert.match(html,/id="scratch"[^]*id="scum" min="0" max="100"[^]*id="inkSeed"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.scumN.value='35';u.scumN.fire('change');
  assert.equal(u.scum.value,35);assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.scumN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Scumming slider turns ink texture on and Clear Texture resets it');
})().catch(e=>{console.error(e);process.exitCode=1;});
