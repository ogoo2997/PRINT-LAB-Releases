'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'cross',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).crossThin,3);assert.equal(e.settings({crossThin:20}).crossThin,8);
assert.equal(e.settings({crossThin:1}).crossThin,2);assert.equal(e.settings({crossThin:4.6}).crossThin,5);
// The default is the old cross; other shapes ignore it.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,8,14])assert.deepEqual(mask(ramp,{spacing,crossThin:3}),mask(ramp,{spacing}));
assert.deepEqual(e.renderMask(ramp,{dotShape:'ring',crossThin:8}).data,e.renderMask(ramp,{dotShape:'ring'}).data);
for(const thin of [2,4,5,8])for(const spacing of [6,12,20])for(const l of [30,128,220,245]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,crossThin:thin}))-target)<.008,thin+' '+spacing+' '+l);
}
console.log('PASS Cross Thin keeps the old cross at 3, leaves other shapes alone and holds the mean tone within 0.8%');

// At 0° 40 px and 85% paper: thin 8 reaches further along the arms and is
// narrower across them than thin 2.
const cross=(thin)=>mask(flat(80,80,Math.round(255*.85)),{spacing:40,angle:0,crossThin:thin});
const span=m=>{let best=0;for(let y=0;y<40;y++){let n=0;for(let x=0;x<40;x++)if(m[y*80+x]>127)n++;best=Math.max(best,n);}return best;};
const thin=cross(8),fat=cross(2);
assert(span(thin)>span(fat)+6,span(thin)+' '+span(fat));
const width=m=>{let n=0;for(let y=0;y<40;y++)if(m[y*80+26]>127)n++;return n;};
assert(width(thin)<width(fat),width(thin)+' '+width(fat));
console.log('PASS thinner crosses reach further with narrower arms');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'cross',crossThin:7,spacing:5.5,angle:25},{dotShape:'cross',crossThin:2,spacing:13,angle:70,jitter:40,twist:50,wave:30},{dotShape:'cross',crossThin:6,spacing:16,angle:10}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Cross Thin crops match full renders, with jitter, twist and wave');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="ringSize"[^]*id="crossThin"[^]*id="jitterControls"/);
  await load(f);
  u.dotShape.selectedIndex=6;u.dotShape.fire('change');assert.equal(u.crossRow.style.display,'none');
  u.dotShape.selectedIndex=4;u.dotShape.fire('change');assert.equal(u.crossRow.style.display,'flex');assert.equal(u.ringRow.style.display,'none');
  u.crossThinN.value='6';u.crossThinN.fire('change');
  await load(f);
  assert.equal(u.crossThin.value,6);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'cross',crossThin:6}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Cross C6');
  u.reset.fire();assert.equal(u.crossThinN.value,'3');assert.equal(u.crossRow.style.display,'none');
  console.log('PASS the thin row shows only for Cross, drives the preview and layer name, and Reset returns to 3');
})().catch(e=>{console.error(e);process.exitCode=1;});
