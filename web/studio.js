import {roll,effects,styleFile,plain,fx} from './core.js';
import {$,btn,el,icon,option,tip,get,save,localize,t,lang,dictionary} from './ui.js';
import {state,buildControls} from './controls.js';
import {loadImage,savePrint,download,formats} from './files.js?v=svg1';
import {notify,setupPreview,setSource,refresh} from './preview.js';

const repo='https://github.com/ogoo2997/PRINT-LAB-Releases';
const installer=repo+'/releases/download/v0.6.188-alpha1/studio.printlab.alpha_PS.ccx';
const copy=value=>structuredClone(value);
let library,doc,item,base,clear=false,fit=true,scope=[],bag=[],favorites=[],savedOnly=false;
let past=[],future=[],loading=0,locks={},active='',exporting=null;
const small=matchMedia('(max-width: 900px)');
const styleById=id=>library.styles.find(q=>q.id===id);
const translate=q=>q?t(q.name,q.en):'';
const title=()=>translate(styleById(item.recipe))||item.name;
const fileStem=()=>doc.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}._-]/gu,'-').slice(0,75)+'-'+(item.recipe||'PRINT-LAB');
const recipeId=file=>library.styles.some(s=>s.id===file)?file:null;
const fileFor=()=>styleFile(item,doc.zoom);
const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',yes);
const prime=(id,variant=false)=>{
  const q=variant?roll.styleVariant(id,Math.random):roll.recipeItem(id);
  const next=fit?roll.fitItem(q,doc.stats):q;
  // As in the panel's fitted(), clamp the random effects before saving.
  const settings=fx(next);
  if(settings)next.state=roll.withFx(next.mode,next.state,effects.compact(settings));
  return next;
};
function snapshot(){return copy({item,clear,base,active})}
function commit(){
  const last=past.at(-1);
  if(last && last.clear===clear && last.active===active && JSON.stringify(last.item)===JSON.stringify(item))return;
  past.push(snapshot());if(past.length>120)past.shift();future=[];
}
function step(back){
  if(back && past.length>1)future.push(past.pop());
  else if(!back&&future.length)past.push(future.pop());
  else return;
  ({item,clear,base,active}=copy(past.at(-1)));state.plate=0;sync();draw();
}
function sync(fast=false){
  $('name').textContent=title();
  $('name').title=title();
  $('undo').disabled=past.length<2;$('redo').disabled=!future.length;
  const saved=favorites.some(f=>f.file===roll.writeStyle(item,{zoom:doc.zoom,plugin:'0.6.188'}) && f.clear===clear);
  pressed('save',saved);
  tip($('save'),saved?'移除收藏':'收藏目前設定');
  $('grid').querySelectorAll('[data-key]').forEach(b=>{
    b.setAttribute('aria-pressed',b.dataset.key===active);
  });
  $('variation').disabled=roll.styleItems.every(k=>locks[k]);
  refresh(item,clear,fast);
}
function draw(){
  if(!item)return;
  buildControls({item,transparent:clear,levels:()=>doc.levels,
    change(final){if(final)commit();sync(!final)},draw,
    reset(){item=copy(base);state.plate=0;commit();sync();draw()},
    toggleClear(v){clear=v;commit();sync();draw()}
  });
}
function tab(next){
  state.tab=next;
  document.body.dataset.tab=next;
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.tab===next);
  $('settings').scrollTop=0;
  draw();
}
function choose(next,key,keep=true){
  if(keep && item){
    const prev=item;
    next=roll.keepForStyle(next,prev,locks);
    if(!next.paper)next.paper=copy(prev.paper);
  }
  next.paper??=plain();
  active=key;item=copy(next);base=copy(item);
  state.plate=0;
  commit();sync();draw();
  $('settings').scrollTop=0;
}
function fromFile(file,recipe){
  const raw=roll.readStyle(file,effects);
  const q=fit?roll.rescale(raw,doc.zoom/raw.fileZoom):raw;
  q.recipe=recipeId(recipe);
  return q;
}
function applyKey(key,variant=false){
  if(!doc)return;
  const f=favorites.find(f=>f.key===key);
  if(f){
    const q=fromFile(f.file,f.recipe);
    clear=!!f.clear;choose(q,key,false);
  }else choose(prime(key,variant),key);
}
function vary(){
  if(!item)return;
  if(item.recipe && item.mode===roll.recipeItem(item.recipe).mode)choose(prime(item.recipe,true),item.recipe);
  else{
    const q=copy(item);
    const before=fx(q);
    q.state=roll.withFx(q.mode,roll.nudge(q.mode,q.state,Math.random),before);
    choose(q,active);
  }
}
function random(){
  if(!scope.length||!doc)return;
  if(scope.length===1 && scope[0]===active)return vary();
  if(!bag.length)bag=roll.styleRound(Math.random,active,scope);
  applyKey(bag.shift(),true);
  const selected=$('grid').querySelector('[aria-pressed=true]');
  selected?.scrollIntoView({block:'nearest'});
}
function persist(next){
  if(!save('web-styles',JSON.stringify(next))){notify(t('無法儲存，請匯出風格檔。'));return false}
  favorites=next;grid();return true;
}
function unstar(key){
  if(persist(favorites.filter(f=>f.key!==key))){
    if(active===key)active=item.recipe||'';
    sync();
  }
}
function star(){
  if(!doc)return;
  let file;
  try{file=fileFor()}catch(error){notify(t('無法讀取風格檔'));console.error(error);return}
  const old=favorites.find(f=>f.file===file&&clear===f.clear);
  if(old)return unstar(old.key);
  if(favorites.length>=120){notify(t('收藏已滿，請先移除一款。'));return}
  const entry={key:'saved-'+Date.now(),recipe:item.recipe,file,clear,name:item.name};
  if(persist([entry,...favorites])){
    if(savedOnly)active=entry.key;
    sync();notify(t('已收藏在此瀏覽器'));
  }
}
function filter(){
  const words=$('search').value.normalize('NFKC').toLowerCase().trim().split(/[\s,，、]+/).filter(Boolean);
  const category=$('category').value;
  return (savedOnly?favorites:library.styles).filter(s=>{
    const q=savedOnly?styleById(s.recipe):s;
    const text=[q?.name,q?.en,q?.id,...q?.tags||[],translate(q),s.name,t(library.categories.find(c=>c.id===q?.category)?.name||'')].join(' ').normalize('NFKC').toLowerCase();
    return (category==='all'||category===q?.category)&&words.every(w=>text.includes(w));
  });
}
function grid(){
  const list=filter(),g=$('grid'),keys=list.map(q=>q.key||q.id);
  if(keys.join('/')!==scope.join('/'))bag=[];
  scope=keys;
  $('random').disabled=!keys.length;
  $('count').textContent=list.length;
  pressed('favorites',savedOnly);
  const old=g.scrollTop;g.replaceChildren();
  list.forEach((style,i)=>{
    const q=savedOnly?styleById(style.recipe):style;
    const key=keys[i],name=savedOnly?style.name:translate(q);
    const card=el('div','card');
    const b=btn('',()=>applyKey(key));
    b.dataset.key=key;b.setAttribute('aria-pressed',key===active);
    const image=el('img');image.loading=i<8?'eager':'lazy';image.decoding='async';
    image.src=q?'plugin/'+q.thumbnail:'proofs/original.png';
    image.alt='';image.width=160;image.height=120;
    const label=el('span','cardname',name);b.title=name;
    const sign=el('span','tick');sign.append(icon('check'));
    b.append(image,label,sign);card.append(b);
    if(savedOnly)card.append(tip(btn('',()=>unstar(key),'trash','delete'),'移除收藏'));
    g.append(card);
  });
  if(!list.length)g.append(el('p','hint',t(savedOnly&&!favorites.length?'按預覽下方的愛心，收藏這次設定。':'找不到風格，請更換關鍵字或分類。')));
  g.scrollTop=old;
}

