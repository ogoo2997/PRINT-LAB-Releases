'use strict';
// v0.6.105 Random tools, tested as pure functions with a seeded random source.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const R=require('../engine/random')(e);
function seeded(seed){let s=seed%2147483647||1;return ()=>{s=s*16807%2147483647;return (s-1)/2147483646;};}
const single=e.settings({screen:'dot',spacing:8,angle:45,contrast:20,density:100,gamma:100,mottle:20,ghost:30,ink:'#254E89',fold:40});
const pair=e.pairPreset('Classic').map(q=>e.settings({...q,spacing:8}));
const cmyk={inks:e.cmykPreset('Classic').inks.map(q=>e.settings({...q,spacing:7})),black:80,base:'Classic',fold:{fold:30,foldLayout:'cross',foldShift:0,torn:0,pins:0,punch:0,dogEar:0,tape:0,marks:0,thumb:0,sun:0,stain:0,mottle:10,dropout:0,sheetSeed:0,bleed:20,ghost:0,ghostShift:3,slur:0,pressDown:false,hickey:0,scratch:0,scum:0,hollow:0,inkSeed:1}};
const gradient=e.gradientSettings({grain:10,fold:20});
const states={single,pair,cmyk,gradient};
const valid={
  single:q=>JSON.stringify(e.settings(q))===JSON.stringify(q),
  pair:q=>q.length===2&&q.every(x=>JSON.stringify(e.settings(x))===JSON.stringify(x)),
  cmyk:q=>q.inks.length===4&&q.inks.every(x=>JSON.stringify(e.settings(x))===JSON.stringify(x))&&q.black>=0&&q.black<=100,
  gradient:q=>JSON.stringify(e.gradientSettings(q))===JSON.stringify(q)
};

// RT1: Subtle stays close, keeps the screen and colours, and is legal.
for(const [mode,state] of Object.entries(states)){
  for(let k=0;k<200;k++){
    const next=R.nudge(mode,state,seeded(k+1));
    assert(valid[mode](next),mode+' subtle legal');
    const plates=mode==='single'?[[state,next]]:mode==='pair'?state.map((q,i)=>[q,next[i]]):mode==='cmyk'?state.inks.map((q,i)=>[q,next.inks[i]]):[];
    for(const [a,b] of plates){
      assert.equal(b.screen,a.screen);assert.equal(b.ink,a.ink);
      assert(Math.abs(b.spacing-a.spacing)<=a.spacing*.1+.1,mode+' spacing');
      const turn=Math.min(Math.abs(b.angle-a.angle),180-Math.abs(b.angle-a.angle));
      assert(turn<=5,mode+' angle '+a.angle+' → '+b.angle);
      for(const key of ['contrast','density','gamma'])assert(Math.abs(b[key]-a[key])<=8,mode+' '+key);
      for(const key of ['bleed','ghost','slur','hickey','scratch','scum','hollow','dropout'])if(!a[key])assert.equal(b[key],0,mode+' no new '+key);
    }
    if(mode==='gradient'){assert.deepEqual(next.colors,state.colors);assert.equal(next.levels,state.levels);assert(Math.abs(next.midpoint-state.midpoint)<=5);}
  }
}
// One angle turn for all plates keeps Two Color and CMYK angles apart.
for(let k=0;k<50;k++){
  const p2=R.nudge('pair',pair,seeded(k+7)),c=R.nudge('cmyk',cmyk,seeded(k+9));
  const gap=(a,b)=>((a-b)%180+180)%180;
  assert.equal(gap(p2[1].angle,p2[0].angle),gap(pair[1].angle,pair[0].angle));
  for(let i=1;i<4;i++)assert.equal(gap(c.inks[i].angle,c.inks[0].angle),gap(cmyk.inks[i].angle,cmyk.inks[0].angle));
}
console.log('PASS Subtle stays within its ranges, keeps screens, inks and plate angle gaps, and adds no new texture');

// RT2: the same seed gives the same draw.
for(const [mode,state] of Object.entries(states)){
  assert.deepEqual(R.nudge(mode,state,seeded(42)),R.nudge(mode,state,seeded(42)));
  assert.deepEqual(R.wild(mode,state,seeded(42),{sheet:null}),R.wild(mode,state,seeded(42),{sheet:null}));
  assert.deepEqual(R.colorize(mode,state,seeded(42),{paper:'#FFFFFF',cmykStyles:['Classic','Vintage','Vivid']}),
    R.colorize(mode,state,seeded(42),{paper:'#FFFFFF',cmykStyles:['Classic','Vintage','Vivid']}));
}
console.log('PASS a fixed random source reproduces Subtle, Wild and Random Color');

