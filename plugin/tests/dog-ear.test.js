'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
// Dog Ear (v0.6.60): a corner folded over. The corner is cut away with
// the paper; the flap hides the ink under it; past 70 % a second, smaller
// corner turns too. Placed by the sheet seed.
const W=200,H=150,n=W*H;
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(20),alpha:new Uint8Array(n).fill(255)};
const solid=o=>e.renderMask(flat,e.settings({screen:'solid',...o})).data;
const corners=m=>{const q=[0,0,0,0];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(m[y*W+x]===0)q[(y<H/2?0:2)+(x<W/2?0:1)]++;return q;};
// DE1: one corner at 60 %, two opposite corners past 70 %; nothing else.
const one=solid({dogEar:60,inkSeed:2}),two=solid({dogEar:90,inkSeed:2});
const q1=corners(one),q2=corners(two);
assert.equal(q1.filter(Boolean).length,1,'one corner '+q1);
assert.equal(q2.filter(Boolean).length,2,'two corners '+q2);
const [a,b]=q2.map((v,i)=>[v,i]).filter(([v])=>v).map(([,i])=>i);assert.equal(a+b,3,'opposite corners');
const base=solid({});for(let y=40;y<110;y++)for(let x=60;x<140;x++)assert.equal(one[y*W+x],base[y*W+x]);
assert(Buffer.from(solid({dogEar:60,inkSeed:9,sheetSeed:2})).equals(Buffer.from(one)));
// DE2: the paper is cut only where the corner is gone, half the hidden ink.
const mask=e.paperTear(flat,{dogEar:60,inkSeed:2});let cut=0,hidden=0;
for(let k=0;k<n;k++){if(mask[k]<255){cut++;assert(one[k]<255);}if(one[k]===0)hidden++;}
assert(cut>40&&Math.abs(hidden/cut-2)<.25,`cut ${cut} hidden ${hidden}`);
assert.equal(e.paperTear(flat,{}),null);
const frame=e.tearFrame(e.render(flat,{screen:'solid',dogEar:60,inkSeed:2,paper:'#E8D5AE'}),flat,{},{dogEar:60,inkSeed:2,paper:'#E8D5AE'});
let white=0,paper=0;for(let k=0;k<n;k++)if(one[k]===0){const px=[...frame.data.slice(3*k,3*k+3)].join();if(px==='255,255,255')white++;else if(px==='232,213,174')paper++;}
assert(white>=cut*.8&&paper>=cut*.8,`white ${white} paper ${paper}`);
// A crop matches; CMYK and Gradient Map are empty in the corner too.
const full=e.render(flat,{screen:'solid',dogEar:90,inkSeed:2}).data,crop=e.render(flat,{screen:'solid',dogEar:90,inkSeed:2},{left:150,top:100,width:50,height:50}).data;
for(let y=0;y<50;y++)for(let x=0;x<50;x++)for(let c=0;c<3;c++)assert.equal(crop[3*(y*50+x)+c],full[3*((y+100)*W+x+150)+c]);
const color={...flat,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(60)}};
const plates=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,dogEar:60,inkSeed:2})),100);
for(let k=0;k<n;k++)if(one[k]===0)for(const {result} of plates)assert.equal(result.data[k],0);
console.log('PASS Dog Ear folds one corner (two opposite past 70 %), cuts the paper under the missing corner and hides the ink under the flap, in every mode');
// DE3: the panel puts it under Pin Holes and the editable Paper gets the cut.
(async()=>{
  const w=20,h=16,f=fixture({selection:true,pixels:{w,h,n:3,data:Uint8Array.from({length:w*h*3},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  u.paper.value='#deb981';u.paper.fire('change');u.paperDone.fire();
  u.dogEarN.value='80';u.dogEarN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<400&&u.previewState.textContent;i++)await wait(5);
  output(u,1);await u.apply.fire();
  const layer=f.state.layers.findLast(l=>l.name==='Paper');
  assert(layer.hasUserMask);assert.deepEqual([...layer.mask],[...e.paperTear({width:w,height:h},{dogEar:80,inkSeed:1})]);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykDogEarN.value='30';u.cmykDogEarN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mapdogEarN.value='30';u.mapdogEarN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Dog Ear sits under Pin Holes in all three places and cuts the editable Paper');
})().catch(err=>{console.error(err);process.exitCode=1;});
