'use strict';
// v0.6.93: Bleed, Doubling and Slur in CMYK. Each plate spreads, doubles and
// smears its own dots, one setting shared by all four plates.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=200,H=150,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>6))%256);
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const alpha=new Uint8Array(n);for(let y=10;y<140;y++)for(let x=8;x<190;x++)alpha[y*W+x]=255;
const src={mode:'layer',width:W,height:H,luma,alpha,color:{left:0,top:0,width:W,height:H,data}};
const stamp=(inks,o)=>inks.map(q=>({...q,...o}));
const press={bleed:60,ghost:45,ghostShift:4,slur:50};
for(const style of ['Classic','Newsprint','Vintage']){
  const {inks,black}=e.cmykPreset(style);
  const plain=e.processMasks(src,inks,black),pressed=e.processMasks(src,stamp(inks,press),black);
  // Every plate changes, and differently: the textures follow each plate's dots.
  const changes=pressed.map(({result},i)=>{let s=0;for(let k=0;k<n;k++)s+=Math.abs(result.data[k]-plain[i].result.data[k]);return s;});
  for(const [i,c] of changes.entries())assert(c>n,style+' plate '+i+' changed '+c);
  // Zero leaves the separation exactly as before.
  const zero=e.processMasks(src,stamp(inks,{bleed:0,ghost:0,slur:0,ghostShift:5,pressDown:true}),black);
  for(let i=0;i<4;i++)assert(Buffer.from(zero[i].result.data).equals(Buffer.from(plain[i].result.data)),style+' zero plate '+i);
  // Crops, including misregistered plates, match the whole plates.
  for(const down of [false,true]){
    const full=down?e.processMasks(src,stamp(inks,{...press,pressDown:true}),black):pressed;
    for(const view of [{left:60,top:40,width:70,height:50},{left:0,top:0,width:33,height:150},{left:150,top:100,width:50,height:50}]){
      const crop=e.processMasks(src,stamp(inks,{...press,pressDown:down}),black,view);
      for(let i=0;i<4;i++)for(let y=0;y<view.height;y++){
        const row=full[i].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
        assert(Buffer.from(crop[i].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(row)),style+' crop '+JSON.stringify(view)+' plate '+i+' row '+y);
      }
    }
  }
  // A reduced overview keeps the real dots under a press texture, so it
  // shows the textures instead of falling back to tone.
  const ov={outWidth:50,outHeight:38};
  assert(!Buffer.from(e.renderCmyk(src,stamp(inks,press),black,ov).data).equals(Buffer.from(e.renderCmyk(src,inks,black,ov).data)),style+' overview');
}
console.log('PASS CMYK Bleed, Doubling and Slur change each plate on its own dots, leave zero untouched, match crops and show in reduced overviews');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  // The Ink Texture panel shows in CMYK, with only the press textures
  // (Hickeys, Scratches, Scumming and Hollow Solids since v0.6.94).
  assert.equal(u.transferRow.style.display,'flex');
  for(const id of ['dropoutRow','mottleRow','texturePresets','singleSheet','inkSeedRow'])assert.equal(u[id].style.display,'none',id);
  u.bleedN.value='40';u.bleedN.fire('change');
  u.ghost.value=30;u.ghost.fire('input');
  u.slurN.value='25';u.slurN.fire('change');
  assert.deepEqual([u.bleedN.value,u.ghostN.value,u.slurN.value],['40','30','25']);
  // One setting for all four plates: another plate shows the same values.
  u.process2.fire();assert.deepEqual([u.bleedN.value,u.ghostN.value,u.slurN.value],['40','30','25']);
  u.process0.fire();
  // Styles keep them, like the sheet.
  u.presetVintage.fire();assert.deepEqual([u.bleedN.value,u.ghostN.value,u.slurN.value],['40','30','25']);
  for(let i=0;i<20;i++)await wait(5);
  u.lookUndo.fire();assert.equal(u.slurN.value,'25');
  u.lookUndo.fire();assert.equal(u.slurN.value,'0');
  u.lookRedo.fire();assert.equal(u.slurN.value,'25');
  u.lookRedo.fire();
  console.log('PASS the Ink Texture panel shows Bleed, Doubling and Slur in CMYK, shared by every plate, kept by styles and followed by Undo');
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const inks=e.cmykPreset('Vintage').inks.map(q=>({...q,bleed:40,ghost:30,slur:25}));
  const masks=e.processMasks(srcSmall,inks,e.cmykPreset('Vintage').black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS Editable CMYK writes the pressed plates');
  // Back in a single screen, the full panel returns with its own values.
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  for(const id of ['dropoutRow','mottleRow','texturePresets'])assert.equal(u[id].style.display,'flex',id);
  assert.equal(u.singleSheet.style.display,'block');
  assert.equal(u.bleedN.value,'0');
  console.log('PASS a single screen gets the whole Ink Texture panel back with its own values');
})().catch(err=>{console.error(err);process.exitCode=1;});
