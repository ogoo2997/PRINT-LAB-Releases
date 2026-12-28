'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const gray=(l,w=61,h=w)=>({mode:'layer',width:w,height:h,
  luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const base={screen:'circle',spacing:6,contrast:0};
const mask=(src,opts)=>e.renderMask(src,{...base,...opts}).data;
assert.deepEqual([e.DEFAULTS.arms,e.settings({arms:12}).arms,e.settings({arms:-1}).arms,e.settings({arms:2.4}).arms],[0,8,0,2]);
const mid=gray(128,121);
assert.deepEqual(mask(mid,{arms:0}),mask(mid,{}));
console.log('PASS arms clamp to 0-8 and zero arms keep concentric rings');

// The spiral has no seam: rows just above and below the -x axis match, and
// it differs from rings. Each arm count turns the pattern into itself.
for(const arms of [1,2,5,8]){
  const s=mask(mid,{arms});
  assert.notDeepEqual(s,mask(mid,{}));
  let seam=0,control=0;
  for(let x=0;x<55;x++){seam+=Math.abs(s[59*121+x]-s[61*121+x]);control+=Math.abs(s[59*121+120-x]-s[61*121+120-x]);}
  assert(seam<=control*1.3+200,arms+' '+seam+' '+control);
  for(let y=0;y<121;y++)for(let x=0;x<121;x++)if((x-60)**2+(y-60)**2>16)assert(Math.abs(s[y*121+x]-s[(120-y)*121+120-x])<=1||arms%2,arms);
}
const field=gray(0,240);
for(const arms of [1,3,8])for(const spacing of [3,6,12])for(const l of [255,200,128,40,0]){
  field.luma.fill(l);
  const data=mask(field,{arms,spacing});
  const mean=data.reduce((s,a)=>s+a,0)/data.length;
  assert(Math.abs(mean-(255-l))<2.5,[arms,spacing,l,mean]+'');
  if(l===0||l===255)assert(data.every(a=>a===255-l));
}
console.log('PASS spirals have no seam, even arm counts are point symmetric and 45 fields keep mean coverage');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  const set=(id,v)=>{u[id].value=String(v);u[id].fire('change');};
  u.screenMode.selectedIndex=13;u.screenMode.fire('change');
  assert.equal(u.armsRow.style.display,'flex');
  set('armsN',3);set('spacingN',4);
  await load(f);
  const p={screen:'circle',spacing:4,arms:3};
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Spiral 4px C50/50 A3');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  set('armsN',0);output(u,0);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Concentric 4px C50/50');
  set('armsN',5);u.reset.fire();assert.equal(u.armsN.value,'0');
  u.screenMode.selectedIndex=14;u.screenMode.fire('change');
  assert.equal(u.armsRow.style.display,'none');
  console.log('PASS the panel shows arms for Concentric only, names Spiral plates and resets arms');
})().catch(e=>{console.error(e);process.exitCode=1;});