async function openImage(file){
  if(!file)return;
  const seq=++loading;
  let next;
  try{next=await loadImage(file)}
  catch(error){
    if(seq===loading)notify(t(error.message==='size'?'最多 2,400 萬像素，長邊最多 16,384 px。':'請選擇有可見內容的 PNG、JPEG 或 WebP。'));
    return;
  }
  if(seq!==loading){next.bitmap.close();return}
  if(item){
    const untouched=item.recipe && JSON.stringify(item)===JSON.stringify(base) && JSON.stringify(item)===JSON.stringify(prime(item.recipe));
    if(untouched)item=null;
    else if(fit)item=roll.rescale(item,next.zoom/doc.zoom);
  }
  const key=item?.recipe||recipeId(active)||'comic';
  doc?.bitmap.close();doc=next;setSource(doc);
  past=[];future=[];bag=[];document.body.classList.remove('starting');
  choose(item||prime(key),item?active:key,false);
}
async function demo(){
  const seq=++loading;
  const response=await fetch('proofs/original.png');
  if(!response.ok)throw Error('demo');
  const blob=await response.blob();
  if(seq!==loading)return;
  await openImage(new File([blob],'Sailboat.png',{type:'image/png'}));
}
async function importStyle(file){
  if(!file||!doc)return;
  const current=doc;
  try{
    if(file.size>800000)throw Error('size');
    const q=fromFile(await file.text(),null);
    if(current!==doc)return;
    choose(q,'',false);
    notify(t('已匯入風格'));
  }catch{notify(t('無法讀取風格檔'))}
}
function dialog(name){
  $('body').replaceChildren();$('dialogTitle').textContent=t(name);
  if(!$('dialog').open)$('dialog').showModal();
  return $('body');
}
function close(){ $('dialog').close() }
function link(parent,label,href){
  const a=el('a','menuLink',t(label));
  a.href=href;
  if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
  a.append(icon('external'));parent.append(a);
}
function plugin(){
  const parent=dialog('Photoshop 外掛');
  parent.append(el('strong','','PRINT LAB v0.6.188 Alpha 1'),el('p','',t('Photoshop 桌面版 25.0 以上。此測試版尚未實機驗收，請先備份文件。')));
  const a=el('a','lime',t('下載外掛')+' · 12.8 MB');a.href=installer;
  a.download='studio.printlab.alpha_PS.ccx';a.prepend(icon('download'));parent.append(a);
  link(parent,'安裝指南',repo+'/blob/main/INSTALL.md'+({zh:'',en:'#english',ja:'#日本語',ko:'#한국어'})[lang]);
  link(parent,'發行紀錄',repo+'/releases');
}
function more(){
  const parent=dialog('PRINT LAB');
  parent.append(el('p','hint',t('圖片在瀏覽器內處理，不會上傳。支援拖放或貼上圖片。')));
  parent.append(btn('開啟範例圖',()=>{close();demo().catch(()=>notify(t('讀取失敗')))},'image','menuLink'));
  parent.append(btn('匯入風格',()=>{close();$('styleFile').click()},'import','menuLink'));
  parent.append(btn('Photoshop 外掛',plugin,'plugin','menuLink pluginLink'));
  link(parent,'試印圖鑑','./?lang='+lang+'#gallery');
  link(parent,'GitHub',repo);
  link(parent,'贊助 PRINT LAB',lang==='zh'?'https://portaly.cc/ogoo2997/support':'https://www.paypal.com/ncp/payment/RGVVBPFGWXRYL');
}
function keep(){
  const parent=dialog('換風格時保留');
  parent.append(el('p','hint',t('跨製版方式只保留紙材和特效。')));
  const panel=el('div','lockset');
  for(const key of roll.styleItems){
    const toggle=btn(roll.styleItemLabels[key],()=>{
      locks[key]=!locks[key];toggle.setAttribute('aria-pressed',!!locks[key]);
      const locked=Object.values(locks).some(Boolean);
      $('variation').disabled=roll.styleItems.every(k=>locks[k]);
      pressed('locks',locked);$('locks').replaceChildren(icon(locked?'lock':'unlock'));
    });
    toggle.setAttribute('aria-pressed',!!locks[key]);panel.append(toggle);
  }
  parent.append(panel,btn('完成',close,null,'lime'));
}
function output(){
  if(!doc)return;
  const parent=dialog('匯出');
  const type=el('select'),format=el('select'),description=el('p','hint');
  tip(type,'輸出');tip(format,'格式');
  for(const [k,v] of Object.entries({paper:'含紙張',clear:'透明底',separate:'分版 PNG',json:'風格檔'}))type.add(option(k,t(v)));
  for(const k of Object.keys(formats))format.add(option(k,k.toUpperCase()));
  format.add(option('svg',t('SVG 向量圖')));
  const detail=el('select');
  tip(detail,'向量色階');
  for(const [key,label] of [['auto','自動色階（依網版）'],['mono','單階輪廓'],['fine','細緻色階（16 階）']])
    detail.add(option(key,t(label)));
  type.value=clear?'clear':'paper';
  const info=el('strong','',doc.width+' × '+doc.height+' px');
  const submit=btn('下載',async()=>{
    if(exporting)return;
    const abort=new AbortController();exporting=abort;
    type.disabled=format.disabled=detail.disabled=submit.disabled=true;
    submit.textContent=t('正在匯出…');
    try{
      const file=type.value==='json'||type.value==='separate'?fileFor():null;
      const ext=type.value==='json'?'json':type.value==='separate'?'zip':format.value;
      const blob=file && ext==='json'?new Blob([file],{type:'application/json'}):
        await savePrint(doc,item,format.value,type.value,file,abort.signal,detail.value);
      if(abort.signal.aborted)return;
      download(blob,fileStem()+'.'+ext);close();
    }catch(error){
      if(abort.signal.aborted)return;
      console.error(error);type.disabled=format.disabled=detail.disabled=submit.disabled=false;
      submit.textContent=t('重試');
      description.textContent=t(({
        'svg-complex':'向量節點過多。請選單階輪廓、加大網點間距，或換用較小的圖片。',
        'svg-empty':'目前色階沒有可描繪的墨跡。請提高墨量或選擇細緻色階。'
      })[error.message] || '匯出失敗，請換用 PNG 或較小的圖片。');
    }finally{if(exporting===abort)exporting=null}
  },'download','lime');
  format.onchange=type.onchange=()=>{
    format.hidden=type.value==='separate'||type.value==='json';info.hidden=type.value==='json';
    format.options[1].disabled=type.value==='clear';
    if(format.value==='jpeg'&&type.value==='clear')format.value='png';
    detail.hidden=format.hidden||format.value!=='svg';
    if(!detail.hidden){
      description.textContent=t('每色獨立路徑，色階與疊印可能略有差異。')+
        ' '+t(type.value==='paper'?'保留紙色，不含紙紋。':'透明底，不含紙張。');
      return;
    }
    description.textContent=t(({paper:'原尺寸輸出，包含紙色與紙紋。',clear:'保留透明背景，僅輸出油墨。',separate:'ZIP 內含各色透明 PNG 和風格檔，所有墨版均為原圖尺寸。',json:'儲存設定，不包含圖片。可在網頁或外掛匯入。'})[type.value]);
  };
  type.onchange();parent.append(info,type,format,detail,description,submit);
}
function setup(){
  localize();
  document.querySelector('.brand').href='./?lang='+lang;
  for(const [id,action] of Object.entries({
    open:()=>$('imageFile').click(),restore:()=>$('styleFile').click(),
    undo:()=>step(true),redo:()=>step(false),save:star,locks:keep,more,plugin,close,
    export:output,random,variation:vary,
    favorites:()=>{savedOnly=!savedOnly;$('category').value='all';$('search').value='';grid();$('grid').scrollTop=0},
    fitPicture:()=>{fit=!fit;pressed('fitPicture',fit);if(item?.recipe)applyKey(item.recipe)}
  }))$(id).onclick=action;
  $('dialog').onclose=()=>{exporting?.abort();exporting=null};
  $('dialog').onclick=ev=>{
    const box=$('dialog').getBoundingClientRect();
    if(ev.target===$('dialog') && (ev.clientX<box.left || ev.clientX>box.right || ev.clientY<box.top || ev.clientY>box.bottom))close();
  };
  $('imageFile').onchange=event=>{openImage(event.target.files[0]);event.target.value=''};
  $('styleFile').onchange=event=>{importStyle(event.target.files[0]);event.target.value=''};
  $('category').add(option('all',t('全部風格')));
  for(const c of library.categories)$('category').add(option(c.id,t(c.name)+' · '+c.count));
  $('category').onchange=$('search').oninput=()=>{grid();$('grid').scrollTop=0};
  $('lang').onchange=()=>{
    save('lang',$('lang').value);
    localize($('lang').value);
    document.querySelector('.brand').href='./?lang='+lang;
    const url=new URL(location.href);url.searchParams.set('lang',$('lang').value);
    history.replaceState(null,'',url);
    if(doc)$('message').textContent=t('試印中…');
    const selected=$('category').value;
    $('category').replaceChildren(option('all',t('全部風格')));
    for(const c of library.categories)$('category').add(option(c.id,t(c.name)+' · '+c.count));
    $('category').value=selected;
    grid();draw();
    if(item)$('name').textContent=title();
  };
  for(const b of $('tabs').children)b.onclick=()=>tab(b.dataset.tab);
  small.onchange=()=>{if(!small.matches && state.tab==='library')tab('adjust')};
  tab(small.matches?'library':'adjust');
  setupPreview(()=>refresh(item,clear));
  grid();
  const fileDrag=e=>e.dataTransfer.types.includes('Files');
  document.ondragover=ev=>{
    if(!fileDrag(ev))return;
    ev.preventDefault();if(!$('dialog').open)$('drop').hidden=false;
  };
  document.ondragleave=ev=>{if(!ev.relatedTarget)$('drop').hidden=true};
  document.ondrop=ev=>{
    ev.preventDefault();$('drop').hidden=true;
    if($('dialog').open)return;
    const file=ev.dataTransfer.files[0];
    if(file?.name.endsWith('.json'))importStyle(file);else openImage(file);
  };
  document.onpaste=ev=>{
    if($('dialog').open||ev.target.matches('input,textarea'))return;
    const file=[...ev.clipboardData.files].find(f=>f.type.startsWith('image/'));
    if(file){ev.preventDefault();openImage(file)}
  };
  document.onkeydown=ev=>{
    if($('dialog').open||ev.target.matches('input,textarea,select'))return;
    if(ev.key==='Escape')document.body.classList.remove('focus'),pressed('large',false);
    if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='z'){
      ev.preventDefault();step(!ev.shiftKey);
    }
  };
}
async function start(){
  document.body.classList.add('starting');
  const [response]=await Promise.all([fetch('plugin/styles.json'),dictionary()]);
  library=await response.json();
  try{
    const stored=JSON.parse(get('web-styles','[]'));
    for(const f of stored.slice(0,120)){
      try{
        const q=roll.readStyle(f.file,effects);
        if(/^saved-\d+$/.test(f.key))favorites.push({...f,name:q.name,recipe:recipeId(f.recipe)});
      }catch{}
    }
  }catch{}
  setup();await demo();
}
// Keep incoming links to the original gallery and installation sections.
if(['#gallery','#guide','#faq'].includes(location.hash)){
  location.replace('./'+location.search+location.hash);
}else start().catch(error=>{
  console.error(error);$('busy').hidden=true;document.body.classList.remove('starting');
  notify(t('讀取失敗'),true);
});
