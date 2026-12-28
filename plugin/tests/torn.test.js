'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({torn:130}).torn,e.settings({torn:-2}).torn,e.settings({torn:'x'}).torn,e.settings({torn:12.5}).torn,e.DEFAULTS.torn],[100,0,0,13,0]);
assert.equal(e.hasTransfer(e.settings({torn:1})),true);
console.log('PASS torn edge clamps to 0-100, defaults to 0 and turns ink texture on');

// A solid sheet: ink goes only in a ragged band along the four edges; the
// band reaches at most 6 % of the short side (plus a fringe) and varies.
const W=400,H=300,n=W*H,short=Math.min(W,H);
const sheet={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
const solid=e.renderMask(sheet,{screen:'solid'}).data,torn=e.renderMask(sheet,{screen:'solid',torn:100,inkSeed:2}).data;
assert(torn.every((v,i)=>v<=solid[i]));
const reach=.06*short*1.25+3;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const d=Math.min(x+.5,W-x-.5,y+.5,H-y-.5);
  if(d>reach)assert.equal(torn[y*W+x],solid[y*W+x],x+','+y);
}
// Every corner pixel is torn away; the tear depth changes along each edge.
for(const [x,y] of [[0,0],[W-1,0],[0,H-1],[W-1,H-1]])assert(torn[y*W+x]<64);
const depth=y=>{let x=0;while(x<W/2&&torn[y*W+x]<128)x++;return x;};
const depths=Array.from({length:H-40},(_,i)=>depth(i+20));
assert(Math.max(...depths)-Math.min(...depths)>=5,'ragged: '+Math.min(...depths)+'-'+Math.max(...depths));
assert(Math.max(...depths)<=reach);
// Weaker at 30, moved by another seed, nothing at 0.
const lost=m=>m.reduce((s,v,i)=>s+solid[i]-v,0);
assert(lost(e.renderMask(sheet,{screen:'solid',torn:30,inkSeed:2}).data)<lost(torn));
assert(!Buffer.from(e.renderMask(sheet,{screen:'solid',torn:100,inkSeed:3}).data).equals(Buffer.from(torn)));
assert(Buffer.from(e.renderMask(sheet,{screen:'solid',torn:0}).data).equals(Buffer.from(solid)));
// Torn and fold together take the stronger of the two at each pixel.
const both=e.renderMask(sheet,{screen:'solid',torn:100,fold:100,inkSeed:2}).data,fold=e.renderMask(sheet,{screen:'solid',fold:100,inkSeed:2}).data;
for(let i=0;i<n;i+=7)assert(both[i]<=Math.min(torn[i],fold[i])+1);
console.log('PASS the torn edge removes ink only in a ragged band along the edges, scales, follows the seed and combines with the fold');

// Crops match full renders on several screens, including the corners.
const ramp={...sheet,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/W)};
for(const options of [{spacing:6,torn:100},{screen:'line',torn:70,fold:50,inkSeed:5},{screen:'grain',torn:55}]){
  const full=e.render(ramp,options);
  for(const view of [{left:0,top:0,width:60,height:50},{left:340,top:250,width:60,height:50},{left:150,top:0,width:80,height:30}]){
    const crop=e.renderPreview(ramp,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
      assert(Buffer.from(crop.data.subarray(j,j+3*view.width)).equals(Buffer.from(full.data.subarray(i,i+3*view.width))),JSON.stringify([options,view,y]));
    }
  }
}
console.log('PASS torn edge crops match full renders at the corners and along the edges');

(async()=>{
  assert.match(html,/id="foldThirds"[^]*id="torn" min="0" max="100"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.tornN.value='65';u.tornN.fire('change');
  assert.equal(u.torn.value,65);assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.tornN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Torn Edge slider turns ink texture on and Clear Texture resets it');
})().catch(err=>{console.error(err);process.exitCode=1;});
