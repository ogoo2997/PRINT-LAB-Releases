'use strict';
const assert = require('node:assert/strict');
const {render, renderMask, settings} = require('../engine/halftone');
const uniform = value => ({width:200, height:200, luma:new Uint8Array(40000).fill(value)});
const gray = uniform(128);
const mask = renderMask(gray);
assert(mask.data instanceof Uint8Array);
assert.equal(mask.width, gray.width);
assert.equal(mask.height, gray.height);
assert.equal(mask.data.length, gray.luma.length);
assert(mask.data.includes(0) && mask.data.includes(255) && mask.data.some(v => v > 0 && v < 255));
console.log('PASS native 8-bit mask contains dots, holes and antialiased edges');
assert(renderMask(uniform(0)).data.every(v => v === 255));
assert(renderMask(uniform(255)).data.every(v => v === 0));
assert(renderMask(uniform(0), {density:0}).data.every(v => v === 0));
assert(renderMask(uniform(255), {contrast:-50}).data.includes(255));
console.log('PASS mask polarity, zero density and negative contrast');
assert.deepEqual(mask, renderMask(gray, {ink:'#333333', paper:'#333333'}));
assert.deepEqual(mask, renderMask(gray, {ink:'#ffffff', paper:'#000000'}));
for (const p of [{angle:15},{spacing:40},{density:55},{gamma:50}]) {
  assert.notDeepEqual(renderMask(gray,p).data,mask.data);
}
console.log('PASS mask depends on dot settings but never on the two colors');
const source = {width:197,height:113,luma:Uint8Array.from({length:197*113},(_,i)=>(i*31+i%17)%256)};
const rgb = hex => [1,3,5].map(k=>parseInt(hex.slice(k,k+2),16));
for (const params of [{},{spacing:3,angle:0,contrast:-50,density:150,gamma:40},
  {spacing:12,angle:15,ink:'#254E89',paper:'#F4E9D1'},
  {spacing:5,angle:75,ink:'#faf8d3',paper:'#222233'},
  {spacing:40,angle:180,gamma:200,contrast:80}]) {
  const p = settings(params), ink = rgb(p.ink), paper = rgb(p.paper);
  const m = renderMask(source,p).data;
  const oracle = render(source,{...p,ink:'#FFFFFF',paper:'#000000'}).data;
  const quick = render(source,p).data;
  for(let i=0;i<m.length;i++){
    assert.equal(m[i],oracle[3*i]);
    for(let ch=0;ch<3;ch++){
      const predicted=Math.round(paper[ch]+(ink[ch]-paper[ch])*(m[i]/255));
      assert(Math.abs(predicted-quick[3*i+ch])<=1);
    }
  }
}
console.log('PASS mask matches full-resolution RGB coverage and recomposes within 1 level');
