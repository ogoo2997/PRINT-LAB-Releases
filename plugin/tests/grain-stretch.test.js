'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({mode:'layer',width:w,height:h,luma:new Uint8Array(w*h).fill(l),alpha:new Uint8Array(w*h).fill(255)});
const base={screen:'grain',contrast:0};
const mask=(src,opts)=>e.renderMask(src,{...base,...opts}).data;
assert.deepEqual([e.DEFAULTS.grainStretch,e.settings({grainStretch:40}).grainStretch,e.settings({grainStretch:0}).grainStretch,e.settings({grainStretch:2.6}).grainStretch],[1,12,1,3]);
const mid=flat(160,120,128);
assert.deepEqual(mask(mid,{grainStretch:1}),mask(mid,{}));
console.log('PASS stretch clamps to 1-12 and 1 keeps the existing grain');

// Streaks: neighbours along x agree far more often than along y, and the
// mean coverage still follows the tone.
const agree=(m,w,h,dx,dy)=>{let s=0,n=0;for(let y=0;y+dy<h;y++)for(let x=0;x+dx<w;x++){s+=(m[y*w+x]>127)===(m[(y+dy)*w+x+dx]>127);n++;}return s/n;};
const plain=mask(mid,{}),streak=mask(mid,{grainStretch:8});
assert(agree(streak,160,120,3,0)>agree(streak,160,120,0,3)+.1);
assert(Math.abs(agree(plain,160,120,3,0)-agree(plain,160,120,0,3))<.05);
const field=flat(240,240,0);
for(const grainStretch of [1,4,12])for(const l of [230,160,96,30]){
  field.luma.fill(l);
  const m=mask(field,{grainStretch,grainSize:2});
  const mean=m.reduce((s,a)=>s+a,0)/m.length;
  assert(Math.abs(mean-(255-l))<12,grainStretch+' '+l+' '+mean);
}
console.log('PASS stretched grain is horizontally correlated, plain grain is not, and coverage follows tone');

const layer={mode:'layer',width:211,height:93};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i%211)*3+(i/211|0)*5)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%19===0?0:255-(i*31)%96);
for(const view of [{left:57,top:21,width:101,height:47},{left:180,top:70,width:31,height:23}]){
  for(const options of [{...base,grainStretch:5},{...base,grainStretch:12,grainSize:4,mottle:20}]){
    const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
    for(let y=0;y<view.height;y++){
      const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
      assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
    }
  }
}
// The cached overview field must not be reused across stretch values.
const view={outWidth:211,outHeight:93};
const a=e.renderPreview(layer,{...base,grainStretch:1},view),b=e.renderPreview(layer,{...base,grainStretch:6},view);
assert.deepEqual(b.data,e.render(layer,{...base,grainStretch:6}).data);
assert.notDeepEqual(a.data,b.data);
console.log('PASS stretched crops match full renders and the cached overview respects stretch');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=3;u.screenMode.fire('change');
  u.grainStretchN.value='6';u.grainStretchN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'grain',grainStretch:6}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Grain 2.5px S1 X6');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'grain',grainStretch:6}).data]);
  u.reset.fire();assert.equal(u.grainStretchN.value,'1');
  output(u,0);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Grain 2.5px S1');
  console.log('PASS the stretch slider drives proofs, names and masks, and Reset returns to 1');
})().catch(e=>{console.error(e);process.exitCode=1;});
