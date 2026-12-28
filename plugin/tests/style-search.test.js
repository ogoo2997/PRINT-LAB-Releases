'use strict';
// v0.6.144 style groups and search: they only hide chips, and the style in
// use stays marked wherever it is.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,html}=require('./fixtures/panel');
const list=roll.recipeList(),groups=roll.styleGroups.map(([id])=>id);
for(const q of list){assert(groups.includes(q.cat)&&q.cat!=='all',q.recipe);assert.equal(q.words,q.words.toLowerCase());assert(roll.findStyles('all',q.name).includes(q.recipe));assert(roll.findStyles('all',q.en).includes(q.recipe));assert(roll.findStyles(q.cat).includes(q.recipe));}
assert.equal(groups.slice(1).reduce((n,id)=>n+roll.findStyles(id).length,0),list.length);
assert.deepEqual(roll.findStyles(),list.map(q=>q.recipe));
console.log('PASS every style sits in one group and is found by its Chinese and English name');
assert(roll.findStyles('all','復古').includes('postcard'));assert(roll.findStyles('film','黑白').includes('bwfilm')&&!roll.findStyles('film','黑白').includes('expired'));
assert.deepEqual(roll.findStyles('all','  CYANO '),['cyanotype']);assert.deepEqual(roll.findStyles('all','四色，海報'),['poster','bands']);assert.deepEqual(roll.findStyles('all','ＣＲＴ').includes('crt'),true);
assert.deepEqual(roll.findStyles('all','沒有這種東西'),[]);assert(roll.findStyles('all','雙色').every(id=>roll.recipes.find(r=>r.id===id).mode==='pair'));
console.log('PASS search takes several words, full-width letters and use, and joins them with the group');
(async()=>{
  const f=fixture({selection:true}),u=f.els,shown=()=>list.filter((_,i)=>u['recipe'+i].style.display!=='none').map(q=>q.recipe),lit=()=>list.filter((_,i)=>/styleChosen/.test(u['recipe'+i].className||'')).map(q=>q.recipe);
  await load(f);
  assert.match(html,/id="styleGroup"[^]*id="styleSearch"[^]*id="recipeRow"/);
  // The groups are one menu that counts what is in each (v0.6.178).
  const groups=roll.styleGroups.map(([id])=>id),menu=[...html.match(/<sp-dropdown id="styleGroup"[^]*?<\/sp-dropdown>/)[0].matchAll(/<sp-menu-item[^>]*>([^<]+)/g)].map(m=>m[1]);
  assert.deepEqual(menu,roll.styleGroups.map(([id,name])=>name+' '+roll.findStyles(id).length+' 款'));
  const pick=id=>{u.styleGroup.selectedIndex=groups.indexOf(id);u.styleGroup.fire('change');};
  u.recipe1.fire();assert.deepEqual(lit(),['vivid']);
  pick('film');assert.deepEqual(shown(),roll.findStyles('film'));assert.deepEqual(lit(),['vivid']);assert.match(u.styleNone.textContent,/目前套用「鮮豔平版」在「印刷」/);
  u.styleSearch.value='黑白';u.styleSearch.fire('input');assert.deepEqual(shown(),roll.findStyles('film','黑白'));
  u.styleSearch.value='zzz';u.styleSearch.fire('input');assert.deepEqual(shown(),[]);assert.match(u.styleNone.textContent,/沒有符合的風格/);
  assert.equal(u.styleFit.style.display,'none');assert.equal(u.styleSearchClear.style.display,'flex');
  u.styleSearchClear.fire();assert.equal(u.styleSearch.value,'');assert.equal(u.styleFit.style.display,'flex');pick('all');assert.equal(shown().length,list.length);assert.equal(u.styleNone.style.display,'none');assert.deepEqual(lit(),['vivid']);
  console.log('PASS groups and search only hide chips, name the hidden style in use, and Clear brings all back');
  const i=list.findIndex(q=>q.recipe==='expired');pick('film');u['recipe'+i].fire();assert.deepEqual(lit(),['expired']);assert.match(u.styleState.textContent,/過期底片/);
  u.stylePrev.fire();assert.deepEqual(lit(),['vivid']);
  console.log('PASS a style chosen inside a group applies as before and the history steps across groups');
})().catch(err=>{console.error(err);process.exit(1);});
