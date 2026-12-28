'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=240,H=180,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const stamp=(inks,o)=>inks.map(q=>({...q,inkSeed:3,...o}));
// Mottle and dropout fade every plate by the same sheet factor, including
// Newsprint's misregistered C and M plates.
const news=e.cmykPreset('Newsprint').inks;
const plain=e.processMasks(src,news,100),worn=e.processMasks(src,stamp(news,{mottle:70,dropout:40}),100);
const wear=e.sheetWear(0,0,W,H,e.settings({mottle:70,dropout:40,inkSeed:3}));
for(const [i,{result}] of worn.entries()){
  const a=plain[i].result.data,b=result.data;let faded=0;
  for(let k=0;k<n;k++){
    assert.equal(b[k],Math.round(a[k]*wear[k]),'plate '+i+' at '+k);
    if(b[k]<a[k])faded++;
  }
  assert(faded>n/20,'plate '+i+' faded '+faded);
}
assert.equal(e.sheetWear(0,0,W,H,e.settings({})),null);
// Zero leaves the separation unchanged; a crop matches the full plates.
assert(Buffer.from(e.processMasks(src,stamp(news,{mottle:0,dropout:0}),100)[1].result.data).equals(Buffer.from(plain[1].result.data)));
const view={left:90,top:60,width:70,height:50};
const crop=e.processMasks(src,stamp(news,{mottle:70,dropout:40}),100,view);
for(let i=0;i<4;i++)for(let y=0;y<view.height;y++){
  const full=worn[i].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
  assert(Buffer.from(crop[i].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(full)),'crop row '+y);
}
// Fold and wear together: wear first, then the crease, as in renderTransfer.
const both=e.processMasks(src,stamp(news,{mottle:50,fold:80}),100)[3].result.data,folded=e.processMasks(src,stamp(news,{fold:80}),100)[3].result.data;
let differs=0;for(let k=0;k<n;k++){assert(both[k]<=folded[k]+1);if(both[k]!==folded[k])differs++;}
assert(differs>0);
// A sheet wider than one band of rows (v0.6.35) gets the same marks as the
// whole-sheet arithmetic, band seams included.
{
  const W2=2100,H2=300,n2=W2*H2,big={mode:'layer',width:W2,height:H2,luma:Uint8Array.from({length:n2},(_,i)=>(i%W2+(i/W2|0))%256),alpha:new Uint8Array(n2).fill(255)};
  const sheet={mottle:50,dropout:25,fold:70,torn:40,inkSeed:6};
  const plainBig=e.processMasks(big,e.cmykDefaults(),100),wornBig=e.processMasks(big,e.cmykDefaults().map(q=>({...q,...sheet})),100);
  const wearBig=e.sheetWear(0,0,W2,H2,e.settings(sheet));
  const tornBig=e.paperTear(big,sheet);
  for(let i=0;i<4;i++){
    const a=plainBig[i].result.data,b=wornBig[i].result.data;
    for(let k=0;k<n2;k++){
      if(!a[k]){assert.equal(b[k],0);continue;}
      assert(b[k]<=Math.round(a[k]*wearBig[k])+1,'plate '+i+' at '+k);
      if(!tornBig[k])assert.equal(b[k],0,'torn plate '+i+' at '+k);
    }
  }
}
console.log('PASS CMYK mottle and dropout fade all four plates by the same sheet factor, leave zero untouched and match crops, across row bands');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykMottleN.value='45';u.cmykMottleN.fire('change');
  u.cmykDropout.value=20;u.cmykDropout.fire('input');
  assert.deepEqual([u.cmykMottle.value,u.cmykMottleN.value,u.cmykDropout.value,u.cmykDropoutN.value],[45,'45',20,'20']);
  // Styles keep the wear, like the fold and the paper.
  u.presetVintage.fire();assert.equal(u.cmykMottleN.value,'45');assert.equal(u.cmykDropoutN.value,'20');
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.cmykMottleN.value,'45');
  u.lookUndo.fire();assert.equal(u.cmykDropoutN.value,'0');
  u.lookUndo.fire();assert.equal(u.cmykMottleN.value,'0');
  u.lookRedo.fire();u.lookRedo.fire();u.lookRedo.fire();
  assert.deepEqual([u.cmykMottleN.value,u.cmykDropoutN.value],['45','20']);
  console.log('PASS the CMYK mottle and dropout sliders survive style changes and follow Undo and Redo');
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const inks=e.cmykPreset('Vintage').inks.map(q=>({...q,mottle:45,dropout:20}));
  const masks=e.processMasks(srcSmall,inks,e.cmykPreset('Vintage').black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS Editable CMYK writes the worn plates');
})().catch(err=>{console.error(err);process.exitCode=1;});
