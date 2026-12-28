'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'hex',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).hexRound,0);assert.equal(e.settings({hexRound:300}).hexRound,100);
assert.equal(e.settings({hexRound:-5}).hexRound,0);assert.equal(e.settings({hexRound:40.6}).hexRound,41);
// 0 is the old hexagon; other shapes ignore it.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,8,14])assert.deepEqual(mask(ramp,{spacing,hexRound:0}),mask(ramp,{spacing}));
assert.deepEqual(e.renderMask(ramp,{dotShape:'diamond',hexRound:80}).data,e.renderMask(ramp,{dotShape:'diamond'}).data);
for(const round of [20,50,80,100])for(const spacing of [6,12,20,30])for(const l of [30,128,220,245]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,hexRound:round}))-target)<.008,round+' '+spacing+' '+l);
}
console.log('PASS Hex Round keeps the old hexagon at 0, leaves other shapes alone and holds the mean tone within 0.8%');

// At 0° 40 px and 65% paper: a plain hexagon is wider corner to corner
// than flat to flat; fully rounded it is a circle, as wide both ways.
const dot=round=>mask(flat(80,80,Math.round(255*.65)),{spacing:40,angle:0,hexRound:round});
const sx=m=>{let n=0;for(let x=0;x<40;x++)if(m[20*80+x]>127)n++;return n;},sy=m=>{let n=0;for(let y=0;y<40;y++)if(m[y*80+20]>127)n++;return n;};
const hex=dot(0),rd=dot(100);
assert(sx(hex)-sy(hex)>=2,sx(hex)+' '+sy(hex));
assert.equal(sx(rd),sy(rd),sx(rd)+' '+sy(rd));
console.log('PASS a fully rounded hexagon is as wide as it is tall');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'hex',hexRound:60,spacing:5.5,angle:25},{dotShape:'hex',hexRound:100,spacing:13,angle:70,jitter:40,twist:50,wave:30},{dotShape:'hex',hexRound:30,spacing:16,angle:10}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Hex Round crops match full renders, with jitter, twist and wave');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="diamondRound"[^]*id="hexRound"[^]*id="jitterControls"/);
  await load(f);
  u.dotShape.selectedIndex=2;u.dotShape.fire('change');assert.equal(u.hexRow.style.display,'none');
  u.dotShape.selectedIndex=7;u.dotShape.fire('change');assert.equal(u.hexRow.style.display,'flex');assert.equal(u.diamondRow.style.display,'none');
  u.hexRoundN.value='70';u.hexRoundN.fire('change');
  await load(f);
  assert.equal(u.hexRound.value,70);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'hex',hexRound:70}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Hex R70');
  u.reset.fire();assert.equal(u.hexRoundN.value,'0');assert.equal(u.hexRow.style.display,'none');
  console.log('PASS the round row shows only for Hex, drives the preview and layer name, and Reset returns to 0');
})().catch(e=>{console.error(e);process.exitCode=1;});
