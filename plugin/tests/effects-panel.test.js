'use strict';
// v0.6.135 ＋ 特效 in the panel: one section for every mode, previews and
// output from the same processed picture, Undo, looks, Keep and Clear, and
// the host always checks the document against the pixels that were read.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),stage=require('../engine/effects')();
const {fixture,load,wait,output,html}=require('./fixtures/panel');
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>{const p=i/3|0,x=p%w;return x>8&&x<15?[240,230,40][i%3]:(i*31)%120;});
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2])),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
const pressed=el=>el.attributes['aria-pressed']==='true',off=el=>el.attributes['aria-disabled']==='true';
async function settle(f){for(let i=0;i<400;i++){if(!f.els.previewState.textContent)break;await wait(5);}await wait(30);}
const set=(u,key,v)=>{u['fx_'+key+'N'].value=String(v);u['fx_'+key+'N'].fire('change');};
const slots=new Map(),localStorage={getItem:k=>slots.has(k)?slots.get(k):null,setItem:(k,v)=>slots.set(k,String(v))};
(async()=>{
  const f=fixture({selection:true,localStorage,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);u.styleFit.fire();await settle(f);
  assert.match(html,/id="detailBar"[^]*?id="transferToggle"[^]*?id="effectToggle"[^]*?id="sheetToggle"/);
  u.effectToggle.fire();assert.equal(u.effectDetail.style.display,'flex');assert.equal(u.effectToggle.textContent,'特效');assert(off(u.fxClear));
  assert.equal(u.fxTools.style.display,'none');assert.equal(u.fxState.style.display,'flex');
  for(const [id,name] of stage.groups){u['fxTab_'+id].fire();assert(pressed(u['fxTab_'+id]));for(const [other] of stage.groups)assert.equal(u['fxGroup_'+other].style.display,other===id?'flex':'none');assert.equal(u['fxTab_'+id].textContent,name);}
  for(const c of stage.controls)assert(c.choices&&!stage.menu(c)?c.choices.every(([v])=>u['fx_'+c.key+'_'+v]):u['fx_'+c.key],c.key);
  // A short list is buttons, a long one a menu; both hold the same kinds.
  const pick=(key,kind)=>{const c=stage.controls.find(c=>c.key===key);if(!stage.menu(c)){u['fx_'+key+'_'+kind].fire();return;}u['fx_'+key].selectedIndex=c.choices.findIndex(([v])=>v===kind);u['fx_'+key].fire('change');};
  for(const c of stage.controls)if(stage.menu(c)){
    const items=[...html.slice(html.indexOf('<sp-dropdown id="fx_'+c.key+'"')).split('</sp-dropdown>')[0].matchAll(/<sp-menu-item[^>]*>([^<]+)</g)].map(m=>m[1]);
    assert.deepEqual(items,c.choices.map(([,name])=>name),c.key);
  }
  // Only controls that do something show: those of the kind in use, and
  // none that shape an effect while it is off.
  const seen=()=>stage.controls.filter(c=>stage.folds(c)&&u['fxRow_'+c.key].style.display!=='none').map(c=>c.key);
  const wanted=p=>stage.controls.filter(c=>stage.folds(c)&&stage.shown(c,stage.settings(p))).map(c=>c.key);
  assert.deepEqual(seen(),[]);
  for(const key of ['glyph','art','cut','lite','map','frame'])for(const [kind] of stage.controls.find(c=>c.key===key).choices){
    u.fxClear.fire();pick(key,kind);assert.deepEqual(seen(),wanted({[key]:kind}),key+' '+kind);assert.equal(seen().length>0,kind!=='none',key+' '+kind);
  }
  u.fxClear.fire();assert.deepEqual(seen(),[]);
  set(u,'glass',40);assert.deepEqual(seen(),['glassPitch','glassAngle','glassLight']);pick('glassType','frost');assert.deepEqual(seen(),['glassPitch','glassLight']);u.fxClear.fire();
  pick('lite','led');assert.deepEqual(seen(),['liteInk','liteSize','litePower']);u.lookUndo.fire();assert.deepEqual(seen(),[]);u.lookRedo.fire();assert.equal(u.fx_lite.selectedIndex,stage.controls.find(c=>c.key==='lite').choices.findIndex(([v])=>v==='led'));u.fxClear.fire();assert.equal(u.fx_lite.selectedIndex,0);
  pick('glyph','text');
  const type=text=>{u.fx_glyphText.value=text;u.fx_glyphText.fire('change');};
  type('春A龘');assert.equal(u.fx_glyphText.value,'春A龘');assert(u.fx_glyphTextNote.textContent.endsWith('：龘'));type('龘');assert(u.fx_glyphTextNote.textContent.includes('PRINT LAB')&&u.fx_glyphTextNote.textContent.endsWith('：龘'));type('HELLO ');assert.equal(u.fx_glyphTextNote.textContent,'');
  u.lookUndo.fire();u.lookUndo.fire();assert.equal(u.fx_glyphText.value,'春A龘');u.fxClear.fire();
  // A hidden control never changes a pixel, whatever value it holds.
  {
    const bytes=p=>Buffer.from(stage.apply(src,p).color.data),kinds=new Set(stage.controls.flatMap(c=>c.when?Object.keys(c.when):[]));let n=0;
    const bases=[{fxContrast:20}];for(const key of kinds)for(const [kind] of stage.controls.find(c=>c.key===key).choices)bases.push({fxContrast:20,[key]:kind,...(key==='glassType'?{glass:60}:key==='warpType'?{warp:60}:{})});
    for(const base of bases){
      const was=bytes(base);
      for(const c of stage.controls)if(stage.folds(c)&&!stage.shown(c,stage.settings(base)))for(const v of c.choices?[c.choices[c.choices.length-1][0]]:c.text?['春']:[c.lo,c.hi]){assert(bytes({...base,[c.key]:v}).equals(was),c.key+' '+v+' in '+JSON.stringify(base));n++;}
    }
    console.log('PASS '+n+' values of hidden controls change nothing, so hiding them loses nothing');
  }
  console.log('PASS ＋ 特效 shows '+stage.groups.length+' families one at a time and every control of the table');

  // The single-ink preview and Quick Apply print the processed picture.
  const q={shift:6,shiftAngle:0,shiftSoft:0},was=[...f.stats.preview];
  set(u,'shiftSoft',0);set(u,'shift',6);await settle(f);
  assert.equal(u.fxTools.style.display,'flex');assert.equal(u.effectToggle.textContent,'特效 •');assert.equal(u.fxTab_shift.textContent,'色散 •');
  const art=stage.apply(src,q);
  assert.notDeepEqual([...f.stats.preview],was);
  assert.deepEqual([...f.stats.preview],[...e.renderPreview(art,{...e.settings({})},{left:0,top:0,width:w,height:h,outWidth:w,outHeight:h}).data]);
  await u.apply.fire();assert.match(u.status.textContent,/^Applied/);
  assert.deepEqual([...f.stats.preview],[...e.render(art,e.settings({})).data]);
  console.log('PASS the preview and Quick Apply are byte for byte the engine render of the processed picture, and the read source still passes the host checks');

  // The same effect in every mode.
  for(const [index,frame] of [[5,()=>e.renderPair(art,e.pairDefaults())],[6,()=>e.renderGradient(art,e.gradientDefaults())],[7,()=>{const c=e.cmykPreset('Classic');return e.renderCmyk(art,c.inks,c.black);}]]){
    u.screenMode.selectedIndex=index;u.screenMode.fire('change');await settle(f);
    assert.deepEqual([...f.stats.preview],[...frame().data],'mode '+index);
  }
  await u.apply.fire();assert.match(u.status.textContent,/^Applied/);
  console.log('PASS Two Color, Gradient Map and Four Color print the same effect, and a Four Color group is written');

  // Undo, a saved look, a favourite and Clear.
  set(u,'shift',20);assert.equal(u.fx_shiftN.value,'20');u.lookUndo.fire();assert.equal(u.fx_shiftN.value,'6');u.lookRedo.fire();assert.equal(u.fx_shiftN.value,'20');
  u.fx_shiftMode_cmyk.fire();assert(pressed(u.fx_shiftMode_cmyk));
  u.lookSave.fire();u.favoriteName.value='特效';u.favoriteSave.fire();
  u.fxClear.fire();assert.equal(u.effectToggle.textContent,'特效');assert.equal(u.fx_shiftN.value,'0');assert(off(u.fxClear));
  u.lookRecall.fire();assert.equal(u.fx_shiftN.value,'20');assert(pressed(u.fx_shiftMode_cmyk));
  u.fxClear.fire();u.fav0.fire();assert.equal(u.fx_shiftN.value,'20');
  u.lookRandom.fire();assert.equal(u.fx_shiftN.value,'20','Random keeps the effect');
  console.log('PASS effects take part in Undo, saved looks and favourites, Random leaves them alone and Clear turns them off');

  // Styles: one without effects turns them off; Keep holds them.
  u.recipe1.fire();assert.equal(u.fx_shiftN.value,'0');
  set(u,'shift',11);u.styleLockEffect.fire();assert(pressed(u.styleLockEffect));
  u.recipe4.fire();assert.equal(u.fx_shiftN.value,'11');assert.equal(u.screenMode.selectedIndex,0);
  u.styleLockEffect.fire();u.recipe22.fire();assert.equal(u.fx_shiftN.value,'13');
  const seed=u.fx_seedN.value;for(let i=0;i<4&&u.fx_seedN.value===seed;i++)u.fxDice.fire();assert.notEqual(u.fx_seedN.value,seed);
  set(u,'shift','999');assert.equal(u.fx_shiftN.value,'60');u.fx_shiftN.value='abc';u.fx_shiftN.fire('change');assert.equal(u.fx_shiftN.value,'60');
  console.log('PASS a style sets its own effect or none, Keep Effects holds the current one, and values stay in range');

  // Clear output and editable group use the processed picture too.
  const g=fixture({selection:true,pixels:{w,h,n:3,data}});await load(g);await groupAndOriginal(g);
})().catch(err=>{console.error(err);process.exit(1);});
async function groupAndOriginal(f){
  const u=f.els;set(u,'shift',6);set(u,'shiftSoft',0);await settle(f);
  output(u,1);await u.apply.fire();assert.match(u.status.textContent,/可編輯群組/);
  u.compare.fire();await settle(f);assert.deepEqual([...f.stats.preview].slice(0,30),[...e.original(src,{left:0,top:0,width:w,height:h,outWidth:w,outHeight:h},false).data].slice(0,30));
  console.log('PASS the editable group is written from the processed picture and Original still shows the picture that was read');
}