// RT3: Wild stays legal and readable: at most three textures, fine dots
// keep bleed low, doubling keeps slur low, some draws stay clean.
let clean=0;
for(let k=0;k<400;k++){
  const q=R.refine('single',R.wild('single',e.settings({...single,spacing:4+k%8,mottle:0,ghost:0,fold:0}),seeded(k+3),{sheet:null}));
  assert(valid.single(q));
  const on=['dropout','mottle','bleed','ghost','slur','hickey','scratch','scum','hollow'].filter(key=>q[key]>0);
  assert(on.length<=3,on.join());
  if(!on.length)clean++;
  if(q.spacing<=5)assert(q.bleed<=20);
  if(q.ghost>0)assert(q.slur<=20);
  if(q.density>115)assert(q.contrast<=35);
  assert.equal(q.fold,0,'no old sheet unless allowed');
}
assert(clean>40&&clean<200,'clean draws '+clean);
const sheet=()=>({fold:60,torn:30});
assert.equal(R.wild('single',single,seeded(5),{sheet}).fold,60);
for(const mode of ['pair','cmyk','gradient'])assert(valid[mode](R.refine(mode,R.wild(mode,states[mode],seeded(11),{sheet}))));
console.log('PASS Wild draws stay legal, keep at most three textures, follow the readability rules and add an old sheet only when allowed');

// RT4: locks keep every item, alone and together, in every mode.
const other={single:e.settings({...single,screen:'line',spacing:12,angle:10,contrast:-20,ink:'#FF0000',mottle:0,ghost:0,fold:0,offsetX:3}),
  pair:pair.map(q=>e.settings({...q,screen:'grain',spacing:4,contrast:50,ink:'#00FF00',offsetX:5,bleed:40})),
  cmyk:{inks:cmyk.inks.map(q=>e.settings({...q,screen:'line',spacing:12,ink:'#123456',contrast:40})),black:40,base:'Vivid',fold:{...cmyk.fold,fold:0,bleed:60,mottle:40}},
  gradient:e.gradientSettings({colors:['#000000','#808080','#FFFFFF'],levels:9,grain:50,midpoint:30,fold:0,mottle:20})};
for(const [mode,state] of Object.entries(states)){
  for(const item of R.applicable(mode)){
    const out=R.applyLocks(mode,other[mode],state,{[item]:true});
    const view=q=>mode==='single'?[q]:mode==='pair'?q:mode==='cmyk'?q.inks:[q];
    const keys={screen:['screen'],dot:['spacing','angle'],tone:['contrast'],color:['ink'],texture:['bleed','ghost'],sheet:['fold'],registration:['offsetX']}[item];
    if(mode==='gradient'){
      const gk={screen:['levels'],dot:['grain'],tone:['midpoint'],color:['colors'],sheet:['fold','mottle']}[item];
      for(const k of gk)assert.deepEqual(out[k],state[k],mode+' '+item+' '+k);
      continue;
    }
    view(out).forEach((q,i)=>{for(const k of keys)if(!(mode==='cmyk'&&['bleed','ghost','fold'].includes(k)))assert.deepEqual(q[k],view(state)[i][k],mode+' '+item+' '+k);});
    if(mode==='cmyk'&&item==='color')assert.equal(out.base,state.base);
    if(mode==='cmyk'&&item==='tone')assert.equal(out.black,state.black);
    if(mode==='cmyk'&&item==='sheet'){assert.equal(out.fold.fold,state.fold.fold);assert.equal(out.fold.mottle,state.fold.mottle);}
    if(mode==='cmyk'&&item==='texture')assert.equal(out.fold.bleed,state.fold.bleed);
  }
  const all=Object.fromEntries(R.applicable(mode).map(item=>[item,true]));
  assert(R.allLocked(mode,all));
  assert(!R.allLocked(mode,{...all,[R.applicable(mode)[0]]:false}));
}
assert.deepEqual(R.applicable('single'),['screen','dot','tone','color','texture','sheet']);
assert.deepEqual(R.applicable('gradient'),['screen','dot','tone','color','sheet']);
assert.equal(R.applicable('pair').length,7);
console.log('PASS each Keep item keeps its settings in every mode, each plate on its own, and all-kept is detected per mode');

// RT5: Similar from one base: 100 variations, the base never changes and
// the variations never drift.
for(const [mode,state] of Object.entries(states)){
  const text=JSON.stringify(state),random=seeded(99);
  for(let k=0;k<100;k++){
    const next=R.nudge(mode,JSON.parse(text),random);
    assert(valid[mode](next));
    if(mode==='single'){assert(Math.abs(next.spacing-state.spacing)<=state.spacing*.1+.1);assert.equal(next.screen,state.screen);}
    if(mode==='pair')next.forEach((q,i)=>assert(Math.abs(q.spacing-state[i].spacing)<=state[i].spacing*.1+.1));
  }
  assert.equal(JSON.stringify(state),text);
}
console.log('PASS 100 Similar variations stay around the same base, which never changes');

