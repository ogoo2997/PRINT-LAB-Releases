'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};}
// v0.6.55: 🎲 draws a new sheet seed too, so each draw moves the marks;
// CMYK and Gradient Map carry a sheet seed as well.
const W=120,H=90,n=W*H;
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i*7)%256),alpha:new Uint8Array(n).fill(255),
  color:{left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*n},(_,i)=>(i*11)%256)}};
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
// SD1: the engine moves gradient and CMYK sheet marks by the sheet seed;
// mottle and dropout keep the ink seed.
assert.equal(e.gradientSettings({sheetSeed:42}).sheetSeed,42);assert.equal(e.gradientDefaults().sheetSeed,0);
assert(!same(e.renderGradient(src,{fold:80,torn:40,sheetSeed:5}).data,e.renderGradient(src,{fold:80,torn:40}).data));
assert(same(e.renderGradient(src,{mottle:60,sheetSeed:5}).data,e.renderGradient(src,{mottle:60}).data));
const inks=o=>e.cmykPreset('Classic').inks.map(q=>({...q,...o}));
const plates=o=>e.processMasks(src,inks(o),100).map(m=>m.result.data);
assert(!same(plates({fold:80,stain:60,sheetSeed:9})[3],plates({fold:80,stain:60})[3]));
assert(same(plates({fold:80,sheetSeed:9})[3],plates({fold:80,inkSeed:9})[3]));
assert(same(plates({dropout:40,sheetSeed:9})[3],plates({dropout:40})[3]));
console.log('PASS the sheet seed moves Gradient Map and CMYK sheet marks and leaves mottle and dropout on the ink seed');
// SD2: in the panel 🎲 sets a sheet seed that saved looks keep, Two Color
// shares it, and Clear Texture returns it to 0.
(async()=>{
  const store=memory();
  const f=fixture({selection:true,localStorage:store,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);u.lookToggle.fire();
  const seeds=new Set();
  for(let i=0;i<6;i++){u.singleSheetDice.fire();u.lookSave.fire();const s=JSON.parse(store.m.get('printlab.look.v1')).sheetSeed;assert(s>=1&&s<=999);seeds.add(s);}
  assert(seeds.size>1,'draws pick different sheets');
  u.transferClear.fire();u.lookSave.fire();assert.equal(JSON.parse(store.m.get('printlab.look.v1')).sheetSeed,0);
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  u.singleSheetDice.fire();for(let i=0;i<10;i++)await wait(5);u.lookSave.fire();
  const pair=JSON.parse(store.m.get('printlab.look.pair.1'));assert(pair[0].sheetSeed>0);assert.equal(pair[0].sheetSeed,pair[1].sheetSeed);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  u.cmykSheetDice.fire();u.lookSave.fire();assert(JSON.parse(store.m.get('printlab.look.cmyk.1')).fold.sheetSeed>0);
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  u.mapSheetDice.fire();u.lookSave.fire();assert(JSON.parse(store.m.get('printlab.look.gradient.1')).sheetSeed>0);
  console.log('PASS 🎲 draws a new sheet seed on every mode, saved looks keep it, Two Color shares it and Clear Texture resets it');
})().catch(err=>{console.error(err);process.exitCode=1;});
