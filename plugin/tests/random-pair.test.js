'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  assert.equal(u.lookRandom.attributes['aria-disabled'],'false');
  const plateOrder=['dot','line','grain','stipple','circle','ray','hatch','dither'],screens=new Set(),styles=new Set();
  for(let k=0;k<40;k++){
    u.lookRandom.fire();
    const m=/隨機雙色：(\w+) · A (\S+) B (\S+) (\d+)px。不喜歡可按 ↶ Undo/.exec(u.status.textContent);
    assert(m,u.status.textContent);styles.add(m[1]);
    assert.equal(u.screenMode.selectedIndex,5);
    const spacing=Number(m[4]);assert(spacing>=4&&spacing<=12,String(spacing));
    // Both plates share the spacing; their angles are 30-60 degrees apart.
    u.plateA.fire();const a=Number(u.angleN.value);assert.equal(u.spacingN.value,m[4]);screens.add(plateOrder[u.plateScreen.selectedIndex]);
    u.plateB.fire();const b=Number(u.angleN.value);assert.equal(u.spacingN.value,m[4]);screens.add(plateOrder[u.plateScreen.selectedIndex]);
    const gap=((b-a)%180+180)%180;assert([30,45,60].includes(gap),a+' '+b);
  }
  assert(styles.size>=3,[...styles].join());assert(screens.size>=4,[...screens].join());
  assert(!screens.has('circle')&&!screens.has('ray'));
  console.log('PASS Random Two Color picks a style, plate screens, a shared spacing and angles 30-60 degrees apart');

  // One click is one Two Color undo step.
  u.plateA.fire();const before=[u.spacingN.value,u.angleN.value,u.plateScreen.selectedIndex];
  u.lookRandom.fire();u.lookUndo.fire();
  u.plateA.fire();assert.deepEqual([u.spacingN.value,u.angleN.value,u.plateScreen.selectedIndex],before);
  console.log('PASS one Random Two Color is one undo step');
})().catch(e=>{console.error(e);process.exitCode=1;});
