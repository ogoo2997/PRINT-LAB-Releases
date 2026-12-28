'use strict';
// v0.6.167 tidier panel. The everyday path (read, random style, keep, vary,
// apply) needs no section opened; the Keep row opens on its own button and
// stays as it was left; nothing was lost on the way; saved work still opens.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),stage=require('../engine/effects')();
const {fixture,load,html,read}=require('./fixtures/panel');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const pressed=el=>el.attributes['aria-pressed']==='true',wait=ms=>new Promise(r=>setTimeout(r,ms));
const shop=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))};};
const open=async localStorage=>{const f=fixture({selection:true,storage,localStorage,pixels:{w,h,n:3,data}});await load(f);return {f,u:f.els};};
async function settle(f){for(let i=0;i<400&&f.els.previewState.textContent;i++)await wait(5);await wait(30);}
(async()=>{
  const ls=shop();let {f,u}=await open(ls);
  // Every press of the path, in order, without leaving the first page.
  const closed=()=>{assert.equal(u.styleDetail.style.display,'flex');for(const id of ['savedDetail','adjustPage'])assert.notEqual(u[id].style.display,'flex',id);};
  assert.equal(u.styleLockRow.style.display,'none');closed();
  u.styleRandom.fire();const name=u.styleState.textContent;assert.match(name,/^第 1 \/ 1 款：/);
  // The Keep row waits for 🔒 (v0.6.170): drawing never opens it.
  assert.equal(u.styleLockRow.style.display,'none');u.lockToggle.fire();assert.equal(u.styleLockRow.style.display,'flex');
  u.styleLockColor.fire();assert(pressed(u.styleLockColor));assert.equal(u.lockToggle.textContent,'🔒 鎖定 1');
  u.styleVary.fire();closed();await settle(f);
  await u.apply.fire();assert.match(u.status.textContent,/^Applied/);
  // They come in reading order, all of them before the library.
  const at=id=>html.indexOf('id="'+id+'"'),order=['load','previewBox','stylePrev','styleState','styleNext','lookUndo','lookRedo','pageBar','styleRandom','styleVary','lockToggle','styleLockRow','styleGroup','recipeRow','screenMode','lookRandom','detailBar','ink','paper','savedDetail','apply'];
  assert(order.every((id,i)=>at(id)>0&&(!i||at(id)>at(order[i-1]))),'order');
  console.log('PASS read, random style, keep, vary and apply take six presses on the first page');

  // 🔒 closes the row; the choice is kept, and kept items stay counted.
  u.lockToggle.fire();assert.equal(u.styleLockRow.style.display,'none');assert.equal(u.lockToggle.textContent,'🔒 鎖定 1');
  u.styleRandom.fire();assert.equal(u.styleLockRow.style.display,'none');
  ({f,u}=await open(ls));u.styleRandom.fire();assert.equal(u.styleLockRow.style.display,'none');
  u.lockToggle.fire();({f,u}=await open(ls));assert.equal(u.styleLockRow.style.display,'flex');
  ({f,u}=await open(shop()));u.lookRandom.fire();assert.equal(u.styleLockRow.style.display,'none');
  console.log('PASS the Keep row opens on 🔒 alone, says how much is kept while closed, and stays as it was left');

  // One Keep row and one Random Colour now serve styles and random screens.
  for(const id of ['lookKeep','styleColor','lockRow'])assert(!u[id],id);
  for(const item of roll.styleItems)assert(u['styleLock'+item[0].toUpperCase()+item.slice(1)]);
  u.styleLockColor.fire();const ink=u.ink.value;for(let i=0;i<6;i++){u.lookRandom.fire();assert.equal(u.ink.value,ink);}assert.equal(u.randomColor.attributes['aria-disabled'],'true');u.styleLockColor.fire();
  console.log('PASS the same Keep row holds colours for Random Screen, and Random Colour appears once');

  // Effects open on the family in use and hide the idle ones.
  const shown=()=>stage.groups.filter(([id])=>u['fxTab_'+id].style.display!=='none').map(([id])=>id);
  u.effectToggle.fire();assert.equal(shown().length,stage.groups.length);assert.equal(u.fxMore.style.display,'none');u.effectToggle.fire();
  const prism=roll.recipeList().findIndex(q=>q.recipe==='prism');u['recipe'+prism].fire();u.effectToggle.fire();
  assert(pressed(u.fxTab_prism));assert(shown().includes('prism')&&shown().length<5,shown().join());assert.equal(u.fxGroup_prism.style.display,'flex');
  assert.equal(u.fxMore.textContent,'其他特效 '+(stage.groups.length-shown().length)+' 類');
  u.fxMore.fire();assert.equal(shown().length,stage.groups.length);assert.equal(u.fxMore.textContent,'只看使用中');u.fxTab_warp.fire();assert(pressed(u.fxTab_warp));
  u.fxMore.fire();assert(shown().includes('warp')&&shown().includes('prism'));u.fxClear.fire();assert.equal(shown().length,stage.groups.length);
  console.log('PASS effects open on the family in use, one press shows all '+stage.groups.length+', and Clear brings the full list back');

  // The library fills its page and scrolls there.
  assert.match(read('styles.css'),/#recipeRow\{flex:1;min-height:0;[^}]*overflow-y:auto/);
  assert.equal(u.styleSearchClear.style.display,'none');u.styleSearch.value='電視';u.styleSearch.fire('input');assert.equal(u.styleSearchClear.style.display,'flex');u.styleSearchClear.fire();assert.equal(u.styleSearchClear.style.display,'none');

  // Favourites and slots written by v0.6.160 open unchanged.
  const old=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/saved-v06160.json'),'utf8')),was=shop();
  for(const [k,v] of Object.entries(old.store))was.setItem(k,v);
  ({f,u}=await open(was));
  for(const [i,q] of old.favourites.entries()){u['fav'+i].fire();await settle(f);assert.equal(f.stats.preview.length,w*h*3);assert.equal(require('node:crypto').createHash('sha256').update(Uint8Array.from(f.stats.preview)).digest('hex').slice(0,16),q.hash,q.name);}
  console.log('PASS the library keeps to its own page, and '+old.favourites.length+' favourites saved by v0.6.160 print byte for byte as before');
})().catch(err=>{console.error(err);process.exit(1);});
