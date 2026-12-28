'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
assert.deepEqual([e.stretch(25),e.stretch(-30),e.stretch(4.6),e.stretch('x'),e.stretch(-0.2)],[20,-20,5,0,0]);
assert.deepEqual(e.pairDefaults().map(p=>p.stretch),[0,0]);
assert.deepEqual(e.cmykDefaults().map(p=>p.stretch),[0,0,0,0]);
for(const name of ['Classic','Vintage','Graphic','Newsprint','Vivid'])assert(e.cmykPreset(name).inks.every(p=>p.stretch===0));
console.log('PASS stretch clamps to whole tenths of a percent from -2% to 2% and every preset starts at zero');

// Each column of a stretched plate repeats the plain plate column at
// centre + (x - centre) / (1 + stretch/1000), so the centre stays put while
// the edges move by up to 2% of their distance from it.
const w=401,h=31,n=w*h;
const page={width:w,height:h,mode:'layer',luma:Uint8Array.from({length:n},(_,i)=>(i%w*7+(i/w|0)*11)%256),alpha:new Uint8Array(n).fill(255)};
const plate={...e.pairDefaults()[0],spacing:6};
const plain=e.renderPairPlates(page,[plate,plate],false)[0].result.data;
for(const stretch of [20,-20,7]){
  const m=e.renderPairPlates(page,[{...plate,stretch},plate],false)[0].result.data,f=1+stretch/1000;
  let moved=0;
  for(let x=0;x<w;x++){
    const c=Math.round(200.5+(x+.5-200.5)/f-.5);
    if(c!==x)moved++;
    for(let y=0;y<h;y++)assert.equal(m[y*w+x],c>=0&&c<w?plain[y*w+c]:0,`${stretch} ${x} ${y}`);
  }
  assert(moved>0);
  for(let y=0;y<h;y++)assert.equal(m[y*w+200],plain[y*w+200]);
}
const edge=x=>Math.round(200.5+(x+.5-200.5)/1.02-.5);
assert.deepEqual([edge(0),edge(400),edge(200)],[4,396,200]);
console.log('PASS stretching scales plate columns about the centre by up to 2%, leaving the centre in place');

// Crops, offsets and pixel plates agree with the full registered mask.
const layer={mode:'layer',width:173,height:61};
layer.luma=Uint8Array.from({length:173*61},(_,i)=>((i%173)*3+(i/173|0)*4)%256);
layer.alpha=layer.luma.map((v,i)=>i%173<5?0:255);
const plates=[{...e.pairDefaults()[0],stretch:-13,offsetX:3},{...e.pairDefaults()[1],stretch:17,offsetY:-2}];
const full=e.renderPair(layer,plates);
for(const view of [{left:0,top:0,width:30,height:20},{left:70,top:20,width:41,height:25},{left:140,top:40,width:33,height:21}]){
  const crop=e.renderPair(layer,plates,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*173+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
const masks=e.renderPairPlates(layer,plates,false),pixels=e.renderPairPlates(layer,plates,true);
for(let p=0;p<2;p++){
  const m=masks[p].result.data,q=pixels[p].result;
  for(let y=0;y<61;y++)for(let x=0;x<173;x++){
    const inside=x>=q.left&&x<q.left+q.width&&y>=q.top&&y<q.top+q.height;
    assert.equal(inside?q.data[((y-q.top)*q.width+x-q.left)*4+3]:0,m[y*173+x]);
  }
}
const unshifted=e.renderPairPlates(layer,e.pairDefaults(),false);
assert.notDeepEqual(masks[1].result.data,unshifted[1].result.data);
console.log('PASS stretched crops, offsets and transparent plates match the full registered masks');

layer.color={left:0,top:0,width:173,height:61,data:Uint8Array.from({length:173*61*3},(_,i)=>(i*29)%256)};
const inks=e.cmykPreset('Newsprint').inks.map((p,i)=>({...p,stretch:[-20,9,0,15][i]}));
const sheet=e.renderCmyk(layer,inks,100);
for(const view of [{left:0,top:0,width:30,height:20},{left:150,top:41,width:23,height:20}]){
  const crop=e.renderCmyk(layer,inks,100,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*173+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),sheet.data.subarray(i,i+3*view.width));
  }
}
assert.notDeepEqual(sheet.data,e.renderCmyk(layer,e.cmykPreset('Newsprint').inks,100).data);
console.log('PASS stretched CMYK plates with preset offsets match their crops at the edges');
