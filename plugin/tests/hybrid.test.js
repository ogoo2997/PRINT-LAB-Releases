'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({hybrid:50}).hybrid,30);assert.equal(e.settings({hybrid:-3}).hybrid,0);assert.equal(e.settings({hybrid:12.4}).hybrid,12);
// Off is the old output; mid tones between the two switch points are untouched.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
assert.deepEqual(mask(ramp,{hybrid:0}),mask(ramp,{}));
const mid=flat(120,120,128);
assert.deepEqual(mask(mid,{hybrid:30,spacing:6}),mask(mid,{spacing:6}));
for(const shape of ['round','square','star'])for(const spacing of [4,6,12])for(const l of [5,20,240,250]){
  const w=Math.round(spacing*40),target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,angle:45,dotShape:shape,hybrid:20}))-target)<.015,shape+' '+spacing+' '+l);
}
console.log('PASS Hybrid keeps the old output at 0 and in the mid tones, and the mean tone within 1.5% in the highlights and shadows');

// At 0° 20 px every highlight dot that prints is the full hybrid size:
// count the ink in each cell, all non-empty cells match.
const s=20,n=16,w=s*n,light=mask(flat(w,w,Math.round(255*.95)),{spacing:s,angle:0,hybrid:20});
const sizes=new Set();let printed=0;
for(let cj=0;cj<n;cj++)for(let ci=0;ci<n;ci++){
  let ink=0;for(let y=0;y<s;y++)for(let x=0;x<s;x++)ink+=light[(cj*s+y)*w+ci*s+x];
  if(ink){printed++;sizes.add(Math.round(ink/255));}
}
assert(printed>n*n*.15&&printed<n*n*.35,String(printed));assert.equal(sizes.size,1);
assert(Math.abs([...sizes][0]-.2*s*s)<.03*s*s);
// Shadows mirror it with holes.
const dark=mask(flat(w,w,Math.round(255*.05)),{spacing:s,angle:0,hybrid:20});
let holes=0;for(let cj=0;cj<n;cj++)for(let ci=0;ci<n;ci++){let paper=0;for(let y=0;y<s;y++)for(let x=0;x<s;x++)paper+=255-dark[(cj*s+y)*w+ci*s+x];if(paper)holes++;}
assert(holes>n*n*.15&&holes<n*n*.35,String(holes));
console.log('PASS highlight dots never shrink below the hybrid size, and shadow holes do the same');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{hybrid:25,spacing:5.5,angle:25},{hybrid:10,spacing:3,angle:70,jitter:40,dotShape:'hex'}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Hybrid crops match full renders, fine screens and jitter included');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(240),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(240)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="gridControls"[^]*id="screenMore"[^]*id="jitterN"[^]*id="hybrid"[^]*id="patternRow"/);
  u.hybridN.value='18';u.hybridN.fire('change');
  await load(f);
  assert.equal(u.hybrid.value,18);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{hybrid:18}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° H18');
  u.reset.fire();assert.equal(u.hybridN.value,'0');
  console.log('PASS the Hybrid slider drives the preview and layer name, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
