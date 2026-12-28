'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const base={screen:'xerox',contrast:0};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
const count=m=>m.reduce((s,a)=>s+(a>0),0);
const q=e.settings({screen:'xerox',copyGen:9,copyDark:-4,copySpeck:'x',copySeed:2.6});
assert.deepEqual([q.screen,q.copyGen,q.copyDark,q.copySpeck,q.copySeed],['xerox',4,0,20,3]);
assert.deepEqual([e.DEFAULTS.copyGen,e.DEFAULTS.copyDark,e.DEFAULTS.copySpeck,e.DEFAULTS.copySeed],[2,50,20,1]);
for(const copyGen of [1,2,3,4]){
  assert(mask(flat(40,30,0),{copyGen,copyDark:0}).every(a=>a===255));
  assert(mask(flat(40,30,255),{copyGen,copyDark:100,copySpeck:0}).every(a=>a===0));
}
console.log('PASS settings clamp, solid black stays inked and white stays clean without specks');

// Specks land only on paper, scale with the control and repeat per seed.
const page=flat(400,300,255),n=400*300;
const few=count(mask(page,{copySpeck:20})),many=count(mask(page,{copySpeck:100}));
assert(few>0&&many>few*3&&many<n*.01,few+' '+many);
assert.deepEqual(mask(page,{copySpeck:60,copySeed:4}),mask(page,{copySpeck:60,copySeed:4}));
assert.notDeepEqual(mask(page,{copySpeck:60,copySeed:4}),mask(page,{copySpeck:60,copySeed:5}));
console.log('PASS toner specks scale with the control, stay rare and repeat for the same seed');

// Darkness grows coverage monotonically. Later generations remove isolated
// toner pixels: a copy of a copy loses fine grain.
const ramp={width:256,height:60,luma:Uint8Array.from({length:256*60},(_,i)=>i%256)};
let last=-1;
for(const copyDark of [0,25,50,75,100]){
  const c=count(mask(ramp,{copyDark,copySpeck:0}));
  assert(c>last,copyDark+' '+c);last=c;
}
const mid=flat(160,120,128);
const lonely=m=>{let s=0;for(let y=1;y<119;y++)for(let x=1;x<159;x++){const k=y*160+x;
  if(m[k]&&!m[k-1]&&!m[k+1]&&!m[k-160]&&!m[k+160])s++;}return s;};
const g1=lonely(mask(mid,{copyGen:1,copySpeck:0})),g3=lonely(mask(mid,{copyGen:3,copySpeck:0}));
assert(g1>50&&g3<g1/4,g1+' '+g3);
console.log('PASS darkness adds toner monotonically and later generations clump the grain');

// A one-pixel line survives the first copy and is gone or broken by the
// fourth on a light setting, while a dark setting thickens it.
const line=flat(60,40,255);for(let y=0;y<40;y++)line.luma[y*60+30]=0;
const col=(m,x)=>{let s=0;for(let y=2;y<38;y++)s+=m[y*60+x]>0;return s;};
assert.equal(col(mask(line,{copyGen:1,copySpeck:0}),30),36);
assert(col(mask(line,{copyGen:4,copyDark:20,copySpeck:0}),30)<18);
const thick=mask(line,{copyGen:2,copyDark:100,copySpeck:0});
assert.equal(col(thick,30),36);assert(col(thick,29)+col(thick,31)>36);
console.log('PASS thin strokes break on light copies and spread on dark ones');

const layer={mode:'layer',width:211,height:93};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%211)*3+(i/211|0)*5)%256^((i%211)%17<2?255:0));
layer.alpha=layer.luma.map((v,i)=>i<300||i%19===0?0:255-(i*31)%96);
for(const view of [{left:57,top:21,width:101,height:47},{left:0,top:0,width:30,height:20},{left:180,top:70,width:31,height:23}]){
  for(const options of [{...base},{...base,copyGen:4,copyDark:70,copySpeck:80,copySeed:9},{...base,copyGen:3,mottle:30}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
    if(!options.mottle)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
  }
}
console.log('PASS padded crops match full renders at edges and centre, with transparency and ink texture');
