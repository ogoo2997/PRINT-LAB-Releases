'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
// Every sheet effect at its extremes on tiny and thin documents, whole and
// cropped, in every mode: no throw, the right sizes and no stray values.
const base={fold:100,foldShift:25,dogEar:100,tape:100,marks:100,thumb:100,torn:100,pins:100,punch:100,sun:100,stain:100,mottle:100,dropout:100,inkSeed:999,sheetSeed:999};
// Both straight and crumpled folds (v0.6.52).
const layouts=['thirds','crumple'];
const sizes=[[1,1],[2,3],[3,2],[1,40],[40,1],[7,5],[64,9]];
let cases=0;
for(const foldLayout of layouts)for(const [W,H] of sizes){
  const all={...base,foldLayout};
  const n=W*H,data=Uint8Array.from({length:3*n},(_,i)=>(i*53)%256);
  const luma=Uint8Array.from({length:n},(_,i)=>(i*97)%256);
  const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
  const views=[{},{left:Math.floor(W/2),top:Math.floor(H/2),width:Math.max(1,W-Math.floor(W/2)),height:Math.max(1,H-Math.floor(H/2))}];
  for(const view of views){
    const w=view.width||W,h=view.height||H;
    for(const screen of ['dot','line','grain','solid']){
      const m=e.render(src,{...all,screen},view);
      assert.equal(m.data.length,3*w*h,`${W}x${H} ${screen}`);
      cases++;
    }
    const plates=e.processMasks(src,e.cmykPreset('Vintage').inks.map(q=>({...q,...all})),100,view);
    for(const {result} of plates){assert.equal(result.data.length,w*h);cases++;}
    const g=e.gradientMasks(src,{...all,levels:3},view);
    for(const {result} of g){assert.equal(result.data.length,w*h);cases++;}
    const pair=e.renderPair(src,e.pairPreset('Misprint').map(q=>({...q,...all})),view);
    assert.equal(pair.data.length,3*w*h);cases++;
  }
  const wear=e.sheetWear(0,0,W,H,e.settings(all),src);
  for(const f of wear)assert(Number.isFinite(f)&&f>=0&&f<=1.35+1e-6,`wear ${W}x${H} ${f}`);
  const mask=e.paperTear(src,all);assert.equal(mask.length,n);
  const frame=e.tearFrame(e.render(src,{...all,paper:'#E8D5AE'}),src,{},{...all,paper:'#E8D5AE'});
  for(const v of frame.data)assert(v>=0&&v<=255);
  cases+=3;
}
console.log(`PASS ${cases} extreme sheet cases (thirds and crumpled folds, shift, torn, pins, punch holes, dog ear, sun, stain, mottle, dropout at 100) render on tiny and thin documents in every mode, whole and cropped`);
