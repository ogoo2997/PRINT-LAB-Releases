'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
// Pin Holes (v0.6.47): four corner holes with short tears, through the ink
// and the paper, placed by the sheet seed.
const W=300,H=240,n=W*H;
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(20),alpha:new Uint8Array(n).fill(255)};
const holesOf=o=>{const m=e.renderMask(flat,e.settings({screen:'solid',...o})).data;return m;};
// PH1: ink goes only in four small corner patches.
const solid=holesOf({}),pinned=holesOf({pins:80,inkSeed:2});
const quad=[0,0,0,0];let far=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=y*W+x;if(pinned[k]===solid[k])continue;
  assert(pinned[k]<solid[k]);
  const cx=x<W/2?0:1,cy=y<H/2?0:1;quad[cy*2+cx]++;
  if(Math.min(x,W-1-x)>H*.12||Math.min(y,H-1-y)>H*.12)far++;
}
assert.equal(far,0,'holes stay near the corners');
for(const q of quad)assert(q>8&&q<600,'corner '+q);
assert(Buffer.from(holesOf({pins:80,inkSeed:9,sheetSeed:2})).equals(Buffer.from(pinned)));
assert(!Buffer.from(holesOf({pins:80,inkSeed:9})).equals(Buffer.from(pinned)));
assert(e.hasTransfer(e.settings({pins:1})));
// A crop matches.
const fullRGB=e.render(flat,{screen:'solid',pins:80,inkSeed:2}).data,crop=e.render(flat,{screen:'solid',pins:80,inkSeed:2},{left:250,top:190,width:50,height:50}).data;
for(let y=0;y<50;y++)for(let x=0;x<50;x++)for(let c=0;c<3;c++)assert.equal(crop[3*(y*50+x)+c],fullRGB[3*((y+190)*W+x+250)+c]);
// PH2: the holes go through the paper; with a torn edge both cut it.
assert.equal(e.paperTear(flat,{}),null);
const mask=e.paperTear(flat,{pins:80,inkSeed:2}),torn=e.paperTear(flat,{torn:50,inkSeed:2}),both=e.paperTear(flat,{torn:50,pins:80,inkSeed:2});
let cut=0;for(let k=0;k<n;k++){if(mask[k]<255)cut++;assert.equal(both[k],Math.min(mask[k],torn[k]));}
assert(cut>30);
for(let k=0;k<n;k++)if(mask[k]===0)assert.equal(pinned[k],0,'no ink where the paper is gone');
const frame=e.tearFrame(e.render(flat,{screen:'solid',pins:80,inkSeed:2,paper:'#E8D5AE'}),flat,{},{pins:80,inkSeed:2,paper:'#E8D5AE'});
for(let k=0;k<n;k++)if(mask[k]===0)assert.deepEqual([...frame.data.slice(3*k,3*k+3)],[255,255,255]);
console.log('PASS Pin Holes cut four corner holes with tears through the ink and the paper, by the sheet seed, and combine with the torn edge');
// PH3: CMYK and Gradient Map plates are empty in the holes.
const color={...flat,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(60)}};
const plates=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,pins:80,inkSeed:2})),100);
const g=e.gradientMasks(flat,{pins:80});const gmask=e.paperTear(flat,{pins:80,inkSeed:1});
for(let k=0;k<n;k++){
  if(mask[k]===0)for(const {result} of plates)assert.equal(result.data[k],0);
  if(gmask[k]===0)for(let i=0;i<3;i++)assert.equal(g[i].result.data[k],0);
}
console.log('PASS CMYK plates and Gradient Map fills are empty in the pin holes');
// PH4: the panel puts it under Torn Edge and tears the paper with it.
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  u.paper.value='#deb981';u.paper.fire('change');u.paperDone.fire();
  u.pinsN.value='100';u.pinsN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<400&&u.previewState.textContent;i++)await wait(5);
  output(u,1);await u.apply.fire();
  const paper=f.state.layers.findLast(l=>l.name==='Paper');
  assert(paper.hasUserMask);assert.deepEqual([...paper.mask],[...e.paperTear({width:w,height:h},{pins:100,inkSeed:1})]);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykPinsN.value='30';u.cmykPinsN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mappinsN.value='30';u.mappinsN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Pin Holes sit under Torn Edge in all three places and punch the editable Paper');
})().catch(err=>{console.error(err);process.exitCode=1;});
