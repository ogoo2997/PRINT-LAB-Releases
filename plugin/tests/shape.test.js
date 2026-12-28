'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).dotShape,'round');
assert.equal(e.settings({dotShape:'square'}).dotShape,'square');
assert.equal(e.settings({dotShape:'oval'}).dotShape,'round');
for(const s of ['square','diamond']){
  assert.deepEqual(mask(flat(40,40,255),{dotShape:s}),new Uint8Array(1600));
  assert(mask(flat(40,40,0),{dotShape:s}).every(a=>a===255));
  assert(mask(flat(40,40,90),{dotShape:s,density:0}).every(a=>a===0));
}
console.log('PASS shapes validate, and keep exact paper, full ink and zero density');

// Rotated screens average out pixel alignment, so coverage must track tone.
for(const dotShape of ['square','diamond'])for(const spacing of [2.5,4,7,16])for(const angle of [15,30,62]){
  const w=Math.round(spacing*26);
  for(const l of [24,80,128,176,232]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(w,w,l),{dotShape,spacing,angle}))-target)<.02,dotShape+' '+spacing+' '+angle+' '+l);
  }
}
console.log('PASS square and diamond coverage follows tone within 2% across rotated pitches');

// At 45 degrees a diamond screen equals an axis-aligned square at 0 degrees.
const w=96,src=flat(w,w,150);
const center=(m,x,y)=>m[y*w+x];
const sq=mask(src,{dotShape:'square',spacing:24,angle:0});
assert.equal(center(sq,12,12),255);assert.equal(center(sq,0,0),0);
// Square edges are straight: the row through the centre is a solid run.
const row=sq.subarray(12*w,13*w),run=[...row.slice(0,24)].filter(a=>a===255).length;
const col=[...Array(24)].map((_,y)=>sq[y*w+12]).filter(a=>a===255).length;
assert.equal(run,col);
const dia=mask(src,{dotShape:'diamond',spacing:24,angle:0});
assert.equal(center(dia,12,12),255);
assert(center(dia,12+Math.floor(run/2)-1,12+Math.floor(run/2)-1)<center(sq,12+Math.floor(run/2)-1,12+Math.floor(run/2)-1));
// Diamonds join at 50% and leave square holes in the shadows.
const shadow=mask(flat(w,w,40),{dotShape:'diamond',spacing:24,angle:0});
assert.equal(center(shadow,0,12),255);assert.equal(center(shadow,0,0),0);
assert.notDeepEqual(mask(src,{spacing:24,angle:0}),sq);
console.log('PASS square and diamond geometry, straight edges, joined diamonds and round dots differ');

const layer={mode:'layer',width:301,height:47};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*31)%256);
layer.alpha=layer.luma.map((v,i)=>i<400||i%9===0?0:(i*57)%256);
const view={left:121,top:5,width:97,height:31};
for(const options of [{dotShape:'square',spacing:6.5,angle:20},{dotShape:'diamond',spacing:3,angle:45,bleed:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
  const m=e.renderMask(layer,options).data;
  if(!options.bleed)assert(m.every((a,i)=>a<=layer.alpha[i]));
}
const cmyk=e.cmykDefaults();
assert(cmyk.every(p=>p.dotShape==='round'));
console.log('PASS shaped crops match full renders, respect alpha, and CMYK keeps round dots');
