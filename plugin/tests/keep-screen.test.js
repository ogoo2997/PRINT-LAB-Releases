'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
(async()=>{
  assert.match(html,/id="styleLockScreen"[^>]*aria-pressed="false"[^>]*>網版<\/div>[^]*id="lookRandom"/);
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  const order=['dot','solid','line','grain','threshold','pair','gradient','cmyk','dither','thermal','print','xerox','hatch','circle','ray','stipple'];
  // Single screen: Keep holds the screen, spacing still changes.
  u.screenMode.selectedIndex=order.indexOf('hatch');u.screenMode.fire('change');
  u.styleLockScreen.fire();
  assert.equal(u.styleLockScreen.attributes['aria-pressed'],'true');assert.equal(u.styleLockScreen.textContent,'網版');
  const spacings=new Set();
  for(let k=0;k<20;k++){
    u.lookRandom.fire();
    assert.equal(order[u.screenMode.selectedIndex],'hatch');
    assert.match(u.status.textContent,/隨機外觀（保留網版）：交叉線 \d+px。不喜歡可按 ↶ Undo/);
    spacings.add(u.spacingN.value);
  }
  assert(spacings.size>=3,[...spacings].join());
  u.screenMode.selectedIndex=order.indexOf('solid');u.screenMode.fire('change');
  u.lookRandom.fire();assert.equal(order[u.screenMode.selectedIndex],'solid');assert.match(u.status.textContent,/保留網版）：實色/);
  console.log('PASS Keep holds the single screen while Random varies its settings');

  // Two Color: each plate keeps its own screen.
  const plateOrder=['dot','line','grain','stipple','circle','ray','hatch','dither'];
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  u.plateA.fire();u.plateScreen.selectedIndex=plateOrder.indexOf('ray');u.plateScreen.fire('change');
  u.plateB.fire();u.plateScreen.selectedIndex=plateOrder.indexOf('circle');u.plateScreen.fire('change');
  const styles=new Set();
  for(let k=0;k<12;k++){
    u.lookRandom.fire();
    const m=/隨機雙色（保留網版）：(\S+) · A 放射線 B 同心圓 \d+px/.exec(u.status.textContent);assert(m,u.status.textContent);styles.add(m[1]);
    u.plateA.fire();assert.equal(plateOrder[u.plateScreen.selectedIndex],'ray');
    u.plateB.fire();assert.equal(plateOrder[u.plateScreen.selectedIndex],'circle');
  }
  assert(styles.size>=2,[...styles].join());
  console.log('PASS Keep holds each Two Color plate screen');

  // CMYK: all plates take the edited plate's screen.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await load(f);
  u.process0.fire();u.plateScreen.selectedIndex=plateOrder.indexOf('line');u.plateScreen.fire('change');
  for(let k=0;k<8;k++){
    u.lookRandom.fire();
    assert.match(u.status.textContent,/隨機四色（保留網版）：\w+ · 線條 \d+px/);
    for(let i=0;i<4;i++){u['process'+i].fire();assert.equal(plateOrder[u.plateScreen.selectedIndex],'line');}
    u.process0.fire();
  }
  console.log('PASS Keep holds the CMYK plate screen');

  // Gradient Map: levels and grain stay, the stops change.
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await load(f);
  u.mapLevels.selectedIndex=2;u.mapLevels.fire('change');u.mapgrainN.value='15';u.mapgrainN.fire('change');
  const levels=u.mapLevels.selectedIndex,colors=new Set();
  for(let k=0;k<8;k++){
    u.lookRandom.fire();
    assert.match(u.status.textContent,/隨機漸層（保留網版）：/);
    assert.equal(u.mapLevels.selectedIndex,levels);assert.equal(u.mapgrainN.value,'15');colors.add(u.stop0Mark.style.backgroundColor);
  }
  assert(colors.size>=3,[...colors].join());
  // Off again: Random may change the levels.
  u.styleLockScreen.fire();assert.equal(u.styleLockScreen.attributes['aria-pressed'],'false');assert.equal(u.styleLockScreen.textContent,'網版');
  const seen=new Set();for(let k=0;k<20;k++){u.lookRandom.fire();seen.add(u.mapLevels.selectedIndex);}
  assert(seen.size>=2,[...seen].join());
  console.log('PASS Keep holds gradient levels and grain, and turns off again');
})().catch(e=>{console.error(e);process.exitCode=1;});
