'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=200,H=150,n=W*H;
const src={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(40),alpha:new Uint8Array(n).fill(255)};
// Columns or rows that lost ink to the fold, compared with the plain plate.
function lost(o,axis){
  const plain=e.renderMask(src,{spacing:5,inkSeed:3}).data,folded=e.renderMask(src,{spacing:5,inkSeed:3,...o}).data;
  const count=new Array(axis?H:W).fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(folded[y*W+x]<plain[y*W+x])count[axis?y:x]++;
  return count;
}
const peak=c=>{let s=0,w=0;c.forEach((v,i)=>{s+=v*i;w+=v;});return s/w;};
// Fold Shift moves the creases by a share of the sheet; zero keeps v0.6.29.
assert.deepEqual([e.settings({foldShift:40}).foldShift,e.settings({foldShift:-31.6}).foldShift,e.settings({}).foldShift],[25,-25,0]);
assert(Buffer.from(e.renderMask(src,{fold:80,foldShift:0}).data).equals(Buffer.from(e.renderMask(src,{fold:80}).data)));
const centre=peak(lost({fold:90,foldLayout:'vertical'},0)),moved=peak(lost({fold:90,foldLayout:'vertical',foldShift:20},0));
assert(Math.abs(centre-W/2)<=4,'centre '+centre);assert(Math.abs(moved-(W/2+W*.2))<=4,'moved '+moved);
const row=peak(lost({fold:90,foldLayout:'horizontal',foldShift:-20},1));
assert(Math.abs(row-(H/2-H*.2))<=4,'row '+row);
// CMYK and Gradient Map take it too.
const g=e.gradientSettings({foldShift:-40});assert.equal(g.foldShift,-25);
assert(!Buffer.from(e.renderGradient(src,{fold:80,foldShift:15}).data).equals(Buffer.from(e.renderGradient(src,{fold:80}).data)));
const inks=s=>e.cmykDefaults().map(q=>({...q,fold:80,foldShift:s}));
const color={...src,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(90)}};
assert(!Buffer.from(e.processMasks(color,inks(12),100)[3].result.data).equals(Buffer.from(e.processMasks(color,inks(0),100)[3].result.data)));
console.log('PASS Fold Shift clamps to ±25, moves vertical and horizontal creases by that share of the sheet, and reaches CMYK and Gradient Map');

(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.foldShiftRow.style.display,'none');
  u.foldN.value='60';u.foldN.fire('change');assert.equal(u.foldShiftRow.style.display,'flex');
  u.foldShiftN.value='-12';u.foldShiftN.fire('change');assert.equal(u.foldShift.value,-12);
  // Presets keep it like the layout; Clear Texture resets it.
  u.textureWorn.fire();assert.equal(u.foldShiftN.value,'-12');assert.equal(u.foldShiftRow.style.display,'none');
  u.texturePoster.fire();assert.equal(u.foldShiftN.value,'-12');
  for(let i=0;i<20;i++)await wait(5);
  u.transferClear.fire();assert.equal(u.foldShiftN.value,'0');
  console.log('PASS the Fold Shift slider shows with the fold, survives texture presets and Clear Texture resets it');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.cmykFoldShiftRow.style.display,'none');
  u.cmykFoldN.value='50';u.cmykFoldN.fire('change');assert.equal(u.cmykFoldShiftRow.style.display,'flex');
  u.cmykFoldShiftN.value='9';u.cmykFoldShiftN.fire('change');
  u.presetVintage.fire();assert.equal(u.cmykFoldShiftN.value,'9');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapfoldN.value='40';u.mapfoldN.fire('change');assert.equal(u.mapFoldShiftRow.style.display,'flex');
  u.mapfoldShiftN.value='-7';u.mapfoldShiftN.fire('change');assert.equal(u.mapfoldShift.value,-7);
  u.mapPoster.fire();assert.equal(u.mapfoldShiftN.value,'-7');
  console.log('PASS CMYK and Gradient Map Fold Shift sliders hide with the fold and survive styles and the sheet Poster');
})().catch(err=>{console.error(err);process.exitCode=1;});
