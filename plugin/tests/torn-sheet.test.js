'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=240,H=180,n=W*H,limit=.06*Math.min(W,H)*1.25+3;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const near=(x,y)=>Math.min(x+.5,W-x-.5,y+.5,H-y-.5)<=limit;
// CMYK: every plate loses ink only near the edges, the corners go white.
const inks=e.cmykPreset('Newsprint').inks,plain=e.processMasks(src,inks,100);
const torn=e.processMasks(src,inks.map(q=>({...q,torn:100})),100);
for(const [i,{result}] of torn.entries()){
  const a=plain[i].result.data,b=result.data;let lost=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;assert(b[k]<=a[k]);if(b[k]<a[k]){lost++;assert(near(x,y),'plate '+i+' at '+x+','+y);}}
  assert(lost>200,'plate '+i+' lost '+lost);
  assert.equal(b[0],0);
}
const view={left:0,top:0,width:40,height:30},crop=e.processMasks(src,inks.map(q=>({...q,torn:100})),100,view);
for(let y=0;y<view.height;y++)assert(Buffer.from(crop[3].result.data.subarray(y*40,y*40+40)).equals(Buffer.from(torn[3].result.data.subarray(y*W,y*W+40))));
console.log('PASS the CMYK torn edge clears every plate only along the edges and matches crops');
// Gradient: coverage drops only near the edges; crops match.
assert.deepEqual([e.gradientSettings({torn:140}).torn,e.gradientDefaults().torn],[100,0]);
const cover=(planes,k)=>{let a=0;for(let s=0;s<3;s++)a=planes[s][k]+a*(255-planes[s][k])/255;return a;};
const flat=e.gradientMasks(src,{levels:256}).map(m=>m.result.data),edge=e.gradientMasks(src,{levels:256,torn:100}).map(m=>m.result.data);
let lost=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,d=cover(flat,k)-cover(edge,k);assert(d>-1.5);if(d>2){lost++;assert(near(x,y),x+','+y);}}
assert(lost>300,String(lost));
const g=e.gradientMasks(src,{torn:100,fold:60},{left:200,top:140,width:40,height:40}),gf=e.gradientMasks(src,{torn:100,fold:60});
for(let s=0;s<3;s++)for(let y=0;y<40;y++)assert(Buffer.from(g[s].result.data.subarray(y*40,y*40+40)).equals(Buffer.from(gf[s].result.data.subarray((140+y)*W+200,(140+y)*W+240))));
console.log('PASS the gradient torn edge lowers coverage only along the edges and matches crops');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykTornN.value='80';u.cmykTornN.fire('change');assert.equal(u.cmykTorn.value,80);
  u.presetGraphic.fire();assert.equal(u.cmykTornN.value,'80');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();u.lookUndo.fire();assert.equal(u.cmykTornN.value,'0');
  u.lookRedo.fire();u.lookRedo.fire();assert.equal(u.cmykTornN.value,'80');
  await load(f);await u.apply.fire();
  const s={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const preset=e.cmykPreset('Graphic'),masks=e.processMasks(s,preset.inks.map(q=>({...q,torn:80})),preset.black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS the CMYK torn slider survives style changes, follows Undo and Redo and reaches Editable CMYK');
  const g2=fixture({selection:true}),v=g2.els;await load(g2);
  v.screenMode.selectedIndex=6;v.screenMode.fire('change');
  v.maptornN.value='55';v.maptornN.fire('change');assert.equal(v.maptorn.value,55);
  v.lookRandom.fire();assert.equal(v.maptornN.value,'55');
  console.log('PASS the gradient torn slider sets the edge and survives Random');
})().catch(err=>{console.error(err);process.exitCode=1;});
