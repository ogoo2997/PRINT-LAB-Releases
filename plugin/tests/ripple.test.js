'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const gray=(l,w=121,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const mask=(src,opts)=>e.renderMask(src,{contrast:0,...opts}).data;
const mid=gray(128);
for(const screen of ['circle','ray']){
  assert.deepEqual(mask(mid,{screen,waveLength:17}),mask(mid,{screen}));
  assert.notDeepEqual(mask(mid,{screen,wave:60}),mask(mid,{screen}));
}
console.log('PASS zero wave keeps rings and rays, and a wave changes both');

// Ripples have a whole number of bumps per turn, so the -x axis has no seam,
// and rippled rays repeat along their length every wavelength.
for(const opts of [{screen:'circle',wave:80,waveLength:30},{screen:'circle',wave:100,waveLength:13,arms:3},{screen:'ray',rays:60,wave:60,waveLength:20}]){
  const s=mask(mid,opts);
  let seam=0,control=0;
  for(let x=0;x<55;x++){seam+=Math.abs(s[59*121+x]-s[61*121+x]);control+=Math.abs(s[59*121+120-x]-s[61*121+120-x]);}
  assert(seam<=control*1.3+300,JSON.stringify(opts)+' '+seam+' '+control);
}
const field=gray(0,240);
for(const opts of [{screen:'circle',spacing:6,wave:60,waveLength:40},{screen:'circle',spacing:4,wave:100,waveLength:12},{screen:'ray',rays:120,wave:50,waveLength:30},{screen:'ray',rays:300,wave:100,waveLength:9}]){
  for(const l of [255,200,128,40,0]){
    field.luma.fill(l);
    const data=mask(field,opts);
    const mean=data.reduce((s,a)=>s+a,0)/data.length;
    assert(Math.abs(mean-(255-l))<3.5,JSON.stringify(opts)+' '+l+' '+mean);
    if(l===0||l===255)assert(data.every(a=>a===255-l));
  }
}
console.log('PASS rippled rings and rays have no seam and 20 fields keep mean coverage within 3.5 steps');

const layer={mode:'layer',width:131,height:83};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%131)*2+(i/131|0)*3)%256);
layer.alpha=layer.luma.map((v,i)=>i<200||i%23===0?0:255-(i*17)%90);
for(const view of [{left:37,top:11,width:61,height:47},{left:100,top:60,width:31,height:23}]){
  for(const options of [{screen:'circle',wave:70,waveLength:20,arms:1},{screen:'ray',rays:80,wave:90,waveLength:15,centerX:20}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
  }
}
console.log('PASS rippled crops match full renders with transparency');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  const set=(id,v)=>{u[id].value=String(v);u[id].fire('change');};
  u.screenMode.selectedIndex=13;u.screenMode.fire('change');
  set('waveN',50);set('waveLengthN',20);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'circle',wave:50,waveLength:20}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Concentric 5px C50/50 W50/20');
  u.screenMode.selectedIndex=14;u.screenMode.fire('change');
  assert.equal(u.waveControls.style.display,'flex');
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Sunburst 120 rays 45° C50/50 W50/20');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'ray',wave:50,waveLength:20}).data]);
  u.reset.fire();assert.equal(u.waveN.value,'0');assert.equal(u.waveLengthN.value,'40');
  console.log('PASS wave controls show for Concentric and Sunburst, name their plates and Reset them');
})().catch(e=>{console.error(e);process.exitCode=1;});
