'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
// Sun Fade (v0.6.38): the sheet fades from its edges, one side the most,
// in document coordinates, for single screens, CMYK and Gradient Map.
const W=240,H=180,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(70),alpha:new Uint8Array(n).fill(255)};
const mean=(d,x0,y0,x1,y1)=>{let s=0,c=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){s+=d[y*W+x];c++;}return s/c;};
// SU1: off is null; the factor stays between 35 % and 100 %, is 1 in the
// middle, and fades every side; one side reaches the full depth.
assert.equal(e.sheetWear(0,0,W,H,e.settings({}),src),null);
const sun=e.sheetWear(0,0,W,H,e.settings({sun:100,inkSeed:4}),src);
let lo=1;for(const f of sun){assert(f>=.35-1e-6&&f<=1);lo=Math.min(lo,f);}
assert(lo<.4,'deepest '+lo);
assert.equal(sun[90*W+120],1);
for(const k of [90*W,90*W+W-1,120,(H-1)*W+120])assert(sun[k]<.9,'edge '+k+' '+sun[k]);
// Seeds move the bright side; a crop matches the full plane.
const other=e.sheetWear(0,0,W,H,e.settings({sun:100,inkSeed:5}),src);
assert(!Buffer.from(other.buffer).equals(Buffer.from(sun.buffer)));
const crop=e.sheetWear(30,20,80,60,e.settings({sun:100,inkSeed:4}),src);
for(let y=0;y<60;y++)for(let x=0;x<80;x++)assert.equal(crop[y*80+x],sun[(y+20)*W+x+30]);
// SU2: a single screen fades its ink at the edges and keeps the middle.
const m0=e.renderMask(flat,e.settings({screen:'dot',spacing:4})).data,m1=e.renderMask(flat,e.settings({screen:'dot',spacing:4,sun:80})).data;
assert(e.hasTransfer(e.settings({sun:1}))&&!e.hasTransfer(e.settings({})));
const edges=[[0,0,W,3],[0,H-3,W,H],[0,0,3,H],[W-3,0,W,H]].map(([x0,y0,x1,y1])=>mean(m1,x0,y0,x1,y1)/mean(m0,x0,y0,x1,y1));
for(const r of edges)assert(r<.97,'edge '+r);
assert(Math.min(...edges)<.6,'brightest side '+Math.min(...edges));
assert.equal(mean(m1,100,70,140,110),mean(m0,100,70,140,110));
// SU3: CMYK multiplies every plate by the same sheet factor.
const news=e.cmykPreset('Newsprint').inks,stamp=o=>news.map(q=>({...q,inkSeed:3,...o}));
const plain=e.processMasks(src,stamp({}),100),faded=e.processMasks(src,stamp({sun:70}),100);
const wear=e.sheetWear(0,0,W,H,e.settings({sun:70,inkSeed:3}),src);
for(let i=0;i<4;i++){
  const a=plain[i].result.data,b=faded[i].result.data;
  for(let k=0;k<n;k++)assert.equal(b[k],Math.round(a[k]*wear[k]),'plate '+i+' at '+k);
}
// SU4: Gradient Map lowers the sheet alpha the same way; a crop matches.
const gw=e.sheetWear(0,0,W,H,e.settings({sun:70,inkSeed:1}),src);
const gfaded={...src,alpha:Uint8Array.from(src.alpha,(a,k)=>Math.round(a*gw[k]))};
const g1=e.gradientMasks(src,{levels:3,sun:70}),gf=e.gradientMasks(gfaded,{levels:3});
for(let i=0;i<3;i++)assert(Buffer.from(g1[i].result.data).equals(Buffer.from(gf[i].result.data)),'stop '+i);
const gview={left:50,top:40,width:60,height:50},gv=e.gradientMasks(src,{levels:3,sun:70},gview);
for(let i=0;i<3;i++)for(let y=0;y<gview.height;y++){
  const row=g1[i].result.data.subarray((gview.top+y)*W+gview.left,(gview.top+y)*W+gview.left+gview.width);
  assert(Buffer.from(gv[i].result.data.subarray(y*gview.width,(y+1)*gview.width)).equals(Buffer.from(row)),'crop row '+y);
}
console.log('PASS Sun Fade fades the sheet from its edges (35 % at most), one side the most, in document coordinates, for single screens, CMYK and Gradient Map');
// SU5: the panel shows it beside Torn Edge in all three places.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  assert.equal(u.inkSeedRow.style.display,'none');
  u.sunN.value='30';u.sunN.fire('change');assert.equal(u.inkSeedRow.style.display,'flex');
  u.transferClear.fire();assert.equal(u.sunN.value,'0');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykSunN.value='40';u.cmykSunN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');assert.equal(u.cmykSun.value,40);
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapsunN.value='25';u.mapsunN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Sun Fade sits beside Torn Edge for single screens, CMYK and Gradient Map, lights the Old Sheet dot and clears with the textures');
})().catch(err=>{console.error(err);process.exitCode=1;});
