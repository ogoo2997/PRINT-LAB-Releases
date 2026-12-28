'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.deepEqual([e.settings({fold:130}).fold,e.settings({fold:-2}).fold,e.settings({fold:'x'}).fold,e.settings({fold:12.5}).fold,e.DEFAULTS.fold],[100,0,0,13,0]);
assert.equal(e.hasTransfer(e.settings({fold:1})),true);
console.log('PASS fold clamps to 0-100, defaults to 0 and turns ink texture on');

// A solid black sheet: the fold only takes ink away, along the two centre
// lines, with a cracked core and a faint worn band; elsewhere nothing changes.
const W=400,H=300,n=W*H;
const sheet={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
const solid=e.renderMask(sheet,{screen:'solid'}).data,folded=e.renderMask(sheet,{screen:'solid',fold:100,inkSeed:2}).data;
assert(folded.every((v,i)=>v<=solid[i]));
const lost=[...folded].map((v,i)=>solid[i]-v);
const far=(x,y)=>Math.abs(x+.5-W/2)>11&&Math.abs(y+.5-H/2)>11;
for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(far(x,y))assert.equal(lost[y*W+x],0,x+','+y);
// Most rows show a white crack within 2 px of the vertical centre line.
let cracked=0;for(let y=0;y<H;y++){let best=0;for(let x=W/2-3;x<W/2+3;x++)best=Math.max(best,lost[y*W+x]);if(best>150)cracked++;}
assert(cracked>H*.6&&cracked<H,String(cracked));
// The worn band fades out: 6 px off the line loses less than the core.
let near=0,off=0;for(let y=20;y<120;y++){near+=lost[y*W+W/2];off+=lost[y*W+W/2+6];}
assert(off>0&&off<near/3,near+' '+off);
// Weaker at 30, moved by another seed, and nothing at 0.
const sum=m=>m.reduce((s,v,i)=>s+solid[i]-v,0);
assert(sum(e.renderMask(sheet,{screen:'solid',fold:30,inkSeed:2}).data)<sum(folded));
assert.notDeepEqual(e.renderMask(sheet,{screen:'solid',fold:100,inkSeed:3}).data,folded);
assert.deepEqual(e.renderMask(sheet,{screen:'solid',fold:0}).data,solid);
console.log('PASS the fold cracks ink along both centre lines only, fades its worn band, scales with the amount and follows the seed');

// Crops match full renders; CMYK ignores it, as with every ink texture.
const ramp={...sheet,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/W)};
for(const options of [{spacing:6,fold:100},{screen:'line',fold:70,scratch:40,inkSeed:5},{screen:'grain',fold:55,dropout:20}]){
  const full=e.render(ramp,options);
  for(const view of [{left:0,top:0,width:60,height:50},{left:181,top:131,width:41,height:40},{left:190,top:250,width:30,height:50}]){
    const crop=e.renderPreview(ramp,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify([options,view]));
    }
  }
}
// Since v0.6.9 CMYK takes the fold too (see cmyk-fold.test.js), since
// v0.6.21 mottle and dropout (cmyk-wear.test.js), since v0.6.93 bleed,
// doubling and slur (cmyk-press.test.js) and since v0.6.94 hickeys,
// scratches, scumming and hollow solids (cmyk-plate-wear.test.js). Plates
// still ignore the single screen's sharpening.
const inks=e.cmykDefaults().map(q=>({...q,sharpen:80}));
assert(Buffer.from(e.renderCmyk(ramp,inks,100).data).equals(Buffer.from(e.renderCmyk(ramp,e.cmykDefaults(),100).data)));
console.log('PASS fold crops match full renders and CMYK still ignores the ink textures it does not take');

(async()=>{
  assert.match(html,/id="sheetDetail"[^]*id="fold" min="0" max="100"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.foldN.value='60';u.foldN.fire('change');
  assert.equal(u.fold.value,60);assert.equal(u.transferState.textContent,'已啟用');
  u.transferClear.fire();assert.equal(u.foldN.value,'0');assert.equal(u.transferState.textContent,'關閉');
  console.log('PASS the Fold slider turns ink texture on and Clear Texture resets it');
})().catch(e=>{console.error(e);process.exitCode=1;});