// RT6: Random Color uses the palettes, keeps everything but the inks, and
// keeps the paper unless linked.
const styles=['Classic','Vintage','Graphic','Newsprint','Vivid'];
for(let k=0;k<100;k++){
  const r1=R.colorize('single',single,seeded(k+1),{paper:'#FFFFFF'});
  assert.equal(r1.paper,null);assert(R.contrastRatio(r1.state.ink,'#FFFFFF')>=3);
  assert.deepEqual({...r1.state,ink:single.ink},single);
  const r2=R.colorize('pair',pair,seeded(k+2),{paper:'#FFFFFF',linkPaper:true});
  assert(r2.paper&&R.palettes.some(p=>p.paper===r2.paper));
  assert.notEqual(r2.state[0].ink,r2.state[1].ink);
  r2.state.forEach((q,i)=>assert.deepEqual({...q,ink:pair[i].ink},pair[i]));
  const r3=R.colorize('gradient',gradient,seeded(k+3),{paper:'#FFFFFF'});
  assert(R.lum(r3.state.colors[0])<R.lum(r3.state.colors[2]));assert(R.lum(r3.state.colors[1])<R.lum(r3.state.colors[2]));
  assert.equal(r3.state.levels,gradient.levels);assert.equal(r3.state.fold,gradient.fold);
  const r4=R.colorize('cmyk',cmyk,seeded(k+4),{paper:'#FFFFFF',cmykStyles:styles});
  assert(styles.includes(r4.state.base));assert.notEqual(r4.state.base,'Classic');
  assert.deepEqual(r4.state.inks.map(q=>q.ink),e.cmykPreset(r4.state.base).inks.map(q=>q.ink));
  r4.state.inks.forEach((q,i)=>{assert.equal(q.angle,cmyk.inks[i].angle);assert.equal(q.screen,cmyk.inks[i].screen);});
  assert.deepEqual(r4.state.fold,cmyk.fold);
}
assert(new Set(R.palettes.map(p=>p.family)).size>=8);
for(const p of R.palettes)for(const hex of [...p.inks,p.paper])assert.match(hex,/^#[0-9A-F]{6}$/);
console.log('PASS Random Color picks palette inks that read on the paper for single, Two Color, gradient and CMYK, keeping everything else');

// RT7: favourites survive a round trip; damaged or foreign data is ignored.
const list=[{name:'海報',mode:'single',state:single,paper:{hex:'#efe7dd',stock:null,scale:100,strength:50,clear:false}},
  {name:'雙色',mode:'pair',state:pair},{name:'四色',mode:'cmyk',state:cmyk},{name:'漸層',mode:'gradient',state:gradient}];
const back=R.readFavorites(R.writeFavorites(list));
assert.deepEqual(back.map(i=>i.name),['海報','雙色','四色','漸層']);
assert.equal(back[0].paper.hex,'#EFE7DD');assert.deepEqual(back[2].state,cmyk);
for(const bad of ['','not json','null','[]','{"v":2,"items":[]}','{"v":1,"items":"x"}',JSON.stringify({v:1,items:[{name:'x',mode:'pair',state:{}}]}),
  JSON.stringify({v:1,items:[{name:'x',mode:'other',state:{}}]}),JSON.stringify({v:1,items:[{name:'x',mode:'cmyk',state:{inks:[]}}]})]){
  assert.deepEqual(R.readFavorites(bad),[]);
}
const many=R.readFavorites(R.writeFavorites(Array.from({length:12},(_,i)=>({name:'n'+i,mode:'single',state:single}))));
assert.equal(many.length,8);
const odd=R.readFavorites(JSON.stringify({v:1,items:[{name:'   ',mode:'single',state:single,paper:{hex:'nope',stock:'missing',scale:9999}}]}));
assert.equal(odd[0].name,'收藏');assert.deepEqual(odd[0].paper,{hex:'#FFFFFF',stock:null,scale:400,strength:50,clear:false});
console.log('PASS favourites round-trip every mode, cap at eight and ignore damaged, foreign or newer data');

// RT8: Fresh draws avoid repeating one of the last few.
{
  const recent=[];let n=0;
  const seq=[{a:1},{a:1},{a:2}];
  const first=R.fresh(()=>seq[n++],recent);assert.deepEqual(first,{a:1});
  const second=R.fresh(()=>seq[n++],recent);assert.deepEqual(second,{a:2});
  assert.equal(recent.length,2);
}
console.log('PASS a draw that repeats a recent one is drawn again');
