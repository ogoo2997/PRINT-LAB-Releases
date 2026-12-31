import {engine as e,roll,effects,fx,inks} from './core.js';
import {$,btn,el,t,tip,option,icon,lang} from './ui.js';

const screens={dot:'圓點網版',solid:'實色墨版',line:'線條網版',grain:'顆粒網版',threshold:'二階調',dither:'點陣抖色',thermal:'感熱紙',print:'絲網印刷',xerox:'影印',hatch:'交叉線',circle:'同心圓',ray:'放射線',stipple:'點描',tone:'連續調'};
const shapes={round:'圓點',square:'方點',diamond:'菱形點',ellipse:'橢圓點',cross:'十字點',euclid:'歐幾里得點',ring:'環形點',hex:'六角點',star:'星形點',triangle:'三角點',woven:'編織點'};
const patterns={bayer:'Bayer',blue:'Blue Noise',cluster:'聚集點',atkinson:'Atkinson',floyd:'Floyd–Steinberg',random:'隨機',stucki:'Stucki',riemersma:'Riemersma',knoll:'Knoll'};
const labels={
 spacing:'間距',angle:'角度',grainSize:'粒徑',grainStretch:'橫向拉長',seed:'排列種子',threshold:'門檻',toner:'碳粉顆粒',tonerSeed:'碳粉種子',localContrast:'局部對比',localRadius:'局部半徑',
 ditherCell:'抖色格',fade:'褪色',streaks:'斷點',thermalSeed:'列印頭種子',printLevels:'色階',printSpread:'墨邊外擴',printRough:'邊緣毛邊',printSeed:'網版種子',printMesh:'網紗',
 copyGen:'翻印次數',copyDark:'影印深淺',copySpeck:'碳粉雜點',copySeed:'影印種子',hatchLayers:'交叉層數',hatchAngle:'交叉角度',dash:'虛線',relief:'浮雕位移',lineEdge:'線條靠邊',engrave:'版畫隨形',thread:'線材',contour:'輪廓線',wave:'波浪幅度',waveLength:'波長',gradient:'漸變',gradientAngle:'漸變方向',organic:'有機',
 centerX:'圓心水平',centerY:'圓心垂直',rays:'光芒數',arms:'螺旋臂',stippleSeed:'點描種子',stippleSize:'點徑',ellipseStretch:'橢圓拉長',ringSize:'環徑',crossThin:'十字細度',starPoint:'星芒銳度',squareRound:'方點圓角',diamondRound:'菱點圓角',hexRound:'六角圓角',triangleFlip:'上下交錯',jitter:'網點不勻',hybrid:'混合網點',twist:'網點旋轉',
 dropout:'缺墨',mottle:'墨色不均',bleed:'邊緣暈染',ghost:'重影',ghostShift:'重影距離',slur:'拖墨',hickey:'污點',scratch:'刮痕',scum:'起髒',hollow:'實地中空',edgeLoss:'邊緣缺墨',fabric:'布紋',impress:'壓印',fold:'摺痕',foldShift:'摺線偏移',torn:'撕邊',pins:'圖釘孔',punch:'活頁孔',dogEar:'摺角',tape:'膠帶撕痕',marks:'樣張標記',thumb:'指紋',sun:'日曬褪色',stain:'水漬',sheetSeed:'紙張種子',pressDown:'直向送紙',wearSize:'質感大小',inkSeed:'墨紋種子',
 blackPoint:'黑點',whitePoint:'白點',sharpen:'銳利化',film:'底片顆粒',simplify:'簡化色塊',contrast:'對比',density:'濃度',gamma:'中間調 ×100',dotGain:'網點擴張',minDot:'最小網點',posterize:'色調分離',maxInk:'最大墨量',midpoint:'中間色位置',grain:'顆粒',invert:'反相',black:'黑版生成',stretch:'伸縮',offsetX:'X 偏移',offsetY:'Y 偏移'
};
const custom={black:[0,100],stretch:[-20,20],offsetX:[-64,64],offsetY:[-64,64],midpoint:[5,95],grain:[0,100]};
const colors=['#171717','#0078BF','#FF48B0','#FFE800','#F15060','#F47014','#FFB511','#00838A','#2E805B','#254E89','#765BA7','#FFFFFF'];
const paperColors=['#FFFFFF','#FFF9E8','#F4EACB','#D9D2CB','#C29A63','#BBCCDD','#C8D2B2','#F8D5D9'];
const modeNames={single:'單色',pair:'雙色孔版',cmyk:'四色網版',gradient:'漸層對應'};
const fields=(s)=>s.split(' ');
const allKeys=fields('spacing grainSize grainStretch angle dotShape screen ditherPattern ditherCell threshold toner hatchAngle hatchLayers');
export const state={tab:'adjust',plate:0,open:new Set()};
export function buildControls({item,change,draw,reset,levels,transparent,toggleClear}){
 const box=$('settings'),mode=item.mode,s=item.state,gradient=mode==='gradient',cmyk=mode==='cmyk';
 const p=inks(item)[state.plate]||inks(item)[0], sheet=cmyk?s.fold:p;
 const previous=box.scrollTop;
 box.replaceChildren();
 const redraw=()=>{change(true);draw()};
 function title(label,action){
   const row=el('div','row title');
   row.append(el('h3','',t(label)),el('div','stretch'));
   if(action)row.append(tip(btn('重設',action,'reset','resetBtn'),'重設目前風格'));
   box.append(row);return row;
 }
 function group(parent,label,id=label,on=false){
   const wrap=el('details'),summary=el('summary');
   wrap.open=state.open.has(id);
   summary.append(el('span','',t(label)),el('span',on?'active-dot':''),icon('down'));
   summary.onclick=()=>{if(wrap.open)state.open.delete(id);else state.open.add(id)};
   wrap.append(summary);parent.append(wrap);return wrap;
 }
 function select(parent,label,options,value,fn){
   const field=el('label','field'),select=el('select');
   if(label)field.append(el('span',null,t(label)));
   for(const [id,name] of Object.entries(options))select.add(option(id,t(name)));
   select.value=value;tip(select,label||'製版方式');
   select.onchange=()=>{fn(select.value);redraw()};
   field.append(select);parent.append(field);
 }
 function check(parent,label,enabled,fn){
   const field=el('label','row field'),input=el('input');input.type='checkbox';input.checked=enabled;
   input.onchange=()=>fn(input.checked);field.append(el('span','',t(label)),input);parent.append(field);
 }
 function range(parent,label,value,lo,hi,step,fn,refresh=false){
   const wrap=el('div','range'),line=el('div','row'),bar=el('input'),number=el('input');
   bar.type='range';number.type='number';
   for(const f of [bar,number]){
     f.min=lo;f.max=hi;f.step=step;f.value=value;tip(f,label);
   }
   const update=()=>bar.style.setProperty('--progress',100*(bar.value-lo)/(hi-lo)+'%');
   update();
   bar.oninput=()=>{number.value=bar.value;update();fn(+bar.value);change(false)};
   bar.onchange=()=>{change(true);if(refresh)draw()};
   number.onchange=()=>{
     bar.value=number.value===''?value:Math.min(hi,Math.max(lo,+number.value));
     number.value=bar.value;update();fn(+bar.value);change(true);if(refresh)draw();
   };
   number.onkeydown=event=>{if(event.key==='Enter')number.blur()};
   line.append(el('span','',t(label)),number);
   wrap.append(line,bar);parent.append(wrap);
 }
 function knobs(parent,obj,keys){
   for(const key of fields(keys)){
     if(!(key in obj))continue;
     if(typeof obj[key]==='boolean'){
       check(parent,labels[key],obj[key],v=>{obj[key]=v;change(true)});continue;
     }
     const [lo,hi]=custom[key]||[e.settings({[key]:-9999})[key],e.settings({[key]:9999})[key]];
     const step=['spacing','grainSize'].includes(key) ? 0.1 : 1;
     const suffix=['spacing','grainSize','ditherCell','offsetX','offsetY'].includes(key)?' px':key==='angle'?' °':'';
     range(parent,t(labels[key]||key)+suffix,obj[key],lo,hi,step,v=>{
       obj[key]=v;
       if(key==='blackPoint')obj.whitePoint=Math.max(obj.whitePoint,v+5);
       if(key==='whitePoint')obj.blackPoint=Math.min(obj.blackPoint,v-5);
       if(key==='posterize'&&v===1)obj[key]=0;
     },['whitePoint','blackPoint','posterize'].includes(key));
   }
 }
 function color(parent,label,hex,fn,palette=colors){
   const row=el('div','row color'),chip=el('input'),field=el('input'),swatches=el('div','swatches');
   chip.type='color';chip.value=hex;tip(chip,label);
   field.value=hex;field.maxLength=7;tip(field,label);
   chip.oninput=()=>{field.value=chip.value.toUpperCase();fn(field.value);change(false)};
   chip.onchange=redraw;
   field.onchange=()=>{
     const val=field.value.trim().replace(/^#/,'');
     if(!/^[0-9a-f]{6}$/i.test(val)){field.value=chip.value.toUpperCase();return}
     fn('#'+val.toUpperCase());redraw();
   };
   field.onkeydown=event=>{if(event.key==='Enter')field.blur()};
   row.append(el('span','',t(label)),el('div','stretch'),chip,field);
   parent.append(row);
   for(const v of palette){
     const swatch=tip(btn('',()=>{fn(v);redraw()}),v);swatch.style.background=v;swatches.append(swatch);
   }
   parent.append(swatches);
 }
 if(state.tab==='paper'){
   title('紙材',reset);
   check(box,'透明底',transparent,toggleClear);
   if(!transparent){
     const paper=item.paper;
     color(box,'紙色',paper.hex,v=>paper.hex=v,paperColors);
     const stocks=el('div','stocks');
     for(const stock of [null,...e.stocks]){
       const b=btn('',()=>{
         paper.stock=stock;paper.hex=stock?.hex||'#FFFFFF';paper.strength=stock?(paper.strength||50):0;redraw();
       });
       const sw=el('span','stock');
       if(stock)sw.style.backgroundImage='url("plugin/assets/paper/'+stock.id+'.png")';
       const label=t(stock?.label||'純色'); b.title=label;
       b.append(sw,el('span','',label));b.classList.toggle('selected',stock?.id===paper.stock?.id);
       stocks.append(b);
     }
     box.append(stocks);
     if(paper.stock){
       range(box,'紙紋強度',paper.strength,0,100,1,v=>paper.strength=v);
       range(box,'紙紋尺寸',paper.scale,25,400,1,v=>paper.scale=v);
     }
     const old=group(box,'舊紙');
     knobs(old,sheet,'fold');
     select(old,'摺法',{cross:'十字摺',vertical:'直摺',horizontal:'橫摺',thirds:'三摺',crumple:'揉皺'},sheet.foldLayout,v=>sheet.foldLayout=v);
     knobs(old,sheet,'foldShift torn pins punch dogEar tape marks thumb sun stain sheetSeed');
   }else box.append(el('p','hint',t('僅保留油墨，紙張與紙紋暫停顯示。')));
 }else if(state.tab==='effects'){
   title('特效',reset);
   const values=effects.settings(fx(item));
   const update=(key,v)=>{values[key]=v;item.state=roll.withFx(mode,item.state,values)};
   const groups=[...effects.groups].sort(([a],[b])=>Number(effects.active(values,b))-Number(effects.active(values,a)));
   for(const [id,label] of groups){
     const panel=group(box,label,'fx-'+id,effects.active(values,id));
     const controls=effects.controls.filter(c=>c.group===id);
     for(const c of controls){
       if(!effects.shown(c,values))continue;
       const key=c.key,zh=c.label.replace(/^[^\u3400-\u9fff]*/,'').replace(/ (px|%|°)$/,'')||c.label;
       const name=t(zh,c.label.split(/[\u3400-\u9fff]/)[0].trim());
       if(c.choices)select(panel,name,Object.fromEntries(c.choices),values[key],v=>update(key,v));
       else if(c.text){
         const input=el('input','words');input.maxLength=c.max;input.value=values[key];tip(input,name);
         input.onchange=()=>{update(key,effects.settings({[key]:input.value})[key]);redraw()};panel.append(input);
       }else range(panel,name,values[key],c.lo,c.hi,1,v=>update(key,v),true);
     }
     panel.append(btn('重設',()=>{for(const c of controls)update(c.key,effects.defaults[c.key]);redraw()},'reset','resetBtn'));
   }
 }else{
   title('製版方式',reset);
   select(box,'',modeNames,mode,v=>{
     const old=fx(item);
     item.mode=v;
     item.state=v==='single'?e.settings():v==='pair'?e.pairDefaults():v==='gradient'?e.gradientDefaults():
       {...e.cmykPreset('Classic'),base:'Classic',fold:roll.recipeItem('comic').state.fold};
     item.state=roll.withFx(v,item.state,old);
     state.plate=0;
   });
   if(gradient){
     const stops=el('div','stops');
     const bar=el('div','colorbar');bar.style.background='linear-gradient(90deg,'+s.colors[0]+','+s.colors[1]+' '+s.midpoint+'%,'+s.colors[2]+')';box.append(bar);
     for(let i=0;i<3;i++){
       const input=el('input');input.type='color';input.value=s.colors[i];tip(input,['暗部','中間調','亮部'][i]);
       input.oninput=()=>{s.colors[i]=input.value.toUpperCase();change(false)};input.onchange=redraw;stops.append(input);
     }
     box.append(stops);
     select(box,'色階數',{3:'3',5:'5',9:'9',256:'連續漸層'},s.levels,v=>s.levels=+v);
     knobs(box,s,'midpoint grain seed blackPoint whitePoint sharpen');
   }else{
     if(mode!=='single'){
       const row=el('div','plates');
       inks(item).forEach((q,i)=>{
         const tile=btn('',()=>{state.plate=i;draw()});
         const spot=el('i');spot.style.background=q.ink;
         tile.append(spot,(cmyk?'CMYK':'AB')[i]);tile.classList.toggle('selected',i===state.plate);row.append(tile);
       });box.append(row);
     }
     color(box,'油墨',p.ink,v=>p.ink=v);
     select(box,'網版',screens,p.screen,v=>p.screen=v);
     const sc=p.screen;
     if(sc==='dot')select(box,'網點形狀',shapes,p.dotShape,v=>p.dotShape=v);
     if(['dither','thermal'].includes(sc))select(box,'抖色圖樣',patterns,p.ditherPattern,v=>p.ditherPattern=v);
     const primary={dot:'spacing angle',line:'spacing angle',grain:'grainSize seed grainStretch',hatch:'spacing angle hatchLayers hatchAngle',circle:'spacing arms centerX centerY',ray:'rays angle centerX centerY',stipple:'spacing stippleSize stippleSeed',threshold:'threshold toner tonerSeed localContrast localRadius',dither:'ditherCell',thermal:'ditherCell fade streaks thermalSeed',print:'printLevels printSpread printRough printMesh printSeed',xerox:'copyGen copyDark copySpeck copySeed'};
     if(primary[sc])knobs(box,p,primary[sc]);
     if(!['solid','tone'].includes(sc))knobs(box,p,'contrast density gamma');
     if(cmyk)knobs(box,s,'black');
     if(['dot','line','hatch','circle','ray'].includes(sc)){
       const extra=group(box,'更多網版');
       if(sc==='dot'){
         const detail={ellipse:'ellipseStretch',ring:'ringSize',cross:'crossThin',star:'starPoint',square:'squareRound',diamond:'diamondRound',hex:'hexRound',triangle:'triangleFlip'}[p.dotShape];
         if(detail)knobs(extra,p,detail);
         knobs(extra,p,'jitter hybrid twist');
       }
       if(sc!=='ray')knobs(extra,p,'wave waveLength gradient gradientAngle organic');
       if(sc!=='dot')knobs(extra,p,'dash relief engrave thread contour lineEdge');
     }
     if(sc!=='solid'){
       const tone=group(box,'色調');
       tone.append(btn('自動色階',()=>{Object.assign(p,levels());redraw()},'sliders','solid'));
       knobs(tone,p,'blackPoint whitePoint sharpen invert dotGain minDot posterize maxInk');
       knobs(tone,sheet,'film simplify');
     }
     if(mode!=='single'){
       const registration=group(box,'套印');
       knobs(registration,p,'offsetX offsetY stretch');
       registration.append(btn('網版套用全部',()=>{for(const q of inks(item))for(const key of allKeys)q[key]=p[key];redraw()},null,'solid'));
     }
   }
   knobs(group(box,'油墨質感'),sheet,'dropout mottle bleed ghost ghostShift slur hickey scratch scum hollow edgeLoss fabric impress wearSize inkSeed pressDown');
 }
 box.scrollTop=previous;
}
