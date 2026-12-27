'use strict';
(() => {
const prints=[
 {
  "id": "01",
  "zh": "四色網點",
  "en": "CMYK Halftone"
 },
 {
  "id": "02",
  "zh": "經典網點",
  "en": "Classic Dot"
 },
 {
  "id": "03",
  "zh": "聲波線",
  "en": "Scope Lines"
 },
 {
  "id": "04",
  "zh": "終端 ASCII",
  "en": "Terminal ASCII"
 },
 {
  "id": "05",
  "zh": "漫畫網點",
  "en": "Comic Pop"
 },
 {
  "id": "06",
  "zh": "孔版雙色",
  "en": "Riso Duotone"
 },
 {
  "id": "07",
  "zh": "藍曬",
  "en": "Cyanotype"
 },
 {
  "id": "08",
  "zh": "老明信片",
  "en": "Aged Postcard"
 },
 {
  "id": "09",
  "zh": "三色疊影",
  "en": "Three-Ink Echo"
 },
 {
  "id": "10",
  "zh": "刮傷老片",
  "en": "Scratched Reel"
 },
 {
  "id": "11",
  "zh": "琥珀終端",
  "en": "Amber Terminal"
 },
 {
  "id": "12",
  "zh": "掌上遊戲機",
  "en": "Pocket Console"
 },
 {
  "id": "13",
  "zh": "霓虹光暈",
  "en": "Neon Glow"
 },
 {
  "id": "14",
  "zh": "復古套印",
  "en": "Retro Misprint"
 },
 {
  "id": "15",
  "zh": "水墨",
  "en": "Ink Wash"
 },
 {
  "id": "16",
  "zh": "彩繪玻璃",
  "en": "Stained Glass"
 },
 {
  "id": "17",
  "zh": "水彩",
  "en": "Watercolour"
 },
 {
  "id": "18",
  "zh": "刺繡",
  "en": "Embroidery"
 },
 {
  "id": "19",
  "zh": "針織毛衣",
  "en": "Knitted Wool"
 },
 {
  "id": "20",
  "zh": "拼豆",
  "en": "Fuse Beads"
 },
 {
  "id": "21",
  "zh": "鉛筆素描",
  "en": "Pencil Sketch"
 },
 {
  "id": "22",
  "zh": "馬賽克磁磚",
  "en": "Mosaic Tiles"
 },
 {
  "id": "23",
  "zh": "像素融流",
  "en": "Pixel Melt"
 },
 {
  "id": "24",
  "zh": "CRT 螢幕",
  "en": "CRT Screen"
 },
 {
  "id": "25",
  "zh": "漏光底片",
  "en": "Light Leak"
 },
 {
  "id": "26",
  "zh": "撕紙拼貼",
  "en": "Torn Collage"
 },
 {
  "id": "27",
  "zh": "數字雨",
  "en": "Digital Rain"
 },
 {
  "id": "28",
  "zh": "油畫",
  "en": "Oil Paint"
 },
 {
  "id": "29",
  "zh": "漸變網點",
  "en": "Gradient Halftone"
 },
 {
  "id": "30",
  "zh": "剪紙層疊",
  "en": "Layered Paper"
 },
 {
  "id": "31",
  "zh": "同心圓線",
  "en": "Vinyl Rings"
 },
 {
  "id": "32",
  "zh": "鐳射箔",
  "en": "Holographic Foil"
 },
 {
  "id": "33",
  "zh": "色散印刷",
  "en": "Chromatic Print"
 },
 {
  "id": "34",
  "zh": "影印小誌",
  "en": "Zine"
 },
 {
  "id": "35",
  "zh": "稜鏡",
  "en": "Prism"
 },
 {
  "id": "36",
  "zh": "暗夜留紅",
  "en": "Dusk Red"
 }
];
const $ = id => document.getElementById(id);
const root = document.documentElement;
const proof = $('proof'), base = $('base'), comparison = $('compare'), slider = $('range');
const viewer = $('viewer'), studio = $('studio'), recent = $('recent'), failure = $('failure');
const labels = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
const arias = [...document.querySelectorAll('[data-label]')].map(el => [el, el.getAttribute('aria-label')]);
const installURL = $('manual').href;
const initialTitle = document.title;
const tr = (zh,en) => lang === 'en' ? en : zh;
const imageFile = i => prints[i].id + '.png' + (['04','11','14','26'].includes(prints[i].id) ? '?v=2' : '');
const full = i => 'proofs/' + imageFile(i);
const thumb = i => i < 12 ? 'proofs/thumb-' + imageFile(i) : full(i);
let lang='zh', current=0, trail=[0], pos=0, bag=[], latest=[], ticket=0, waiting=false;
try { if(localStorage.getItem('pl-lang')==='en') lang='en'; }catch{}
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
  $('original').querySelector('span').textContent=show?tr('看試印','Show print'):tr('看原圖','Original');
}
function split() {
  comparison.style.setProperty('--split', slider.value+'%');
  slider.setAttribute('aria-valuetext',tr('原圖顯示 '+slider.value+'%',slider.value+'% original'));
}
function renderInfo() {
  const chosen=prints[current];
  $('num').textContent=chosen.id;
  $('current').textContent=chosen[lang];
  proof.alt=tr('帆船試印 · ','Sailboat print · ')+chosen[lang];
  tiles.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(current===i));
    b.querySelector('.cap span').textContent=prints[i][lang];
  });
  recent.hidden=!latest.length;
  const buttons=latest.map(i=>{
    const b=document.createElement('button'), img=new Image();
    img.src=thumb(i);img.alt=prints[i][lang];b.title=prints[i][lang];
    b.append(img);b.onclick=()=>go(i);
    return b;
  });
  recent.querySelector('div').replaceChildren(...buttons);
}
function translate(){
  root.lang=tr('zh-Hant','en');
  document.title=tr(initialTitle,'PRINT LAB — Print styles for Photoshop');
  for(const [el,zh] of labels) el.textContent=tr(zh,el.dataset.en);
  for(const [el,zh] of arias) el.setAttribute('aria-label',tr(zh,el.dataset.label));
  $('manual').href=installURL+tr('','#english');
  $('lang').textContent=tr('EN','繁中');
  $('lang').lang=tr('en','zh-Hant');
  $('lang').setAttribute('aria-label',tr('English','繁體中文'));
  base.alt=tr('帆船原圖',base.dataset.alt);
  split();setOriginal(comparison.classList.contains('orig'));renderInfo();
}
function show(i) {
  const request=++ticket;
  current=i;
  failure.hidden=true;
  if(+slider.value>=99) slider.value=39;
  split(); setOriginal(false); renderInfo();
  comparison.setAttribute('aria-busy','true');
  waiting=true;
  proof.style.visibility='hidden';
  const image=new Image();
  image.onload=()=>{
    if(request!==ticket)return;
    proof.src=image.src;
    proof.style.removeProperty('visibility');
    waiting=false;
    comparison.removeAttribute('aria-busy');
    failure.hidden=!(base.complete&&!base.naturalWidth);
  };
  image.onerror=()=>{
    if(request!==ticket)return;
    waiting=false;
    comparison.removeAttribute('aria-busy');
    failure.hidden=false;
  };
  image.src=full(i);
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
  scroller.scrollLeft=actual?Math.max(0,(960-scroller.clientWidth)/2):0;
}
$('lang').onclick=()=>{
  lang=lang==='zh'?'en':'zh';
  try{localStorage.setItem('pl-lang',lang)}catch{}
  translate();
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
  $('dock').append(studio);
  $('open').focus({preventScroll:true});
};
viewer.onclick=ev=>{if(ev.target===viewer)viewer.close()};
document.addEventListener('keydown',ev=>{
  if(ev.target===slider || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey)return;
  if(!viewer.open && $('dock').getBoundingClientRect().bottom<0)return;
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
    ev.preventDefault();step(ev.key==='ArrowLeft'?-1:1);
  }
});
base.onerror=()=>{failure.hidden=false};
base.onload=()=>{if(!waiting&&proof.naturalWidth)failure.hidden=true};
$('retry').onclick=()=>{
  if(!base.naturalWidth)base.src='proofs/original.png';
  show(current);
};
translate();show(0);
})();
