'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'ellipse',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).ellipseStretch,125);assert.equal(e.settings({ellipseStretch:300}).ellipseStretch,200);
assert.equal(e.settings({ellipseStretch:50}).ellipseStretch,105);assert.equal(e.settings({ellipseStretch:150.6}).ellipseStretch,151);
// The default is the old ellipse; other shapes ignore the stretch.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,8,14])assert.deepEqual(mask(ramp,{spacing,ellipseStretch:125}),mask(ramp,{spacing}));
assert.deepEqual(e.renderMask(ramp,{dotShape:'square',ellipseStretch:200}).data,e.renderMask(ramp,{dotShape:'square'}).data);
for(const stretch of [105,160,200])for(const spacing of [6,12])for(const l of [30,128,220]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,ellipseStretch:stretch}))-target)<.01,stretch+' '+spacing+' '+l);
}
console.log('PASS Ellipse Stretch keeps the old ellipse at 125, leaves other shapes alone and holds the mean tone within 1%');

// At 0° 24 px a light dot is 4:1 at 200 and nearly round at 105.
const box=(stretch)=>{
  const m=mask(flat(48,48,230),{spacing:24,angle:0,ellipseStretch:stretch});
  let x0=48,x1=0,y0=48,y1=0;
  for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(m[y*48+x]>127){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return (x1-x0+1)/(y1-y0+1);
};
const wide=box(200),round=box(105);
assert(wide>3&&wide<5,String(wide));assert(round>.85&&round<1.25,String(round));
// The dark chains meet along the long axis first: at 45% ink, 200 joins
// every dot sideways while 105 still leaves paper between them.
const join=(stretch)=>{const m=mask(flat(48,48,Math.round(255*.55)),{spacing:24,angle:0,ellipseStretch:stretch});return m[12*48+0]>127;};
assert.equal(join(200),true);assert.equal(join(105),false);
console.log('PASS the stretch sets the dot proportions and makes long chains sooner');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'ellipse',ellipseStretch:180,spacing:5.5,angle:25},{dotShape:'ellipse',ellipseStretch:110,spacing:13,angle:70,jitter:40,twist:50,wave:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Ellipse Stretch crops match full renders, with jitter, twist and wave');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="dotShape"[^]*id="ellipseStretch"[^]*id="jitterControls"/);
  await load(f);
  u.dotShape.selectedIndex=1;u.dotShape.fire('change');assert.equal(u.ellipseRow.style.display,'none');
  u.dotShape.selectedIndex=3;u.dotShape.fire('change');assert.equal(u.ellipseRow.style.display,'flex');
  u.ellipseStretchN.value='170';u.ellipseStretchN.fire('change');
  await load(f);
  assert.equal(u.ellipseStretch.value,170);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'ellipse',ellipseStretch:170}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Ellipse E170');
  u.reset.fire();assert.equal(u.ellipseStretchN.value,'125');assert.equal(u.ellipseRow.style.display,'none');
  console.log('PASS the stretch row shows only for Ellipse, drives the preview and layer name, and Reset returns to 125');
})().catch(e=>{console.error(e);process.exitCode=1;});
