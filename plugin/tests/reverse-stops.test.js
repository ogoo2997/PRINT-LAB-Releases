'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
const w=20,h=16,src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>i*13%256),alpha:new Uint8Array(w*h).fill(255)};
(async()=>{
  assert.match(html,/id="stop2"[^]*id="mapReverse"[^]*id="mapLevels"/);
  const f=fixture({selection:true,pixels:{w,h,n:3,data:Uint8Array.from({length:w*h*3},(_,i)=>src.luma[(i/3)|0])}}),u=f.els;
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  const [dark,mid,light]=e.gradientDefaults().colors;
  assert.equal(u.ink.value,dark);
  const before=f.stats.encodes;
  u.mapReverse.fire();
  // The selected shadow stop now holds the light colour; the marks follow.
  assert.equal(u.ink.value,light);assert.match(u.stop0Text.textContent,/^✓ 暗部/);
  assert.equal(u.stop0Mark.style.backgroundColor,light);assert.equal(u.stop1Mark.style.backgroundColor,mid);assert.equal(u.stop2Mark.style.backgroundColor,dark);
  u.stop2.fire();assert.equal(u.ink.value,dark);
  for(let i=0;i<300&&f.stats.encodes<before+1;i++)await wait(5);
  await wait(10);
  assert.deepEqual([...f.stats.preview],[...e.renderGradient(src,{...e.gradientDefaults(),colors:[light,mid,dark]}).data]);
  console.log('PASS Reverse swaps the shadow and highlight stops, keeps the midtone and redraws the preview');
  u.mapReverse.fire('keydown',{key:'Enter'});
  assert.equal(u.ink.value,light);assert.equal(u.stop0Mark.style.backgroundColor,dark);
  // Reset restores the defaults; other screens ignore the button.
  u.reset.fire();assert.equal(u.stop0Mark.style.backgroundColor,dark);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  const ink=u.ink.value;u.mapReverse.fire();assert.equal(u.ink.value,ink);
  console.log('PASS a second press restores the order, Enter works, and only Gradient Map reacts');
})().catch(e=>{console.error(e);process.exitCode=1;});
