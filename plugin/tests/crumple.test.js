'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
// Crumple (v0.6.50): a fold layout of seven to eleven short creases at
// random angles, by the sheet seed.
const W=240,H=180,n=W*H;
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(20),alpha:new Uint8Array(n).fill(255)};
const mask=o=>e.renderMask(flat,e.settings({screen:'solid',...o})).data;
const base=mask({}),crumple=mask({fold:90,foldLayout:'crumple',inkSeed:3}),cross=mask({fold:90,inkSeed:3});
assert.equal(e.settings({foldLayout:'crumple'}).foldLayout,'crumple');
assert.equal(e.gradientSettings({foldLayout:'crumple'}).foldLayout,'crumple');
let marked=0,rows=new Set(),cols=new Set();
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;assert(crumple[k]<=base[k]);if(crumple[k]<base[k]){marked++;rows.add(y);cols.add(x);}}
// CR1: creases cover a modest share and spread across the sheet, unlike
// the two straight lines of the cross.
assert(marked>n*.02&&marked<n*.35,'marked '+marked);
assert(rows.size>H*.6&&cols.size>W*.6);
assert(!Buffer.from(crumple).equals(Buffer.from(cross)));
assert(Buffer.from(mask({fold:90,foldLayout:'crumple',inkSeed:8,sheetSeed:3})).equals(Buffer.from(crumple)));
assert(!Buffer.from(mask({fold:90,foldLayout:'crumple',inkSeed:8})).equals(Buffer.from(crumple)));
assert(!Buffer.from(mask({fold:90,foldLayout:'crumple',foldShift:10,inkSeed:3})).equals(Buffer.from(crumple)));
const full=e.render(flat,{screen:'solid',fold:90,foldLayout:'crumple',inkSeed:3}).data,view={left:60,top:40,width:90,height:70};
const crop=e.render(flat,{screen:'solid',fold:90,foldLayout:'crumple',inkSeed:3},view).data;
for(let y=0;y<view.height;y++)for(let x=0;x<view.width;x++)for(let c=0;c<3;c++)
  assert.equal(crop[3*(y*view.width+x)+c],full[3*((y+view.top)*W+x+view.left)+c]);
// CR2: CMYK and Gradient Map take it too.
const color={...flat,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(90)}};
const inks=o=>e.cmykPreset('Classic').inks.map(q=>({...q,fold:80,...o}));
assert(!Buffer.from(e.processMasks(color,inks({foldLayout:'crumple'}),100)[3].result.data).equals(Buffer.from(e.processMasks(color,inks({}),100)[3].result.data)));
assert(!Buffer.from(e.renderGradient(flat,{fold:80,foldLayout:'crumple'}).data).equals(Buffer.from(e.renderGradient(flat,{fold:80}).data)));
console.log('PASS Crumple folds the sheet along seven to eleven short creases at random angles, by the sheet seed and fold shift, cropped alike, in every mode');
// CR3: the panel adds 揉皺 to all three fold layout rows.
(async()=>{
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.foldN.value='50';u.foldN.fire('change');
  u.foldCrumple.fire();assert.equal(u.foldCrumple.textContent,'✓ 揉皺');assert.equal(u.foldCross.textContent,'十字');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykFoldN.value='50';u.cmykFoldN.fire('change');u.cmykFoldCrumple.fire();assert.equal(u.cmykFoldCrumple.attributes['aria-pressed'],'true');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapfoldN.value='50';u.mapfoldN.fire('change');u.mapFoldCrumple.fire();assert.equal(u.mapFoldCrumple.textContent,'✓ 揉皺');
  console.log('PASS 揉皺 joins the fold layout buttons on single screens, CMYK and Gradient Map');
})().catch(err=>{console.error(err);process.exitCode=1;});
