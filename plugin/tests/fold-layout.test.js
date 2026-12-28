'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait,html}=require('./fixtures/panel');
assert.deepEqual(['cross','vertical','horizontal','thirds','x',undefined].map(foldLayout=>e.settings({foldLayout}).foldLayout),['cross','vertical','horizontal','thirds','cross','cross']);
assert.equal(e.DEFAULTS.foldLayout,'cross');
console.log('PASS fold layouts validate and default to the cross fold');

// A solid sheet: each layout cracks ink only near its own crease lines.
const W=360,H=240,n=W*H;
const sheet={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
const solid=e.renderMask(sheet,{screen:'solid'}).data;
function lost(foldLayout){
  const m=e.renderMask(sheet,{screen:'solid',fold:100,inkSeed:2,foldLayout}).data;
  const cols=new Float64Array(W),rows=new Float64Array(H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=solid[y*W+x]-m[y*W+x];cols[x]+=d;rows[y]+=d;}
  return {m,cols,rows};
}
const hit=(sums,at)=>{let s=0;for(let i=Math.round(at)-11;i<=Math.round(at)+11;i++)s+=sums[i];return s;};
const total=sums=>sums.reduce((a,b)=>a+b,0);
const cross=lost('cross'),vertical=lost('vertical'),horizontal=lost('horizontal'),thirds=lost('thirds');
assert.deepEqual(cross.m,e.renderMask(sheet,{screen:'solid',fold:100,inkSeed:2}).data);
// Vertical: every lost pixel lies within 11 px of x = W/2; none along y = H/2 elsewhere.
assert.equal(hit(vertical.cols,W/2),total(vertical.cols));
assert.equal(hit(horizontal.rows,H/2),total(horizontal.rows));
assert(total(vertical.cols)>0&&total(horizontal.rows)>0);
// Thirds: two vertical creases at W/3 and 2W/3, nothing at the centre.
assert.equal(hit(thirds.cols,W/3)+hit(thirds.cols,2*W/3),total(thirds.cols));
assert(hit(thirds.cols,W/3)>0&&hit(thirds.cols,2*W/3)>0&&hit(thirds.cols,W/2)===0);
// The cross keeps v0.6.4's two lines: its vertical crease matches the single vertical fold.
for(let y=0;y<H;y++)if(Math.abs(y+.5-H/2)>11)for(let x=0;x<W;x++)assert.equal(cross.m[y*W+x],vertical.m[y*W+x]);
console.log('PASS each fold layout cracks ink only along its own creases and the cross fold is unchanged');

(async()=>{
  assert.match(html,/id="fold" min="0"[^]*id="foldRow"[^]*id="foldCross"[^]*id="foldVertical"[^]*id="foldHorizontal"[^]*id="foldThirds"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  const pressed=()=>['foldCross','foldVertical','foldHorizontal','foldThirds'].filter(id=>u[id].attributes['aria-pressed']==='true');
  assert.deepEqual(pressed(),['foldCross']);assert.equal(u.foldCross.textContent,'✓ 十字');
  u.foldN.value='70';u.foldN.fire('change');
  u.foldThirds.fire('keydown',{key:'Enter'});
  assert.deepEqual(pressed(),['foldThirds']);assert.equal(u.foldThirds.textContent,'✓ 三摺');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.deepEqual(pressed(),['foldCross']);
  u.lookRedo.fire();assert.deepEqual(pressed(),['foldThirds']);
  u.transferClear.fire();assert.deepEqual(pressed(),['foldCross']);assert.equal(u.foldN.value,'0');
  console.log('PASS the fold buttons check one layout, follow Undo and Redo, and Clear Texture returns to the cross fold');
  // Two Color: Texture to Other Plate carries the layout across.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.foldN.value='50';u.foldN.fire('change');u.foldVertical.fire();
  u.textureCopy.fire();u.plateB.fire();
  assert.deepEqual(pressed(),['foldVertical']);assert.equal(u.foldN.value,'50');
  console.log('PASS Texture to Other Plate copies the fold layout to plate B');
})().catch(err=>{console.error(err);process.exitCode=1;});
