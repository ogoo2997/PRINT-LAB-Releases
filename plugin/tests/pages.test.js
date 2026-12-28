'use strict';
// Three pages under a preview that stays (v0.6.178): find a style, adjust it,
// or open what was saved. A panel too short to keep the preview scrolls whole.
const assert=require('node:assert/strict');
const {fixture,load,wait,html,read}=require('./fixtures/panel');
const engine=require('../engine/halftone'),roll=require('../engine/random')(engine);
const at=recipe=>roll.recipeList().findIndex(q=>q.recipe===recipe);
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const make=(height,extra)=>{const f=fixture({selection:true,pixels:{w,h,n:3,data},...extra});if(height)f.els.panel.clientHeight=height;return f;};
const settle=async f=>{for(let i=0;i<400&&f.els.previewState.textContent;i++)await wait(5);await wait(20);};
(async()=>{
  // Preview, history and page tabs do not scroll; the pages come next, then the output.
  assert.match(html,/<div id="scrollBody">\s*<div id="stageArea">[^]*?id="previewBox"[^]*?id="historyRow"[^]*?id="pageBar"[^]*?<div id="controls">[^]*?id="styleDetail"[^]*?id="adjustPage"[^]*?id="savedDetail"[^]*?<div id="outputBar">/);
  assert(!html.includes('previewPin'));
  const css=read('styles.css');
  assert.match(css,/#scrollBody\{[^}]*overflow-y:hidden/);assert.match(css,/#adjustPage,#savedDetail\{overflow-y:auto;\}/);assert.match(css,/#recipeRow\{flex:1;min-height:0;[^}]*overflow-y:auto/);
  let f=make(),u=f.els;await load(f);
  assert.equal(u.scrollBody.style.overflowY||'','');assert.equal(u.previewBox.style.height||'','');
  console.log('PASS the preview stays and only the page under it scrolls');

  // Short: the whole panel scrolls. Between: a lower preview, still in view.
  for(const [height,body,box,flex] of [[700,'','',''],[620,'','150px',''],[560,'auto','','none'],[440,'auto','','none'],[360,'auto','','none']]){
    f=make(height);u=f.els;await load(f);
    assert.equal(u.scrollBody.style.overflowY||'',body,String(height));assert.equal(u.previewBox.style.height||'',box,String(height));
    for(const id of ['controls','styleDetail','adjustPage','savedDetail','recipeRow'])assert.equal(u[id].style.flex||'',flex,height+' '+id);
    assert.equal(u.recipeRow.style.maxHeight||'',flex?'285px':'');
  }
  // Made taller again, it goes back.
  u.panel.clientHeight=700;u.adjustToggle.fire();
  assert.equal(u.scrollBody.style.overflowY,'');assert.equal(u.adjustPage.style.flex,'');assert.equal(u.recipeRow.style.maxHeight,'');
  console.log('PASS a short panel scrolls whole, a snug one keeps a lower preview, and both follow the height');

  // Adjust opens on what makes the look until a group is picked by hand.
  f=make();u=f.els;await load(f);
  u.adjustToggle.fire();assert.equal(u.screenDetail.style.display,'flex');
  u.styleToggle.fire();u['recipe'+at('neon')].fire();u.adjustToggle.fire();
  assert.equal(u.effectDetail.style.display,'flex');assert.equal(u.fxGroup_glow.style.display,'flex');
  u.styleToggle.fire();u['recipe'+at('comic')].fire();u.adjustToggle.fire();assert.equal(u.screenDetail.style.display,'flex');
  u.toneToggle.fire();u.styleToggle.fire();u['recipe'+at('neon')].fire();u.adjustToggle.fire();
  assert.equal(u.toneDetail.style.display,'flex');assert.match(u.effectToggle.textContent,/•/);
  await settle(f);
  console.log('PASS Adjust opens on the effects of a style that has them, and stays where it was put after that');

  // The style in use comes into view; one already in view does not move.
  f=make();u=f.els;await load(f);
  const chip=u['recipe'+at('neon')];Object.assign(u.recipeRow,{offsetTop:400,clientHeight:150,scrollTop:0});Object.assign(chip,{offsetTop:900,offsetHeight:60});
  chip.fire();await wait(5);assert.equal(u.recipeRow.scrollTop,0);
  u.styleToggle.fire();await wait(5);assert.equal(u.recipeRow.scrollTop,440);
  u.recipeRow.scrollTop=480;u.styleToggle.fire();await wait(5);assert.equal(u.recipeRow.scrollTop,480);
  await settle(f);
  console.log('PASS the style in use is brought into view without moving one that is');

  // Organic dots show and redraw their seed on the dot screen (OD3).
  f=make(0,{width:120,height:90,pixels:{w:120,h:90,n:3,data:new Uint8Array(120*90*3).fill(120)}});u=f.els;await load(f);
  assert.equal(u.patternRow.style.display,'none');
  u.spacing.value='1000';u.spacing.fire('input');
  u.organic.value='90';u.organic.fire('input');assert.equal(u.patternRow.style.display,'flex');assert.match(u.patternName.textContent,/^排列種子 \d+$/);
  await wait(250);await settle(f);
  const before=Buffer.from(f.stats.preview);u.patternDice.fire();await wait(250);await settle(f);
  assert(!before.equals(Buffer.from(f.stats.preview)));
  u.organic.value='0';u.organic.fire('input');assert.equal(u.patternRow.style.display,'none');await settle(f);
  console.log('PASS organic dots offer New Pattern on the dot screen');
})().catch(e=>{console.error(e);process.exitCode=1;});
