'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const mask=(src,p)=>e.renderMask(src,{screen:'threshold',...p}).data;
assert.equal(e.settings({localContrast:140}).localContrast,100);assert.equal(e.settings({localRadius:1}).localRadius,2);assert.equal(e.settings({localRadius:99}).localRadius,60);
// Off is the old threshold; flat areas never change at any amount.
const W=90,H=50,ramp={width:W,height:H,luma:Uint8Array.from({length:W*H},(_,i)=>(i%W)*255/(W-1)|0)};
assert.deepEqual(mask(ramp,{localContrast:0,localRadius:30}),mask(ramp,{}));
for(const l of [40,127,128,200]){const flat={width:40,height:30,luma:new Uint8Array(1200).fill(l)};assert.deepEqual(mask(flat,{localContrast:100}),mask(flat,{}));}
// A soft grey step at 120 | 140 with cutoff 128: the global cut keeps the
// whole light side paper; local contrast darkens the dark side next to the
// edge further and keeps the light side paper, and a faint 136 line on 150
// paper prints only with local contrast.
const step={width:W,height:H,luma:Uint8Array.from({length:W*H},(_,i)=>i%W<45?136:150)};
for(let y=0;y<H;y++)step.luma[y*W+70]=136;
const plain=mask(step,{}),local=mask(step,{localContrast:80,localRadius:6});
assert(plain.every(v=>v===0));
for(let y=0;y<H;y++){assert.equal(local[y*W+70],255);assert.equal(local[y*W+60],0);assert.equal(local[y*W+20],0);assert.equal(local[y*W+44],255);assert.equal(local[y*W+46],0);}
console.log('PASS Local Contrast leaves 0 and flat areas alone, and prints faint lines and the dark side of soft edges');
const layer={mode:'layer',width:257,height:61};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i*37)%256+(i>>4))%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:24,width:88,height:29};
for(const options of [{screen:'threshold',localContrast:70,localRadius:9},{screen:'threshold',localContrast:40,localRadius:30,toner:50,invert:true,mottle:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify(options));
  }
}
console.log('PASS Local Contrast crops match full renders with toner, invert, transparency and ink texture');
(async()=>{
  const src={width:20,height:16,luma:Uint8Array.from({length:320},(_,i)=>i%20<10?120:140),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const data=new Uint8Array(960);for(let i=0;i<320;i++)data.fill(src.luma[i],3*i,3*i+3);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=4;u.screenMode.fire('change');
  u.localContrastN.value='60';u.localContrastN.fire('change');u.localRadiusN.value='4';u.localRadiusN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'threshold',localContrast:60,localRadius:4}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Threshold 128 T0 S1 L60r4');
  u.reset.fire();assert.equal(u.localContrastN.value,'0');assert.equal(u.localRadiusN.value,'12');
  console.log('PASS the Local Contrast sliders drive the preview and layer name, and Reset clears them');
})().catch(e=>{console.error(e);process.exitCode=1;});
