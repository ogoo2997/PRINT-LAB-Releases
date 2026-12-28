'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({hickey:130}).hickey,e.settings({hickey:-2}).hickey,e.settings({hickey:'x'}).hickey,e.settings({hickey:33.6}).hickey,e.DEFAULTS.hickey],[100,0,0,34,0]);
assert.equal(e.hasTransfer(e.settings({hickey:1})),true);
console.log('PASS hickeys clamp to 0-100, default to 0 and turn ink texture on');

// A solid card: each hickey is a full-ink core inside a paper ring, and the
// rest of the solid stays full. Paper never gets a hickey.
const W=240,H=200,n=W*H;
const card={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n)};
for(let y=0;y<H;y++)for(let x=0;x<120;x++)card.alpha[y*W+x]=255;
const m=e.renderMask(card,{screen:'solid',hickey:100,inkSeed:4}).data;
let holes=0,stray=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=m[y*W+x];if(x<120&&v<128)holes++;if(x>=126&&v)stray++;}
assert(holes>40,String(holes));assert.equal(stray,0);
// Each paper ring inside the solid is a donut: its box centre prints full ink.
const seen=new Uint8Array(n);let rings=0;
for(let s0=0;s0<n;s0++){
  if(seen[s0]||s0%W>=114||s0%W<6||m[s0]>=128)continue;
  let x0=W,x1=0,y0=H,y1=0;const stack=[s0];seen[s0]=1;
  while(stack.length){const i=stack.pop(),x=i%W,y=i/W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    for(const j of [i-1,i+1,i-W,i+W])if(j>=0&&j<n&&!seen[j]&&j%W<120&&m[j]<128){seen[j]=1;stack.push(j);}}
  if(x1-x0>=4&&y1-y0>=4&&x0>0&&y0>0&&x1<119&&y1<H-1){rings++;assert(m[((y0+y1)>>1)*W+((x0+x1)>>1)]>=200,x0+","+y0);}
}
assert(rings>=3,String(rings));
// More hickeys at 100 than at 30, a new seed moves them, 0 is the plain plate.
const count=opts=>e.renderMask(card,{screen:'solid',...opts}).data.reduce((s,v,i)=>s+(i%W<120&&v<128),0);
assert(count({hickey:30,inkSeed:4})<holes);
assert.notDeepEqual(e.renderMask(card,{screen:'solid',hickey:100,inkSeed:5}).data,m);
assert.deepEqual(e.renderMask(card,{screen:'solid',hickey:0}).data,card.alpha);
console.log('PASS hickeys print an ink core ringed by paper on inked areas only, scale with the amount and follow the ink seed');

// Crops match the full proof, with other textures too; pixel plates stay in bounds.
const layer={mode:'layer',width:151,height:97};
layer.luma=Uint8Array.from({length:151*97},(_,i)=>((i%151)+(i/151|0))%256>>1);
layer.alpha=layer.luma.map((v,i)=>i%151<6?0:255);
for(const options of [{spacing:6,hickey:100},{screen:'solid',hickey:80,slur:40,bleed:30},{screen:'line',hickey:60,dropout:20,inkSeed:9}]){
  const full=e.render(layer,options);
  for(const view of [{left:0,top:0,width:30,height:25},{left:37,top:38,width:44,height:30},{left:110,top:60,width:41,height:37}]){
    const crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*151+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify([options,view]));
    }
  }
}
const ink=e.renderPixelInk(card,{screen:'solid',hickey:100,inkSeed:4});
assert(ink.left===0&&ink.top===0&&ink.width<=126&&ink.height===H);
const inks=e.cmykDefaults().map(p=>({...p,hickey:100}));
// Since v0.6.94 CMYK plates take hickeys too, on their own dots (cmyk-plate-wear.test.js).
assert(!Buffer.from(e.renderCmyk(layer,inks,100).data).equals(Buffer.from(e.renderCmyk(layer,e.cmykDefaults(),100).data)));
console.log('PASS hickey crops match full renders with other textures, pixel plates stay in bounds and CMYK takes them since v0.6.94');

(async()=>{
  assert.match(html,/id="slur"[^]*id="hickey" min="0" max="100"[^]*id="inkSeed"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.hickeyN.value='45';u.hickeyN.fire('change');
  assert.equal(u.hickey.value,45);assert.notEqual(u.transferState.textContent,'關閉');
  u.transferClear.fire();assert.equal(u.hickeyN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Hickeys slider turns ink texture on and Clear Texture resets it');
})().catch(e=>{console.error(e);process.exitCode=1;});
