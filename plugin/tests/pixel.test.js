'use strict';
const assert=require('node:assert/strict');
const {renderPixelInk,renderMask}=require('../engine/halftone');
const width=143,height=101;
const src={mode:'layer',width,height,alpha:new Uint8Array(width*height),luma:new Uint8Array(width*height)};
for(let y=61;y<92;y++)for(let x=17;x<72;x++){
  const i=y*width+x;
  src.alpha[i]=(x>32&&x<42)?0:(x*41+y*7)%256;
  src.luma[i]=(i*19)%256;
}
function compare(opts){
  const frame=renderPixelInk(src,{...opts,ink:'#F47014'});
  const mask=renderMask(src,opts);
  const restored=new Uint8Array(width*height);
  const {width:w,height:h,left,top,data}=frame;
  assert.equal(data.length,w*h*4);
  assert(left>=17&&left+w<=72&&top>=61&&top+h<=92);
  const edges=new Set();
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    if(data[k+3]){
      assert.equal(data[k],244);assert.equal(data[k+1],112);assert.equal(data[k+2],20);
      if(!x)edges.add('left');if(!y)edges.add('top');
      if(x===w-1)edges.add('right');if(y===h-1)edges.add('bottom');
    }
    restored[(top+y)*width+left+x]=data[k+3];
  }
  assert.equal(edges.size,4);
  assert.deepEqual(restored,mask.data);
}
compare({screen:'solid'});
console.log('PASS tight solid RGBA preserves holes, ink RGB and every alpha value at the document origin');
for(const spacing of [2,2.5,3.5,4.9,5,7.8,12,40])for(const angle of [0,15,45,90,137]){
  compare({spacing,angle,contrast:-12});
}
console.log('PASS 40 cropped Classic Dot masks match full-canvas coverage, including fractional spacing and rotated grids');
const edge={mode:'layer',width:6000,height:4000,alpha:new Uint8Array(24000000),luma:new Uint8Array(24000000)};
edge.alpha[23999999]=127;
for(const screen of ['solid','dot']){
  const frame=renderPixelInk(edge,{screen});
  assert.deepEqual([frame.left,frame.top,frame.width,frame.height],[5999,3999,1,1]);
  assert.deepEqual([...frame.data],[23,23,23,127]);
}
console.log('PASS one lower-right pixel on a 24 MP canvas requires just four output bytes in either screen');
assert.throws(()=>renderPixelInk(src,{density:0}),/沒有可輸出/);
assert.throws(()=>renderPixelInk({...src,alpha:null}),/透明度/);
assert.throws(()=>renderPixelInk({...src,mode:'composite'}),/透明度/);
assert.throws(()=>renderPixelInk({...src,alpha:new Uint8Array(width*height)}),/沒有可輸出/);
console.log('PASS empty coverage, invalid alpha and unavailable layer input are rejected without an empty result');
