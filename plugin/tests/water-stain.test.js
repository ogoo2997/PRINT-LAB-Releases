'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
// Water Stain (v0.6.44): one to three dried drops lift ink inside a wobbly
// ring and keep a tide line at the rim, in document coordinates.
const W=240,H=180,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(70),alpha:new Uint8Array(n).fill(255)};
// WS1: the factor stays between 45 % and 135 %, lifts a visible share of
// the sheet, darkens a thin tide line at each rim (v0.6.53) with no hard
// step, follows the sheet seed and matches in a crop. Sun fade multiplies.
assert.equal(e.sheetWear(0,0,W,H,e.settings({}),src),null);
const wet=e.sheetWear(0,0,W,H,e.settings({stain:100,inkSeed:3}),src);
let lifted=0,low=1,tide=0,high=1;for(const f of wet){assert(f>=.45-1e-6&&f<=1.35+1e-6);if(f<1)lifted++;if(f>1)tide++;low=Math.min(low,f);high=Math.max(high,f);}
assert(tide>20&&tide<lifted/2,'tide '+tide);assert(high>1.3,'darkest rim '+high);
assert(lifted>n*.03&&lifted<n*.6,'lifted '+lifted);assert(low<.5,'deepest '+low);
let rim=0;for(let y=0;y<H;y++)for(let x=1;x<W;x++){const a=wet[y*W+x],b=wet[y*W+x-1];if((a<.5&&b>.9)||(b<.5&&a>.9))rim++;}
assert.equal(rim,0,'the tide line ramps from the rim, no hard step');
assert(!Buffer.from(e.sheetWear(0,0,W,H,e.settings({stain:100,inkSeed:4}),src).buffer).equals(Buffer.from(wet.buffer)));
assert(Buffer.from(e.sheetWear(0,0,W,H,e.settings({stain:100,inkSeed:4,sheetSeed:3}),src).buffer).equals(Buffer.from(wet.buffer)));
const crop=e.sheetWear(40,30,100,90,e.settings({stain:100,inkSeed:3}),src);
for(let y=0;y<90;y++)for(let x=0;x<100;x++)assert.equal(crop[y*100+x],wet[(y+30)*W+x+40]);
const sun=e.sheetWear(0,0,W,H,e.settings({sun:80,inkSeed:3}),src),both=e.sheetWear(0,0,W,H,e.settings({sun:80,stain:100,inkSeed:3}),src);
for(let k=0;k<n;k+=97)assert(Math.abs(both[k]-sun[k]*wet[k])<1e-6);
// WS2: single screens lift ink where the factor is below 1 and nowhere else.
const m0=e.renderMask(flat,e.settings({spacing:4})).data,m1=e.renderMask(flat,e.settings({spacing:4,stain:100,inkSeed:3})).data;
for(let k=0;k<n;k++){if(wet[k]===1)assert.equal(m1[k],m0[k]);else if(wet[k]<1)assert(m1[k]<=m0[k]);else assert(m1[k]>=m0[k]);}
// WS3: CMYK and Gradient Map take the same sheet factor.
const news=e.cmykPreset('Newsprint').inks,stamp=o=>news.map(q=>({...q,inkSeed:3,...o}));
const plain=e.processMasks(src,stamp({}),100),washed=e.processMasks(src,stamp({stain:100}),100);
for(let i=0;i<4;i++)for(let k=0;k<n;k++)assert.equal(washed[i].result.data[k],Math.round(Math.min(255,plain[i].result.data[k]*wet[k])));
const gw=e.sheetWear(0,0,W,H,e.settings({stain:70,inkSeed:1}),src);
const faded={...src,alpha:Uint8Array.from(src.alpha,(a,k)=>Math.min(255,Math.round(a*gw[k])))};
const g1=e.gradientMasks(src,{levels:3,stain:70}),gf=e.gradientMasks(faded,{levels:3});
for(let i=0;i<3;i++)assert(Buffer.from(g1[i].result.data).equals(Buffer.from(gf[i].result.data)));
console.log('PASS Water Stain lifts up to 55 % of the ink inside one to three wobbly drops with a darker tide line at the rim, by the sheet seed, for single screens, CMYK and Gradient Map');
// WS4: the panel puts it under Sun Fade in all three places.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.stainN.value='30';u.stainN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');assert.equal(u.inkSeedRow.style.display,'flex');
  u.transferClear.fire();assert.equal(u.stainN.value,'0');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.stainN.value='20';u.stainN.fire('change');u.plateB.fire();assert.equal(u.stainN.value,'20');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykStainN.value='40';u.cmykStainN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.cmykFaded.fire();assert.equal(u.cmykStainN.value,'0');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapstainN.value='25';u.mapstainN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Water Stain sits under Sun Fade in Old Sheet for single screens, Two Color (shared), CMYK and Gradient Map, and the sheet presets clear it');
})().catch(err=>{console.error(err);process.exitCode=1;});
