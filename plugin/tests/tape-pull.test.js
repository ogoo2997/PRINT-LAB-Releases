'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
// Tape Pull (v0.6.62): strips of tape across the corners lifted the ink in
// patches when they came off. The paper stays whole. Two opposite corners,
// all four past 50 %, placed by the sheet seed.
const W=240,H=180,n=W*H;
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(20),alpha:new Uint8Array(n).fill(255)};
const solid=o=>e.renderMask(flat,e.settings({screen:'solid',...o})).data;
const corners=m=>{const q=[0,0,0,0];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(m[y*W+x]<255)q[(y<H/2?0:2)+(x<W/2?0:1)]++;return q;};
// TA1: two opposite corners, four past 50 %, the middle untouched.
const two=solid({tape:40,inkSeed:2}),four=solid({tape:80,inkSeed:2});
const q2=corners(two),q4=corners(four);
const on=q2.map((v,i)=>[v,i]).filter(([v])=>v).map(([,i])=>i);
assert.equal(on.length,2,'two corners '+q2);assert.equal(on[0]+on[1],3,'opposite corners');
assert(q4.every(Boolean),'four corners '+q4);
for(let y=60;y<120;y++)for(let x=80;x<160;x++)assert.equal(four[y*W+x],255);
assert(Buffer.from(solid({tape:80,inkSeed:9,sheetSeed:2})).equals(Buffer.from(four)));
assert(!Buffer.from(solid({tape:80,inkSeed:2,sheetSeed:5})).equals(Buffer.from(four)));
// TA2: patches pulled clean beside a thinned film; the paper is not cut.
const hist=new Set(four);assert(hist.has(0)&&[...hist].some(v=>v>0&&v<255),'patchy lift');
let lifted=0;for(const v of four)if(v<255)lifted++;
assert(lifted>n*.02&&lifted<n*.2,'lifted '+lifted);
assert.equal(e.paperTear(flat,{tape:100}),null);
const o={screen:'solid',tape:80,inkSeed:2,paper:'#E8D5AE'},frame=e.render(flat,o);
assert.equal(e.tearFrame(frame,flat,{},o),frame);
const full=e.render(flat,{screen:'solid',tape:80,inkSeed:2}).data,crop=e.render(flat,{screen:'solid',tape:80,inkSeed:2},{left:180,top:120,width:60,height:60}).data;
for(let y=0;y<60;y++)for(let x=0;x<60;x++)for(let c=0;c<3;c++)assert.equal(crop[3*(y*60+x)+c],full[3*((y+120)*W+x+180)+c]);
const color={...flat,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(60)}};
const plates=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,tape:80,inkSeed:2})),100);
const clean=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,inkSeed:2})),100);
let less=0;for(let i=0;i<4;i++)for(let k=0;k<n;k++){if(four[k]===255)assert.equal(plates[i].result.data[k],clean[i].result.data[k]);else if(plates[i].result.data[k]<clean[i].result.data[k])less++;}
assert(less>lifted*.2,'plates lifted '+less);
console.log('PASS Tape Pull lifts patchy ink at two opposite corners (four past 50 %), follows the sheet seed, matches a crop and CMYK, and leaves the paper whole');
// TA3: the panel puts it under Dog Ear in all three places; the editable
// Paper gets no mask from tape alone.
(async()=>{
  const w=20,h=16,f=fixture({selection:true,pixels:{w,h,n:3,data:Uint8Array.from({length:w*h*3},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.tapeN.value='70';u.tapeN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<400&&u.previewState.textContent;i++)await wait(5);
  output(u,1);await u.apply.fire();
  const layer=f.state.layers.findLast(l=>l.name==='Paper');
  assert(layer&&!layer.hasUserMask,'paper stays whole');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykTapeN.value='30';u.cmykTapeN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.maptapeN.value='30';u.maptapeN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Tape Pull sits under Dog Ear in all three places and leaves the editable Paper unmasked');
})().catch(err=>{console.error(err);process.exitCode=1;});
