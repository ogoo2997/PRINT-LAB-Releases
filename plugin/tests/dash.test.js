'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.DEFAULTS.dash,0);
assert.deepEqual([-1,'x',33.3,300].map(v=>e.settings({dash:v}).dash),[0,0,33,100]);
// Dashes keep the mean ink of solid stripes, with and without waves.
for(const spacing of [3,6,12])for(const angle of [0,30,45,90])for(const dash of [40,100]){
  const w=Math.round(spacing*30);
  for(const l of [24,80,128,176,232]){
    const p={screen:'line',contrast:0,spacing,angle};
    assert(Math.abs(mean(e.renderMask(flat(w,w,l),{...p,dash}).data)-mean(e.renderMask(flat(w,w,l),p).data))<.006,spacing+' '+angle+' '+dash+' '+l);
  }
}
assert.deepEqual(e.renderMask(flat(60,60,255),{screen:'line',dash:100}).data,new Uint8Array(3600));
assert(e.renderMask(flat(60,60,0),{screen:'line',dash:100}).data.every(v=>v===255));
const src=flat(90,90,128);
assert.deepEqual(e.renderMask(src,{screen:'line',dash:0}).data,e.renderMask(src,{screen:'line'}).data);
for(const screen of ['dot','hatch','circle'])assert.deepEqual(e.renderMask(src,{screen,dash:80}).data,e.renderMask(src,{screen}).data);
console.log('PASS dashed lines keep the ink of solid lines within 0.6%, paper and solid, and leave other screens alone');

// At 0° and 12 px a 50% grey breaks each stripe into dashes, and the next
// stripe staggers its gaps by half a period like brickwork.
const w=96,m=e.renderMask(flat(w,w,128),{screen:'line',contrast:0,spacing:12,angle:0,dash:100}).data,at=(x,y)=>m[y*w+x]>127;
const row=y=>[...Array(w)].map((_,x)=>at(x,y));
const r0=row(12),r1=row(24);
assert(r0.includes(true)&&r0.includes(false));
assert.deepEqual(r1,r0.map((_,x)=>r0[(x+12)%w]));
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{screen:'line',dash:60,spacing:5.5,angle:25},{screen:'line',dash:100,wave:40,spacing:7,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS dashes break stripes, stagger like brickwork and crop consistently with waves and ink texture');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="waveControls"[^]*id="dashControls"[^]*id="dash" min="0" max="100"/);
  const f=fixture({selection:true}),u=f.els;
  assert.equal(u.dashControls.style.display===undefined||u.dashControls.style.display==='none',true);
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  assert.equal(u.dashControls.style.display,'flex');
  u.dashN.value='70';u.dashN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'line',dash:70}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Line 5px 45° D70');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'line',dash:70}).data]);
  for(const i of [0,12,13]){u.screenMode.selectedIndex=i;u.screenMode.fire('change');assert.equal(u.dashControls.style.display,'none',i);}
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.reset.fire();assert.equal(u.dashN.value,'0');
  console.log('PASS the Dash slider shows only for Line Screen and drives proofs, names and masks, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
