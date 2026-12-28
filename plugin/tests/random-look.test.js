'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="lookRedo"[^]*id="lookRandom"[^]*id="pairControls"/);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  const order=['dot','solid','line','grain','threshold','pair','gradient','cmyk','dither','thermal','print','xerox','hatch','circle','ray','stipple'];
  const seen=new Set();
  for(let k=0;k<40;k++){
    u.lookRandom.fire();
    const screen=order[u.screenMode.selectedIndex];
    assert(!['solid','pair','gradient','cmyk'].includes(screen),screen);
    seen.add(screen);
    assert.match(u.status.textContent,/隨機外觀：\S+( [\d.]+px)?。不喜歡可按 ↶ Undo/);
    // Only screens drawn with a size name one.
    assert.equal(/px/.test(u.status.textContent),!['threshold','print','xerox','ray'].includes(screen),u.status.textContent);
    const spacing=Number(u.spacingN.value);assert(spacing>=4&&spacing<=14,String(spacing));
  }
  assert(seen.size>=5,[...seen].join());
  console.log('PASS Random Look picks single screens with spacing 4-14 px and names the pick');

  // One click is one Undo step; ink and tone stay.
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  u.contrastN.value='33';u.contrastN.fire('change');
  const before=u.spacingN.value;
  u.lookRandom.fire();assert.equal(u.contrastN.value,'33');
  u.lookUndo.fire();assert.equal(u.screenMode.selectedIndex,0);assert.equal(u.spacingN.value,before);assert.equal(u.contrastN.value,'33');
  u.lookUndo.fire();assert.equal(u.contrastN.value,'20');
  // In CMYK 🎲 keeps the mode.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');u.lookRandom.fire();assert.equal(u.screenMode.selectedIndex,7);
  console.log('PASS one Random Look is one Undo step, keeps tone, and keeps CMYK as CMYK');
})().catch(e=>{console.error(e);process.exitCode=1;});
