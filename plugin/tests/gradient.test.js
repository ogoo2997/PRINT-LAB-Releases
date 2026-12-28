'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const p=e.gradientDefaults(),colors=p.colors.map(rgb);
const ramp={width:256,height:1,luma:Uint8Array.from({length:256},(_,i)=>i)};
const first=e.renderGradient(ramp,p);
for(const [v,i] of [[0,0],[63,0],[64,1],[128,1],[191,1],[192,2],[255,2]]){
  assert.deepEqual([...first.data.subarray(3*v,3*v+3)],colors[i]);
}
for(const levels of [3,5,9]){
  const data=e.renderGradient(ramp,{...p,levels}).data;
  assert.equal(new Set(Array.from({length:256},(_,i)=>data.slice(3*i,3*i+3).join(','))).size,levels);
}
const clamped=e.gradientSettings({colors:['malformed','#aabbcc'],midpoint:112,grain:-11,seed:0});
assert.deepEqual(clamped,{...p,midpoint:95,colors:[p.colors[0],'#AABBCC',p.colors[2]]});
console.log('PASS posterized ramps have exactly 3, 5 or 9 tones, three editable anchors and bounded parameters');

const all={width:256,height:256,mode:'layer',luma:Uint8Array.from({length:65536},(_,i)=>i%256)};
all.alpha=all.luma.map((v,i)=>Math.floor(i/256));
for(const opt of [p,{...p,levels:256},{...p,levels:9,midpoint:27,grain:70,seed:179}]){
  const layers=e.gradientMasks(all,opt),frame=e.renderGradient(all,opt);
  for(let i=0;i<65536;i++){
    const color=[255,255,255];let sum=0;
    for(let k=0;k<3;k++){
      const a=layers[k].result.data[i]/255;
      sum=a+(1-a)*sum;
      for(let c=0;c<3;c++)color[c]=colors[k][c]*a+color[c]*(1-a);
    }
    assert.equal(Math.round(sum*255),all.alpha[i]);
    for(let c=0;c<3;c++)assert(Math.abs(color[c]-frame.data[3*i+c])<=.501);
  }
}
assert.deepEqual([...e.renderGradient({width:2,height:1,alpha:Uint8Array.of(0,255),luma:Uint8Array.of(255,255)},p).data],[255,255,255,...colors[2]]);
console.log('PASS all 65,536 luma/alpha combinations preserve source opacity and match normal compositing in three modes');

for(const midpoint of [5,33,50,91,95]){
  const mid=Math.round(255*midpoint/100),opt={...p,levels:256,midpoint};
  const frame=e.renderGradient(ramp,opt);
  for(let i=0;i<256;i++){
    const low=i<mid?0:1,t=low?(i-mid)/(255-mid):i/mid;
    for(let c=0;c<3;c++){
      const expected=colors[low][c]*(1-t)+colors[low+1][c]*t;
      assert(Math.abs(frame.data[3*i+c]-expected)<1.5);
    }
  }
}
console.log('PASS continuous gradient follows both linear segments through five midpoint positions');

const grain={...p,grain:60,seed:6};
const big=e.renderGradient(all,grain);
const reduced=e.renderGradient(all,grain,{outWidth:1,outHeight:1});
for(let c=0;c<3;c++){
  const total=big.data.reduce((v,n,i)=>i%3===c?v+n:v,0);
  assert(Math.abs(reduced.data[c]-total/65536)<1);
}
const view={left:87,top:92,width:77,height:50},frame=e.renderGradient(all,grain,view);
for(let j=0;j<view.height;j++){
  const i=((j+view.top)*256+view.left)*3,w=view.width*3;
  assert.deepEqual(frame.data.subarray(j*w,(j+1)*w),big.data.subarray(i,i+w));
}
assert.notDeepEqual(e.renderGradient(all,{...grain,seed:7}).data,big.data);
const a=e.gradientMasks(all,grain),b=e.gradientMasks(all,{...grain,colors:['#000000','#FFFF00','#CC5500']});
assert.deepEqual(a.map(s=>s.result),b.map(s=>s.result));
console.log('PASS fixed grain after posterization survives cache, area averaging, crop and recoloring');

const dims={width:6000,height:4000},length=24000000;
const huge={...dims,luma:new Uint8Array(length),alpha:new Uint8Array(length)};
huge.luma[length-1]=huge.alpha[length-1]=255;
const sample=e.renderGradient(huge,p,{left:5998,top:3999,width:2,height:1});
assert.deepEqual([...sample.data],[255,255,255,...colors[2]]);
console.log('PASS transparent and white neighbors remain distinct at the corner of a 24 MP source');
