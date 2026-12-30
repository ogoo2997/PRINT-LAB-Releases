'use strict';
// v0.6.183: the panel in Traditional Chinese, English, Japanese and Korean.
// Only what is shown changes; looks, files, layers and pixels never do.
const assert=require('node:assert/strict'),vm=require('node:vm');
const photoshop=require('./fixtures/photoshop');
const {fixture,load,output,wait,read,main,html}=require('./fixtures/panel');
const rows=require('../tools/words')(),tongue=require('../lang/translate')(rows);
const e=require('../engine/halftone'),roll=require('../engine/random')(e),stage=require('../engine/effects')();
const han=/[\u3400-\u9fff]/,kana=/[\u3040-\u30ff]/,hangul=/[\uac00-\ud7af]/,others=['en','ja','ko'];
const text=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
// Every language has it, and no Chinese is left where the language has none.
function covered(s,where){
  for(const l of others){assert(tongue.known(s,l),where+' has no '+l+': '+s);assert(tongue.text(s,l).trim(),s);}
  for(const l of ['en','ko'])assert(!han.test(tongue.text(s,l)),l+' keeps Chinese: '+s+' -> '+tongue.text(s,l));
  assert(!kana.test(tongue.text(s,'en'))&&!hangul.test(tongue.text(s,'en')+tongue.text(s,'ja'))&&!kana.test(tongue.text(s,'ko')),s);
}
{
  const flat=s=>s.replace(/\r\n/g,'\n').trim(),part=(a,b)=>{const i=main.indexOf(a),j=main.indexOf(b,i);assert(i>=0&&j>i,a);return flat(main.slice(i+a.length,j));};
  assert.equal(part('const createTongue=(function(){','\n})();\nconst tongue='),flat(read('lang/translate.js')).replace('module.exports=','return '));
  assert.deepEqual(new Function(part('const tongue=createTongue((function(){','\n})());'))(),rows);
  assert(rows.length>1000);
  console.log('PASS main.js carries the same words and translator as lang/');
}
{
  const words=new Set(),page=html.replace(/<!--[^]*?-->/g,'').replace(/<div id="langRow"[^]*?<\/div><\/div>/,'').replace(/(id="langToggle"[^>]*>)繁/,'$1');
  for(const [,s] of page.matchAll(/>([^<>]+)</g))if(s.trim())words.add(text(s.trim()));
  for(const [,s] of page.matchAll(/ (?:title|aria-label|placeholder)="([^"]*)"/g))words.add(text(s));
  assert(words.size>1100);for(const s of words)covered(s,'index.html');
  for(const q of roll.recipeList())covered(q.name,'styles');
  for(const l of others)assert.equal(new Set(roll.recipeList().map(q=>tongue.text(q.name,l))).size,roll.recipeList().length,l+' gives two styles one name');
  for(const [,name] of [...roll.styleGroups,...stage.groups])covered(name,'groups');
  for(const s of e.stocks)covered(s.label,'papers');
  console.log('PASS every name, menu, tooltip and label of the page is in three languages');
}
{
  // Whole messages written in one piece, in the panel, the host and the engine.
  let n=0;
  for(const file of ['host/photoshop.js','engine/halftone.js','main.js'])for(const [,s] of read(file).matchAll(/(?:Error|status|stackConflict|clearSource)\('((?:[^'\\]|\\.)*)'(?:,true)?\)/g))if(han.test(s)){n++;covered(s,file);}
  assert(n>150,String(n));
  for(const s of ['第 3 / 12 款：老明信片（已手調）','第 1 / 1 款：青光碎點 · 網點放大 2.5 倍','Style / 隨機風格：「碎玻璃」，每項設定都能再調整','Random CMYK / 隨機四色（保留網版）：News · 圓點 9px · 黑版 40。不喜歡可按 ↶ Undo',
    'Error [08d / Imaging.putLayerMask · 寫入四色遮色片] / 墨版遮色片讀回不符 · pixel 12','⚠ 角度相近，可能撞網：C/M 0°、C/Y 5°','符合 8 款。目前套用「鮮豔平版」在「印刷」','06 / Preview ready · 預覽完成（局部 0.4 秒，全景 1.2 秒）','Applied / 已套用紙張 #F0EEEF · 霧面模造紙 · Paper + Paper Texture。同層可繼續，換層請按 Read。',
    '風格檔讀不進來：紙張 paper.scale 的值 900 應該是 50 到 200。設定沒有改變。'])covered(s,'messages');
  assert.equal(tongue.text('第 3 / 12 款：老明信片（已手調）','en'),'3 of 12: Aged Postcard (edited)');
  assert.equal(tongue.text('06 / Preview ready · 預覽完成','ja'),'06 / プレビュー完了');
  assert.equal(tongue.text('Glow 光暈強度 %','ko'),'글로우 강도 %');
  // What is not in the table is shown as it is.
  assert.equal(tongue.text('我的明信片','en'),'我的明信片');assert.equal(tongue.text('Exported / 已匯出風格「阿公的店」','en'),'Exported “阿公的店”');
  for(const s of ['讀取圖層','Read / 讀取圖層'])assert.equal(tongue.text(s,'zh'),s);
  console.log('PASS messages, counts and errors read whole in each language, and unknown names stay');
}
for(const [locale,want] of [['zh_TW','zh'],['zh_CN','zh'],['ja_JP','ja'],['ko_KR','ko'],['en_US','en'],['fr_FR','en'],['',"zh"],[undefined,'zh']])assert.equal(tongue.of(locale),want);
const memory=(saved={})=>{const store=new Map(Object.entries(saved));return {store,getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};};
const at=id=>roll.recipeList().findIndex(q=>q.recipe===id);
(async()=>{
  assert.equal(fixture().els.lang_zh.attributes['aria-pressed'],'true');
  const box=memory(),f=fixture({uiLocale:'ja_JP',localStorage:box,selection:true}),u=f.els;
  assert.equal(u.langToggle.textContent,'日');assert.equal(box.store.has('printlab.lang'),false);
  await load(f);assert.equal(u.status.textContent,'06 / プレビュー完了');assert.match(u.sourceInfo.textContent,/^Test\.psd · /);
  u.langToggle.fire();assert.equal(u.langRow.style.display,'flex');u.lang_en.fire();
  assert.equal(u.langRow.style.display,'none');assert.equal(box.getItem('printlab.lang'),'en');assert.equal(u.status.textContent,'06 / Preview ready');assert.equal(u.styleState.textContent,'Press 🎲 for a style');
  const again=fixture({uiLocale:'ja_JP',localStorage:box});assert.equal(again.els.langToggle.textContent,'EN');
  u.lang_zh.fire();assert.equal(u.styleState.textContent,'按 🎲 抽一款風格');assert.equal(u.status.textContent,'06 / Preview ready · 預覽完成');
  console.log('PASS the panel follows Photoshop, a chosen language is kept, and changing it rewrites what is on screen');

  // Names typed by the user, looks and files are the same in every language.
  const saved={},files={},states={};
  for(const l of tongue.langs){
    const store=memory({'printlab.lang':l}),disk={name:'',text:''};
    const storage={localFileSystem:{getFileForSaving:async name=>{disk.name=name;return {write:async t=>{disk.text=t;}};}}};
    const g=fixture({localStorage:store,storage,selection:true}),w=g.els;
    await load(g);w['recipe'+at('postcard')].fire();
    w.favoriteName.value='復古';w.favoriteSave.fire();w.styleExport.fire();await wait(20);
    saved[l]=store.getItem('printlab.favorites.v1');files[l]=disk.text;states[l]=disk.name;
    assert.match(w.fav0.textContent,/^復古/);
  }
  for(const l of others){assert.equal(saved[l],saved.zh);assert.equal(files[l],files.zh);}
  assert.equal(JSON.parse(files.en).name,'老明信片');assert.equal(states.en,'PRINT LAB Aged Postcard.json');assert.equal(states.zh,'PRINT LAB 老明信片.json');
  const h=fixture({localStorage:memory({'printlab.lang':'ko','printlab.favorites.v1':saved.zh}),selection:true}),k=h.els;
  await load(h);k.fav0.fire();assert.match(k.status.textContent,/‘復古’/);assert.equal(roll.readStyle(files.en,stage).name,'老明信片');
  console.log('PASS favourites and style files are the same bytes in every language and open in any of them');

  {
    const g=fixture({localStorage:memory({'printlab.lang':'ja'})}),w=g.els,shown=()=>roll.recipeList().filter((_,i)=>w['recipe'+i].style.display!=='none').map(q=>q.recipe);
    const find=s=>{w.styleSearch.value=s;w.styleSearch.fire('input');return shown();};
    assert.deepEqual(find('水彩画'),['watercolor']);assert(find('watercolour').includes('watercolor'));assert(find('水墨').length>0);
    w.lang_ko.fire();assert(find('수채화').includes('watercolor'));assert.deepEqual(find('없는것'),[]);assert.equal(w.styleNone.textContent,tongue.text('沒有符合的風格，換個字或按「清除」','ko'));
    w.lang_en.fire();assert(find('Watercolor').includes('watercolor'));w.lang_zh.fire();assert.deepEqual(find('Watercolor'),roll.findStyles('all','Watercolor'));
    console.log('PASS the search finds a style by the name on screen as well as the Chinese and English ones');
  }
  {
    // The same steps give the same layers, names and pixels, and the text to
    // fill with is left alone.
    const out={};
    for(const l of tongue.langs){
      const g=fixture({localStorage:memory({'printlab.lang':l}),selection:true}),w=g.els;await load(g);
      w.fx_glyphText.value='青黃紅 PRINT';w.fx_glyphText.fire('change');assert.equal(w.fx_glyphText.value,'青黃紅 PRINT');
      output(w,1);await w.apply.fire();
      out[l]=JSON.stringify(g.state.layers.map(q=>[q.name,q.mask&&[...q.mask],q.rgba&&[...q.rgba]]));
      assert(!/Error|エラー|오류/.test(w.status.textContent),w.status.textContent);
    }
    for(const l of others)assert.equal(out[l],out.zh);
    assert(/PRINT LAB|Ink/.test(out.zh));
    console.log('PASS output layers, their names and pixels do not depend on the language');
  }
  {
    // The whole page, with a small document of its own: names without an id and
    // menus are written too, and Chinese comes back word for word.
    const page=tree(html),doc=page.document,ps=photoshop({});
    const context={console:{log(){},error(){}},document:doc,setTimeout,clearTimeout,localStorage:memory(),require(id){if(id==='uxp')return {host:{uiLocale:'zh_TW'}};return ps.ps;}};
    vm.runInNewContext(main,context);
    const all=()=>doc.querySelectorAll('#panel *').map(q=>[q.id,q.children.length?'':q.textContent.trim(),q.title||q.getAttribute('title')||'',q.getAttribute('aria-label'),q.getAttribute('placeholder')]);
    const before=JSON.stringify(all()),byId=id=>doc.getElementById(id);
    byId('styleGroup').selectedIndex=3;
    for(const l of others){
      byId('lang_'+l).fire('click');
      assert.equal(byId('panel').className,'words '+l);
      const items=byId('styleGroup').querySelectorAll('sp-menu-item').map(q=>q.textContent);
      assert.equal(items.length,html.match(/<sp-dropdown id="styleGroup"[^]*?<\/sp-dropdown>/)[0].split('<sp-menu-item').length-1);assert.equal(items[0],tongue.text('全部 '+roll.recipeList().length+' 款',l));
      await wait(10);assert.equal(byId('styleGroup').selectedIndex,3);
      if(l!=='ja')for(const words of all())for(const s of words.slice(1))assert(!s||!han.test(s)||/^(繁|日)/.test(s),l+' shows '+words);
    }
    byId('lang_zh').fire('click');await wait(10);assert.equal(JSON.stringify(all()),before);
    console.log('PASS no Chinese is left on the English and Korean pages, and going back restores every word');
  }
})().catch(err=>{console.error(err);process.exit(1);});

