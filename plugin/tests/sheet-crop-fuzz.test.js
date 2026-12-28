'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
// Sheet crop fuzz (v0.6.80): every Old Sheet effect is placed in document
// coordinates, so a detail crop must match the same pixels of the whole
// sheet. Random combinations of all twelve sheet effects, fold layouts,
// shifts and seeds, on random document sizes with transparent specks, in
// single screens (with the torn proof frame), Two Color (v0.6.82), CMYK
// plates and Gradient Map fills. A fixed generator keeps the cases the same on every run.
let state=20261221;
const rnd=()=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state/4294967296;};
const pick=a=>a[Math.floor(rnd()*a.length)];
const keys=['fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','mottle','dropout'];
let cases=0;
const same=(crop,full,W,view,channels,label)=>{
  const {left,top,width,height}=view;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<channels;c++)
    if(crop[channels*(y*width+x)+c]!==full[channels*((y+top)*W+x+left)+c])assert.fail(`${label} differs at ${x},${y}`);
  cases++;
};
for(let t=0;t<200;t++){
  const W=20+Math.floor(rnd()*140),H=20+Math.floor(rnd()*140),L=W*H;
  const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:L},(_,i)=>(i*37+((i/W)|0)*11)%256),alpha:Uint8Array.from({length:L},()=>rnd()<.05?0:255)};
  src.color={left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*L},(_,i)=>(i*53)%256)};
  const o={};for(const k of keys)if(rnd()<.35)o[k]=Math.floor(rnd()*101);
  o.foldLayout=pick(['cross','vertical','horizontal','thirds','crumple']);o.foldShift=Math.floor(rnd()*51)-25;
  o.sheetSeed=Math.floor(rnd()*50);o.inkSeed=1+Math.floor(rnd()*9);
  const left=Math.floor(rnd()*W*.6),top=Math.floor(rnd()*H*.6);
  const view={left,top,width:1+Math.floor(rnd()*(W-left-1)),height:1+Math.floor(rnd()*(H-top-1))};
  const label=JSON.stringify({W,H,o,view});
  const q={...o,screen:pick(['dot','line','solid','grain']),spacing:5,paper:'#E8D5AE'};
  same(e.render(src,q,view).data,e.render(src,q).data,W,view,3,'single '+label);
  same(e.tearFrame(e.render(src,q,view),src,view,q).data,e.tearFrame(e.render(src,q),src,{},q).data,W,view,3,'proof '+label);
  const inks=e.cmykDefaults().map(p=>({...p,...o}));
  const full=e.processMasks(src,inks,100),crop=e.processMasks(src,inks,100,view);
  for(let p=0;p<4;p++)same(crop[p].result.data,full[p].result.data,W,view,1,'cmyk '+p+' '+label);
  // Two Color shares the sheet between its plates (v0.6.82 adds it here).
  const pair=e.pairPreset(pick(['Classic','Misprint'])).map(p=>({...p,...o}));
  same(e.renderPair(src,pair,view,'#E8D5AE').data,e.renderPair(src,pair,{},'#E8D5AE').data,W,view,3,'pair '+label);
  const g={...e.gradientDefaults(),...o,grain:Math.floor(rnd()*60)};
  const gf=e.gradientMasks(src,g),gc=e.gradientMasks(src,g,view);
  for(let p=0;p<3;p++)same(gc[p].result.data,gf[p].result.data,W,view,1,'gradient '+p+' '+label);
}
assert.equal(cases,200*10);
console.log(`PASS ${cases} random Old Sheet crops match the whole sheet in single screens, the torn proof, Two Color, CMYK plates and Gradient Map fills`);
