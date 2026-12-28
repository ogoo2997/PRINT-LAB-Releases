'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const base={screen:'print',contrast:0,printRough:0};
const mask=(src,p)=>e.renderMask(src,{...base,...p}).data;
const q=e.settings({screen:'print',printLevels:9,printSpread:-1,printRough:200,printSeed:0});
assert.deepEqual([q.screen,q.printLevels,q.printSpread,q.printRough,q.printSeed],['print',5,0,100,1]);
const ramp={width:256,height:4,luma:Uint8Array.from({length:1024},(_,i)=>i%256)};
for(const printLevels of [2,3,4,5]){
  const m=mask(ramp,{printLevels}),allowed=new Set([...Array(printLevels)].map((_,k)=>Math.round(255*k/(printLevels-1))));
  assert(m.every(a=>allowed.has(a)));
  for(let x=1;x<256;x++)assert(m[x]<=m[x-1]);
  assert.equal(m[0],255);assert.equal(m[255],0);
  assert.equal(new Set(m).size,printLevels);
}
assert(mask(flat(30,30,0),{printRough:100}).every(a=>a===255));
assert(mask(flat(30,30,255),{printRough:100,printSpread:4}).every(a=>a===0));
console.log('PASS flat levels, monotonic posterize, and exact paper and full ink');

// Rough only moves pixels near a level boundary, never deep inside a level.
const mid=flat(200,120,Math.round(255*.5));
const rough=mask(mid,{printRough:100,printSeed:3});
const share=rough.filter(a=>a).length/rough.length;
assert(share>.2&&share<.8,String(share));
assert.notDeepEqual(rough,mask(mid,{printRough:100,printSeed:4}));
assert.deepEqual(rough,mask(mid,{printRough:100,printSeed:3}));
const deep=flat(200,120,Math.round(255*.03));
assert(mask(deep,{printRough:100}).every(a=>a===255));
console.log('PASS seeded rough edges stay near boundaries and repeat for the same seed');

// Spread grows a single inked pixel into a disc of the chosen radius.
const dot={width:21,height:21,luma:new Uint8Array(441).fill(255)};dot.luma[10*21+10]=0;
for(const printSpread of [0,1,2,4]){
  const m=mask(dot,{printSpread});
  for(let y=0;y<21;y++)for(let x=0;x<21;x++){
    const d=(x-10)**2+(y-10)**2;
    assert.equal(m[y*21+x],d<=printSpread*printSpread+printSpread?255:0,printSpread+' '+x+' '+y);
  }
}
// Compare the ring-buffer dilation with a brute-force disc maximum.
const noisy={width:61,height:47,luma:Uint8Array.from({length:61*47},(_,i)=>(i*97+(i>>3)*31)%256)};
for(const printSpread of [1,3,4]){
  const plain=mask(noisy,{printLevels:4,printRough:50,printSeed:2}),grown=mask(noisy,{printLevels:4,printRough:50,printSeed:2,printSpread});
  for(let y=0;y<47;y++)for(let x=0;x<61;x++){
    let m=0;
    for(let oy=-printSpread;oy<=printSpread;oy++)for(let ox=-printSpread;ox<=printSpread;ox++){
      const sx=x+ox,sy=y+oy;
      if(ox*ox+oy*oy<=printSpread*printSpread+printSpread&&sx>=0&&sy>=0&&sx<61&&sy<47)m=Math.max(m,plain[sy*61+sx]);
    }
    assert.equal(grown[y*61+x],m);
  }
}
console.log('PASS spread dilates ink by a disc of the chosen radius, matching a brute-force maximum');

const layer={mode:'layer',width:211,height:93};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*7)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%19===0?0:(i*31)%256);
const view={left:57,top:21,width:101,height:47};
for(const options of [{...base,printLevels:3,printRough:60,printSeed:8},{...base,printLevels:4,printSpread:3,printRough:40},{...base,printSpread:2,mottle:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
  if(!options.printSpread)assert(e.renderMask(layer,options).data.every((a,i)=>a<=layer.alpha[i]));
}
console.log('PASS padded crops match full renders, with transparency and ink texture');
