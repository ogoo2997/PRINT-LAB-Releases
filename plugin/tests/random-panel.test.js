'use strict';
// v0.6.105 Random options in the panel: strength, Keep items, Similar,
// Random Color and favourites. Only the panel preview changes; nothing is
// written to Photoshop.
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
const store=()=>{const slots=new Map();return {slots,getItem:k=>slots.has(k)?slots.get(k):null,setItem:(k,v)=>slots.set(k,String(v))};};
const pixels={w:20,h:16,n:3,data:Uint8Array.from({length:20*16*3},(_,i)=>i*47%256)};
async function open(localStorage){
  const f=fixture({selection:true,localStorage,pixels}),u=f.els;
  await load(f);
  return {f,u};
}
const pressed=el=>el.attributes['aria-pressed']==='true';
(async()=>{
  assert.match(html,/id="pageBar"[^]*?id="styleToggle"[^]*?id="adjustToggle"[^]*?id="lookToggle"[^]*?id="styleLockRow"[^]*?id="detailBar"[^]*?id="randomToggle"/);
  assert.match(html,/<div id="randomDetail" class="detailPanel">[^]*?id="strengthSubtle"[^]*?id="similar"[^]*?id="baseState"/);
  const ls=store();
  let {f,u}=await open(ls);
  // RP1: the section opens alone, Normal is the default.
  assert.equal(u.randomDetail.style.display,'none');
  u.randomToggle.fire();
  assert.equal(u.randomDetail.style.display,'flex');assert.match(html,/id="randomToggle"[^>]*>隨機</);
  assert(pressed(u.strengthNormal));assert(!pressed(u.strengthSubtle));
  assert.equal(u.randomSheet.style.display,'none');
  u.screenToggle.fire();assert.equal(u.randomDetail.style.display,'none');u.randomToggle.fire();
  console.log('PASS Random options open as their own section with Normal selected');

  // RP2: Subtle keeps the screen and stays near the current spacing; one Undo each.
  u.spacingN.value='10';u.spacingN.fire('change');
  u.strengthSubtle.fire();assert(pressed(u.strengthSubtle));
  assert.equal(JSON.parse(ls.slots.get('printlab.random.v1')).strength,'subtle');
  const screen=u.screenMode.selectedIndex;
  for(let k=0;k<20;k++){
    u.lookRandom.fire();
    assert.equal(u.screenMode.selectedIndex,screen);
    const s=Number(u.spacingN.value);assert(s>=8.9&&s<=11.1,s);
    assert.match(u.status.textContent,/隨機微調：/);
    u.lookUndo.fire();assert.equal(u.spacingN.value,'10');
  }
  console.log('PASS Subtle varies around the current look, keeps the screen and is one Undo step');

  // RP3: Keep items. Colour kept while Wild redraws; everything kept stops without a new Undo step.
  u.strengthWild.fire();assert.equal(u.randomSheet.style.display,'flex');
  u.ink.value='#3366AA';u.ink.fire('change');
  u.styleLockColor.fire();assert(pressed(u.styleLockColor));assert.equal(u.styleLockColor.textContent,'配色');
  for(let k=0;k<20;k++){u.lookRandom.fire();assert.equal(u.ink.value,'#3366AA');assert.equal(u.foldN.value,'0');}
  u.styleLockScreen.fire();assert(pressed(u.styleLockScreen));assert.equal(u.styleLockScreen.textContent,'網版');
  u.styleLockScreen.fire();assert.equal(u.styleLockScreen.textContent,'網版');
  // Include Old Sheet lets Wild add a sheet.
  u.randomSheet.fire();assert(pressed(u.randomSheet));
  let sheets=0;for(let k=0;k<30;k++){u.lookRandom.fire();if(u.sheetToggle.textContent.endsWith('•'))sheets++;u.lookUndo.fire();}
  assert(sheets>5,'sheets '+sheets);
  for(const id of ['styleLockScreen','styleLockDot','styleLockTone','styleLockTexture','styleLockSheet'])u[id].fire();
  const undoBefore=u.lookUndo.attributes['aria-disabled'],spacing=u.spacingN.value;
  u.lookUndo.fire();u.lookRedo.fire();
  const steps=()=>u.lookUndo.attributes['aria-disabled'];
  u.lookRandom.fire();
  assert.match(u.status.textContent,/所有項目都已保留/);assert.equal(u.spacingN.value,spacing);assert.equal(steps(),undoBefore);
  for(const id of ['styleLockScreen','styleLockDot','styleLockTone','styleLockColor','styleLockTexture','styleLockSheet'])u[id].fire();
  console.log('PASS Keep items hold their settings under Wild and all-kept adds no Undo step');

  // RP4: Similar from a fixed base, back to base, replace and clear.
  u.strengthNormal.fire();u.randomSheet.fire();
  u.spacingN.value='12';u.spacingN.fire('change');u.angleN.value='30';u.angleN.fire('change');
  u.setBase.fire();assert.equal(u.setBase.textContent,'換成基準');assert.match(u.baseState.textContent,/基準：/);
  for(let k=0;k<100;k++){
    u.similar.fire();
    const s=Number(u.spacingN.value),a=Number(u.angleN.value);
    assert(s>=10.7&&s<=13.3,'spacing '+s);assert(a>=25&&a<=35,'angle '+a);
  }
  u.spacingN.value='20';u.spacingN.fire('change');
  u.toBase.fire();assert.equal(u.spacingN.value,'12');assert.equal(u.angleN.value,'30');
  u.lookUndo.fire();assert.equal(u.spacingN.value,'20');u.lookRedo.fire();
  u.spacingN.value='6';u.spacingN.fire('change');u.setBase.fire();
  for(let k=0;k<20;k++){u.similar.fire();const s=Number(u.spacingN.value);assert(s>=5.3&&s<=6.7,s);}
  // A base of another mode waits for that mode.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.toBase.attributes['aria-disabled'],'true');assert.match(u.baseState.textContent,/切回同一種製版方式/);
  u.similar.fire();assert.match(u.status.textContent,/切回同一種製版方式/);
  u.clearBase.fire();assert.equal(u.setBase.textContent,'設為基準');
  console.log('PASS 100 Similar presses stay around one base, Back to Base and Undo work, the base can be replaced and waits for its own mode');

  // RP5: Random Color in CMYK keeps the separation; paper follows only when linked.
  u.process0.fire();const cmykSpacing=u.spacingN.value,angle=u.angleN.value;
  u.randomColor.fire();
  assert.match(u.status.textContent,/隨機配色：(Classic|Vintage|Graphic|News|Vivid) · 四色/);
  assert.equal(u.spacingN.value,cmykSpacing);assert.equal(u.angleN.value,angle);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  const paperBefore=u.paper.value;
  for(let k=0;k<10;k++){u.randomColor.fire();assert.match(u.ink.value,/^#[0-9A-F]{6}$/);}
  assert.equal(u.paper.value,paperBefore);
  u.paperLink.fire();u.randomColor.fire();assert.match(u.status.textContent,/ · 紙 #[0-9A-F]{6}/);
  u.paperLink.fire();
  u.styleLockColor.fire();assert.equal(u.randomColor.attributes['aria-disabled'],'true');
  const ink=u.ink.value;u.randomColor.fire();assert.equal(u.ink.value,ink);assert.match(u.status.textContent,/配色已保留/);
  u.styleLockColor.fire();
  console.log('PASS Random Color changes only the inks, keeps CMYK screens and angles, and changes paper only when linked');

  // RP6: favourites: save with a name, across modes, reload, delete.
  u.spacingN.value='9';u.spacingN.fire('change');
  u.favoriteName.value='海報網點';u.favoriteSave.fire();
  assert.equal(u.favRow0.style.display,'flex');assert.equal(u.fav0.textContent,'海報網點');assert.equal(u.favoriteName.value,'');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');
  u.favoriteSave.fire();assert.match(u.fav1.textContent,/· 雙色$/);
  u.fav0.fire();
  assert.equal(u.screenMode.selectedIndex,0);assert.equal(u.spacingN.value,'9');
  assert.match(u.status.textContent,/已載入收藏「海報網點」/);
  ({f,u}=await open(ls));
  assert.equal(u.favRow0.style.display,'flex');assert.equal(u.favRow1.style.display,'flex');assert.equal(u.favRow2.style.display,'none');
  assert(pressed(u.strengthNormal));
  u.fav1.fire();assert.equal(u.screenMode.selectedIndex,5);
  u.favDel0.fire();assert.match(u.fav0.textContent,/雙色/);assert.equal(u.favRow1.style.display,'none');
  for(let i=0;i<7;i++)u.favoriteSave.fire();
  assert.equal(u.favoriteSave.attributes['aria-disabled'],'true');u.favoriteSave.fire();assert.match(u.status.textContent,/收藏已滿/);
  // Damaged storage is ignored.
  ls.slots.set('printlab.favorites.v1','{broken');
  ({f,u}=await open(ls));
  assert.equal(u.favRow0.style.display,'none');
  console.log('PASS favourites save with a name, load across modes, survive a new panel, delete, cap at eight and ignore damaged data');
  void f;
})().catch(e=>{console.error(e);process.exitCode=1;});
