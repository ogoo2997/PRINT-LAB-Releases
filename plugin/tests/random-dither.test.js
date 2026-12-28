'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
const W=96,H=64,n=W*H;
const ramp={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*255/(W-1)),alpha:Uint8Array.from({length:n},(_,i)=>i%17?255:0)};
const flat=v=>({mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(v),alpha:new Uint8Array(n).fill(255)});
const ink=m=>m.reduce((s,v)=>s+(v>127),0);
assert.equal(e.settings({ditherPattern:'random'}).ditherPattern,'random');
// Flat greys print their tone on average, paper and solid stay clean.
for(const v of [40,128,200]){
  const p={screen:'dither',ditherPattern:'random',contrast:0},t=e.tone(v/255,e.settings(p));
  assert(Math.abs(ink(e.renderMask(flat(v),p).data)/n-t)<.03,String(v));
}
assert.equal(ink(e.renderMask(flat(255),{screen:'dither',ditherPattern:'random',contrast:0}).data),0);
assert.equal(ink(e.renderMask(flat(0),{screen:'dither',ditherPattern:'random',contrast:0}).data),n);
// No tile: unlike Bayer, a row does not repeat every 8 cells.
const r=e.renderMask(flat(128),{screen:'dither',ditherPattern:'random',contrast:0}).data;
let same=0;for(let x=0;x<W-8;x++)same+=(r[x]>127)===(r[x+8]>127);
assert(same<(W-8)*.75,String(same));
// Cells keep one threshold, windows match the full mask, alpha is kept.
const p={screen:'dither',ditherPattern:'random',ditherCell:3,contrast:0},full=e.renderMask(ramp,p).data;
for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(ramp.alpha[y*W+x]===0)assert.equal(full[y*W+x],0);
const proof=e.render(ramp,p).data,win=e.render(ramp,p,{left:11,top:5,width:40,height:30}).data;
for(let y=0;y<30;y++)assert.deepEqual(win.subarray(120*y,120*y+120),proof.subarray(3*((5+y)*W+11),3*((5+y)*W+51)));
console.log('PASS random dither prints the tone on average with no repeating tile, keeps cells, windows and alpha');

// Plates salt the hash: plate A equals the single screen, B differs.
const plates=e.pairDefaults().map(q=>({...q,screen:'dither',ditherPattern:'random',contrast:0,gamma:100,density:100}));
const [A,B]=e.renderPairPlates(flat(150),plates,false).map(x=>x.result.data);
assert.deepEqual(A,e.renderMask(flat(150),plates[0]).data);
assert.notDeepEqual(A,B);assert(Math.abs(ink(A)-ink(B))<n*.03);
// Thermal Print accepts it as well.
assert.notDeepEqual(e.renderMask(ramp,{screen:'thermal',ditherPattern:'random'}).data,e.renderMask(ramp,{screen:'thermal'}).data);
console.log('PASS random dither plates use their own thresholds and Thermal Print accepts the pattern');

(async()=>{
  assert.match(html,/id="ditherPattern"[^]*Floyd–Steinberg \/ 誤差擴散<\/sp-menu-item><sp-menu-item>Random \/ 隨機/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  u.ditherPattern.selectedIndex=5;u.ditherPattern.fire('change');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');u.screenMode.selectedIndex=8;u.screenMode.fire('change');
  assert.equal(u.ditherPattern.selectedIndex,5);
  console.log('PASS the Random pattern is the sixth dither menu item and survives a screen switch');
})().catch(e=>{console.error(e);process.exitCode=1;});
