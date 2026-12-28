'use strict';
const assert=require('node:assert/strict');
const engine=require('../engine/halftone');
const p={screen:'grain',contrast:0,ink:'#000000',seed:37,grainSize:2.5};
function field(width,height,value){
  return {width,height,mode:'layer',luma:new Uint8Array(width*height).fill(value),
    alpha:new Uint8Array(width*height).fill(255)};
}
const mask=(src,options={})=>engine.renderMask(src,{...p,...options}).data;
const mid=field(512,384,128);
const a=mask(mid),b=mask(mid,{seed:38});
assert.equal(engine.settings({screen:'grain',seed:NaN,grainSize:Infinity}).grainSize,2.5);
assert.equal(engine.settings({seed:-1}).seed,1);
assert.equal(engine.settings({seed:1e5}).seed,999);
assert.equal(engine.settings({seed:2.7}).seed,3);
assert.equal(engine.settings({grainSize:0}).grainSize,1);
assert.equal(engine.settings({grainSize:30}).grainSize,12);
assert.equal(engine.settings({grainSize:2.54}).grainSize,2.5);
assert.deepEqual(mask(mid,{spacing:12,angle:90,ink:'#F47014'}),a);
let changed=0;
for(let i=0;i<a.length;i++)if((a[i]>127)!==(b[i]>127))changed++;
assert(Math.abs(changed/a.length-.5)<.02);
console.log('PASS bounded seed and size, repeatable positions independent of color and angle, new seed changes the field');

const chart=field(768,512,128);
let prev=Infinity;
for(const grainSize of [1,1.5,2.5,4,7,12]){
  let prior=null;
  for(const light of [0,10,51,128,204,245,255]){
    chart.luma.fill(light);
    const data=mask(chart,{grainSize});
    let sum=0,dx=0,dy=0;
    for(let i=0;i<data.length;i++){
      const v=data[i];
      if(prior)assert(v<=prior[i]);
      sum+=v;
      if(light===128&&i>=chart.width){
        dx+=Math.abs(v-data[i-1]);dy+=Math.abs(v-data[i-chart.width]);
      }
    }
    const mean=sum/data.length;
    if(light===0||light===255)assert.equal(mean,255-light);
    assert(Math.abs(mean-(255-light))<4,[grainSize,light,mean].join('/'));
    if(light===128){
      const rough=(dx+dy)/(2*data.length);
      assert(rough<prev && rough>20);
      assert(Math.abs(dx/dy-1)<.06);
      prev=rough;
    }
    prior=data;
  }
}
console.log('PASS 42 gray fields retain mean tone and monotonic ink, with progressively coarser grain and no dominant axis');

const src=field(4163,51,0);
for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){
  const i=y*src.width+x;
  src.luma[i]=(x*37+y*29)%256;
  src.alpha[i]=x>31&&x<4140&&y>7&&y<47&&x%13?(i*23)%256:0;
}
function cropCheck(full,view,params){
  const crop=engine.render(src,params,view);
  for(let y=0;y<view.height;y++){
    const i=((view.top+y)*src.width+view.left)*3,n=view.width*3;
    assert.deepEqual(crop.data.subarray(y*n,y*n+n),full.data.subarray(i,i+n));
  }
}
for(const grainSize of [1,2.7,12]){
  const opts={...p,grainSize},plate=engine.renderMask(src,opts),full=engine.render(src,opts);
  assert.equal(plate.screen,'grain');
  const crop={left:2015,top:11,width:2111,height:19};
  cropCheck(full,crop,opts);
  const pixel=engine.renderPixelInk(src,opts),restored=new Uint8Array(src.luma.length);
  for(let i=0;i<pixel.width*pixel.height;i++){
    restored[(pixel.top+Math.floor(i/pixel.width))*src.width+pixel.left+i%pixel.width]=pixel.data[i*4+3];
  }
  assert.deepEqual(restored,plate.data);
  for(let i=0;i<restored.length;i++){
    assert(restored[i]<=src.alpha[i]);
    assert.equal(full.data[i*3],255-restored[i]);
  }
  engine.renderPreview(src,opts,{outWidth:400,outHeight:23});
  cropCheck(full,crop,opts);
  assert.deepEqual(mask(src,opts),restored);
  assert.deepEqual(engine.renderPixelInk(src,opts),pixel);
  const hidden=src.luma.map((v,i)=>src.alpha[i]?v:255-v);
  assert.deepEqual(mask({...src,luma:hidden},opts),restored);
  assert.deepEqual(mask({...src,alpha:new Uint8Array(restored.length)},opts),new Uint8Array(restored.length));
}
console.log('PASS native crops across two strip boundaries, transparent RGBA, masks and RGB agree before and after caching');

const small=field(64,32,128);
for(let i=0;i<small.alpha.length;i++)small.alpha[i]=(i*71)%256;
const dots=mask(small);
const reduced=engine.renderPreview(small,p,{outWidth:16,outHeight:8}).data;
for(let y=0;y<8;y++)for(let x=0;x<16;x++){
  let sum=0;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)sum+=dots[(y*4+j)*64+x*4+i];
  assert.equal(reduced[(y*16+x)*3],255-Math.round(sum/16));
}
assert.deepEqual(mask(small),dots);
assert.notDeepEqual(mask(small,{seed:999}),dots);
assert.notDeepEqual(mask(small,{grainSize:3}),dots);
assert.notDeepEqual(mask(small,{density:75}),dots);
assert.notDeepEqual(mask(small,{gamma:70}),dots);
small.luma.fill(0);
assert.deepEqual(mask(small),small.alpha);
assert.deepEqual(mask(small,{density:0}),new Uint8Array(2048));
assert.throws(()=>engine.renderPixelInk(small,{...p,density:0}),/沒有可輸出/);
console.log('PASS fit averages printed pixels, cached ranks respect changed seed, size, source and tone, and alpha is applied once');

const edge=field(6000,4000,0);
edge.alpha.fill(0);
edge.alpha[23999999]=113;
const one=engine.renderPixelInk(edge,p);
assert.deepEqual([one.left,one.top,one.width,one.height,...one.data],[5999,3999,1,1,0,0,0,113]);
console.log('PASS one translucent pixel at the lower-right of a 24 MP document has four bytes and exact coordinates');
