export const $=id=>document.getElementById(id);
export function el(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!=null) node.textContent=text;
  return node;
}
const paths={
 open:'M12 16V3m-5 5 5-5 5 5M3 14v5q0 2 2 2h14q2 0 2-2v-5',
 download:'M12 3v13m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
 undo:'M9 5 3 11l6 6m-6-6h11q7 0 7 8',
 redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18',
 more:'M4 12h.3m7.6 0h.3m7.5 0h.3',
 plugin:'M4 3h16q1 0 1 2v14q0 2-1 2H4q-1 0-1-2V5q0-2 1-2M7 16V8h2a2.4 2.4 0 0 1 0 4.8H7m10-2.4c-3-1-4 1.7-1.6 2.6 3 .9 1.9 3.8-1.8 2.7',
 search:'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15 15l6 6',
 filter:'M3 6h18M6 12h12M9 18h6',down:'M6 9l6 6 6-6',
 heart:'M12 21 3.8 13C-1 7.5 6 0 12 6.4 18 0 25 7.5 20.2 13Z',
 import:'M12 21H5V3h10l4 4v3m-8 5h11m-7-4-4 4 4 4',
 image:'M3 5q0-1 1-1h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1ZM3 17l6-6 4 4 3-3 5 5M15 8h.1',
 split:'M9 4H4v16h5m6-16h5v16h-5M12 2v20',eye:'M2 12q10-16 20 0-10 16-20 0Zm13 0a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',fit:'M9 4H3v5m12-5h6v5M3 15v5h6m6 0h6v-5M8 9h8v6H8Z',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',close:'M5 5l14 14M5 19 19 5',
 target:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 1v5m0 12v5M1 12h5m12 0h5m-9 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 dice:'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM8 8h.4M16 8h.4M12 12h.4M8 16h.4M16 16h.4',
 spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 unlock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0M12 14v3',
 grid:'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z',
 sliders:'M3 5h4m4 0h10M3 12h10m4 0h4M3 19h4m4 0h10M7 3h4v4H7Zm6 7h4v4h-4ZM7 17h4v4H7Z',
 paper:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 effects:'M17.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0M22 15a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0M13 15a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0',
 reset:'M3 4v6h6M4 9a8.5 8.5 0 1 1 1 9',check:'M4 12l5 5L20 6',
 external:'M9 5H4v15h15v-5M10 14 21 3M13 3h8v8',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
export function icon(key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
  svg.classList.add('icon',key); p.setAttribute('d',paths[key]); svg.append(p);
  return svg;
}
export const get=(k,d='')=>{try{return localStorage.getItem('pl-'+k)??d}catch{return d}};
export const save=(k,v)=>{try{localStorage.setItem('pl-'+k,v);return true}catch{return false}};
const langs=['zh','en','ja','ko'];
const query=new URLSearchParams(location.search);
export let lang=[query.get('lang'),get('lang'),navigator.language.split('-')[0],'zh'].find(l=>langs.includes(l));
const dict=new Map();
export async function dictionary(){
  for(const file of ['plugin/lang/terms.txt','web/words.txt']){
    const response=await fetch(file);
    if(!response.ok) throw Error(file);
    for(const line of (await response.text()).split(/\r?\n/)){
      if(!line || line.startsWith('#'))continue;
      const words=line.split('|');
      dict.set(words[0],words);
    }
  }
}
export function t(key,en){
  const value=dict.get(key)?.[langs.indexOf(lang)];
  if(lang==='zh')return key;
  return value && value!=='=' ? value : en||key;
}
export function tip(node,key){
  node.title=t(key); node.setAttribute('aria-label',node.title);return node;
}
export function btn(label,action,symbol,cls=''){
  const b=el('button',cls);
  if(symbol)b.append(icon(symbol));
  if(label)b.append(el('span',null,t(label)));
  b.onclick=action;
  return b;
}
export function option(id,label){return new Option(label,id)}
export function localize(language=lang){
  lang=language;
  document.documentElement.lang=lang==='zh'?'zh-Hant':lang;
  document.title='PRINT LAB — '+t('線上印刷風格實驗室');
  document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
  document.querySelectorAll('[data-tip]').forEach(n=>tip(n,n.dataset.tip));
  document.querySelectorAll('[data-icon]').forEach(n=>{if(!n.querySelector('svg'))n.prepend(icon(n.dataset.icon))});
  $('search').placeholder=t('搜尋風格');
  $('lang').value=lang;
  $('language').textContent=({zh:'繁中',en:'EN',ja:'日本語',ko:'한국어'})[lang];
}
