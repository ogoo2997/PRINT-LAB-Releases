'use strict';
// v0.6.136 Continuous Tone: ink as deep as the tone, with no marks.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const w=64,h=40,n=w*h,data=Uint8Array.from({length:3*n},(_,i)=>(i*2654435761>>>((i%3)*8))&255);
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:n},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2])),alpha:Uint8Array.from({length:n},(_,i)=>i%w<4?0:i%w<8?i%256:255),color:{left:0,top:0,width:w,height:h,data}};
const opaque={...src,alpha:new Uint8Array(n).fill(255)};
{
  const p={screen:'tone',contrast:12,gamma:120},whole=e.renderMask(src,p);
  for(let i=0;i<n;i++)assert.equal(whole.data[i],Math.round(255*(src.alpha[i]/255*e.tone(src.luma[i]/255,e.settings(p)))));
  const v={left:9,top:7,width:31,height:20},part=e.render(src,p,v).data,full=e.render(src,p).data;
  for(let y=0;y<v.height;y++)assert.deepEqual(part.slice(3*y*v.width,3*(y+1)*v.width),full.slice(3*((y+v.top)*w+v.left),3*((y+v.top)*w+v.left+v.width)));
  const ramp={...opaque,color:null,luma:Uint8Array.from({length:n},(_,i)=>i%w*4)},line=e.renderMask(ramp,{screen:'tone'}).data;
  for(let x=1;x<w;x++)assert(line[x]<=line[x-1]);
  console.log('PASS Continuous Tone is the tone curve times opacity, falls evenly along a ramp, and any window matches the whole');
}
{
  const inks=['#00FFFF','#FF00FF','#FFFF00','#000000'].map(ink=>({...e.cmykDefaults()[0],offsetX:0,offsetY:0,ink,screen:'tone',contrast:0,gamma:100,density:100}));
  const out=e.renderCmyk(opaque,inks,100).data;let worst=0;
  for(let i=0;i<out.length;i++)worst=Math.max(worst,Math.abs(out[i]-data[i]));
  assert(worst<=2,'worst '+worst);
  const set=e.processMasks(opaque,inks,100);
  assert.equal((set.plates||set).length,4);
  console.log('PASS four continuous plates in pure process inks multiply back to any colour within 2 of 255');
}
{
  const p=e.settings({screen:'tone'}),view={left:0,top:0,width:w,height:h,outWidth:w,outHeight:h};
  assert.equal(e.proofScale({...opaque},[p,p],{left:0,top:0,width:w,height:h,outWidth:16,outHeight:10}),3);
  assert.deepEqual(e.renderPreview(opaque,p,{...view,displayW:200,displayH:125}),e.render(opaque,p,view));
  console.log('PASS the fitted proof may be worked out small, and a magnified proof stays plain');
}
(async()=>{
  const W=20,H=16,rgb=Uint8Array.from({length:W*H*3},(_,i)=>(i*37)%256);
  const f=fixture({selection:true,pixels:{w:W,h:H,n:3,data:rgb}}),u=f.els;await load(f);
  u.screenMode.selectedIndex=16;u.screenMode.fire('change');await wait(60);
  assert.equal(u.gridControls.style.display,'none');assert.equal(u.shapeControls.style.display,'none');assert.equal(u.toneControls.style.display,'flex');assert.match(u.previewLabel.textContent,/連續調/);
  await u.apply.fire();assert.match(u.status.textContent,/^Applied/);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');u.plateScreen.selectedIndex=9;u.plateScreen.fire('change');await wait(60);
  assert.equal(u.gridControls.style.display,'none');assert.equal(u.toneControls.style.display,'flex');
  u.lookUndo.fire();assert.equal(u.plateScreen.selectedIndex,0);u.lookRedo.fire();assert.equal(u.plateScreen.selectedIndex,9);
  await u.apply.fire();assert.match(u.status.textContent,/^Applied/);
  console.log('PASS the panel offers Continuous Tone as a screen and as a plate, hides spacing and dots, and applies both');
})().catch(err=>{console.error(err);process.exit(1);});
