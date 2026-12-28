'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {render,renderMask,renderPreview,settings,DEFAULTS}=require('../engine/halftone');
const main=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
const slider=main.slice(main.indexOf('function tickToSpacing('),main.indexOf('function sync(){'));
const {tickToSpacing,spacingToTick}=vm.runInNewContext(slider+';({tickToSpacing,spacingToTick})');
assert.equal(DEFAULTS.spacing,5);
assert.equal(settings({spacing:2.46}).spacing,2.5);
assert.equal(settings({spacing:41}).spacing,40);
assert.equal(settings({spacing:NaN}).spacing,5);
assert.equal(tickToSpacing(500),6);
for(let i=20;i<=400;i++)assert.equal(tickToSpacing(spacingToTick(i/10)),i/10);
for(let i=1;i<=1000;i++)assert(tickToSpacing(i)>=tickToSpacing(i-1));
console.log('PASS all 381 spacings round-trip on the non-linear slider, default and bounds match');

const mean=data=>data.reduce((a,b)=>a+b,0)/data.length;
const plain=(w,h,v)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(v)});
const gray=plain(120,120,128);
for(const spacing of [2,2.1,2.5,3,3.1,3.5,4,4.9]){
  for(const angle of [0,15,30,45,75,90,135,180]){
    for(const v of [0,15,32,64,96,128,160,192,224,240,255]){
      gray.luma.fill(v);
      const m=renderMask(gray,{spacing,angle,contrast:0}).data;
      if(v===0||v===255)assert(m.every(a=>a===255-v));
      else assert(Math.abs(mean(m)-(255-v))<=1,'tone '+[spacing,angle,v]);
      if(v===128)assert(Math.max(...m)-Math.min(...m)>60,'flat screen '+[spacing,angle]);
    }
  }
}
console.log('PASS fine screens preserve mean tone across 8 pitches, 8 angles and 12 input levels, including axial 2 px dots');

// Measure local contrast variation, not just the average. A flat gray fill
// cannot pass because RMS contrast must also remain above 50 levels.
const uniform=plain(240,240,128);
const dots=renderMask(uniform,{spacing:3,angle:45,contrast:0}).data;
function std(a){
  const m=mean(a);
  return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/a.length);
}
const blocks=[];
for(let y=0;y<240;y+=4)for(let x=0;x<240;x+=4){
  const samples=[];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)samples.push(dots[(y+j)*240+x+i]);
  blocks.push(std(samples));
}
assert(std(dots)>50);
assert(std(blocks)<4 && std(blocks)/std(dots)<.065);
assert(Math.abs(mean(dots)-127)<.1);
console.log('PASS 3 px / 45 deg: local contrast variation bounded without replacing dots with a flat tone');

const width=155,height=121,size=width*height;
const src={width,height,luma:Uint8Array.from({length:size},(_,i)=>i*61%256),
  alpha:Uint8Array.from({length:size},(_,i)=>i%5?i%256:0)};
for(const spacing of [2,2.4,3,3.7,4.9]){
  const opts={spacing,angle:37,contrast:-12,ink:'#103B85',paper:'#EEF6FF'};
  const m=renderMask(src,opts).data;
  const rgb=render(src,opts).data;
  const crop=render(src,opts,{left:17,top:9,width:97,height:66}).data;
  for(let y=0;y<66;y++){
    const pos=((y+9)*width+17)*3;
    assert.deepEqual(crop.subarray(y*97*3,(y+1)*97*3),rgb.subarray(pos,pos+97*3));
  }
  for(let i=0;i<m.length;i++){
    assert(m[i]<=src.alpha[i]);
    assert(Math.abs(rgb[i*3]-Math.round(238-222*m[i]/255))<=1);
  }
  const hidden={...src,luma:Uint8Array.from(src.luma,(v,i)=>src.alpha[i]?v:255-v)};
  assert.deepEqual(renderMask(hidden,opts).data,m);
}
console.log('PASS subpixel phases stay anchored to the document and honor hidden RGB, alpha and RGB/mask parity');

const patch=plain(23,12,128);
const opts={spacing:3,angle:45,ink:'#803E21',paper:'#F7EACC'};
const native=render(patch,opts),zoom=renderPreview(patch,opts,{displayW:69,displayH:36});
assert.deepEqual([zoom.width,zoom.height],[69,36]);
for(let i=0;i<native.data.length;i+=3){
  const dest=((Math.floor(i/3/23)*3+1)*69+(i/3%23)*3+1)*3;
  assert.deepEqual(zoom.data.subarray(dest,dest+3),native.data.subarray(i,i+3));
}
for(let c=0;c<3;c++){
  const values=zoom.data.filter((_,i)=>i%3===c);
  assert(Math.min(...values)>=[128,62,33][c] && Math.max(...values)<=[247,234,204][c]);
}
assert.deepEqual(renderPreview(patch,opts,{}),native);
assert.deepEqual(renderPreview(patch,{spacing:5},{displayW:69,displayH:36}),render(patch,{spacing:5}));
const limited=renderPreview(patch,opts,{displayW:1600,displayH:800});
assert.deepEqual([limited.width,limited.height],[1280,640]);
console.log('PASS enlarged details interpolate native RGB before JPEG, preserve centers and color limits, and cap the long edge');

// A rotated strip's grid bounding box exceeds a million cells, but its
// native crop must match a fresh render with a small grid cache.
const strip=plain(5400,9,0);
strip.luma=Uint8Array.from(strip.luma,(_,i)=>i*37%256);
const opt={spacing:2,angle:45};
const full=render(strip,opt);
const partial=render(strip,opt,{left:5110,width:250,top:0,height:9});
for(let j=0;j<9;j++)assert.deepEqual(partial.data.subarray(j*750,(j+1)*750),
  full.data.subarray((j*5400+5110)*3,(j*5400+5360)*3));
console.log('PASS bounded cache preserves exact native detail on a thin rotated source');
