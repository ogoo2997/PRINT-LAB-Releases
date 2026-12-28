'use strict';
// Panel words in English, Japanese and Korean (v0.6.183). The panel is written
// in Traditional Chinese, often with the English beside it. This turns any
// string it writes into one of the other languages, just before it is shown,
// so nothing that is stored, compared or sent to Photoshop changes.
// The table comes from lang/terms.txt. tools/embed.js copies both into main.js.
module.exports=function(rows){
  const langs=['en','ja','ko'],han=/[\u3400-\u9fff\uff08-\uff1f\u3001-\u3011]/;
  const exact=new Map(rows.map(r=>[r[0],r.slice(1)])),caches=langs.map(()=>new Map());
  // A row with holes is a pattern: {t} is translated too, {n} is a number and
  // {s} is kept as it is. The one with the most fixed letters is tried first.
  const patterns=rows.filter(r=>/\{[tns]\}/.test(r[0])).map(r=>{
    const kinds=[];
    const text=r[0].split(/(\{[tns]\})/).map(s=>/^\{[tns]\}$/.test(s)?(kinds.push(s[1]),s[1]==='n'?'(-?[\\d.,]+)':'([\\s\\S]+?)'):s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')).join('');
    return {re:new RegExp('^'+text+'$'),kinds,out:r.slice(1),quoted:r[0].includes('「{t}」'),fixed:r[0].replace(/\{[tns]\}/g,'').length};
  }).sort((a,b)=>b.fixed-a.fixed);
  const both=(a,join,b)=>a&&b?a+join+b:null;
  // Returns null when some part of the text has no translation.
  function find(s,k){
    const hit=exact.get(s);
    if(hit)return hit[k];
    if(!han.test(s))return s;
    let m;
    if((m=/^\s+|\s+$/.exec(s))){const t=find(s.trim(),k);return t&&s.replace(s.trim(),()=>t);}
    if((m=/^((?:✓|▾|▴|▸|⇅|🎲|🔒|🎨|☆|＋|\+)\s*)([\s\S]+)$/u.exec(s))){const t=find(m[2],k);return t&&m[1]+t;}
    if((m=/^([\s\S]+?)( •)$/.exec(s))){const t=find(m[1],k);return t&&t+m[2];}
    for(const q of patterns){
      m=q.re.exec(s);
      if(!m)continue;
      let whole=true;
      const parts=q.kinds.map((kind,i)=>{
        const part=m[i+1];
        if(kind==='s')return k===1?part:part.replace(/、/g,', ');
        if(kind==='n')return part;
        const t=find(part,k);if(t===null)whole=false;
        return t===null?part:t;
      });
      // A name in quotes that is not in the table is the user's own.
      if(!whole&&!q.quoted)continue;
      return q.out[k].replace(/\{(\d)\}/g,(_,n)=>parts[n-1]);
    }
    if((m=/^([^·。]+?)(\s*(?:%|‰|°|×100|×|px|\(px\)|lpi|[－–-]?\d+(?:\.\d+)?(?:\s?(?:%|px|°|‰|×|lpi))?|#[0-9A-Fa-f]{6}))$/.exec(s))){const t=find(m[1],k);if(t)return t+m[2];}
    // Error [step] / message, and the numbered steps: 06 / English · 中文.
    if((m=/^Error \[([\s\S]*?)\] \/ ([\s\S]+)$/.exec(s)))return ['Error','エラー','오류'][k]+' ['+(find(m[1],k)||m[1])+'] / '+(find(m[2],k)||m[2]);
    if((m=/^([0-9a-z]{1,4}|Ink [AB]) \/ (?:[\x20-\x7e]+ · )*([\s\S]+)$/.exec(s))){const t=find(m[2],k);if(t)return m[1]+' / '+t;}
    // English / 中文 keeps one of the two; 中文 / native error keeps both.
    let i=s.indexOf(' / ');
    if(i>0){
      const a=s.slice(0,i),b=s.slice(i+3);
      if(!han.test(a)){const t=find(b,k);if(t)return t;}
      else{const t=both(find(a,k),' / ',find(b,k));if(t)return t;}
    }
    if((m=/^([^：]+)：([\s\S]+)$/.exec(s))){
      if(/^(?:配方|Recipe|Effect)$/.test(m[1])){const t=find(m[2],k);if(t)return t;}
      const t=both(find(m[1],k),': ',find(m[2],k));if(t)return t;
    }
    if((m=/^(?:Effect|Recipe): ([\s\S]+)$/.exec(s))){const t=find(m[1],k);if(t)return t;}
    for(const mark of ['。',' · ','、',' '])for(i=s.indexOf(mark);i>0;i=s.indexOf(mark,i+1)){
      const a=s.slice(0,i),b=s.slice(i+mark.length);
      // Glow 光暈強度: the English in front of a name says the same thing.
      if(mark===' '&&!han.test(a)&&/^[\x20-\x7e]*[A-Za-z]{2}[\x20-\x7e]*$/.test(a)){const t=find(b,k);if(t)return t;}
      const t=both(find(a,k),mark==='。'?k===1?'。':'. ':mark==='、'?k===1?'、':', ':mark,find(b,k));
      if(t)return t;
    }
    return null;
  }
  function look(s,lang){
    const k=langs.indexOf(lang);
    if(k<0||!s)return s;
    const cache=caches[k];
    if(cache.has(s))return cache.get(s);
    if(cache.size>3000)cache.clear();
    const t=find(s,k);cache.set(s,t);
    return t;
  }
  return {
    langs:['zh',...langs],
    // The language of a host locale such as zh_TW, ja_JP or en_US.
    of:locale=>{const l=String(locale||'').slice(0,2).toLowerCase();return !l||l==='zh'?'zh':langs.includes(l)?l:'en';},
    text:(s,lang)=>{s=String(s);const t=look(s,lang);return t===null?s:t;},
    known:(s,lang)=>look(String(s),lang)!==null,
  };
};
