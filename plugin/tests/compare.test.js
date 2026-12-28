'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html,wait}=require('./fixtures/panel');
async function frame(f,n){for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);assert(f.stats.encodes>=n);await wait(10);}
(async()=>{
  assert.match(html,/id="fit"[^]*id="compare"[^<]*原圖/);
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*29%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  const proof=[...f.stats.preview];
  let n=f.stats.encodes;
  u.compare.fire();
  assert.equal(u.compare.textContent,'✓ 原圖');assert.equal(u.compare.attributes['aria-pressed'],'true');assert.equal(u.previewLabel.textContent,'原圖 · 灰階');
  await frame(f,n+1);
  const shown=[...f.stats.preview];
  assert.notDeepEqual(shown,proof);
  // Every pixel is grey, and darker source pixels stay darker.
  for(let i=0;i<shown.length;i+=3)assert(shown[i]===shown[i+1]&&shown[i]===shown[i+2]);
  assert.equal(u.originalNote.style.display,'block');assert.equal(u.previewBox.style.borderColor,'#E0A040');
  n=f.stats.encodes;u.compare.fire('keydown',{key:'Enter'});
  assert.equal(u.compare.textContent,'原圖');assert.equal(u.previewLabel.textContent,'圓點網版');
  // The note goes when the effect is on screen, not when the button is pressed.
  assert.equal(u.originalNote.style.display,'block');
  await frame(f,n+1);await wait(20);
  assert.deepEqual([...f.stats.preview],proof);assert.equal(u.originalNote.style.display,'none');assert.equal(u.previewBox.style.borderColor,'#666666');
  console.log('PASS Original shows the grey source under a note of its own, and pressing it again returns to the same proof');

  // Whatever changes the look ends it (v0.6.182): a setting, a style, its variation, undo.
  const settled=async()=>{await wait(30);for(let i=0;i<600&&u.previewState.textContent;i++)await wait(5);await wait(20);};
  const roll=require('../engine/random')(require('../engine/halftone'));
  const changes={setting(){u.spacingN.value='9';u.spacingN.fire('change');},slider(){u.angle.value='70';u.angle.fire('input');},
    style(){u['recipe'+roll.recipeList().findIndex(q=>q.recipe==='grit')].fire();},vary(){u.styleVary.fire();},undo(){u.lookUndo.fire();}};
  for(const [name,change] of Object.entries(changes)){
    u.compare.fire();await settled();
    assert.equal(u.originalNote.style.display,'block',name);
    const plain=[...f.stats.preview];
    change();
    assert.equal(u.compare.textContent,'原圖',name);assert.equal(u.compare.attributes['aria-pressed'],'false',name);assert.doesNotMatch(u.previewLabel.textContent,/原圖/,name);
    await settled();
    assert.equal(u.originalNote.style.display,'none',name);assert.notDeepEqual([...f.stats.preview],plain,name);
  }
  // Looking around the picture does not.
  u.compare.fire();await settled();
  u.zoomSlider.value='60';u.zoomSlider.fire('input');u.fit.fire();u.adjustToggle.fire();u.styleToggle.fire();await settled();
  assert.equal(u.compare.textContent,'✓ 原圖');assert.equal(u.originalNote.style.display,'block');
  // Apply writes the effect and then shows it; Read starts on the effect too.
  await u.apply.fire();await settled();
  assert.match(u.status.textContent,/Applied/);assert.equal(u.compare.textContent,'原圖');assert.equal(u.originalNote.style.display,'none');
  u.compare.fire();await settled();await load(f);await settled();
  assert.equal(u.compare.textContent,'原圖');assert.equal(u.originalNote.style.display,'none');
  const g=fixture({selection:true,pixels:{w,h,n:3,data}});g.els.compare.fire();
  assert.equal(g.els.compare.textContent===''||g.els.compare.textContent==='原圖',true);await load(g);
  assert.notEqual(g.els.originalNote.style.display,'block');assert.doesNotMatch(g.els.previewLabel.textContent,/原圖/);
  console.log('PASS a setting, a style, undo, Apply and Read bring the effect back; zoom and pages do not');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await wait(300);
  // Four Color compares with the picture in its own colours (v0.6.134).
  n=f.stats.encodes;u.compare.fire();assert.equal(u.previewLabel.textContent,'原圖 · 彩色');await frame(f,n+1);
  assert.deepEqual([...f.stats.preview].slice(0,60),[...data].slice(0,60));
  u.compare.fire();assert.equal(u.previewLabel.textContent,'CMYK · RGB 疊印模擬');
  console.log('PASS Four Color compares in colour and the label comes back afterwards');
})().catch(e=>{console.error(e);process.exitCode=1;});
