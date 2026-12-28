'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
// Posterize is off at 0 (and 1), otherwise 2 to 16 evenly spaced coverages.
assert.equal(e.DEFAULTS.posterize,0);
assert.deepEqual([0,1,2,7.6,40,-3,'x'].map(v=>e.settings({posterize:v}).posterize),[0,0,2,8,16,0,0]);
const base=e.settings({contrast:0});
for(let l=0;l<=255;l++)assert.equal(e.tone(l/255,{...base,posterize:0}),e.tone(l/255,base));
for(const n of [2,3,5,16]){
  const p={...base,posterize:n},seen=new Set();
  let last=-1;
  for(let l=255;l>=0;l--){
    const t=e.tone(l/255,p);seen.add(t);
    assert(t>=last);last=t;
    assert(Math.abs(t-e.tone(l/255,base))<=.5/(n-1)+1e-12);
  }
  assert.equal(seen.size,n);assert(seen.has(0)&&seen.has(1));
}
const both={...base,dotGain:25,posterize:3};
assert.equal(e.tone(.5,both),1);assert.equal(e.tone(.5,{...base,posterize:3}),.5);
console.log('PASS posterize is off at 0, snaps coverage to n evenly spaced steps including paper and solid, and follows dot gain');

// A ramp prints exactly n flat bands on every tone-driven screen.
const W=256,H=32,n=W*H;
const ramp={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>i%W),alpha:new Uint8Array(n).fill(255)};
for(const opts of [{},{screen:'line'},{screen:'grain'},{screen:'dither'},{screen:'hatch'}]){
  const a=e.renderMask(ramp,{...opts,contrast:0,posterize:4}).data,b=e.renderMask(ramp,{...opts,contrast:0}).data;
  assert.notDeepEqual(a,b,JSON.stringify(opts));
  assert.deepEqual(e.renderMask(ramp,{...opts,posterize:1}).data,e.renderMask(ramp,opts).data);
}
const flat=v=>({...ramp,luma:new Uint8Array(n).fill(v)});
for(const opts of [{},{screen:'line'},{screen:'grain'}])
  assert.deepEqual(e.renderMask(flat(100),{...opts,contrast:0,posterize:3}).data,e.renderMask(flat(140),{...opts,contrast:0,posterize:3}).data);
assert.deepEqual(e.renderMask(ramp,{screen:'threshold',posterize:3}).data,e.renderMask(ramp,{screen:'threshold'}).data);
console.log('PASS dot, line, grain, dither and hatch masks band the ramp, nearby greys share one step, and threshold ignores it');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="dotGain"[^]*id="posterize" min="0" max="16"[^]*id="colorDetail"/);
  const f=fixture({selection:true}),u=f.els;
  u.posterizeN.value='3';u.posterizeN.fire('change');
  assert.equal(u.posterize.value,3);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{posterize:3}).data]);
  u.reset.fire();assert.equal(u.posterizeN.value,'0');
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  v.screenMode.selectedIndex=5;v.screenMode.fire('change');await load(g);
  v.posterize.value=4;v.posterize.fire('input');
  for(let i=0;i<300&&g.stats.encodes<2;i++)await wait(5);
  await wait(10);
  assert.doesNotMatch(v.pairClassic.textContent,/✓/);
  v.plateB.fire();assert.equal(v.posterizeN.value,'0');
  v.plateA.fire();assert.equal(v.posterizeN.value,'4');
  v.reset.fire();assert.equal(v.posterizeN.value,'0');assert.match(v.pairClassic.textContent,/✓/);
  console.log('PASS the Posterize slider drives the proof, saves per Two Color plate, unmarks the style and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
