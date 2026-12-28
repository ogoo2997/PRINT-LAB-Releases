'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=240,H=180,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const stamp=(inks,fold,foldLayout='cross')=>inks.map(q=>({...q,fold,foldLayout,inkSeed:2}));
// Every plate loses ink only near the creases, including Newsprint's
// misregistered C and M plates: the fold belongs to the sheet.
const news=e.cmykPreset('Newsprint').inks;
const plain=e.processMasks(src,news,100),folded=e.processMasks(src,stamp(news,90),100);
for(const [i,{result}] of folded.entries()){
  const a=plain[i].result.data,b=result.data;let lost=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=y*W+x;assert(b[k]<=a[k]);
    if(b[k]<a[k]){lost++;assert(Math.abs(x+.5-W/2)<=11||Math.abs(y+.5-H/2)<=11,'plate '+i+' at '+x+','+y);}
  }
  assert(lost>50,'plate '+i+' lost '+lost);
}
// Thirds layout moves the creases; zero leaves the separation unchanged.
const thirds=e.processMasks(src,stamp(news,90,'thirds'),100)[3].result.data;
assert(!Buffer.from(thirds).equals(Buffer.from(folded[3].result.data)));
assert(Buffer.from(e.processMasks(src,stamp(news,0),100)[0].result.data).equals(Buffer.from(plain[0].result.data)));
// A crop matches the full plates; the proof composites the creased plates.
const view={left:100,top:70,width:50,height:40};
const crop=e.processMasks(src,stamp(news,90),100,view);
for(let i=0;i<4;i++)for(let y=0;y<view.height;y++){
  const full=folded[i].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
  assert(Buffer.from(crop[i].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(full)),'crop row '+y);
}
console.log('PASS the CMYK fold creases all four plates in the same place, follows the layout and matches crops');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.cmykFoldCross.attributes['aria-pressed'],'true');
  u.cmykFoldN.value='70';u.cmykFoldN.fire('change');
  assert.deepEqual([u.cmykFold.value,u.cmykFoldN.value],[70,'70']);
  u.cmykFoldThirds.fire('keydown',{key:'Enter'});
  assert.equal(u.cmykFoldThirds.attributes['aria-pressed'],'true');assert.equal(u.cmykFoldThirds.textContent,'✓ 三摺');
  // Styles keep the fold, like the paper.
  u.presetVintage.fire();assert.equal(u.cmykFoldN.value,'70');assert.equal(u.cmykFoldThirds.attributes['aria-pressed'],'true');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.cmykFoldN.value,'70');
  u.lookUndo.fire();assert.equal(u.cmykFoldCross.attributes['aria-pressed'],'true');
  u.lookUndo.fire();assert.equal(u.cmykFoldN.value,'0');
  u.lookRedo.fire();u.lookRedo.fire();u.lookRedo.fire();
  assert.equal(u.cmykFoldN.value,'70');assert.equal(u.cmykFoldThirds.attributes['aria-pressed'],'true');
  console.log('PASS the CMYK fold slider and layout buttons survive style changes and follow Undo and Redo');
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const inks=e.cmykPreset('Vintage').inks.map(q=>({...q,fold:70,foldLayout:'thirds'}));
  const masks=e.processMasks(srcSmall,inks,e.cmykPreset('Vintage').black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS Editable CMYK writes the creased plates');
})().catch(err=>{console.error(err);process.exitCode=1;});
