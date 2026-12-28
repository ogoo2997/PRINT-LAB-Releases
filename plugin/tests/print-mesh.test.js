'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const mask=(src,p)=>e.renderMask(src,{screen:'print',contrast:0,printRough:0,...p}).data;
assert.equal(e.settings({printMesh:140}).printMesh,100);assert.equal(e.settings({printMesh:-2}).printMesh,0);assert.equal(e.settings({printMesh:33.6}).printMesh,34);
const w=240,h=48,ramp={width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>i%w*255/(w-1)|0)};
assert.deepEqual(mask(ramp,{printMesh:0}),mask(ramp,{}));
// Flat tones far from a level boundary are untouched; solid and paper stay.
for(const l of [0,6,249,255]){
  const flat={width:60,height:30,luma:new Uint8Array(1800).fill(l)};
  assert.deepEqual(mask(flat,{printMesh:100}),mask(flat,{}),String(l));
}
// On a ramp the 2-level edge becomes a band whose ink thins out across it,
// repeating every 6 px down each column.
const woven=mask(ramp,{printMesh:100});
const col=x=>{let n=0;for(let y=0;y<h;y++)n+=woven[y*w+x]>0;return n;};
assert(col(2)===h&&col(w-3)===0);
let partial=0;for(let x=0;x<w;x++)if(col(x)>0&&col(x)<h)partial++;
assert(partial>30,String(partial));
for(let x=0;x<w;x++)for(let y=0;y+6<h;y++)assert.equal(woven[y*w+x],woven[(y+6)*w+x]);
console.log('PASS Mesh leaves 0, flat tones, paper and solid alone, and weaves a 6 px stair-step band across level edges');
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:5,width:88,height:29};
for(const options of [{screen:'print',printMesh:60},{screen:'print',printMesh:100,printSpread:2,printLevels:4,mottle:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Mesh crops match full renders, spread and ink texture included');
(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=10;u.screenMode.fire('change');
  u.printMeshN.value='70';u.printMeshN.fire('change');
  await load(f);
  assert.equal(u.printMesh.value,70);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'print',printMesh:70}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Screen Print L2 +0px R30 S1 M70');
  u.reset.fire();assert.equal(u.printMeshN.value,'0');
  console.log('PASS the Mesh slider drives the preview and layer name, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
