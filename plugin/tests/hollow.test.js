'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({hollow:130}).hollow,e.settings({hollow:-2}).hollow,e.settings({hollow:'x'}).hollow,e.settings({hollow:62.5}).hollow,e.DEFAULTS.hollow],[100,0,0,63,0]);
assert.equal(e.hasTransfer(e.settings({hollow:1})),true);
console.log('PASS hollow solids clamp to 0-100, default to 0 and turn ink texture on');

// A 60 px solid square: the middle drops to 60 % ink at 100, an 8 px rim
// keeps full ink, and halftone midtones are untouched.
const W=100,H=80,n=W*H;
const card={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n)};
for(let y=10;y<70;y++)for(let x=20;x<80;x++)card.alpha[y*W+x]=255;
for(const [hollow,mid] of [[0,255],[50,204],[100,153]]){
  const m=e.renderMask(card,{screen:'solid',hollow}).data;
  assert.equal(m[40*W+50],mid,String(hollow));
  for(let y=10;y<70;y++)for(let x=20;x<80;x++){
    const d=Math.min(x-20,79-x,y-10,69-y);
    if(d>=8)assert.equal(m[y*W+x],mid,hollow+' '+x+','+y);
    if(d<2)assert.equal(m[y*W+x],255,hollow+' '+x+','+y);
  }
  // Along the middle row the ink falls steadily from the rim to the middle.
  for(let x=21;x<=50;x++)assert(m[40*W+x]<=m[40*W+x-1],hollow+' '+x);
}
const grey={...card,luma:new Uint8Array(n).fill(190),alpha:new Uint8Array(n).fill(255)};
assert.deepEqual(e.renderMask(grey,{spacing:8,hollow:100}).data,e.renderMask(grey,{spacing:8}).data);
// A document edge counts as an edge: the full-page solid keeps an 8 px rim.
const page={...grey,luma:new Uint8Array(n)};
const pm=e.renderMask(page,{screen:'threshold',hollow:100}).data;
assert.equal(pm[3*W+50],255);assert.equal(pm[40*W+50],153);
console.log('PASS hollow solids lighten the middle of large solids, keep a rim that fades in over 8 px and the page edge, and leave separate dots alone');

// Crops match the full render; pixel plates are unaffected.
for(const options of [{screen:'solid',hollow:100},{screen:'threshold',hollow:70,ghost:40,slur:50,pressDown:true}]){
  const src=options.screen==='solid'?card:page,full=e.render(src,options);
  for(const view of [{left:0,top:0,width:30,height:25},{left:25,top:15,width:50,height:40},{left:70,top:60,width:30,height:20}]){
    const crop=e.renderPreview(src,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify([options,view]));
    }
  }
}
const plate=e.renderPixelInk(card,{screen:'solid',hollow:100});
assert.deepEqual([plate.left,plate.top,plate.width,plate.height],[20,10,60,60]);
const inks=e.cmykDefaults().map(q=>({...q,hollow:100}));
// Since v0.6.94 CMYK plates take hollow solids too, on their own dots (cmyk-plate-wear.test.js).
assert(!Buffer.from(e.renderCmyk(page,inks,100).data).equals(Buffer.from(e.renderCmyk(page,e.cmykDefaults(),100).data)));
console.log('PASS hollow crops match full renders, pixel plates keep their bounds and CMYK takes it since v0.6.94');

(async()=>{
  assert.match(html,/id="scum"[^]*id="hollow" min="0" max="100"[^]*id="inkSeed"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.hollowN.value='55';u.hollowN.fire('change');
  assert.equal(u.hollow.value,55);assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.hollowN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Hollow Solids slider turns ink texture on and Clear Texture resets it');
})().catch(e=>{console.error(e);process.exitCode=1;});
