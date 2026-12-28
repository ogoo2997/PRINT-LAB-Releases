'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  const plateOrder=['dot','line','grain','stipple','circle','ray','hatch','dither'],styles=new Set(),screens=new Set();
  for(let k=0;k<40;k++){
    u.lookRandom.fire();
    const m=/隨機四色：(\w+) · (\S+) (\d+)px · 黑版 (\d+)。不喜歡可按 ↶ Undo/.exec(u.status.textContent);
    assert(m,u.status.textContent);styles.add(m[1]);
    const black=Number(m[4]);assert(black>=40&&black<=100&&black%10===0,m[4]);assert.equal(u.blackGenN.value,m[4]);
    const preset=e.cmykPreset(m[1]==='News'?'Newsprint':m[1]).inks;
    // All four plates share the screen and spacing and keep the preset's
    // ink and angle.
    let screen=null;
    for(let i=0;i<4;i++){
      u['process'+i].fire();
      assert.equal(u.spacingN.value,m[3]);assert.equal(u.ink.value,preset[i].ink);assert.equal(u.angleN.value,String(preset[i].angle));
      const s=plateOrder[u.plateScreen.selectedIndex];if(screen===null)screen=s;assert.equal(s,screen);
    }
    screens.add(screen);
  }
  assert(styles.size>=3,[...styles].join());assert(screens.size>=3,[...screens].join());
  console.log('PASS Random CMYK picks a preset, one plate screen and spacing for all plates, and a black generation');
  u.process0.fire();
  const before=[u.spacingN.value,u.ink.value,u.blackGenN.value];
  u.lookRandom.fire();u.lookRandom.fire();u.lookUndo.fire();u.lookUndo.fire();
  u.process0.fire();assert.deepEqual([u.spacingN.value,u.ink.value,u.blackGenN.value],before);
  console.log('PASS each Random CMYK is one undo step');
})().catch(e=>{console.error(e);process.exitCode=1;});
