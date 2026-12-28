'use strict';
// v0.6.121: Tone presets. A palette family by name sets the inks and the
// paper colour; a second press takes the family's other palette.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,wait,html}=require('./fixtures/panel');
const tones=roll.toneList();
assert.deepEqual(tones.map(t=>t.label),['經典孔版','日系復古','流行海報','老式印刷','獨立刊物','柔和插畫','復古新聞紙','實驗配色']);
assert(tones.every(t=>t.variants===2));
const zero=()=>0;
for(const t of tones)for(const variant of [0,1]){
  const palette=roll.palettes.filter(p=>p.family===t.family)[variant];
  const single=roll.colorize('single',e.settings({}),zero,{paper:'#FFFFFF',linkPaper:true,family:t.family,variant});
  assert.equal(single.paper,palette.paper);assert(palette.inks.includes(single.state.ink));
  assert(roll.contrastRatio(single.state.ink,palette.paper)>=3||single.state.ink===palette.inks[0]);
  const pair=roll.colorize('pair',e.pairDefaults(),zero,{paper:'#FFFFFF',linkPaper:true,family:t.family,variant});
  assert(pair.state.every(q=>palette.inks.includes(q.ink)));assert.notEqual(pair.state[0].ink,pair.state[1].ink);
  const grad=roll.colorize('gradient',e.gradientDefaults(),zero,{paper:'#FFFFFF',linkPaper:false,family:t.family,variant});
  assert.equal(grad.paper,null);assert(roll.lum(grad.state.colors[0])<roll.lum(grad.state.colors[2]));
  // The same family and variant always give the same colours.
  assert.deepEqual(roll.colorize('single',e.settings({}),zero,{paper:'#FFFFFF',linkPaper:true,family:t.family,variant}),single);
}
// Without a family, colorize draws exactly as before.
let k=0;const seq=()=>[.3,.7,.1,.9,.5][k++%5];
const a=roll.colorize('single',e.settings({}),seq,{paper:'#FFFFFF'});k=0;
const b=roll.colorize('single',e.settings({}),seq,{paper:'#FFFFFF',family:null});
assert.deepEqual(a,b);
console.log('PASS eight tone families, two palettes each, give fixed readable inks and paper in single, Two Color and Gradient Map');

(async()=>{
  assert.match(html,/id="colorDetail"[^]*?id="randomColor"[^]*?墨色與紙色一起換[^]*?id="toneRow"[^]*?id="tone0"[^]*?id="tone7"[^]*?實驗配色<\/span><\/div><\/div>/);
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  await load(f);
  u.colorToggle.fire();
  const fam=roll.palettes.filter(p=>p.family==='Japanese Retro');
  const spacing=u.spacingN.value;
  u.tone1.fire();
  assert.match(u.status.textContent,/日系復古」第 1 組/);
  assert.equal(u.paper.value,fam[0].paper);assert(fam[0].inks.includes(u.ink.value));
  assert.equal(u.spacingN.value,spacing);
  u.tone1.fire();assert.match(u.status.textContent,/第 2 組/);assert.equal(u.paper.value,fam[1].paper);
  u.tone1.fire();assert.match(u.status.textContent,/第 1 組/);
  // Undo takes the ink back.
  const before=u.ink.value;u.tone2.fire();assert.notEqual(u.ink.value,before);
  u.lookUndo.fire();assert.equal(u.ink.value,before);
  // Keep paper keeps the paper colour; keep colour disables the row.
  u.styleLockPaper.fire();const paper=u.paper.value;u.tone4.fire();assert.equal(u.paper.value,paper);
  u.styleLockColor.fire();assert.equal(u.tone0.attributes['aria-disabled'],'true');
  u.tone0.fire();assert.match(u.status.textContent,/配色已保留/);
  u.styleLockColor.fire();u.styleLockPaper.fire();
  // CMYK keeps its process inks and takes the paper.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  const inks=[0,1,2,3].map(i=>{u['process'+i].fire();return u.ink.value;});
  u.tone6.fire();assert.match(u.status.textContent,/四色墨不變/);
  assert.equal(u.paper.value,roll.palettes.filter(p=>p.family==='Newspaper')[0].paper);
  assert.deepEqual([0,1,2,3].map(i=>{u['process'+i].fire();return u.ink.value;}),inks);
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the Tones row sets ink and paper, cycles the two palettes, undoes, honours Keep paper and Keep colour, and leaves CMYK inks alone');
})().catch(err=>{console.error(err);process.exitCode=1;});
