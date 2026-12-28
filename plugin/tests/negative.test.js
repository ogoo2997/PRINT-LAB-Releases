'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html}=require('./fixtures/panel');
const ramp={mode:'layer',width:256,height:24};
ramp.luma=Uint8Array.from({length:256*24},(_,i)=>i%256);
ramp.alpha=Uint8Array.from({length:256*24},(_,i)=>i<256*2?0:255);
const flipped={...ramp,luma:ramp.luma.map(v=>255-v)};
assert.deepEqual([e.DEFAULTS.invert,e.settings({invert:true}).invert,e.settings({invert:'yes'}).invert,e.settings({invert:1}).invert],[false,true,false,false]);
for(const l of [0,40,128,200,255]){
  const p=e.settings({contrast:15,gamma:130,density:90});
  assert.equal(e.tone(l/255,{...p,invert:true}),e.tone(1-l/255,p));
}
console.log('PASS negative is a strict boolean and inverts the light before tone controls');

// Every tone-driven screen prints the negative exactly like a flipped source.
for(const opts of [{},{spacing:3},{dotShape:'square',spacing:9},{screen:'line',angle:30},{screen:'hatch'},{screen:'circle',arms:2},{screen:'ray'},
  {screen:'grain'},{screen:'dither',ditherCell:2},{screen:'dither',ditherPattern:'blue'},{screen:'thermal',fade:40},{screen:'print',printLevels:3,printSpread:1},
  {screen:'xerox',copyGen:3},{spacing:6,mottle:30,bleed:20}]){
  assert.deepEqual(e.renderMask(ramp,{...opts,invert:true}).data,e.renderMask(flipped,opts).data,JSON.stringify(opts));
}
console.log('PASS 14 dot, line, radial, grain, dither, thermal, screen print, photocopy and ink texture masks match a flipped source');

// Threshold has no tone curve: the negative inks pixels at or above the cutoff.
for(const opts of [{threshold:128},{threshold:60,toner:50}]){
  const pos=e.renderMask(ramp,{screen:'threshold',...opts}).data,neg=e.renderMask(ramp,{screen:'threshold',...opts,invert:true}).data;
  for(let i=0;i<pos.length;i++)assert.equal(neg[i],ramp.alpha[i]&&!pos[i]?255:0);
}
assert.deepEqual(e.renderMask(ramp,{screen:'solid',invert:true}).data,e.renderMask(ramp,{screen:'solid'}).data);
console.log('PASS the threshold negative is the exact complement inside the layer, and Solid Ink ignores it');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="negative"[^>]*role="button"/);
  const f=fixture({selection:true}),u=f.els;
  u.negative.fire('click');
  assert.match(u.negative.textContent,/^✓ 反相/);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{invert:true}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Neg');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{invert:true}).data]);
  u.screenMode.selectedIndex=4;u.screenMode.fire('change');
  assert.equal(u.negativeRow.style.display,'flex');
  assert.match(u.negative.textContent,/^✓/);
  u.reset.fire();assert.doesNotMatch(u.negative.textContent,/✓/);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  assert.doesNotMatch(u.negative.textContent,/✓/);u.negative.fire('keydown',{key:'Enter'});assert.match(u.negative.textContent,/^✓/);
  for(const i of [1,5,6,7]){u.screenMode.selectedIndex=i;u.screenMode.fire('change');assert.equal(u.negativeRow.style.display,'none',i);}
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  u.reset.fire();assert.doesNotMatch(u.negative.textContent,/✓/);
  console.log('PASS the Negative button marks itself, drives proofs, names and masks, hides for solid and multi-ink screens and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
