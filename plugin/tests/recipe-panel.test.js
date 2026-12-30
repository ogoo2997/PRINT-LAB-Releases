'use strict';
// v0.6.107 cross-section recipes in the panel: one press sets the plates,
// tone, texture, old sheet and paper stock through the favourite loader,
// takes no favourite slot, keeps the output mode and leaves every setting
// adjustable. Only the panel preview changes before Apply.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const roll=require('../engine/random')(e);
const {fixture,load,wait,html}=require('./fixtures/panel');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const store=()=>{const slots=new Map();return {slots,getItem:k=>slots.has(k)?slots.get(k):null,setItem:(k,v)=>slots.set(k,String(v))};};
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const pressed=el=>el.attributes['aria-pressed']==='true';
async function open(localStorage){
  const f=fixture({selection:true,storage,localStorage,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);u.styleToggle.fire();
  return {f,u};
}
async function settle(f){
  for(let i=0;i<400;i++){if(!f.els.previewState.textContent)break;await wait(5);}
  await wait(30);
}
(async()=>{
  assert.match(html,/<div id="styleDetail" class="page">[^]*?id="styleActions"[^]*?id="styleLockRow"[^]*?id="recipeRow"[^]*?id="recipe0"[^]*?id="recipe21"/);
  const ls=store();
  const {f,u}=await open(ls);
  const list=roll.recipeList();
  // v0.6.133: each style is a picture with its name, in recipe order.
  list.forEach(({recipe,name},i)=>assert.match(html,new RegExp('id="recipe'+i+'" class="styleChip"[^>]*><img src="assets/styles/'+recipe+'\\.png" alt=""><span>'+name+'</span>')));
  // Fit to Picture off: a recipe sets its documented values.
  assert(pressed(u.styleFit));u.styleFit.fire();assert(!pressed(u.styleFit));assert.equal(u['recipe'+list.length],undefined);

  // RC1: from a single screen, the recipe switches to Four Color and sets
  // every section in one press.
  u.recipe0.fire();
  assert.equal(u.screenMode.selectedIndex,7);
  assert.match(u.status.textContent,/已套用配方「老明信片」，紙材可在「調整」的「紙張」更換/);
  assert.equal(u.blackGenN.value,'76');
  for(const [i,density] of [86,88,90,92].entries()){
    u['process'+i].fire();
    assert.equal(u.densityN.value,String(density));assert.equal(u.spacingN.value,'6.4');
    assert.equal(u.contrastN.value,'2');assert.equal(u.gammaN.value,'90');
    assert.equal(u.blackPointN.value,'23');assert.equal(u.dotShape.selectedIndex,10);
  }
  u.process0.fire();
  for(const [id,v] of [['cmykFoldN',22],['cmykTornN',35],['cmykSunN',15],['cmykMottleN',25],['cmykDropoutN',12],['scumN',12],['hickeyN',4]])assert.equal(u[id].value,String(v),id);
  assert(pressed(u.cmykFoldVertical));
  assert.equal(u.paper.value,'#E8DCC3');assert.equal(u.stockName.textContent,'裸露瓦楞紙');
  assert(pressed(u.stock12));assert.equal(u.textureStrength.value,38);
  assert.equal(u.favRow0.style.display,'none');assert.equal(ls.slots.has('printlab.favorites.v1'),false);
  console.log('PASS the one recipe button switches to Four Color and sets plates, tone, texture, old sheet and the default flute stock without taking a favourite slot');

  // RC2: one Undo step for the look; every value stays adjustable alone.
  u.cmykFoldN.value='40';u.cmykFoldN.fire('change');
  assert.equal(u.blackGenN.value,'76');assert.equal(u.dotShape.selectedIndex,10);assert.equal(u.cmykTornN.value,'35');
  u.lookUndo.fire();assert.equal(u.cmykFoldN.value,'22');
  u.lookUndo.fire();assert.equal(u.blackGenN.value,'100');assert.equal(u.cmykFoldN.value,'0');
  u.lookRedo.fire();assert.equal(u.blackGenN.value,'76');assert.equal(u.cmykFoldN.value,'22');
  console.log('PASS the recipe look is one Undo step and each setting stays adjustable on its own');

  // RC3: the output mode stays as set: a transparent paper is kept.
  u.paperSwatch.fire();u.clearPaper.fire();assert(pressed(u.clearPaper));u.paperDone.fire();
  u.recipe0.fire();
  assert(pressed(u.clearPaper));assert(pressed(u.stock12));assert.equal(u.paper.value,'#E8DCC3');
  u.paperSwatch.fire();u.clearPaper.fire();assert(!pressed(u.clearPaper));u.paperDone.fire();
  // Kraft is picked in PAPER like any look: the stock and its suggested
  // colour change, the plates, texture and old sheet do not, and no Undo
  // step is added. The postcard colour can be typed back in.
  const look=()=>[u.blackGenN.value,u.densityN.value,u.spacingN.value,u.blackPointN.value,u.dotShape.selectedIndex,u.cmykFoldN.value,u.cmykTornN.value,u.cmykSunN.value,u.scumN.value,u.hickeyN.value].join();
  const before=look(),undoable=u.lookUndo.attributes['aria-disabled'];
  u.paperSwatch.fire();u.stock13.fire();
  assert(pressed(u.stock13));assert.equal(u.stockName.textContent,'牛皮紙板');assert.equal(u.paper.value,e.stocks[12].hex);
  u.paper.value='#E8DCC3';u.paper.fire('change');u.paperDone.fire();
  assert.equal(u.paper.value,'#E8DCC3');assert.equal(look(),before);assert.equal(u.lookUndo.attributes['aria-disabled'],undoable);
  console.log('PASS a recipe keeps the transparent output choice, and kraft picked in PAPER changes only the paper');

  // RC4: the preview is the engine render of the recipe on its stock.
  await settle(f);
  const item=roll.recipeItem('postcard');item.paper.stock=e.stocks[12];
  const inks=item.state.inks.map(ink=>({...ink,...item.state.fold}));
  const tile=e.paperTile(item.paper.stock,fs.readFileSync(path.join(__dirname,'../assets/paper/kraft.bin')));
  const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2])),
    alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  const frame=e.renderCmyk(src,inks,76,{},{hex:'#E8DCC3',clear:false,texture:e.paperTexture(tile,100,38)});
  const q=e.settings(inks[0]);
  e.tearFrame(frame,src,{},{torn:q.torn,pins:q.pins,punch:q.punch,dogEar:q.dogEar,inkSeed:q.inkSeed,sheetSeed:q.sheetSeed,paper:'#E8DCC3'});
  assert.deepEqual([...f.stats.preview],[...frame.data]);
  console.log('PASS the recipe preview with kraft picked in PAPER matches the engine render, the vertical fold and the torn edge');

  // RC6 (v0.6.108): every style recipe opens its own mode, keeps the
  // transparent output choice and the favourite slots, and its preview is
  // the engine render of the recipe on its stock.
  const recipeProof=require('./fixtures/recipe-proof');
  const modes={cmyk:7,pair:5,single:0};
  // Each mode keeps its own paper: turn Clear on in the recipe's mode,
  // apply the recipe again and it stays on.
  for(const [i,{recipe,name}] of list.entries()){
    if(!i)continue;
    u['recipe'+i].fire();
    const it=roll.recipeItem(recipe);
    assert.equal(u.screenMode.selectedIndex,it.mode==='single'?{dot:0,line:2,grain:3,dither:8,thermal:9,circle:13,ray:14,stipple:15,threshold:4,hatch:12,xerox:11,tone:16}[it.state.screen]:modes[it.mode],recipe);
    assert.match(u.status.textContent,new RegExp('已套用配方「'+name+'」'));
    assert(pressed(u['stock'+(it.paper.stock?e.stocks.indexOf(it.paper.stock)+1:0)]),recipe);
    assert.equal(u.paper.value,it.paper.hex);assert.equal(u.favRow0.style.display,'none');
    u.paperSwatch.fire();u.clearPaper.fire();assert(pressed(u.clearPaper),recipe);u.paperDone.fire();
    u['recipe'+i].fire();assert(pressed(u.clearPaper),recipe);
    u.paperSwatch.fire();u.clearPaper.fire();u.paperDone.fire();
  }
  for(const [i,{recipe}] of list.entries()){
    if(!i)continue;
    u['recipe'+i].fire();await settle(f);
    assert.deepEqual([...f.stats.preview],[...recipeProof(e,roll.recipeItem(recipe),src).data],recipe);
  }
  console.log('PASS each style recipe opens its own mode with its stock, keeps a transparent output and the favourite slots, and previews as the engine render');

  // RC7 (v0.6.133): with Fit to Picture on, the preview is the engine
  // render of the fitted recipe, and the button of the style in use is lit.
  u.styleFit.fire();assert(pressed(u.styleFit));
  const stats=roll.pictureStats(src);
  for(const id of ['vivid','riso','letterpress','woodcut','popart']){
    const i=list.findIndex(x=>x.recipe===id);
    u['recipe'+i].fire();await settle(f);
    assert(pressed(u['recipe'+i])&&u['recipe'+i].className==='styleChip styleChosen',id);
    assert.equal(list.filter((_,k)=>pressed(u['recipe'+k])).length,1);
    assert.deepEqual([...f.stats.preview],[...recipeProof(e,roll.fitItem(roll.recipeItem(id),stats),src).data],id);
  }
  u.styleFit.fire();
  console.log('PASS Fit to Picture previews the fitted recipe and only the style in use is lit');

  // RC5: a recipe can be kept as a favourite and comes back after reopening.
  u.recipe0.fire();u.paperSwatch.fire();u.stock13.fire();u.paper.value='#E8DCC3';u.paper.fire('change');u.paperDone.fire();
  u.favoriteName.value='我的明信片';u.favoriteSave.fire();
  assert.equal(u.fav0.textContent,'我的明信片 · 四色');
  const again=await open(ls),r=again.u;
  assert.equal(r.screenMode.selectedIndex,0);
  r.fav0.fire();
  assert.equal(r.screenMode.selectedIndex,7);assert.equal(r.blackGenN.value,'76');assert.equal(r.cmykFoldN.value,'22');
  assert(pressed(r.stock13));assert.equal(r.paper.value,'#E8DCC3');
  console.log('PASS a recipe saved as a favourite restores the whole look and the kraft stock in a new panel');
})().catch(err=>{console.error(err);process.exit(1);});
