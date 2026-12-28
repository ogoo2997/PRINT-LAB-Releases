'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({twist:150}).twist,100);assert.equal(e.settings({twist:-3}).twist,0);assert.equal(e.settings({twist:12.4}).twist,12);
// Off is the old output, and round dots never change.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
assert.deepEqual(mask(ramp,{twist:0,dotShape:'square'}),mask(ramp,{dotShape:'square'}));
assert.deepEqual(mask(ramp,{twist:100}),mask(ramp,{}));
for(const shape of ['square','diamond','star','hex','cross'])for(const spacing of [6,12])for(const l of [40,128,215]){
  const w=spacing*30,a=mean(mask(flat(w,w,l),{spacing,dotShape:shape,twist:100})),b=mean(mask(flat(w,w,l),{spacing,dotShape:shape}));
  assert(Math.abs(a-b)<.015,shape+' '+spacing+' '+l+' '+a+' '+b);
}
console.log('PASS Twist keeps the old output at 0 and for round dots, and the mean tone within 1.5%');

// At 0° 20 px light square dots: the twisted grid differs from the plain
// one in most cells, and cells differ from each other (each turns its own way).
const s=20,n=12,w=s*n,plain=mask(flat(w,w,200),{spacing:s,angle:0,dotShape:'square'}),turned=mask(flat(w,w,200),{spacing:s,angle:0,dotShape:'square',twist:100});
const cells=new Set();let moved=0;
for(let cj=0;cj<n;cj++)for(let ci=0;ci<n;ci++){
  let diff=0,key='';
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const k=(cj*s+y)*w+ci*s+x;diff+=plain[k]!==turned[k];key+=turned[k]?1:0;}
  if(diff)moved++;cells.add(key);
}
assert(moved>n*n*.8,String(moved));assert(cells.size>20,String(cells.size));
// Dark tones where dots touch their neighbours stay put (no room to turn).
assert.deepEqual(mask(flat(w,w,40),{spacing:s,angle:0,dotShape:'square',twist:100}),mask(flat(w,w,40),{spacing:s,angle:0,dotShape:'square'}));
console.log('PASS each light dot turns its own way, and dots that touch their neighbours stay square to the grid');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{twist:80,spacing:5.5,angle:25,dotShape:'star'},{twist:40,spacing:9,angle:70,jitter:40,hybrid:10,dotShape:'hex'}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Twist crops match full renders, with jitter and hybrid');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="hybridN"[^]*id="twist"[^]*id="patternRow"/);
  u.dotShape.selectedIndex=1;u.dotShape.fire('change');
  u.twistN.value='60';u.twistN.fire('change');
  await load(f);
  assert.equal(u.twist.value,60);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'square',twist:60}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Square Tw60');
  u.reset.fire();assert.equal(u.twistN.value,'0');
  console.log('PASS the Twist slider drives the preview and layer name, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
