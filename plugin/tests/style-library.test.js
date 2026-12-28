'use strict';
// v0.6.111 style library tools: rounds without repeats, per-style variation
// ranges and the eight Keep items. Pure functions, no panel.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const roll=require('../engine/random')(e);
function seeded(seed){seed=(seed*104729+13)%2147483647;const next=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=0;i<8;i++)next();return next;}
const ids=roll.recipeList().map(r=>r.recipe);

// SL1: a round draws every style once; the next round never starts with
// the style that ended the last one. New recipes join automatically.
const r=seeded(7);let last=null;
for(let k=0;k<300;k++){
  const round=roll.styleRound(r,last);
  assert.deepEqual([...round].sort(),[...ids].sort());
  assert.notEqual(round[0],last);last=round[round.length-1];
}
assert.equal(roll.styleRound(seeded(1)).length,roll.recipes.length);
console.log('PASS a style round draws all '+ids.length+' styles once, and a new round never repeats the last style first');

// SL2: each style varies inside its own ranges and keeps its character:
// mode, screens, colours and stock stay; only amounts it uses change.
const used=q=>['dropout','mottle','bleed','ghost','slur','hickey','scratch','scum','hollow','fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain'].filter(k=>q[k]>0).sort().join();
for(const id of ids){
  const base=roll.recipeItem(id),v=roll.styleRanges(id),plates=s=>base.mode==='cmyk'?s.inks:base.mode==='pair'?s:[s];
  const seen=new Set();
  for(let k=0;k<200;k++){
    const it=roll.styleVariant(id,seeded(11+k));
    assert.equal(it.mode,base.mode);assert(roll.validState(it.mode,it.state));
    assert.equal(it.paper.stock,base.paper.stock);assert.equal(it.paper.hex,base.paper.hex);
    assert(Math.abs(it.paper.strength-base.paper.strength)<=v.strength);
    plates(it.state).forEach((q,i)=>{
      const b=plates(base.state)[i];
      assert.equal(q.screen,b.screen);assert.equal(q.ink,b.ink);assert.equal(q.angle,b.angle);assert.equal(q.dotShape,b.dotShape);
      assert(Math.abs(q.contrast-b.contrast)<=v.contrast&&Math.abs(q.gamma-b.gamma)<=v.gamma,id);
      if(v.spacing&&(q.screen==='dot'||q.screen==='line'))assert(q.spacing>=v.spacing[0]&&q.spacing<=v.spacing[1],id+' '+q.spacing);
      else assert.equal(q.spacing,b.spacing);
      if(v.threshold&&q.screen==='threshold')assert(q.threshold>=v.threshold[0]&&q.threshold<=v.threshold[1],id);
      if(v.grainSize&&q.screen==='grain')assert(q.grainSize>=v.grainSize[0]&&q.grainSize<=v.grainSize[1],id);
      if(base.mode!=='cmyk')assert.equal(used(q),used(b),id);
      seen.add(q.contrast+'/'+q.spacing+'/'+q.grainSize);
    });
    if(base.mode==='cmyk')assert.equal(used(it.state.fold),used(base.state.fold),id);
  }
  assert(seen.size>4,id);
  assert.deepEqual(roll.styleVariant(id,seeded(5)),roll.styleVariant(id,seeded(5)));
}
const mis=roll.recipeItem('misprint');
for(let k=0;k<100;k++){
  const it=roll.styleVariant('misprint',seeded(40+k));
  it.state.inks.forEach((q,i)=>{const o=mis.state.inks[i];assert(Math.abs(q.offsetX)<=Math.ceil(Math.abs(o.offsetX)*1.5)&&Math.sign(q.offsetX)*Math.sign(o.offsetX)>=0);});
}
console.log('PASS every style varies inside its own ranges and keeps its mode, screens, inks, stock and the textures it uses');

// SL3: the nine Keep items. The seven Random items hold the current look
// when the style uses the same mode; the paper and effects always hold.
assert.deepEqual(roll.styleItems,['screen','dot','tone','color','texture','sheet','registration','paper','effect']);
const comic=roll.recipeItem('comic'),vivid=roll.recipeItem('vivid');
const current={mode:'cmyk',state:vivid.state};
const kept=roll.keepForStyle(comic,current,{color:true,paper:true});
assert.deepEqual(kept.state.inks.map(q=>q.ink),vivid.state.inks.map(q=>q.ink));
assert.deepEqual(kept.state.inks.map(q=>q.spacing),comic.state.inks.map(q=>q.spacing));
assert.equal(kept.paper,null);
const other=roll.keepForStyle(roll.recipeItem('zine'),current,{color:true});
assert.equal(other.state.ink,roll.recipeItem('zine').state.ink);assert(other.paper.stock);
assert.deepEqual(roll.keepForStyle(comic,current,{}),comic);
const lit={mode:'single',state:roll.withFx('single',roll.recipeItem('zine').state,{shift:9})};
assert.deepEqual(roll.fxOf('cmyk',roll.keepForStyle(comic,lit,{effect:true}).state),{shift:9});
assert.equal(roll.fxOf('cmyk',roll.keepForStyle(comic,lit,{}).state),null);
console.log('PASS the nine Keep items hold the current colour, screen and the rest within a mode, and the paper and effects always');
