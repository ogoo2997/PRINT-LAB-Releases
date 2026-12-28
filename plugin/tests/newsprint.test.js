'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const news=e.cmykPreset('Newsprint');
assert.equal(news.black,100);
assert.deepEqual(news.inks.map(p=>p.angle),[15,75,0,45]);
assert.deepEqual(news.inks.map(p=>p.ink),['#1A8BC0','#D23A7E','#EED437','#34302D']);
assert.deepEqual(news.inks.map(p=>p.density),[82,84,80,88]);
assert.deepEqual(news.inks.map(p=>[p.offsetX,p.offsetY]),[[1,0],[-1,1],[0,0],[0,0]]);
for(const p of news.inks){
  assert.deepEqual([p.spacing,p.contrast,p.gamma,p.dotShape,p.screen],[7,0,78,'round','dot']);
  assert.deepEqual(p,e.settings(p));
}
news.inks[1].offsetX=9;news.inks[2].ink='#000000';
assert.deepEqual(e.cmykPreset('Newsprint'),{inks:e.cmykPreset('Newsprint').inks,black:100});
assert.equal(e.cmykPreset('Newsprint').inks[1].offsetX,-1);
console.log('PASS Newsprint is a fresh preset with coarse dots, weak dull inks and one pixel of C and M misregistration');

// Dot gain: the same midtone prints more ink than Classic, yet weak density
// keeps the solid lighter. Contrast stays 0 so white never prints.
const classic=e.cmykDefaults()[3],plate=e.cmykPreset('Newsprint').inks[3];
assert(e.tone(.5,plate)>e.tone(.5,classic)*.88+.04);
assert(e.tone(.5,plate)/(plate.density/100)>e.tone(.5,classic));
assert(e.tone(0,plate)<=.88+1e-12&&e.tone(0,plate)<e.tone(0,classic));
assert.equal(e.tone(1,plate),0);
console.log('PASS Newsprint midtones gain dots while solids stay weak and paper stays clean');

const width=97,height=71,n=width*height;
const src={width,height,mode:'layer',luma:new Uint8Array(n),alpha:Uint8Array.from({length:n},(_,i)=>i%11?255:i%256),
  color:{left:0,top:0,width,height,data:Uint8Array.from({length:3*n},(_,i)=>i*53%251)}};
const white={width,height,mode:'layer',luma:new Uint8Array(n).fill(255),alpha:new Uint8Array(n).fill(255)};
const {inks,black}=e.cmykPreset('Newsprint');
const full=e.renderCmyk(src,inks,black);
for(const name of ['Classic','Vintage','Graphic']){
  const other=e.cmykPreset(name);
  assert.notDeepEqual(full.data,e.renderCmyk(src,other.inks,other.black).data,name);
}
for(const {result} of e.processMasks(white,inks,black))assert(result.data.every(v=>v===0));
for(const [left,top] of [[0,0],[31,25],[74,52]]){
  const rect={left,top,width:23,height:19},crop=e.renderCmyk(src,inks,black,rect).data;
  for(let y=0;y<19;y++){
    const start=((top+y)*width+left)*3;
    assert.deepEqual(crop.subarray(y*69,(y+1)*69),full.data.subarray(start,start+69));
  }
}
// The C plate is the unshifted plate moved one pixel to the right.
const still=inks.map(p=>({...p,offsetX:0,offsetY:0}));
const moved=e.processMasks(src,inks,black)[0].result,base=e.processMasks(src,still,black)[0].result;
for(let y=0;y<height;y++)for(let x=1;x<width;x++){
  const i=y*width+x;
  if(src.alpha[i]===255&&src.alpha[i-1]===255)assert.equal(moved.data[i],base.data[i-1]);
}
console.log('PASS Newsprint is distinct, leaves white unprinted, matches crops and shifts C by one pixel');

// v0.5.11 fix: a cell whose averaged light is white up to rounding error has
// no dot. Earlier, the edge ramp printed up to half a pixel at its centre.
for(const [w,h] of [[97,71],[64,64],[200,150]]){
  const page={width:w,height:h,mode:'layer',luma:new Uint8Array(w*h).fill(255),alpha:new Uint8Array(w*h).fill(255)};
  for(const spacing of [5,6,7,7.5,8,9,11,17])for(const angle of [0,15,45,75])for(const gamma of [78,100]){
    const p=e.settings({spacing,angle,gamma,contrast:0});
    assert(e.renderMask(page,p).data.every(v=>v===0),`${w}x${h} ${spacing}px ${angle}° γ${gamma}`);
  }
}
console.log('PASS round dots leave a white page unprinted at every tested pitch and angle');
