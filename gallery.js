'use strict';
(() => {
const prints=[
  {"id":"01","zh":"四色網版","en":"CMYK Halftone","ja":"CMYK網点","ko":"CMYK 망점"},
  {"id":"02","zh":"圓點網版","en":"Classic Dot","ja":"丸網点","ko":"원형 망점"},
  {"id":"03","zh":"聲波線","en":"Scope Lines","ja":"音波の線","ko":"음파 선"},
  {"id":"04","zh":"終端 ASCII","en":"Terminal ASCII","ja":"端末ASCII","ko":"터미널 ASCII"},
  {"id":"05","zh":"漫畫網點","en":"Comic Pop","ja":"コミック網点","ko":"만화 망점"},
  {"id":"06","zh":"孔版雙色","en":"Riso Duotone","ja":"リソ2色","ko":"리소 2색"},
  {"id":"07","zh":"藍曬","en":"Cyanotype","ja":"青写真","ko":"청사진"},
  {"id":"08","zh":"老明信片","en":"Aged Postcard","ja":"古い絵はがき","ko":"오래된 엽서"},
  {"id":"09","zh":"三色疊影","en":"Three-Ink Echo","ja":"3色の残像","ko":"3색 겹침"},
  {"id":"10","zh":"刮傷老片","en":"Scratched Reel","ja":"傷んだフィルム","ko":"긁힌 영화 필름"},
  {"id":"11","zh":"琥珀終端","en":"Amber Terminal","ja":"琥珀の端末","ko":"호박색 터미널"},
  {"id":"12","zh":"掌上遊戲機","en":"Pocket Console","ja":"携帯ゲーム機","ko":"휴대용 게임기"},
  {"id":"13","zh":"霓虹光暈","en":"Neon Glow","ja":"ネオン","ko":"네온 글로우"},
  {"id":"14","zh":"復古套印","en":"Retro Misprint","ja":"レトロ版ズレ","ko":"레트로 핀트 어긋남"},
  {"id":"15","zh":"水墨","en":"Ink Wash","ja":"水墨画","ko":"수묵화"},
  {"id":"16","zh":"彩繪玻璃","en":"Stained Glass","ja":"ステンドグラス","ko":"스테인드글라스"},
  {"id":"17","zh":"水彩","en":"Watercolor","ja":"水彩画","ko":"수채화"},
  {"id":"18","zh":"刺繡","en":"Embroidery","ja":"刺しゅう","ko":"자수"},
  {"id":"19","zh":"針織毛衣","en":"Knitted Wool","ja":"編み物","ko":"니트"},
  {"id":"20","zh":"拼豆","en":"Fuse Beads","ja":"アイロンビーズ","ko":"비즈 공예"},
  {"id":"21","zh":"鉛筆素描","en":"Pencil Sketch","ja":"鉛筆デッサン","ko":"연필 소묘"},
  {"id":"22","zh":"馬賽克磁磚","en":"Mosaic Tiles","ja":"モザイクタイル","ko":"모자이크 타일"},
  {"id":"23","zh":"像素融流","en":"Pixel Melt","ja":"溶けるピクセル","ko":"녹는 픽셀"},
  {"id":"24","zh":"CRT 螢幕","en":"CRT Screen","ja":"CRT画面","ko":"CRT 화면"},
  {"id":"25","zh":"漏光底片","en":"Light Leak","ja":"光漏れ","ko":"빛샘"},
  {"id":"26","zh":"撕紙拼貼","en":"Torn Collage","ja":"ちぎり絵","ko":"찢은 종이 콜라주"},
  {"id":"27","zh":"數字雨","en":"Digital Rain","ja":"デジタルの雨","ko":"디지털 비"},
  {"id":"28","zh":"油畫","en":"Oil Paint","ja":"油絵","ko":"유화"},
  {"id":"29","zh":"漸變網點","en":"Gradient Halftone","ja":"グラデ網点","ko":"그라데이션 망점"},
  {"id":"30","zh":"剪紙層疊","en":"Layered Paper","ja":"重ね切り絵","ko":"겹친 종이"},
  {"id":"31","zh":"同心圓線","en":"Vinyl Rings","ja":"レコード溝","ko":"레코드 홈"},
  {"id":"32","zh":"鐳射箔","en":"Holographic Foil","ja":"ホログラム箔","ko":"홀로그램 박"},
  {"id":"33","zh":"色散印刷","en":"Chromatic Print","ja":"色ズレ印刷","ko":"색수차 인쇄"},
  {"id":"34","zh":"影印小誌","en":"Zine","ja":"コピー誌","ko":"복사 진"},
  {"id":"35","zh":"稜鏡","en":"Prism","ja":"プリズム","ko":"프리즘"},
  {"id":"36","zh":"暗夜留紅","en":"Dusk Red","ja":"夜に残る赤","ko":"어둠 속 빨강"}
];
const $ = id => document.getElementById(id);
const root = document.documentElement;
const proof = $('proof'), base = $('base'), comparison = $('compare'), slider = $('range');
const viewer = $('viewer'), studio = $('studio'), recent = $('recent'), failure = $('failure');
const labels = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
const arias = [...document.querySelectorAll('[data-label]')].map(el => [el, el.getAttribute('aria-label')]);
const installURL = $('manual').href;
const originalLabel=$('original').querySelector('span'), originalZh=originalLabel.textContent;
const baseAlt=base.alt;
const language=$('lang'), support=$('support'), portaly=support.href;
const description=document.querySelector('meta[name="description"]');
const locales={
  zh:{tag:'zh-Hant',guide:'',title:document.title,description:description.content,
      own:'你的圖片',ownProof:'你的圖片試印',reveal:'看試印',proof:'帆船試印',percent:n=>'原圖顯示 '+n+'%'},
  en:{tag:'en',guide:'#english',title:'PRINT LAB — Print styles for Photoshop',
      description:'Combine 106 print styles and 15 paper textures in Photoshop. Compare 36 prints made from one sailboat image.',
      own:'Your image',ownProof:'Your image printed',reveal:'Show print',proof:'Sailboat print',percent:n=>n+'% original'},
  ja:{tag:'ja',guide:'#日本語',title:'PRINT LAB — Photoshop 用の印刷風エフェクト',
      description:'Photoshop で 106 種類の印刷スタイルと 15 種類の用紙を組み合わせてみましょう。同じヨットの画像で 36 点の作例を比較できます。',
      own:'あなたの画像',ownProof:'あなたの画像の作例',reveal:'作例を見る',proof:'ヨットの作例',percent:n=>'元画像 '+n+'%'},
  ko:{tag:'ko',guide:'#한국어',title:'PRINT LAB — Photoshop용 인쇄 효과 플러그인',
      description:'Photoshop에서 106가지 인쇄 스타일과 15가지 종이 질감을 조합하세요. 돛단배 그림 한 장으로 만든 36가지 인쇄 효과를 비교해 보세요.',
      own:'내 이미지',ownProof:'내 이미지 인쇄 예시',reveal:'인쇄 효과 보기',proof:'돛단배 인쇄 예시',percent:n=>'원본 '+n+'%'}
};
function initialLanguage(){
  const requested=new URLSearchParams(location.search).get('lang');
  let saved;
  try{saved=localStorage.getItem('pl-lang')}catch{}
  return [requested,saved,navigator.language.split('-')[0]].find(code=>Object.hasOwn(locales,code)) || 'zh';
}
const imageFile = i => prints[i].id + '.png' + (['04','11','14','26'].includes(prints[i].id) ? '?v=2' : '');
const full = i => 'proofs/' + imageFile(i);
const thumb = i => own ? own.shots.get(i) || 'proofs/thumb-01.png' : i < 12 ? 'proofs/thumb-' + imageFile(i) : full(i);
// The visitor's own picture, and small changes to a style, are printed by
// try/worker.js in this browser. Nothing is sent anywhere.
const styles=['cmyk','dot','scope','ascii','comic','riso','cyanotype','postcard','triple','oldreel','amber','pocket','neon','misprint','inkwash','stained','watercolor','embroidery','knit','beads','pencil','tiles','melt','crt','lightleak','collage','rain','oil','gradient','papercut','vinyl','foil','chroma','zine','prism','dusk'];
const engineVersion='?v=0.6.183', tuning={size:$('tuneSize'),contrast:$('tuneContrast'),density:$('tuneDensity')};
const film=studio.querySelector('.film'), working=$('working');
let own=null, worker=null, sent=null, active=null, wanted=null, lastTuned='', opening=0, pause=0;
let lang=initialLanguage(), current=0, trail=[0], pos=0, bag=[], latest=[], ticket=0, waiting=false;
const tiles=prints.slice(0,12).map((print,i)=>{
  const button = document.createElement('button');
  button.type='button';
  button.className='tile';
  button.innerHTML='<span class="pic"><img width="320" height="240" loading="lazy" alt=""></span><span class="cap"><small></small><span></span></span>';
  button.querySelector('small').textContent=print.id;
  const img=button.querySelector('img');
  img.src=thumb(i);
  img.onerror=()=>{img.onerror=null;img.src=full(i)};
  button.onclick=()=>{
    go(i);
    $('dock').scrollIntoView({block:'center'});
    slider.focus({preventScroll:true});
  };
  $('tiles').append(button);
  return button;
});
function setOriginal(show) {
  comparison.classList.toggle('orig',show);
  $('original').setAttribute('aria-pressed',String(show));
  originalLabel.textContent=show?locales[lang].reveal:(lang==='zh'?originalZh:originalLabel.dataset[lang]);
}
function split() {
  comparison.style.setProperty('--split', slider.value+'%');
  slider.setAttribute('aria-valuetext',locales[lang].percent(slider.value));
}
function renderInfo() {
  const chosen=prints[current];
  $('num').textContent=chosen.id;
  $('current').textContent=chosen[lang];
  proof.alt=(own?locales[lang].ownProof:locales[lang].proof)+' · '+chosen[lang];
  tiles.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(current===i));
    b.querySelector('.cap span').textContent=prints[i][lang];
  });
  const known=own?latest.filter(i=>own.shots.has(i)):latest;
  recent.hidden=!known.length;
  const buttons=known.map(i=>{
    const b=document.createElement('button'), img=new Image();
    img.src=thumb(i);img.alt=prints[i][lang];b.title=prints[i][lang];
    b.append(img);b.onclick=()=>go(i);
    return b;
  });
  recent.querySelector('div').replaceChildren(...buttons);
}
function translate(){
  document.querySelectorAll('.studio-link').forEach(a=>a.href='editor.html?lang='+lang);
  const locale=locales[lang];
  root.lang=locale.tag;
  language.value=lang;
  document.title=locale.title;
  description.content=locale.description;
  for(const [el,zh] of labels) el.textContent=lang==='zh'?zh:el.dataset[lang];
  for(const [el,zh] of arias) el.setAttribute('aria-label',lang==='zh'?zh:el.dataset[lang==='en'?'label':lang]);
  $('manual').href=installURL+locale.guide;
  support.href=lang==='zh'?portaly:support.dataset.paypal;
  base.alt=own?locale.own:lang==='zh'?baseAlt:base.dataset[lang==='en'?'alt':lang];
  split();setOriginal(comparison.classList.contains('orig'));renderInfo();
}
const tune=()=>Object.fromEntries(Object.entries(tuning).map(([key,input])=>[key,+input.value]));
const untouched=()=>Object.values(tuning).every(input=>input.value===input.defaultValue);
function showTune(){
  for(const input of Object.values(tuning))input.nextElementSibling.textContent=input.value;
  $('untune').hidden=untouched();
}
function clearTune(){
  for(const input of Object.values(tuning))input.value=input.defaultValue;
  showTune();
}
function settle(ok){
  waiting=false;working.hidden=true;
  comparison.removeAttribute('aria-busy');
  failure.hidden=ok&&!(base.complete&&!base.naturalWidth);
}
function load(url,request){
  const image=new Image();
  image.onload=()=>{
    if(request!==ticket)return;
    proof.src=image.src;
    proof.style.removeProperty('visibility');
    if(!wanted&&!(active&&active.request===ticket))settle(true);
  };
  image.onerror=()=>{if(request===ticket)settle(false)};
  image.src=url;
}
function show(i) {
  const request=++ticket;
  current=i;
  failure.hidden=true;
  if(+slider.value>=99) slider.value=39;
  clearTimeout(pause);clearTune(); split(); setOriginal(false); renderInfo();
  comparison.setAttribute('aria-busy','true');
  waiting=true;wanted=null;
  const ready=own?own.shots.get(i):full(i);
  if(ready){
    if(!own)proof.style.visibility='hidden';
    working.hidden=true;
    load(ready,request);
  }else print(request);
}
function print(request){
  comparison.setAttribute('aria-busy','true');
  working.hidden=false;
  wanted={i:current,tune:tune(),plain:untouched(),request,own};
  pump();
}
function picture(url){
  return new Promise((done,fail)=>{
    const image=new Image();
    image.onload=()=>image.naturalWidth&&image.naturalHeight?done(image):fail(Error('empty'));
    image.onerror=fail;
    image.src=url;
  });
}
function draw(image,width,height){
  const canvas=document.createElement('canvas'), context=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=width;canvas.height=height;
  context.fillStyle='#fff';context.fillRect(0,0,width,height);
  context.imageSmoothingQuality='high';
  context.drawImage(image,0,0,width,height);
  return {canvas,pixels:context.getImageData(0,0,width,height).data};
}
const file=canvas=>new Promise((done,fail)=>canvas.toBlob(blob=>blob?done(URL.createObjectURL(blob)):fail(Error('empty')),'image/png'));
function start(){
  worker=new Worker('try/worker.js'+engineVersion);
  sent=null;
  worker.onmessage=({data})=>data.paper?paper(data):finish(data);
  worker.onerror=()=>finish({error:'worker'});
}
async function paper({paper:id,width,height}){
  const target=worker;
  try{
    const {pixels}=draw(await picture('try/paper/'+id+'.png'),width,height), bytes=new Uint8Array(width*height);
    for(let i=0;i<bytes.length;i++)bytes[i]=pixels[4*i];
    if(target===worker)target.postMessage({paper:id,bytes},[bytes.buffer]);
  }catch{if(target===worker)finish({error:'paper'})}
}
// One print at a time: the one on screen first, then the featured tiles.
async function pump(){
  if(active)return;
  let job=wanted;wanted=null;
  if(!job&&own){
    const i=tiles.findIndex((_,k)=>!own.shots.has(k)&&!own.failed.has(k));
    if(i>=0)job={i,tune:{size:100,contrast:0,density:100},plain:true,own};
  }
  if(!job)return;
  active=job;
  try{
    if(!worker)start();
    const key=job.own||'sailboat';
    if(sent!==key){
      let data=job.own;
      if(!data){const image=await picture('proofs/original.png');data={width:960,height:720,pixels:draw(image,960,720).pixels}}
      worker.postMessage({width:data.width,height:data.height,rgba:data.pixels});
      sent=key;
    }
    worker.postMessage({id:job.i,style:styles[job.i],tune:job.tune});
  }catch{finish({error:'start'})}
}
async function finish(result){
  const job=active;
  if(!job)return;
  if(result.error&&worker&&/worker|paper|start/.test(result.error)){worker.terminate();worker=null}
  let url='';
  if(!result.error)try{
    const canvas=document.createElement('canvas');
    canvas.width=result.width;canvas.height=result.height;
    canvas.getContext('2d').putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
    url=await file(canvas);
  }catch{}
  active=null;
  const here=job.own===own;
  if(url&&job.plain&&job.own&&here){
    job.own.shots.set(job.i,url);
    if(tiles[job.i])tiles[job.i].querySelector('img').src=url;
    renderInfo();
  }else if(url&&job.request===ticket){
    // The print before this one may still be on screen; free the one before it.
    if(lastTuned)setTimeout(URL.revokeObjectURL,3000,lastTuned);
    lastTuned=url;
  }else if(url)URL.revokeObjectURL(url);
  if(!url&&job.own)job.own.failed.add(job.i);
  if(job.request===ticket){
    if(url)load(url,ticket);else if(!wanted)settle(false);
  }
  pump();
}
function useOwn(next){
  const old=own;
  own=next;
  if(old)setTimeout(()=>{for(const url of [old.url,...old.shots.values()])URL.revokeObjectURL(url)},3000);
  $('pickFirst').hidden=!!own;$('pickOther').hidden=$('sail').hidden=$('scaled').hidden=!own;
  comparison.style.aspectRatio=own?own.width+' / '+own.height:'';
  comparison.style.setProperty('--full',(own?own.width:960)+'px');
  film.style.maxWidth=own&&own.width<own.height*4/3?'calc(74vh * '+(own.width/own.height).toFixed(4)+')':'';
  film.style.marginInline=own?'auto':'';
  base.src=own?own.url:'proofs/original.png';
  tiles.forEach((tile,i)=>{tile.querySelector('img').src=own?own.url:thumb(i)});
  translate();show(current);
}
async function open(source){
  const request=++opening, url=URL.createObjectURL(source);
  $('tryerror').hidden=true;
  try{
    const image=await picture(url), w=image.naturalWidth, h=image.naturalHeight;
    const scale=Math.min(Math.sqrt(960*720/(w*h)),1280/Math.max(w,h));
    const width=Math.max(48,Math.round(w*scale)), height=Math.max(48,Math.round(h*scale));
    const {canvas,pixels}=draw(image,width,height), small=await file(canvas);
    if(request!==opening){URL.revokeObjectURL(small);return}
    useOwn({width,height,pixels,url:small,shots:new Map(),failed:new Set()});
  }catch{if(request===opening)$('tryerror').hidden=false}
  finally{URL.revokeObjectURL(url)}
}
function go(i) {
  if(i!==current){
    trail.length=pos+1;
    trail.push(i);
    if(trail.length>100) trail.shift();
    pos=trail.length-1;
  }
  show(i);
}
function step(direction){
  if(direction<0 && pos>0){show(trail[--pos]);return}
  if(direction>0 && pos<trail.length-1){show(trail[++pos]);return}
  if(direction<0){
    const i=(current+prints.length-1)%prints.length;
    trail.unshift(i);
    if(trail.length>100)trail.pop();
    show(i);
  }else go((current+1)%prints.length);
}
function shuffle(){
  if(!bag.length){
    bag=prints.map((_,i)=>i);
    for(let j=bag.length-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1));
      [bag[j],bag[k]]=[bag[k],bag[j]];
    }
  }
  if(bag.length>1 && bag.at(-1)===current)bag.unshift(bag.pop());
  const next=bag.pop();
  latest=[next,...latest.filter(i=>i!==next)].slice(0,5);
  go(next);
}
function zoom(actual){
  viewer.classList.toggle('actual',actual);
  $('zoom').setAttribute('aria-pressed',String(actual));
  const scroller=studio.querySelector('.film');
  scroller.scrollLeft=actual?Math.max(0,((own?own.width:960)-scroller.clientWidth)/2):0;
}
language.onchange=()=>{
  lang=language.value;
  translate();
  try{localStorage.setItem('pl-lang',lang)}catch{}
  const url=new URL(location.href);
  url.searchParams.set('lang',lang);
  try{history.replaceState(history.state,'',url)}catch{}
};
$('original').onclick=()=>setOriginal(!comparison.classList.contains('orig'));
slider.oninput=split;
$('random').onclick=shuffle;
$('next').onclick=()=>step(1);
$('prev').onclick=()=>step(-1);
$('open').onclick=()=>{
  $('mount').append(studio);
  viewer.showModal();
  $('close').focus({preventScroll:true});
};
$('zoom').onclick=()=>zoom(!viewer.classList.contains('actual'));
$('close').onclick=()=>viewer.close();
viewer.onclose=()=>{
  zoom(false);
  $('dock').prepend(studio);
  $('open').focus({preventScroll:true});
};
viewer.onclick=ev=>{if(ev.target===viewer)viewer.close()};
document.addEventListener('keydown',ev=>{
  if(ev.target.type==='range' || ev.target===language || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey)return;
  if(!viewer.open && $('dock').getBoundingClientRect().bottom<0)return;
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
    ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1);
  }
});
base.onerror=()=>{failure.hidden=false};
base.onload=()=>{if(!waiting&&proof.naturalWidth)failure.hidden=true};
$('retry').onclick=()=>{
  if(!base.naturalWidth)base.src=own?own.url:'proofs/original.png';
  if(own)own.failed.clear();
  show(current);
};
$('pick').onclick=()=>$('file').click();
$('file').onchange=ev=>{const [source]=ev.target.files;ev.target.value='';if(source)open(source)};
$('sail').onclick=()=>{opening++;useOwn(null)};
comparison.ondragover=ev=>{
  if(![...ev.dataTransfer.types].includes('Files'))return;
  ev.preventDefault();ev.dataTransfer.dropEffect='copy';comparison.classList.add('drop');
};
comparison.ondragleave=()=>comparison.classList.remove('drop');
comparison.ondrop=ev=>{
  comparison.classList.remove('drop');
  const [source]=ev.dataTransfer.files;
  if(source){ev.preventDefault();open(source)}
};
for(const input of Object.values(tuning))input.oninput=()=>{
  showTune();setOriginal(false);
  clearTimeout(pause);
  if(untouched())show(current);
  else pause=setTimeout(()=>{failure.hidden=true;print(ticket)},active?0:30);
};
$('untune').onclick=()=>{clearTimeout(pause);show(current);tuning.size.focus({preventScroll:true})};
translate();show(0);
})();
