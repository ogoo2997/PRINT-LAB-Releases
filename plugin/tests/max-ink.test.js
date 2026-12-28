'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
// Max Ink caps coverage: 100 is off, 50 to 100 limits the darkest tones.
assert.equal(e.DEFAULTS.maxInk,100);
assert.deepEqual([100,85.4,20,140,'x'].map(v=>e.settings({maxInk:v}).maxInk),[100,85,50,100,100]);
const base=e.settings({contrast:0});
for(let l=0;l<=255;l++)assert.equal(e.tone(l/255,{...base,maxInk:100}),e.tone(l/255,base));
for(const m of [50,70,90]){
  const p={...base,maxInk:m};let last=-1;
  for(let l=255;l>=0;l--){
    const t=e.tone(l/255,p),plain=e.tone(l/255,base);
    assert(t>=last);last=t;
    assert.equal(t,Math.min(plain,m/100));
  }
  assert.equal(e.tone(0,p),m/100);
}
// The cap applies after posterize, so the top step is limited too, and a
// missing field (old saved settings) means no cap.
assert.equal(e.tone(0,{...base,posterize:3,maxInk:80}),.8);
assert.equal(e.tone(.5,{...base,posterize:3,maxInk:80}),.5);
const {maxInk,...old}=base;assert.equal(e.tone(0,old),1);
console.log('PASS max ink is off at 100, caps coverage at 50 to 100 % after posterize and keeps lighter tones');

// A solid black prints open dots on every tone-driven screen.
const W=64,H=64,n=W*H;
const black={mode:'layer',width:W,height:H,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
const mean=d=>d.reduce((a,b)=>a+b,0)/d.length/255;
for(const opts of [{},{screen:'line'},{screen:'grain'},{screen:'dither'},{screen:'stipple'},{screen:'dither',ditherPattern:'floyd'}]){
  const full=e.renderMask(black,{...opts,contrast:0}).data,capped=e.renderMask(black,{...opts,contrast:0,maxInk:70}).data;
  assert(mean(full)>.97,JSON.stringify(opts));
  assert(Math.abs(mean(capped)-.7)<.06,JSON.stringify(opts)+' '+mean(capped));
}
assert.deepEqual(e.renderMask(black,{screen:'threshold',maxInk:60}).data,e.renderMask(black,{screen:'threshold'}).data);
console.log('PASS solid black prints about max ink coverage on dot, line, grain, dither, stipple and diffusion, and threshold ignores it');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="posterize"[^]*id="maxInk" min="50" max="100"[^]*id="colorDetail"/);
  const f=fixture({selection:true}),u=f.els;
  u.maxInkN.value='60';u.maxInkN.fire('change');
  assert.equal(u.maxInk.value,60);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{maxInk:60}).data]);
  u.reset.fire();assert.equal(u.maxInkN.value,'100');
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  v.screenMode.selectedIndex=5;v.screenMode.fire('change');await load(g);
  v.maxInk.value=75;v.maxInk.fire('input');
  for(let i=0;i<300&&g.stats.encodes<2;i++)await wait(5);
  await wait(10);
  assert.doesNotMatch(v.pairClassic.textContent,/✓/);
  v.plateB.fire();assert.equal(v.maxInkN.value,'100');
  v.plateA.fire();assert.equal(v.maxInkN.value,'75');
  v.reset.fire();assert.equal(v.maxInkN.value,'100');assert.match(v.pairClassic.textContent,/✓/);
  console.log('PASS the Max Ink slider drives the proof, saves per Two Color plate, unmarks the style and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
