'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
assert.equal(e.DEFAULTS.minDot,0);
assert.deepEqual([-2,'x',7.6,50].map(v=>e.settings({minDot:v}).minDot),[0,0,8,20]);
const base=e.settings({contrast:0});
for(let l=0;l<=255;l++)assert.equal(e.tone(l/255,{...base,minDot:0}),e.tone(l/255,base));
for(const m of [3,10,20]){
  const p={...base,minDot:m};
  let last=-1;
  for(let l=255;l>=0;l--){
    const t=e.tone(l/255,p),plain=e.tone(l/255,base);
    assert(t>=last);last=t;
    if(plain<m/100)assert.equal(t,0);
    else if(plain>1-m/100)assert.equal(t,1);
    else assert.equal(t,plain);
  }
}
assert.equal(e.tone(.5,{...base,minDot:20,posterize:3}),.5);
assert.equal(e.tone(.85,{...base,minDot:20}),0);
console.log('PASS min dot drops tones below it to paper, fills tones above 100% minus it, keeps the rest and stays monotonic');

// Highlights vanish and deep shadows close on a ramp, on every tone screen.
const W=256,H=24,n=W*H;
const ramp={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>i%W),alpha:new Uint8Array(n).fill(255)};
for(const opts of [{},{screen:'line'},{screen:'grain'},{screen:'dither'},{dotShape:'square',spacing:8}]){
  const m=e.renderMask(ramp,{...opts,contrast:0,minDot:10}).data;
  for(let y=0;y<H;y++){
    for(let x=236;x<W;x++)assert.equal(m[y*W+x],0,JSON.stringify(opts)+' light '+x);
  }
  assert.notDeepEqual(m,e.renderMask(ramp,{...opts,contrast:0}).data);
}
assert.deepEqual(e.renderMask(ramp,{screen:'threshold',minDot:15}).data,e.renderMask(ramp,{screen:'threshold'}).data);
console.log('PASS dot, line, grain, dither and square masks drop the lightest tenth of the ramp, and threshold ignores min dot');

(async()=>{
  assert.match(html,/id="dotGain"[^]*id="minDot" min="0" max="20"[^]*id="posterize"/);
  const f=fixture({selection:true}),u=f.els;
  u.minDotN.value='12';u.minDotN.fire('change');
  assert.equal(u.minDot.value,12);
  u.reset.fire();assert.equal(u.minDotN.value,'0');
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  v.screenMode.selectedIndex=7;v.screenMode.fire('change');await load(g);
  v.process0.fire();v.minDot.value=6;v.minDot.fire('input');
  assert.match(v.presetCustom.textContent,/✓/);
  v.process3.fire();assert.equal(v.minDotN.value,'0');
  v.process0.fire();assert.equal(v.minDotN.value,'6');
  for(let i=0;i<300&&g.stats.encodes<2;i++)await wait(5);
  await wait(10);
  const expected=e.cmykDefaults();expected[0].minDot=6;
  const color={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  assert.deepEqual([...g.stats.preview],[...e.renderCmyk(color,expected).data]);
  v.reset.fire();assert.equal(v.minDotN.value,'0');
  console.log('PASS the Min Dot slider follows each CMYK ink, drives the proof, marks Custom and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
