'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{screen:'stipple',contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({screen:'stipple'}).screen,'stipple');
assert.deepEqual([0,'x',12.4,5000].map(v=>e.settings({stippleSeed:v}).stippleSeed),[1,1,12,999]);
assert.deepEqual(mask(flat(60,60,255),{}),new Uint8Array(3600));
assert(mask(flat(60,60,0),{}).every(v=>v===255));
for(const spacing of [3,5,9])for(const l of [24,80,128,176,232,250]){
  const w=Math.round(spacing*50),target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing}))-target)<.045,spacing+' '+l);
}
console.log('PASS stipple keeps paper and solid ink and prints within 4.5% of tone from 3 to 9 px');

// Every dot keeps its full size: in light tones each inked blob is one
// round dot about 1.24 cells across, and a new seed moves the dots.
const s=12,w=480,light=mask(flat(w,w,235),{spacing:s});
const seen=new Uint8Array(w*w),sizes=[];
for(let k=0;k<w*w;k++){
  if(light[k]<128||seen[k])continue;
  let count=0;const stack=[k];seen[k]=1;
  while(stack.length){
    const q=stack.pop();count++;
    const x=q%w,y=(q/w)|0;
    for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      const n=ny*w+nx;
      if(nx>=0&&ny>=0&&nx<w&&ny<w&&!seen[n]&&light[n]>=128){seen[n]=1;stack.push(n);}
    }
  }
  sizes.push(count);
}
const area=Math.PI*(.62*s)**2;
assert(sizes.length>40);
assert(sizes.filter(n=>Math.abs(n-area)<area*.2).length>sizes.length*.8,JSON.stringify(sizes.slice(0,20)));
assert.notDeepEqual(mask(flat(w,w,235),{spacing:s,stippleSeed:2}),light);
console.log('PASS light stipple prints separate full-size round dots, and the seed moves them');

// Blue-noise order: on cells avoid each other, so dot centres in a light
// tone are farther apart than random dots would be.
const blobs=[];
{
  const seen2=new Uint8Array(w*w);
  for(let k=0;k<w*w;k++){
    if(light[k]<128||seen2[k])continue;
    let sx=0,sy=0,count=0;const stack=[k];seen2[k]=1;
    while(stack.length){const q=stack.pop();const x=q%w,y=(q/w)|0;sx+=x;sy+=y;count++;
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const n=ny*w+nx;if(nx>=0&&ny>=0&&nx<w&&ny<w&&!seen2[n]&&light[n]>=128){seen2[n]=1;stack.push(n);}}}
    blobs.push([sx/count,sy/count]);
  }
}
const nearest=blobs.map(([x,y],i)=>Math.min(...blobs.map(([u,v],j)=>i===j?Infinity:Math.hypot(x-u,y-v))));
const density=blobs.length/(w*w),poisson=.5/Math.sqrt(density);
assert(nearest.reduce((a,b)=>a+b,0)/nearest.length>1.3*poisson);
console.log('PASS stipple dots spread out like blue noise, well beyond random spacing');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{screen:'stipple',spacing:4},{screen:'stipple',spacing:9,stippleSeed:40,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
const ramp={width:256,height:20,luma:Uint8Array.from({length:5120},(_,i)=>i%256)};
assert.deepEqual(e.renderMask(ramp,{screen:'stipple',invert:true}).data,e.renderMask({...ramp,luma:ramp.luma.map(v=>255-v)},{screen:'stipple'}).data);
console.log('PASS stipple crops match full renders with transparency and ink texture, and the negative matches a flipped source');
