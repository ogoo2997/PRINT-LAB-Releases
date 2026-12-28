'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const params={screen:'line',spacing:6,angle:0,contrast:0,ink:'#000000'};
const gray=(l,w=48,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const mask=(src,opts)=>e.renderMask(src,{...params,...opts}).data;
assert.equal(e.settings(params).screen,'line');
assert.equal(e.settings({screen:'not-a-screen'}).screen,'dot');
const mid=gray(128);
const horizontal=mask(mid),vertical=mask(mid,{angle:90});
assert.deepEqual(horizontal,mask(mid,{angle:180}));
assert.deepEqual(horizontal,mask({...mid,alpha:undefined}));
for(let y=0;y<48;y++)for(let x=0;x<48;x++){
  assert.equal(horizontal[y*48+x],horizontal[(y%6)*48]);
  assert.equal(vertical[x*48+y],horizontal[y*48+x]);
}
assert.equal(horizontal[0],255);
assert.equal(horizontal[48*3],0);
const axial=mask(mid,{spacing:2,angle:90});
assert(axial[0]>250&&axial[1]<5);
assert.notDeepEqual(horizontal,e.renderMask(mid,{...params,screen:'dot'}).data);
console.log('PASS Line Screen uses the selected direction, period and document phase, including 2 px horizontal and vertical lines');

const field=gray(0,240);
for(const spacing of [2,2.1,2.5,3,3.5,4.5,5,6,12,40]){
  for(const angle of [0,1,15,30,45,60,75,89,90,135,180]){
    for(const light of [0,12,32,64,92,128,192,222,240,255]){
      field.luma.fill(light);
      const data=mask(field,{spacing,angle});
      let sum=0,sum2=0;
      for(let i=0;i<data.length;i++){sum+=data[i];sum2+=data[i]*data[i];}
      const mean=sum/data.length;
      assert(Math.abs(mean-(255-light))<1,'tone '+[spacing,angle,light,mean]);
      if(light===128)assert(Math.sqrt(sum2/data.length-mean*mean)>70);
      if(light===0||light===255)assert.equal(mean,255-light);
    }
  }
}
console.log('PASS 1100 uniform fields preserve mean coverage to one 8-bit step, with distinct lines and exact endpoints');

// Compare a rotated screen with a separate brute-force area integration.
// Include the valley between adjacent dark stripes and small fractional pitches.
for(const [spacing,angle,light] of [[2,45,24],[2.5,19,200],[6.7,73,83],[8,135,127]]){
  const pixels=mask(gray(light,12),{spacing,angle});
  const theta=angle*Math.PI/180,cos=Math.cos(theta),sin=Math.sin(theta);
  const n=128;
  for(let i=0;i<pixels.length;i++){
    const y=Math.floor(i/12),x=i%12;
    let inside=0;
    for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      const v=((y+(j+.5)/n-.5)*cos-(x+(k+.5)/n-.5)*sin)/spacing;
      if(Math.abs(v-Math.round(v))<(1-light/255)/2)inside++;
    }
    assert(Math.abs(255*inside/(n*n)-pixels[i])<2);
  }
}
console.log('PASS analytic antialiasing agrees with independent 128 by 128 subpixel integration across four rotations');

const source=gray(0,103,91);
for(let y=0,i=0;y<source.height;y++)for(let x=0;x<source.width;x++,i++){
  source.luma[i]=(x*17+y*11)%256;
  source.alpha[i]=x<18||y<12||x>90||y>78||i%11===0?0:i%256;
}
const hidden=source.luma.map((v,i)=>source.alpha[i]?v:255-v);
for(const spacing of [2,3.7,11.5]){
  const p={...params,spacing,angle:37,gamma:116,contrast:-12,density:82,ink:'#254E89'};
  const frame=e.render(source,p),m=mask(source,p);
  const tile=e.renderPixelInk(source,p);
  assert.equal(tile.screen,'line');
  assert.equal(frame.screen,'line');
  assert(tile.left>=18&&tile.top>=12&&tile.width<=73&&tile.height<=67);
  assert.deepEqual(mask({...source,luma:hidden},p),m);
  const view={left:19,top:21,width:66,height:30};
  const detail=e.renderPreview(source,p,view);
  for(let y=0;y<view.height;y++){
    const start=3*((y+view.top)*source.width+view.left);
    assert.deepEqual(detail.data.subarray(198*y,198*(y+1)),frame.data.subarray(start,start+198));
  }
  for(let y=0,i=0;y<source.height;y++)for(let x=0;x<source.width;x++,i++){
    const dx=x-tile.left,dy=y-tile.top,k=4*(dy*tile.width+dx);
    const alpha=dx>=0&&dy>=0&&dx<tile.width&&dy<tile.height?tile.data[k+3]:0;
    assert.equal(alpha,m[i]);
    assert(alpha<=source.alpha[i]);
    for(const [c,ink] of [37,78,137].entries()){
      if(alpha)assert.equal(tile.data[k+c],ink);
      assert(Math.abs(frame.data[3*i+c]-(255+(ink-255)*alpha/255))<=1);
    }
  }
  const thumb={outWidth:33,outHeight:22};
  assert.deepEqual(e.renderPreview(source,p,thumb),e.renderPreview({...source,luma:hidden},p,thumb));
}
console.log('PASS native crops, plate bounds, RGBA, masks and RGB agree at fractional pitches with holes, hidden RGB and partial alpha');

const p={...params,spacing:3.5,angle:27};
const zoom=e.renderPreview(mid,p,{displayW:144,displayH:144});
assert.equal(zoom.width,144);
const native=e.render(mid,p);
for(let y=0;y<48;y++)for(let x=0;x<48;x++){
  const i=y*48+x,j=(y*3+1)*144+x*3+1;
  assert.equal(zoom.data[3*j],native.data[3*i]);
}
const small=e.renderPreview(mid,p,{outWidth:8,outHeight:8});
assert(small.data.every(v=>v===128));
assert.throws(()=>e.renderPixelInk(mid,{...p,density:0}),/沒有可輸出/);
for(const setting of [{contrast:40},{density:30},{gamma:160}]){
  assert.notDeepEqual(mask(source,p),mask(source,{...p,...setting}));
}
console.log('PASS fine-line zoom preserves native samples, tiny previews avoid false stripes and tone controls affect ink width');
