'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.DEFAULTS.relief,0);
assert.deepEqual([-5,'x',12.5,400].map(v=>e.settings({relief:v}).relief),[0,0,13,100]);
// On a flat tone relief only shifts the stripes, so the ink is unchanged.
for(const spacing of [4,9])for(const angle of [0,30,90])for(const l of [40,128,210]){
  const w=Math.round(spacing*24),p={screen:'line',contrast:0,spacing,angle};
  assert(Math.abs(mean(e.renderMask(flat(w,w,l),{...p,relief:70}).data)-mean(e.renderMask(flat(w,w,l),p).data))<.004,spacing+' '+angle+' '+l);
}
// At 0° and 10 px a 50% field moves every stripe up by relief/25 x half
// its width: measure the stripes' phase along one column.
const w=60,base={screen:'line',contrast:0,spacing:10,angle:0};
const phase=m=>{let c=0,s=0;for(let y=0;y<w;y++){const v=m[y*w+30],a=2*Math.PI*y/10;c+=v*Math.cos(a);s+=v*Math.sin(a);}return Math.atan2(s,c)*10/(2*Math.PI);};
const t=e.tone(128/255,e.settings({contrast:0})),shift=20/25*t*10/2;
const moved=phase(e.renderMask(flat(w,w,128),{...base,relief:20}).data)-phase(e.renderMask(flat(w,w,128),base).data);
assert(Math.abs(((moved+shift)%10+15)%10-5)<.05,moved+' '+shift);
const src=flat(80,80,128);
assert.deepEqual(e.renderMask(src,{screen:'line',relief:0}).data,e.renderMask(src,{screen:'line'}).data);
for(const screen of ['dot','hatch','circle'])assert.deepEqual(e.renderMask(src,{screen,relief:80}).data,e.renderMask(src,{screen}).data);
console.log('PASS relief keeps the ink of flat tones, shifts stripes by their ink, and leaves other screens alone');

// On a vertical ramp at 0° the stripes bend: each stripe's centre moves by
// a different amount across the ramp.
const R=120,ramp={width:R,height:60,luma:Uint8Array.from({length:R*60},(_,i)=>Math.round((i%R)*255/(R-1)))};
const bent=e.renderMask(ramp,{screen:'line',contrast:0,spacing:12,angle:0,relief:100}).data,straight=e.renderMask(ramp,{screen:'line',contrast:0,spacing:12,angle:0}).data;
const firstInk=(m,x)=>{for(let y=0;y<60;y++)if(m[y*R+x]>127)return y;return -1;};
const ys=[20,60,100].map(x=>firstInk(bent,x));
assert(new Set(ys).size>1,JSON.stringify(ys));
assert.equal(new Set([20,60,100].map(x=>firstInk(straight,x))).size,1);
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{screen:'line',relief:60,spacing:5.5,angle:25},{screen:'line',relief:100,dash:50,wave:30,spacing:7,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS relief bends stripes across a ramp and crops consistently with dashes, waves and ink texture');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="dashControls"[^]*id="relief" min="0" max="100"[^]*id="patternRow"/);
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.reliefN.value='40';u.reliefN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'line',relief:40}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Line 5px 45° R40');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'line',relief:40}).data]);
  u.screenMode.selectedIndex=12;u.screenMode.fire('change');assert.equal(u.dashControls.style.display,'none');
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.reset.fire();assert.equal(u.reliefN.value,'0');
  console.log('PASS the Relief slider sits with Dash for Line Screen and drives proofs, names and masks, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
