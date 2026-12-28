'use strict';
// v0.6.111 style library in the panel (rearranged in v0.6.167): Random Style draws a full round without repeats, Vary keeps the
// style, eight Keep items, 100 styles of history with hand changes kept,
// and Random Color on its own. Only the panel preview changes.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const roll=require('../engine/random')(e);
const {fixture,load,html}=require('./fixtures/panel');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const pressed=el=>el.attributes['aria-pressed']==='true';
const disabled=el=>el.attributes['aria-disabled']==='true';
const names=roll.recipeList().map(r=>r.name);
const drawn=u=>{const m=u.status.textContent.match(/「(.+?)」/);return m&&m[1];};
(async()=>{
  assert.match(html,/id="pageBar"[^>]*>\s*<div id="styleToggle"/);
  assert.match(html,/id="stylePrev"[^]*?id="styleNext"[^]*?<div id="styleDetail" class="page">[^]*?id="styleRandom"[^]*?id="styleVary"[^]*?id="styleLockPaper"[^]*?id="recipe0"/);
  const f=fixture({selection:true,storage,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  // The styles show from the start; the menu counts them (v0.6.178).
  assert.equal(u.styleDetail.style.display,'flex');assert(html.includes('<sp-menu-item selected>全部 '+names.length+' 款</sp-menu-item>'));
  assert(disabled(u.styleVary)&&disabled(u.stylePrev)&&disabled(u.styleNext));
  u.styleVary.fire();assert.match(u.status.textContent,/先按「隨機風格」/);
  for(const item of roll.styleItems)assert.equal(u['styleLock'+item[0].toUpperCase()+item.slice(1)].textContent,roll.styleItemLabels[item]);
  console.log('PASS the style buttons and nine Keep items sit above the library, which shows from the start');

  // SP2: one round draws every style once; the next round goes on.
  const round=[];
  for(let k=0;k<names.length;k++){u.styleRandom.fire();round.push(drawn(u));assert.match(u.status.textContent,/隨機風格：/);}
  assert.deepEqual([...round].sort(),[...names].sort());
  u.styleRandom.fire();assert.notEqual(drawn(u),round.at(-1));
  // History keeps the last 100 styles, so a long round tops out there.
  const kept=Math.min(names.length+1,100);
  assert.match(u.styleState.textContent,new RegExp('^第 '+kept+' / '+kept+' 款：'));
  console.log('PASS Random Style draws all '+names.length+' styles once per round and goes on without repeating');

  // SP3: Vary keeps the style; each style press is one Undo step.
  const style=drawn(u);
  for(let k=0;k<5;k++){u.styleVary.fire();assert.equal(drawn(u),style);assert.match(u.status.textContent,/風格變化：/);}
  const before=u.styleState.textContent;u.lookUndo.fire();u.lookRedo.fire();assert.equal(u.styleState.textContent,before);
  console.log('PASS Vary redraws the details of the same style and Undo and Redo step through it');

  // SP4: history keeps hand changes. Pick Comic Pop, raise its spacing by
  // hand, move to another style and back: the hand value returns.
  const comic=names.indexOf('漫畫網點');
  u['recipe'+comic].fire();
  u.spacingN.value='14';u.spacingN.fire('change');
  assert.match(u.styleState.textContent,/漫畫網點（已手調）$/);
  u['recipe'+names.indexOf('影印小誌')].fire();assert.equal(u.screenMode.selectedIndex,0);
  u.stylePrev.fire();
  assert.equal(u.screenMode.selectedIndex,7);assert.equal(u.spacingN.value,'14');assert.match(u.styleState.textContent,/漫畫網點（已手調）$/);
  u.styleNext.fire();assert.equal(u.screenMode.selectedIndex,0);assert.match(u.status.textContent,/影印小誌/);
  assert(disabled(u.styleNext));
  for(let k=0;k<105;k++)u.styleRandom.fire();
  assert.match(u.styleState.textContent,/^第 100 \/ 100 款：/);
  for(let k=0;k<102;k++)u.stylePrev.fire();
  assert.match(u.styleState.textContent,/^第 1 \/ 100 款：/);assert(disabled(u.stylePrev));
  console.log('PASS the last 100 styles come back with the arrows, hand changes included');

  // SP5: Keep the paper and the colour. Paper: every style keeps the stock.
  // Colour: within Four Color, the inks stay while the screens change.
  u.styleLockPaper.fire();assert(pressed(u.styleLockPaper));assert.equal(u.styleLockPaper.textContent,'紙材');
  u['recipe'+names.indexOf('鮮豔平版')].fire();
  const stock=u.stockName.textContent;
  for(let k=0;k<12;k++){u.styleRandom.fire();assert.equal(u.stockName.textContent,stock);}
  u.styleLockPaper.fire();
  u['recipe'+names.indexOf('鮮豔平版')].fire();u.process0.fire();const ink=u.ink.value;
  u.styleLockColor.fire();assert(pressed(u.styleLockColor));assert(disabled(u.randomColor));
  u['recipe'+names.indexOf('摺疊海報')].fire();u.process0.fire();
  assert.equal(u.ink.value,ink);assert.equal(u.spacingN.value,'5');
  u.styleLockColor.fire();assert(!pressed(u.styleLockColor));
  console.log('PASS Keep Paper holds the stock across styles and Keep Color holds the inks shared with the Random Keep items');

  // SP6: Random Color works on its own from the style panel.
  u.process0.fire();const was=u.ink.value;let changed=false;
  for(let k=0;k<6&&!changed;k++){u.randomColor.fire();u.process0.fire();changed=u.ink.value!==was;}
  assert(changed);assert.equal(u.spacingN.value,'5');
  console.log('PASS Random Color from the style panel changes only the inks');
})().catch(err=>{console.error(err);process.exit(1);});
