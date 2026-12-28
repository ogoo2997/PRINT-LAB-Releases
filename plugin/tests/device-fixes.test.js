'use strict';
// v0.6.174: what the first full device test of v0.6.173 found in the panel.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone.js'),roll=require('../engine/random.js')(e);
const entry=p=>({getEntry:async n=>entry(path.join(p,n)),read:async()=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const at=id=>roll.recipeList().findIndex(q=>q.recipe===id);
(async()=>{
  {
    // ST3: Undo after Vary, and SV2's note: the blue frame follows it back.
    const f=fixture({selection:true,storage}),u=f.els;await load(f);
    const look=()=>JSON.stringify([u.paper.value,u.stockName.textContent,u.textureStrength.value,u.textureScale.value,u.styleState.textContent,u.spacing.value,u.contrast.value]);
    const chosen=()=>roll.recipeList().filter((_,i)=>/styleChosen/.test(u['recipe'+i].className)).map(q=>q.recipe);
    const start=look();
    u['recipe'+at('misprint')].fire();const a=look();assert.deepEqual(chosen(),['misprint']);
    u['recipe'+at('comic')].fire();const b=look();assert.notEqual(a,b);assert.deepEqual(chosen(),['comic']);
    u.lookUndo.fire();assert.equal(look().replace(/第 \d+ \/ \d+ 款/,''),a.replace(/第 \d+ \/ \d+ 款/,''));assert.deepEqual(chosen(),['misprint']);
    u.lookRedo.fire();assert.equal(look(),b);assert.deepEqual(chosen(),['comic']);
    // Every Vary goes back whole, however many there were.
    const seen=[look()],strip=s=>s.replace(/第 \d+ \/ \d+ 款/,'');
    for(let i=0;i<6;i++){u.styleVary.fire();seen.push(look());}
    assert(new Set(seen.map(s=>JSON.parse(s)[2])).size>1,'the paper strength varies');
    for(let i=5;i>=0;i--){u.lookUndo.fire();assert.equal(strip(look()),strip(seen[i]),'undo '+i);}
    for(let i=1;i<=6;i++){u.lookRedo.fire();assert.equal(strip(look()),strip(seen[i]),'redo '+i);}
    // A paper picked by hand afterwards is not taken away.
    u.stock2.fire();const mine=[u.paper.value,u.stockName.textContent];
    u.lookUndo.fire();assert.deepEqual([u.paper.value,u.stockName.textContent],mine);
    assert(start);
    console.log('PASS Undo and Redo of a style or a variation bring back its paper and the blue frame; a paper picked since stays');
  }
  {
    // The very first style: Undo leaves no frame, Redo brings it back.
    const f=fixture({selection:true,storage}),u=f.els;await load(f);
    const id=roll.recipeList().find(q=>roll.recipeItem(q.recipe).mode==='single'&&roll.recipeItem(q.recipe).state.screen==='dot').recipe;
    const paper=u.paper.value;
    u['recipe'+at(id)].fire();assert(/styleChosen/.test(u['recipe'+at(id)].className));
    u.lookUndo.fire();assert.equal(u.paper.value,paper);assert(!/styleChosen/.test(u['recipe'+at(id)].className));assert.match(u.styleState.textContent,/抽一款/);
    u.styleVary.fire();assert.match(u.status.textContent,/先按/);
    u.lookRedo.fire();assert(/styleChosen/.test(u['recipe'+at(id)].className));
    console.log('PASS undoing the first style leaves none chosen, and Redo chooses it again');
  }
  {
    // TN3: with the colours kept, the tone row and Random Colour are grey.
    const f=fixture({selection:true,storage}),u=f.els;await load(f);
    const row=[...Array(8).keys()].map(i=>u['tone'+i]).concat(u.randomColor);
    assert(row.every(el=>el.style.opacity==='1'));
    u.styleLockColor.fire();assert(row.every(el=>el.style.opacity==='.4'&&el.attributes['aria-disabled']==='true'));
    u.styleLockColor.fire();assert(row.every(el=>el.style.opacity==='1'));
    console.log('PASS keeping the colours greys the tones and Random Colour, and letting go lights them again');
  }
  {
    // ST1: five thumbnails fit whatever way a host rounds their width.
    const css=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8'),share=Number(css.match(/\.styleChip\{[^}]*width:([\d.]+)%/)[1])/100;
    for(let w=214;w<=640;w++){assert(5*Math.ceil(w*share)<=w,w+' px');assert(6*Math.floor(w*share)>w,w+' px holds five, not six');}
    console.log('PASS the style library keeps five thumbnails to a row from 270 px up, rounded up or down');
  }
  await wait(1);process.exit(0);
})().catch(err=>{console.error(err);process.exit(1);});
