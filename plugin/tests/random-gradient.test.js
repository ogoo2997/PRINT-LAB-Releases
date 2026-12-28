'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');
const lightness=hex=>{
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b);
  return (max+min)/2;
};
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  u.mapblackPointN.value='20';u.mapblackPointN.fire('change');
  assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  const levels=new Set();
  for(let k=0;k<30;k++){
    u.lookRandom.fire();
    const m=/隨機漸層：(#[0-9A-F]{6}) → (#[0-9A-F]{6}) → (#[0-9A-F]{6}) · 色階 (\S+)。不喜歡可按 ↶ Undo/.exec(u.status.textContent);
    assert(m,u.status.textContent);levels.add(m[4]);
    // Dark, mid and light stops, shown on the stop swatches.
    const [dark,mid,light]=[m[1],m[2],m[3]].map(lightness);
    assert(dark<.25&&mid>.4&&mid<.62&&light>.84,[dark,mid,light].join());
    assert.deepEqual([0,1,2].map(i=>u['stop'+i+'Mark'].style.backgroundColor),[m[1],m[2],m[3]]);
    const midpoint=Number(u.mapmidpointN.value);assert(midpoint>=35&&midpoint<=65,String(midpoint));
    assert.equal(u.mapblackPointN.value,'20');
  }
  assert(levels.size>=3,[...levels].join());
  console.log('PASS Random gradient picks dark, mid and light stops, a midpoint and levels, and keeps the black point');
  const before=[0,1,2].map(i=>u['stop'+i+'Mark'].style.backgroundColor);
  u.lookRandom.fire();u.lookUndo.fire();
  assert.deepEqual([0,1,2].map(i=>u['stop'+i+'Mark'].style.backgroundColor),before);
  // Two presses in a row change the same keys but stay two steps.
  u.lookRandom.fire();const first=[0,1,2].map(i=>u['stop'+i+'Mark'].style.backgroundColor);
  u.lookRandom.fire();u.lookUndo.fire();
  assert.deepEqual([0,1,2].map(i=>u['stop'+i+'Mark'].style.backgroundColor),first);
  console.log('PASS each Random gradient is its own undo step, even twice in a row');
})().catch(e=>{console.error(e);process.exitCode=1;});
