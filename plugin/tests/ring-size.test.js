'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,dotShape:'ring',...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).ringSize,22);assert.equal(e.settings({ringSize:90}).ringSize,40);
assert.equal(e.settings({ringSize:2}).ringSize,8);assert.equal(e.settings({ringSize:30.4}).ringSize,30);
// The default is the old ring; other shapes ignore the size.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,8,14])assert.deepEqual(mask(ramp,{spacing,ringSize:22}),mask(ramp,{spacing}));
assert.deepEqual(e.renderMask(ramp,{dotShape:'hex',ringSize:40}).data,e.renderMask(ramp,{dotShape:'hex'}).data);
for(const size of [8,15,30,40])for(const spacing of [6,12])for(const l of [30,128,220]){
  const w=spacing*30,target=e.tone(l/255,e.settings({contrast:0}));
  assert(Math.abs(mean(mask(flat(w,w,l),{spacing,ringSize:size}))-target)<.012,size+' '+spacing+' '+l);
}
console.log('PASS Ring Size keeps the old ring at 22, leaves other shapes alone and holds the mean tone within 1.2%');

// At 0° 40 px and 80% paper the ring sits at size% of the cell from the
// centre: 35 leaves a wide paper hole, 10 fills the centre.
const ring=(size)=>mask(flat(80,80,Math.round(255*.8)),{spacing:40,angle:0,ringSize:size});
const centre=m=>m[20*80+20],at=(m,r)=>m[20*80+Math.round(20+r)];
const wide=ring(35),small=ring(10);
assert.equal(centre(wide),0);assert.equal(at(wide,14),255);
assert.equal(centre(small),255);assert.equal(at(small,14),0);
console.log('PASS the size moves the ring out from the centre');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{dotShape:'ring',ringSize:35,spacing:5.5,angle:25},{dotShape:'ring',ringSize:12,spacing:13,angle:70,jitter:40,twist:50,wave:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Ring Size crops match full renders, with jitter, twist and wave');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  assert.match(require('./fixtures/panel').html,/id="ellipseStretch"[^]*id="ringSize"[^]*id="jitterControls"/);
  await load(f);
  u.dotShape.selectedIndex=3;u.dotShape.fire('change');assert.equal(u.ringRow.style.display,'none');assert.equal(u.ellipseRow.style.display,'flex');
  u.dotShape.selectedIndex=6;u.dotShape.fire('change');assert.equal(u.ringRow.style.display,'flex');assert.equal(u.ellipseRow.style.display,'none');
  u.ringSizeN.value='33';u.ringSizeN.fire('change');
  await load(f);
  assert.equal(u.ringSize.value,33);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotShape:'ring',ringSize:33}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Ring O33');
  u.reset.fire();assert.equal(u.ringSizeN.value,'22');assert.equal(u.ringRow.style.display,'none');
  console.log('PASS the size row shows only for Ring, drives the preview and layer name, and Reset returns to 22');
})().catch(e=>{console.error(e);process.exitCode=1;});
