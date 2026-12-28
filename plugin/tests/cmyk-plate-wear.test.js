'use strict';
// v0.6.94: Hickeys, Scratches, Scumming and Hollow Solids in CMYK, on each
// plate's own dots, with one shared setting and ink seed.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=220,H=160,n=W*H;
const data=Uint8Array.from({length:3*n},(_,i)=>(i*37+(i>>7)*13)%256);
for(let y=40;y<110;y++)for(let x=50;x<150;x++){const i=3*(y*W+x);data[i]=20;data[i+1]=30;data[i+2]=200;}
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const alpha=new Uint8Array(n);for(let y=6;y<154;y++)for(let x=6;x<214;x++)alpha[y*W+x]=255;
const src={mode:'layer',width:W,height:H,luma,alpha,color:{left:0,top:0,width:W,height:H,data}};
const stamp=(inks,o)=>inks.map(q=>({...q,...o}));
for(const style of ['Classic','Newsprint']){
  const {inks,black}=e.cmykPreset(style),plain=e.processMasks(src,inks,black);
  for(const [key,value] of [['hickey',90],['scratch',80],['scum',70],['hollow',90]]){
    const worn=e.processMasks(src,stamp(inks,{[key]:value,inkSeed:4}),black);
    const changed=worn.map(({result},i)=>{let s=0;for(let k=0;k<n;k++)s+=result.data[k]!==plain[i].result.data[k];return s;});
    assert(changed.some(c=>c>0),style+' '+key+' changes nothing');
    // Each plate on its own dots: plates do not all change in the same pixels.
    const sets=worn.map(({result},i)=>{const a=[];for(let k=0;k<n;k++)if(result.data[k]!==plain[i].result.data[k])a.push(k);return a.join();});
    assert(new Set(sets.filter(Boolean)).size>1||sets.filter(Boolean).length<2,style+' '+key+' identical on every plate');
    // Crops, misregistration included, match the whole plates.
    for(const view of [{left:70,top:50,width:80,height:60},{left:0,top:0,width:40,height:160}]){
      const crop=e.processMasks(src,stamp(inks,{[key]:value,inkSeed:4}),black,view);
      for(let i=0;i<4;i++)for(let y=0;y<view.height;y++){
        const row=worn[i].result.data.subarray((view.top+y)*W+view.left,(view.top+y)*W+view.left+view.width);
        assert(Buffer.from(crop[i].result.data.subarray(y*view.width,(y+1)*view.width)).equals(Buffer.from(row)),style+' '+key+' crop plate '+i+' row '+y);
      }
    }
  }
  const zero=e.processMasks(src,stamp(inks,{hickey:0,scratch:0,scum:0,hollow:0,inkSeed:9}),black);
  for(let i=0;i<4;i++)assert(Buffer.from(zero[i].result.data).equals(Buffer.from(plain[i].result.data)),style+' zero plate '+i);
}
console.log('PASS CMYK Hickeys, Scratches, Scumming and Hollow Solids follow each plate, leave zero untouched and match crops');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  for(const id of ['hickeyRow','scratchRow','scumRow','hollowRow'])assert.notEqual(u[id].style.display,'none',id);
  for(const id of ['dropoutRow','mottleRow','texturePresets','singleSheet'])assert.equal(u[id].style.display,'none',id);
  assert.equal(u.inkSeedRow.style.display,'none');
  u.hickeyN.value='50';u.hickeyN.fire('change');
  u.scratch.value=30;u.scratch.fire('input');
  u.scumN.value='20';u.scumN.fire('change');
  u.hollowN.value='40';u.hollowN.fire('change');
  assert.equal(u.inkSeedRow.style.display,'flex');
  u.inkSeedN.value='7';u.inkSeedN.fire('change');
  u.process3.fire();
  assert.deepEqual([u.hickeyN.value,u.scratchN.value,u.scumN.value,u.hollowN.value,u.inkSeedN.value],['50','30','20','40','7']);
  u.process0.fire();u.presetGraphic.fire();
  assert.deepEqual([u.hickeyN.value,u.scratchN.value,u.scumN.value,u.hollowN.value,u.inkSeedN.value],['50','30','20','40','7']);
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the CMYK Ink Texture panel shows Hickeys, Scratches, Scumming, Hollow Solids and the ink seed, shared by every plate and kept by styles');
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const {inks,black}=e.cmykPreset('Graphic');
  const masks=e.processMasks(srcSmall,inks.map(q=>({...q,hickey:50,scratch:30,scum:20,hollow:40,inkSeed:7})),black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS Editable CMYK writes the worn plates');
})().catch(err=>{console.error(err);process.exitCode=1;});
