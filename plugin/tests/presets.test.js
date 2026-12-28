'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const names=['Classic','Vintage','Graphic'];
const presets=names.map(name=>e.cmykPreset(name));
assert.deepEqual(e.cmykPreset(),{inks:e.cmykDefaults(),black:100});
assert.throws(()=>e.cmykPreset('Custom'),/預設/);
for(const [i,name] of names.entries()){
  const {inks,black}=e.cmykPreset(name);
  assert.equal(black,[100,82,100][i]);
  assert.deepEqual(inks.map(p=>p.angle),[15,75,0,45]);
  assert.deepEqual(inks.map(p=>p.spacing),Array(4).fill([5,6.4,8.5][i]));
  for(const ink of inks)assert.deepEqual(ink,e.settings(ink));
  inks[0].ink='#987654';inks[3].spacing=21;
  assert.deepEqual(e.cmykPreset(name),presets[i]);
}
console.log('PASS three reproducible CMYK styles use fresh independent plate settings and preserve standard angles');

const width=91,height=73,n=width*height;
const src={width,height,mode:'layer',luma:new Uint8Array(n),alpha:Uint8Array.from({length:n},(_,i)=>i%9?i%256:0),
  color:{left:0,top:0,width,height,data:Uint8Array.from({length:3*n},(_,i)=>i*67%253)}};
const white={width,height,mode:'layer',luma:new Uint8Array(n).fill(255),alpha:new Uint8Array(n).fill(255)};
const proofs=presets.map(p=>e.renderCmyk(src,p.inks,p.black));
assert.deepEqual(proofs[0],e.renderCmyk(src,e.cmykDefaults()));
assert.deepEqual(e.processMasks(src,presets[0].inks,presets[0].black),e.processMasks(src,e.cmykDefaults()));
for(let i=0;i<3;i++)assert.notDeepEqual(proofs[i].data,proofs[(i+1)%3].data);
console.log('PASS Classic matches prior RGB and four masks byte for byte while all three proofs are distinct');
for(const [i,{inks,black}] of presets.entries()){
  for(const {result} of e.processMasks(white,inks,black))assert(result.data.every(v=>v===0));
  for(const {result} of e.processMasks(src,inks,black))assert(result.data.every((v,j)=>v<=src.alpha[j]));
  for(const [left,top] of [[0,0],[28,24],[68,54]]){
    const rect={left,top,width:23,height:19};
    const crop=e.renderCmyk(src,inks,black,rect).data;
    for(let y=0;y<19;y++){
      const start=((top+y)*width+left)*3;
      assert.deepEqual(crop.subarray(y*69,(y+1)*69),proofs[i].data.subarray(start,start+69));
    }
  }
}
console.log('PASS all presets leave white unprinted, respect original transparency and match center and edge crops');
