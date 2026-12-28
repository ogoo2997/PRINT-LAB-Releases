'use strict';
// v0.6.176: Undo goes back over a change of plate kind, and a stray panel
// event no longer drops the clear view (device test of v0.6.175).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone.js'),roll=require('../engine/random.js')(e);
const entry=p=>({getEntry:async n=>entry(path.join(p,n)),read:async()=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}});
function open(){
  const disk={},storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..')),
    getFileForSaving:async()=>({write:async t=>{disk.text=t;}}),getFileForOpening:async()=>({read:async()=>disk.text})}};
  const f=fixture({selection:true,storage}),u=f.els;
  // The file a style is exported to holds every setting and the paper.
  const look=async()=>{const was=disk.text;await u.styleExport.fire();const t=JSON.parse(disk.text);disk.text=was;delete t.name;return JSON.stringify(t);};
  const chosen=()=>roll.recipeList().filter((_,i)=>/styleChosen/.test(u['recipe'+i].className)).map(q=>q.recipe).join();
  return {f,u,disk,look,chosen,pick:id=>u['recipe'+roll.recipeList().findIndex(q=>q.recipe===id)].fire(),can:id=>u[id].attributes['aria-disabled']==='false'};
}
const kinds={};for(const q of roll.recipeList())(kinds[roll.recipeItem(q.recipe).mode]||=[]).push(q.recipe);
(async()=>{
  {
    // The case of the device test: a single screen file imported over CMYK.
    const {f,u,disk,look,chosen,pick,can}=open();await load(f);
    await u.styleExport.fire();const file=disk.text;pick(kinds.cmyk[0]);
    u.spacing.value=300;u.spacing.fire('input');u.spacing.fire('change');
    const before=await look();disk.text=file;await u.styleImport.fire();const after=await look();
    assert.notEqual(before,after);assert(can('lookUndo'));
    u.lookUndo.fire();assert.match(u.status.textContent,/已復原，回到四色製版/);assert.equal(await look(),before);assert.equal(chosen(),kinds.cmyk[0]);
    assert(can('lookRedo'));u.lookRedo.fire();assert.match(u.status.textContent,/已重做/);assert.equal(await look(),after);
    u.lookUndo.fire();u.lookUndo.fire();u.lookUndo.fire();assert.equal(chosen(),'');
    console.log('PASS one Undo takes an imported file back to the other kind of plate, with its settings, paper and blue frame');
  }
  {
    // Styles, favourites, steps and hand changes over all four kinds, all the
    // way back and forward again.
    const {f,u,look,chosen,pick,can}=open();await load(f);
    let seed=11;const next=n=>(seed=seed*1103515245+12345&0x7fffffff)%n,all=Object.values(kinds);
    pick(kinds.pair?kinds.pair[0]:kinds.single[1]);u.favoriteName.value='a';u.favoriteSave.fire();
    const seen=[[await look(),chosen()]];
    for(let k=0;k<24;k++){
      const was=seen.at(-1)[0];
      if(k%6===5)u.fav0.fire();
      else if(k%6===3)u.stylePrev.fire();
      else if(k%6===4){u.densityN.value=String(20+next(70));u.densityN.fire('change');}
      else {const g=all[k%all.length];pick(g[next(g.length)]);}
      const now=await look();if(now!==was)seen.push([now,chosen()]);
    }
    assert(new Set(seen.map(s=>JSON.parse(s[0]).mode)).size>=3);
    const last=seen.length-1;
    for(let i=last-1;i>=0;i--){assert(can('lookUndo'),'undo '+i);u.lookUndo.fire();assert.equal(await look(),seen[i][0],'undo '+i);}
    for(let i=1;i<=last;i++){assert(can('lookRedo'),'redo '+i);u.lookRedo.fire();assert.equal(await look(),seen[i][0],'redo '+i);}
    assert(!can('lookRedo'));
    console.log('PASS '+last+' steps over single, Two Color, Gradient Map and CMYK go all the way back and forward');
  }
  {
    // Changed by hand in the old kind since: that work is a step, not lost.
    const {f,u,look,pick}=open();await load(f);
    pick(kinds.cmyk[0]);const old=await look();pick(kinds.single[0]);
    u.screenMode.selectedIndex=7;u.screenMode.fire('change');u.spacing.value=500;u.spacing.fire('input');u.spacing.fire('change');
    const mine=JSON.parse(await look()).state;
    u.screenMode.selectedIndex=0;u.screenMode.fire('change');u.lookUndo.fire();
    assert.equal(await look(),old);u.lookUndo.fire();
    assert.deepEqual(JSON.parse(await look()).state.inks,mine.inks);
    console.log('PASS work done by hand in the plate kind Undo returns to stays one more Undo away');
  }
  process.exit(0);
})().catch(err=>{console.error(err);process.exit(1);});