// Just enough of a document to walk index.html.
function tree(source){
  class El{
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.own='';this.attributes={};this.style={};this.handlers={};this.title='';this.className='';this.value='';this.selectedIndex=0;}
    get id(){return this.attributes.id||'';}
    get textContent(){return this.own+this.children.map(q=>q.textContent).join('');}
    set textContent(s){this.children=[];this.own=String(s);}
    set innerHTML(s){assert.equal(s,'');this.children=[];this.own='';}
    getAttribute(k){return k in this.attributes?this.attributes[k]:null;}
    setAttribute(k,v){this.attributes[k]=String(v);if(k==='title')this.title=String(v);}
    appendChild(q){this.children.push(q);return q;}
    addEventListener(k,fn){this.handlers[k]=fn;}
    removeEventListener(k){delete this.handlers[k];}
    fire(k,q){return this.handlers[k]?.(q);}
    all(){return this.children.flatMap(q=>[q,...q.all()]);}
    querySelectorAll(s){return this.all().filter(q=>q.tagName===s.toUpperCase());}
    querySelector(s){return this.querySelectorAll(s)[0]||null;}
  }
  const root=new El('html'),open=[root];
  for(const [,close,tag,attrs,words] of source.replace(/<!--[^]*?-->/g,'').matchAll(/<(\/?)([a-z][\w-]*)([^>]*)>([^<]*)/gi)){
    if(close){while(open.length>1&&open.pop().tagName!==tag.toUpperCase());}
    else{
      const q=new El(tag);
      for(const [,k,,v] of attrs.matchAll(/([\w-]+)(="([^"]*)")?/g))q.setAttribute(k,text(v||''));
      q.value=q.getAttribute('value')||'';open.at(-1).appendChild(q);
      if(!/^(?:img|meta|link|input|br)$/i.test(tag))open.push(q);
    }
    open.at(-1).own+=text(words);
  }
  const document={getElementById:id=>root.all().find(q=>q.id===id)||null,createElement:tag=>new El(tag),addEventListener(){},
    querySelectorAll:s=>{assert.equal(s,'#panel *');return document.getElementById('panel').all();}};
  return {document};
}
