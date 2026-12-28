'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait,html,read}=require('./fixtures/panel');
const pages={style:'styleDetail',adjust:'adjustPage',look:'savedDetail'},sections={screen:'screenDetail',tone:'toneDetail',transfer:'transferControls',color:'colorDetail',effect:'effectDetail',sheet:'sheetDetail',random:'randomDetail'};
// One page is open, and one group on the Adjust page (v0.6.178).
function check(u,active,page='adjust'){
  for(const [set,on] of [[pages,page],[sections,active]])for(const [key,id] of Object.entries(set)){
    assert.equal(u[id].style.display,on===key?'flex':'none',id);
    assert.equal(u[key+'Toggle'].attributes['aria-expanded'],String(on===key),key);
  }
  assert.equal(u.historyRow.style.display,'flex');
}
function screen(u,n){u.screenMode.selectedIndex=n;u.screenMode.fire('change');}
function set(u,id,n){u[id].value=String(n);u[id].fire('change');}
async function settle(f){
  for(let i=0;i<200&&f.els.previewState.textContent;i++)await wait(5);
  assert.equal(f.els.previewState.textContent,'');
}
(async()=>{
  // The host fixture models individual elements, so also verify their actual
  // ancestry. A child with display:flex must still hide with its disclosure.
  const stack=[],parents={};
  for(const [tag] of html.matchAll(/<\/?(?:div|sp-slider|sp-dropdown|sp-button|sp-textfield)\b[^>]*>/g)){
    if(tag.startsWith('</')){assert(stack.length);stack.pop();continue;}
    const id=/\bid="([^"]+)"/.exec(tag)?.[1];
    if(id){assert(!parents[id],id);parents[id]=stack.slice();}
    stack.push(id);
  }
  assert.equal(stack.length,0);
  for(const [set,bar] of [[pages,'pageBar'],[sections,'detailBar']])for(const [key,id] of Object.entries(set)){
    assert.match(html,new RegExp('id="'+key+'Toggle"[^>]+aria-expanded="false"[^>]+aria-controls="'+id+'"'));
    assert(parents[key+'Toggle'].includes(bar));
  }
  // The preview, the way back and the output are in reach from every page.
  for(const id of ['load','previewBox','zoomSlider','fit','compare','stylePrev','styleState','lookUndo','lookRedo','outputMode','reset','applyPaper','apply'])
    assert(parents[id]&&!parents[id].some(k=>Object.values(pages).includes(k)),id);
  // On Adjust, the screen, its plates and Random Screen are over every group.
  for(const id of ['screenMode','lookRandom','plateB','process3','stop2'])
    assert(parents[id].includes('adjustPage')&&!parents[id].some(k=>Object.values(sections).includes(k)),id);
  for(const [id,children] of Object.entries({
    adjustPage:Object.values(sections),
    screenDetail:['lineEdge','lineEdgeN','spacing','ditherCell','threshold','offsetX','blackGen','mapLevels','mapgrain','plateScreen'],
    toneDetail:['autoLevels','blackPoint','sharpen','density','mapAuto','mapsharpen','localContrast','negative'],
    transferControls:['dropout','ghost','inkSeed'],savedDetail:['lookSlot0','lookSave','lookRecall','favoriteSave','fav7','styleExport'],styleDetail:['recipe0','styleSearch','styleFit','styleGroup','styleRandom','styleVary','lockToggle','styleLockScreen'],
    randomDetail:['strengthWild','similar'],colorDetail:['ink','inkSwatch','inkPalette','tone0','tone7','randomColor','paperLink'],sheetDetail:['paper','paperSwatch','paperPalette','stock15','clearPaper','fold','cmykFold','mapfold']
  }))for(const child of children)assert(parents[child].includes(id),child);
  // One line a control: no slider keeps its name on a line of its own.
  assert.match(read('styles.css'),/\.line\{[^}]*flex-direction:row/);assert(!html.includes('id="detailDone"'));
  for(const id of Object.keys(parents))if(new RegExp('<sp-slider id="'+id+'"').test(html)&&parents[id+'N'])assert.match(html,new RegExp('class="(?:param )?line"(?: id="\\w+")?>(?:<div class="paramLabel"[^>]*>[^<A-Za-z]*(?:px|X %|Y %)?</div>)<div class="row paramControls"><sp-slider id="'+id+'"'),id);
  console.log('PASS three pages hold every control, with the preview, Undo and Apply in reach from each');

  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  check(u,'screen','style');await load(f);
  const initial=f.stats.encodes;
  u.toneToggle.fire('keydown',{key:'Enter',repeat:true});check(u,'screen','style');
  u.adjustToggle.fire('keydown',{key:'Enter'});check(u,'screen');
  u.toneToggle.fire('keydown',{key:'Enter'});check(u,'tone');
  u.screenToggle.fire('keydown',{key:' '});check(u,'screen');
  // A second press and Escape leave the group open: a page is never empty.
  u.screenToggle.fire();check(u,'screen');u.adjustPage.fire('keydown',{key:'Escape'});check(u,'screen');
  u.transferToggle.fire();check(u,'transfer');
  u.lookToggle.fire();check(u,'transfer','look');u.lookToggle.fire();check(u,'transfer','look');
  u.styleToggle.fire();check(u,'transfer','style');u.adjustToggle.fire();check(u,'transfer');
  await wait(200);
  assert.equal(f.stats.encodes,initial);assert.equal(u.lookUndo.attributes['aria-disabled'],'true');
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[]);
  console.log('PASS pages and groups answer mouse and keyboard, keep their place and do not render, read, write or add undo steps');

  for(let i=0;i<16;i++){
    screen(u,i);
    const solid=i===1,gradient=i===6;
    // What the last screen had open stays, unless this one has no such group.
    check(u,solid?'color':i===0?'transfer':i===2?'color':'tone');
    assert.equal(u.screenToggle.style.display,solid?'none':'flex');
    assert.equal(u.toneToggle.style.display,solid?'none':'flex');
    assert.equal(u.transferRow.style.display,gradient?'none':'flex');
    assert.equal(u.mapTone.style.display,gradient?'flex':'none');
    assert.equal(u.mapSettings.style.display,gradient?'flex':'none');
    assert.equal(u.thresholdTone.style.display,i===4?'flex':'none');
    assert.notEqual(u.lookToggle.style.display,'none');
    if(!solid){
      u.screenToggle.fire();check(u,'screen');u.toneToggle.fire();check(u,'tone');
    }
  }
  screen(u,1);check(u,'color');
  u.transferToggle.fire();check(u,'transfer');screen(u,6);check(u,'screen');assert.match(u.screenToggle.textContent,/漸層/);
  screen(u,7);check(u,'screen');assert.match(u.screenToggle.textContent,/網版/);
  console.log('PASS 16 choices expose only relevant groups and changing editor leaves incompatible ones');

  screen(u,8);u.screenToggle.fire();set(u,'ditherCellN',3);
  u.toneToggle.fire();set(u,'sharpenN',-20);set(u,'densityN',79);
  u.transferToggle.fire();set(u,'dropoutN',25);u.colorToggle.fire();u.inkSwatch.fire();check(u,'color');
  assert.equal(u.inkPalette.style.display,'flex');
  u.toneToggle.fire();assert.equal(u.inkPalette.style.display,'none');check(u,'tone');
  u.sheetToggle.fire();u.paperSwatch.fire();check(u,'sheet');assert.equal(u.paperPalette.style.display,'flex');
  u.screenToggle.fire();check(u,'screen');assert.equal(u.paperPalette.style.display,'none');
  assert.equal(u.ditherCellN.value,'3');assert.equal(u.sharpenN.value,'-20');assert.equal(u.densityN.value,'79');
  assert.equal(u.dropoutN.value,'25');assert.match(u.transferToggle.textContent,/•/);
  await settle(f);
  const proof=[...f.stats.preview];
  u.lookToggle.fire();u.lookSave.fire();check(u,'screen','look');u.adjustToggle.fire();
  u.styleLockScreen.fire();for(let k=0;k<12;k++)u.lookRandom.fire();
  check(u,'screen');assert.equal(u.screenMode.selectedIndex,8);
  u.lookToggle.fire();u.lookRecall.fire();await settle(f);check(u,'screen','look');u.adjustToggle.fire();
  assert.deepEqual([...f.stats.preview],proof);
  const write=u.apply.fire();
  assert.equal(u.toneToggle.attributes['aria-disabled'],'true');u.toneToggle.fire();u.styleToggle.fire();check(u,'screen');
  await write;
  assert.deepEqual([...f.stats.lastRGB],proof);
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true]);
  console.log('PASS hidden parameters survive swatches, Keep, rapid Random and Recall and match single-read Quick Apply');

  for(const i of [0,5,6,7]){
    screen(u,i);check(u,'screen');
    u.lookRandom.fire();check(u,'screen');
    u.lookUndo.fire();check(u,'screen');
    assert.equal(u.lookRedo.attributes['aria-disabled'],'false');
    u.lookRedo.fire();check(u,'screen');
  }
  await settle(f);assert.equal(f.stats.reads,1);assert.equal(f.stats.commits.length,1);
  console.log('PASS Random, Undo and Redo leave the page and group alone in all four editors with no additional reads or writes');
})().catch(e=>{console.error(e);process.exitCode=1;});
