'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,output}=require('./fixtures/panel');
const list=roll.recipeList(),groups=roll.styleGroups.map(([id])=>id);
const sorted=ids=>ids.slice().sort();

// Include the all-styles path, both boundary sizes and every category.
for(const scope of [[],['vivid'],...groups.map(id=>roll.findStyles(id))]){
  const original=scope.slice();
  for(const random of [()=>0,()=>.99999]){
    let last=scope[0];
    for(let i=0;i<3;i++){
      const draw=roll.styleRound(random,last,scope);
      assert.deepEqual(sorted(draw),sorted(original));
      if(scope.length>1)assert.notEqual(draw[0],last);
      last=draw.at(-1);
    }
    assert.deepEqual(scope,original);
  }
}
console.log('PASS every scope shuffles without mutating the result list and avoids repeats across rounds where possible');

const f=fixture({selection:true}),u=f.els;
const pick=id=>{u.styleGroup.selectedIndex=groups.indexOf(id);u.styleGroup.fire('change');};
const search=text=>{u.styleSearch.value=text;u.styleSearch.fire('input');};
const chips=predicate=>list.filter((_,i)=>predicate(u['recipe'+i])).map(q=>q.recipe);
const shown=()=>chips(el=>el.style.display!=='none');
const current=()=>chips(el=>el.attributes['aria-pressed']==='true')[0];
const disabled=()=>u.styleRandom.attributes['aria-disabled']==='true';
const draw=()=>{
  assert(!disabled());
  const choices=shown();
  u.styleRandom.fire();
  const id=current();
  assert(choices.includes(id),id+' outside '+choices);
  return id;
};
function round(){
  const matches=shown(),last=current();
  const drawn=matches.map(()=>{
    // A second notification or refresh with unchanged results must not redraw the bag.
    u.styleSearch.fire('change');
    return draw();
  });
  assert.deepEqual(sorted(drawn),sorted(matches));
  if(matches.length>1)assert.notEqual(drawn[0],last);
  return drawn;
}

(async()=>{
  await load(f);
  pick('dither');
  assert.equal(shown().length,4);
  round();round();
  const selected=current();
  assert.equal(e.ditherPatterns[u.ditherPattern.selectedIndex],roll.recipeItem(selected).state.ditherPattern);
  assert.match(u.styleState.textContent,/^第 8 \/ 8 款/);
  output(u,0);await u.apply.fire();
  const suffix={'dither-bayer':'','dither-blue':' Blue','dither-riemersma':' Riemersma','dither-knoll':' Knoll'};
  assert.equal(f.aboveSource().name,'PRINT LAB — Dither '+u.ditherCellN.value+'px'+suffix[selected]);
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true]);
  assert.deepEqual(f.initial.selected,f.state.selected);
  console.log('PASS two dither rounds match the four thumbnails, one Read and the final Quick Apply');

  pick('film');draw();
  pick('paper');draw();
  pick('glitch');round(); // Both groups have five results.
  pick('all');search('影印');
  assert.deepEqual(shown(),roll.findStyles('all','影印'));
  round();
  pick('glitch');
  assert.deepEqual(shown(),roll.findStyles('glitch','影印'));
  round();
  u.styleSearchClear.fire();assert.equal(shown().length,5);round();
  pick('print');assert.equal(shown().length,23);round();
  console.log('PASS changing group mid-round, equal-size groups, combined search and Clear all follow the matching thumbnails');

  pick('all');search('Knoll');
  assert.equal(draw(),'dither-knoll');assert.match(u.status.textContent,/隨機風格/);
  assert.equal(draw(),'dither-knoll');assert.match(u.status.textContent,/風格變化/);
  const state=()=>[current(),u.styleState.textContent,u.stockName.textContent,u.ditherPattern.selectedIndex,
    u.lookUndo.attributes['aria-disabled'],u.lookRedo.attributes['aria-disabled']];
  const before=state();
  search('no-such-recipe');
  assert.deepEqual(shown(),[]);assert(disabled());
  u.styleRandom.fire();u.styleRandom.fire('keydown',{key:'Enter'});u.styleRandom.fire('keydown',{key:' '});
  assert.deepEqual(state(),before);assert.match(u.styleNone.textContent,/沒有符合/);
  u.styleSearchClear.fire();assert(!disabled());assert.deepEqual(state(),before);
  console.log('PASS a sole result becomes Vary after selection and zero matches block mouse and keyboard without changing history');

  u.lang_ja.fire();search('コピー');assert(shown().length>=2);round();
  u.lang_ko.fire();assert(disabled());search('수채화');
  assert.equal(draw(),'watercolor');
  u.lang_en.fire();assert(disabled());search('Knoll');assert.equal(draw(),'dither-knoll');
  u.lang_zh.fire();assert(!disabled());
  console.log('PASS translated matches and changing languages update Random even when the search string stays the same');

  u.styleSearchClear.fire();u.styleLockPaper.fire();
  const stock=u.stockName.textContent;
  pick('film');const next=draw();
  assert.equal(u.stockName.textContent,stock);
  pick('dither');u.styleVary.fire();assert.equal(current(),next);
  u.stylePrev.fire();u.stylePrev.fire();assert.equal(current(),'dither-knoll');
  u.styleNext.fire();assert.equal(current(),next);
  assert.equal(u.stockName.textContent,stock);
  round();assert.equal(f.stats.reads,1);
  console.log('PASS the current recipe, paper lock and arrows still work across filters without re-reading');
})().catch(err=>{console.error(err);process.exitCode=1;});
