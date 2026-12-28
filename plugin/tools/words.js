'use strict';
// Development only. Turn lang/terms.txt into lang/words.js, the table the
// panel carries. English style names marked = come from the style library.
//   node tools/words.js
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
function rows(){
  const roll=require('../engine/random.js')(require('../engine/halftone.js')),english=new Map(roll.recipeList().map(r=>[r.name,r.en]));
  const seen=new Set(),out=[];
  fs.readFileSync(path.join(root,'lang/terms.txt'),'utf8').split(/\r?\n/).forEach((line,i)=>{
    if(!line.trim()||line.startsWith('#'))return;
    const row=line.split('|');
    if(row.length!==4||row.some(s=>!s||s!==s.trim()))throw Error('lang/terms.txt:'+(i+1)+' needs four parts: '+line);
    if(row[1]==='='){if(!english.has(row[0]))throw Error('No style is called '+row[0]);row[1]=english.get(row[0]);}
    if(seen.has(row[0]))throw Error('lang/terms.txt:'+(i+1)+' repeats '+row[0]);
    seen.add(row[0]);
    const holes=(row[0].match(/\{[tns]\}/g)||[]).length;
    for(const text of row.slice(1))for(const [,n] of text.matchAll(/\{(\d)\}/g))if(+n>holes)throw Error('lang/terms.txt:'+(i+1)+' has no part '+n);
    if(holes)for(const text of row.slice(1))for(let n=1;n<=holes;n++)if(!text.includes('{'+n+'}')&&!/^Look/.test(row[0]))throw Error('lang/terms.txt:'+(i+1)+' drops part '+n+': '+text);
    out.push(row);
  });
  return out;
}
module.exports=rows;
