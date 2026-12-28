'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
// Proof Marks (v0.6.66): trim corners and four registration targets in the
// picture's own ink, on a paper halo so they read over a dark picture; a
// plate that is off register carries its targets with it.
const W=240,H=180,n=W*H;
const make=l=>({mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(l),alpha:new Uint8Array(n).fill(255)});
const white=make(255),dark=make(0);
// PM1: on white only the marks print; on solid ink the halo clears paper
// around them; the middle never changes; a crop matches.
const onWhite=e.renderMask(white,{marks:60}).data,onDark=e.renderMask(dark,{screen:'solid',marks:60}).data;
let inked=0,cleared=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=y*W+x,edge=Math.min(x,y,W-1-x,H-1-y);
  if(onWhite[k]){inked++;assert(edge<30||Math.abs(x-W/2)<20||Math.abs(y-H/2)<20,`mark at ${x},${y}`);}
  if(onDark[k]<255)cleared++;
  if(edge>=30&&Math.abs(x-W/2)>=20&&Math.abs(y-H/2)>=20)assert.equal(onDark[k],255);
}
assert(inked>200&&cleared>inked,`inked ${inked} cleared ${cleared}`);
// The four targets: ink at each centre, where the cross meets.
const m=Math.max(3,H*.03),size=Math.max(6,H*(.035+.035*.6));
for(const [x,y] of [[W/2,m+size/2],[W/2,H-m-size/2],[m+size/2,H/2],[W-m-size/2,H/2]])assert(onWhite[Math.floor(y)*W+Math.floor(x)]>128||onWhite[Math.floor(y-.5)*W+Math.floor(x-.5)]>128,`target ${x},${y}`);
const full=e.render(dark,{screen:'solid',marks:60}).data,crop=e.render(dark,{screen:'solid',marks:60},{left:0,top:0,width:60,height:60}).data;
for(let y=0;y<60;y++)for(let x=0;x<60;x++)for(let c=0;c<3;c++)assert.equal(crop[3*(y*60+x)+c],full[3*(y*W+x)+c]);
const holed={...dark,alpha:Uint8Array.from(dark.alpha,(v,i)=>i%W<40?0:v)};
const h=e.renderMask(holed,{screen:'solid',marks:60}).data;for(let y=0;y<H;y++)for(let x=0;x<40;x++)assert.equal(h[y*W+x],0);
console.log('PASS Proof Marks print trim corners and four targets on a paper halo, leave the middle alone, match a crop and skip transparent pixels');
// PM2: in CMYK every plate carries the marks; a plate moved 4 px carries
// them 4 px over, so the targets double.
const color={...white,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(255)}};
const inks=e.cmykPreset('Classic').inks.map((q,i)=>({...q,marks:60,offsetX:i===1?4:0}));
const plates=e.processMasks(color,inks,100).map(x=>x.result.data);
const centroid=d=>{let s=0,c=0;for(let y=0;y<H/3;y++)for(let x=60;x<W-60;x++)if(d[y*W+x]>128){s+=x;c++;}return [s/c,c];};
const [x0,c0]=centroid(plates[0]),[x1]=centroid(plates[1]);
assert(c0>20,'targets on the cyan plate');assert(Math.abs(x1-x0-4)<.6,`moved ${x1-x0}`);
for(const d of [plates[2],plates[3]])assert.equal(centroid(d)[0],x0);
const none=e.processMasks(color,e.cmykPreset('Classic').inks,100);for(const {result} of none)assert(result.data.every(v=>v===0));
// Gradient Map (v0.6.67): the marks take the first stop on a paper halo.
const g=e.gradientMasks(dark,{...e.gradientDefaults(),marks:60}).map(q=>q.result);
let first=0,paper=0;for(let k=0;k<n;k++){if(g[0].data[k]===255&&!g[1].data[k]&&!g[2].data[k])first++;if(g.every(q=>!q.data[k]))paper++;}
const g0=e.gradientMasks(dark,e.gradientDefaults()).map(q=>q.result);let base=0;for(let k=0;k<n;k++)if(g0.every(q=>!q.data[k]))base++;
assert(first>100&&paper>base,`first ${first} paper ${paper} base ${base}`);
console.log('PASS CMYK prints the marks on every plate and an off-register plate moves its targets with its dots; Gradient Map prints them in the first stop');
// PM4 (v0.6.69): from 60 % a colour bar runs along the bottom edge: four
// tint steps on single screens, C M Y K R G B on CMYK, none on Gradient Map.
{
  const short=H,amount=.7,size=Math.max(6,short*(.035+.035*amount)),inset=Math.max(3,short*.03);
  const x0=W/2+size*.9,x1=W-inset-size*1.3,y=Math.floor(H-inset-size*.5),step=Math.min((x1-x0)/4,size*.9);
  const bar=e.renderMask(white,{marks:70}).data,at=i=>bar[y*W+Math.floor(x0+step*(i+.5))];
  assert.deepEqual([0,1,2,3].map(at),[255,191,128,64]);
  const low=e.renderMask(white,{marks:50}).data;assert.equal(low[y*W+Math.floor(x0+step/2)],0);
  const step7=Math.min((x1-x0)/7,size*.9),cm=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,marks:70})),100).map(q=>q.result.data);
  const sets=[[0],[1],[2],[3],[1,2],[0,2],[0,1]];
  sets.forEach((set,i)=>{const k=y*W+Math.floor(x0+step7*(i+.5));cm.forEach((d,plate)=>assert.equal(d[k],set.includes(plate)?255:0,`patch ${i} plate ${plate}`));});
  const gm=e.gradientMasks(white,{...e.gradientDefaults(),marks:70}).map(q=>q.result.data);
  const g0=e.gradientMasks(white,e.gradientDefaults()).map(q=>q.result.data),kb=y*W+Math.floor(x0+step/2);
  gm.forEach((d,i)=>assert.equal(d[kb],g0[i][kb]));
}
console.log('PASS from 60 % a colour bar prints four tint steps on single screens and C, M, Y, K, red, green and blue on CMYK plates, none on Gradient Map');
// PM3: the panel puts it under Tape Pull on single screens and CMYK; the
// dot lights; Poster and 🎲 leave it alone; Two Color shares it.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.marksN.value='50';u.marksN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<20;i++)await wait(5);
  u.singleSheetDice.fire();assert.equal(u.marksN.value,'50');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykMarksN.value='40';u.cmykMarksN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.cmykPoster.fire();assert.equal(u.cmykMarksN.value,'40');u.cmykSheetDice.fire();assert.equal(u.cmykMarksN.value,'40');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapmarksN.value='30';u.mapmarksN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.mapPoster.fire();assert.equal(u.mapmarksN.value,'30');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);u.pairClassic.fire();
  u.marksN.value='35';u.marksN.fire('change');u.plateB.fire();assert.equal(u.marksN.value,'35');u.plateA.fire();
  console.log('PASS Proof Marks sit under Tape Pull on single screens, CMYK and Gradient Map, light Old Sheet, survive Poster and 🎲, and Two Color shares them');
})().catch(err=>{console.error(err);process.exitCode=1;});
