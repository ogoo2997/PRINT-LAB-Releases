'use strict';
// Development only. Copy the standalone modules into main.js, which UXP
// loads as one file: the halftone engine, the Photoshop host, the random
// tools and the picture effects, and draw the effect controls and style
// chips of index.html from their tables. Run it after editing any of them;
// tests/parity.test.js checks the copies.
//   node tools/embed.js
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),at=file=>path.join(root,file);
const read=file=>fs.readFileSync(at(file),'utf8').replace(/\r\n/g,'\n'),write=(file,text)=>fs.writeFileSync(at(file),text);
let main=read('main.js');
function put(start,end,text){
  const i=main.indexOf(start),j=main.indexOf(end,i+start.length);
  if(i<0||j<0)throw Error('Missing main.js boundary: '+start);
  main=main.slice(0,i+start.length)+'\n'+text.trim()+main.slice(j);
}
const body=file=>read(file).trim().replace('module.exports=','return ');
put('const engine=(function(){','\n})();',body('engine/halftone.js'));
put('const createRandom=(function(){','\n})();\nconst roll=createRandom(engine);',body('engine/random.js'));
put('const createEffects=(function(){','\n})();\nconst stage=createEffects();',body('engine/effects.js'));
// The panel's words: one row a line, Chinese first (lang/terms.txt).
put('const createTongue=(function(){','\n})();\nconst tongue=createTongue(',body('lang/translate.js'));
put('const tongue=createTongue((function(){','\n})());','return [\n'+require('./words.js')().map(row=>JSON.stringify(row)).join(',\n')+'\n];');
write('main.js',main);

const e=require('../engine/halftone.js'),roll=require('../engine/random.js')(e),stage=require('../engine/effects.js')();
let html=read('index.html');
function between(name,text){
  const a='<!-- '+name+' -->',b='<!-- /'+name+' -->',i=html.indexOf(a),j=html.indexOf(b);
  if(i<0||j<0)throw Error('Missing index.html marker: '+name);
  html=html.slice(0,i+a.length)+'\n'+text+html.slice(j);
}
const attr=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
between('effects',(()=>{
  const out=['        <div id="fxTabs" class="row" role="group" aria-label="Effects / 特效">'+stage.groups.map(([id,name])=>
    '<div id="fxTab_'+id+'" class="platePick preset" role="button" tabindex="0" aria-label="Effect: '+name+'" aria-pressed="false">'+name+'</div>').join('')+'<div id="fxMore" class="platePick preset" role="button" tabindex="0" aria-label="More effects / 其他特效" aria-expanded="false">其他特效</div></div>'];
  for(const [id] of stage.groups){
    out.push('        <div id="fxGroup_'+id+'" class="fxGroup">');
    for(const c of stage.controls.filter(c=>c.group===id)){
      // One line a control: the Chinese name, then its slider, buttons or menu.
      const key='fx_'+c.key,label=attr(c.label),name=attr(c.label.replace(/^[\x20-\x7e]*? (?=[^\x00-\x7f])/,'').replace(/（字高的 %）/,' %').replace(/ Gamma ×100$/,''));
      const open='          <div'+(stage.folds(c)?' id="fxRow_'+c.key+'"':'')+' class="param'+(c.text?'':' line')+'">',title='<div class="paramLabel" title="'+label+'">'+name+'</div>';
      if(stage.menu(c))out.push(open+title+'<sp-dropdown id="'+key+'" placeholder="'+c.choices[0][1]+'" aria-label="'+label+'"><sp-menu slot="options">'+c.choices.map(([value,name])=>
        '<sp-menu-item'+(value===c.value?' selected':'')+'>'+name+'</sp-menu-item>').join('')+'</sp-menu></sp-dropdown></div>');
      else if(c.choices)out.push(open+title+'<div class="row fxChoices" role="group" aria-label="'+label+'">'+c.choices.map(([value,name])=>
        '<div id="'+key+'_'+value+'" class="platePick preset" role="button" tabindex="0" aria-label="'+label+'：'+name+'" aria-pressed="false">'+name+'</div>').join('')+'</div></div>');
      else if(c.text)out.push(open+'<div class="line">'+title+'<div class="row paramControls"><sp-textfield id="'+key+'" value="" aria-label="'+label+'" size="s"></sp-textfield></div></div><div id="'+key+'Note" class="muted" role="status"></div></div>');
      else out.push(open+title+'<div class="row paramControls"><sp-slider id="'+key+'" min="'+c.lo+'" max="'+c.hi+'" step="1" value="'+c.value+'" aria-label="'+label+'"></sp-slider><sp-textfield id="'+key+'N" value="'+c.value+'" class="number" size="s"></sp-textfield></div></div>');
    }
    out.push('        </div>');
  }
  return out.join('\n')+'\n        ';
})());
{
  const used=new Set(roll.recipeList().map(q=>q.cat));
  const list=roll.recipeList(),count=id=>id==='all'?list.length:list.filter(q=>q.cat===id).length;
  between('styleGroups','        <sp-dropdown id="styleGroup" aria-label="Style groups / 風格分類"><sp-menu slot="options">'+roll.styleGroups.filter(([id])=>id==='all'||used.has(id)).map(([id,name])=>
    '<sp-menu-item'+(id==='all'?' selected':'')+'>'+name+' '+count(id)+' 款</sp-menu-item>').join('')+'</sp-menu></sp-dropdown>\n        ');
}
between('styles',roll.recipeList().map(({recipe,name},i)=>
  '        <div id="recipe'+i+'" class="styleChip" role="button" tabindex="0" aria-label="Recipe: '+attr(roll.recipes[i].en)+' / 配方：'+name+'" aria-pressed="false"><img src="assets/styles/'+recipe+'.png" alt=""><span>'+name+'</span></div>').join('\n')+'\n        ');
write('index.html',html);
console.log('Embedded engine, random and effects; '+stage.controls.length+' effect controls, '+roll.recipeList().length+' styles');
