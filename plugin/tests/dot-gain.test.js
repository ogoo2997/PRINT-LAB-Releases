'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
// Dot gain is a tone parameter: whole percent from 0 to 25, default 0.
assert.equal(e.DEFAULTS.dotGain,0);
assert.deepEqual([40,-5,'x',12.6,25].map(v=>e.settings({dotGain:v}).dotGain),[25,0,0,13,25]);
const base=e.settings({contrast:0});
for(let l=0;l<=255;l++)assert.equal(e.tone(l/255,{...base,dotGain:0}),e.tone(l/255,base));
for(const g of [5,15,25]){
  const p={...base,dotGain:g};
  let last=-1;
  for(let i=0;i<=1000;i++){
    const plain=1-i/1000,t=e.tone(plain,p),before=e.tone(plain,base);
    assert(t>=before-1e-12&&t>=last-1e-12,`${g} ${i}`);last=t;
  }
  assert.equal(e.tone(1,p),0);assert.equal(e.tone(0,p),1);
  assert(Math.abs(e.tone(.5,p)-(.5+g/100))<1e-12);
}
console.log('PASS dot gain is clamped, 0 changes nothing, it adds exactly its percent at 50%, keeps paper and solid and stays monotonic');

// A flat 50% field prints darker on every tone-driven screen.
const W=64,H=48,n=W*H;
const flat={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(150),alpha:new Uint8Array(n).fill(255)};
const ink=m=>m.data.reduce((a,v)=>a+v,0)/255/n;
for(const opts of [{},{dotShape:'square',spacing:8},{screen:'line'},{screen:'hatch'},{screen:'grain'},{screen:'dither'},{screen:'dither',ditherPattern:'blue'},{screen:'circle'},{screen:'print'}]){
  const plain=e.renderMask(flat,{...opts,contrast:0}),gained=e.renderMask(flat,{...opts,contrast:0,dotGain:20});
  assert(ink(gained)>ink(plain)+.08,JSON.stringify(opts)+' '+ink(plain)+' '+ink(gained));
  assert.deepEqual(e.renderMask(flat,{...opts,dotGain:0}).data,e.renderMask(flat,opts).data);
}
for(const opts of [{threshold:128},{threshold:90,toner:40}])
  assert.deepEqual(e.renderMask(flat,{screen:'threshold',...opts,dotGain:25}).data,e.renderMask(flat,{screen:'threshold',...opts}).data);
console.log('PASS 9 dot, line, hatch, grain, dither, radial and screen print masks gain ink at 20%, and threshold ignores it');

// Each process ink carries its own dot gain.
const tint=Uint8Array.from({length:n*3},(_,i)=>i%3===1?(Math.floor(i/3)%W)*4:230);
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4),alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data:tint}};
const inks=e.cmykDefaults();inks[1].dotGain=18;
const plates=e.processMasks(grey,inks,100),plain=e.processMasks(grey,e.cmykDefaults(),100);
const pair=e.pairDefaults();pair[0].dotGain=18;
assert(ink(e.renderMask(grey,pair[0]))>ink(e.renderMask(grey,e.pairDefaults()[0])));
for(let i=0;i<4;i++){
  if(i===1)assert(ink(plates[i].result)>ink(plain[i].result)+.03);
  else assert.deepEqual(plates[i].result.data,plain[i].result.data);
}
console.log('PASS a process ink with dot gain prints more ink and leaves the other plates unchanged');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="gamma"[^]*id="toneMore"[^]*id="dotGain" min="0" max="25"[^]*id="colorDetail"/);
  const f=fixture({selection:true}),u=f.els;
  u.dotGainN.value='15';u.dotGainN.fire('change');
  assert.equal(u.dotGain.value,15);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{dotGain:15}).data]);
  u.screenMode.selectedIndex=4;u.screenMode.fire('change');
  assert.equal(u.toneControls.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  u.reset.fire();assert.equal(u.dotGainN.value,'0');
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  v.screenMode.selectedIndex=7;v.screenMode.fire('change');await load(g);
  v.process2.fire();v.dotGain.value=12;v.dotGain.fire('input');
  assert.match(v.presetCustom.textContent,/✓/);
  v.process0.fire();assert.equal(v.dotGainN.value,'0');
  v.process2.fire();assert.equal(v.dotGainN.value,'12');
  for(let i=0;i<300&&g.stats.encodes<2;i++)await wait(5);
  await wait(10);
  const expected=e.cmykDefaults();expected[2].dotGain=12;
  const color={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  assert.deepEqual([...g.stats.preview],[...e.renderCmyk(color,expected).data]);
  v.reset.fire();assert.equal(v.dotGainN.value,'0');
  console.log('PASS the Dot Gain slider drives the proof, hides with tone controls, follows each CMYK ink, marks Custom and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
