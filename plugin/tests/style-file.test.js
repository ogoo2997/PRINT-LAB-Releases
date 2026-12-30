'use strict';
// v0.6.144 style files: one look out and back through the host's pickers,
// with every value checked, and the longer history.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),stage=require('../engine/effects')();
const {fixture,load}=require('./fixtures/panel');
const plain=o=>JSON.parse(JSON.stringify(o));
for(const r of roll.recipes){
  const item=roll.recipeItem(r.id),text=roll.writeStyle(item,{zoom:1,plugin:'0.0.0'}),back=roll.readStyle(text,stage);
  assert.deepEqual(plain(back.state),plain(item.state),r.id);assert.deepEqual([back.name,back.mode,back.paper.hex,back.paper.stock&&back.paper.stock.id,back.paper.scale,back.paper.strength],[item.name,item.mode,item.paper.hex,item.paper.stock&&item.paper.stock.id,item.paper.scale,item.paper.strength],r.id);
  // Written again it is the same file.
  assert.equal(roll.writeStyle(back,{zoom:1,plugin:'0.0.0'}),text,r.id);
}
const map={name:'漸層',mode:'gradient',state:e.gradientSettings({grain:20})};assert.deepEqual(plain(roll.readStyle(roll.writeStyle(map),stage).state),plain(map.state));
console.log('PASS all '+roll.recipes.length+' styles and a gradient come back from a file exactly, papers and effects included');
{
  const good=plain(JSON.parse(roll.writeStyle(roll.recipeItem('comic')))),fxed=plain(JSON.parse(roll.writeStyle(roll.recipeItem('chroma'))));
  const bad=(edit,why,base=good)=>{const d=plain(base);const text=edit(d);assert.throws(()=>roll.readStyle(typeof text==='string'?text:JSON.stringify(d),stage),err=>{assert.match(err.message,/^風格檔讀不進來：/);assert.match(err.message,why);return true;});};
  bad(()=>'',/空的/);bad(()=>'{"app":',/不是正確的 JSON/);bad(()=>'[]',/不是 PRINT LAB/);bad(()=>'null',/不是 PRINT LAB/);bad(()=>'{"v":1,"items":[]}',/不是 PRINT LAB/);bad(()=>'x'.repeat(200001),/太大/);
  bad(d=>{delete d.version;},/缺少格式版本/);bad(d=>{d.version=2;},/格式版本是 2.*只認得到 1/);bad(d=>{d.mode='rgb';},/製版方式 mode「rgb」/);bad(d=>{d.state.inks.pop();},/四個墨版/);bad(d=>{d.name=' ';},/缺少名稱/);bad(d=>{d.zoom=-1;},/zoom/);
  bad(d=>{d.state.inks[2].spacing=999;},/state\.inks\.2\.spacing 的值 999 超出範圍/);bad(d=>{d.state.inks[0].spacing='6';},/spacing 的值 "6" 型別不對/);bad(d=>{d.state.inks[0].spacing=null;},/型別不對/);bad(d=>{d.state.inks[0].speed=3;},/speed 是不認得的設定/);bad(d=>{d.state.inks[1].ink='red';},/ink 的值 "red" 超出範圍/);
  bad(d=>{d.state.inks[0].offsetX=500;},/offsetX/);bad(d=>{d.state.black=101;},/黑版生成/);bad(d=>{d.state.base='Neon';},/四色預設/);bad(d=>{d.state.fold.torn=-4;},/state\.fold\.torn/);bad(d=>{d.state.extra=1;},/state\.extra/);bad(d=>{d.state.inks[3]=[];},/應該是一組設定/);
  bad(d=>{d.paper.stock='gold';},/沒有紙材「"gold"」/);bad(d=>{d.paper.hex='#12';},/紙色/);bad(d=>{d.paper.strength=140;},/paper\.strength/);
  bad(d=>{d.state.fold.fx.shift=99;},/特效 fx\.shift 的值 99 超出範圍/,fxed);bad(d=>{d.state.fold.fx.shiftMode='xyz';},/shiftMode/,fxed);bad(d=>{d.state.fold.fx.warpdrive=1;},/warpdrive 是不認得/,fxed);
  const part=plain(good);part.state.inks.forEach(q=>{for(const k of Object.keys(q))if(k!=='ink')delete q[k];});delete part.state.fold;delete part.paper;const back=roll.readStyle('\uFEFF'+JSON.stringify(part),stage);
  assert.equal(back.state.inks[0].contrast,e.cmykPreset(good.state.base).inks[0].contrast);assert.equal(back.paper,null);
  console.log('PASS 29 kinds of broken file are refused by name, and missing settings take their defaults');
}
{
  const item=roll.recipeItem('comic'),big=roll.rescale(item,3);
  assert.equal(big.state.inks[0].spacing,28.5);assert.equal(big.state.fold.wearSize,300);assert.equal(roll.rescale(item,1),item);assert.equal(roll.fxOf('cmyk',roll.rescale(roll.recipeItem('chroma'),2).state).size,200);
  console.log('PASS a file made on a small picture is enlarged for a large one, effects included');
}
{
  // The device test found both pickers refused: the permission had been lost
  // from the manifest since v0.6.144 while the mocks here allowed everything.
  const m=JSON.parse(require('node:fs').readFileSync(__dirname+'/../manifest.json','utf8'));
  assert.deepEqual(m.requiredPermissions,{localFileSystem:'request'});
  console.log('PASS the manifest asks for the file pickers, and for nothing else');
}
(async()=>{
  const disk={text:null,name:null,open:true,save:true},storage={formats:{},localFileSystem:{async getFileForSaving(name,o){assert.deepEqual([...o.types],['json']);disk.name=name;return disk.save?{async write(t){disk.text=t;}}:null;},async getFileForOpening(){return disk.open?{async read(){return disk.text;}}:null;},async getPluginFolder(){throw Error('no assets here');}}};
  const f=fixture({selection:true,storage}),u=f.els,pick=id=>u['recipe'+roll.recipes.findIndex(r=>r.id===id)].fire();
  await load(f);
  const plainStyle=roll.recipes.find(r=>!r.paper.stock).id;
  pick(plainStyle);u.fx_seedN.value='77';u.fx_seedN.fire('change');
  await u.styleExport.fire();assert.match(u.status.textContent,/已匯出風格/);assert.match(disk.name,/^PRINT LAB .*\.json$/);
  const file=JSON.parse(disk.text);assert.deepEqual([file.app,file.kind,file.version],['PRINT LAB','style',1]);assert.equal(roll.fxOf(file.mode,file.state).seed,77);assert.equal(file.plugin,JSON.parse(require('node:fs').readFileSync(__dirname+'/../manifest.json','utf8')).version);
  pick('zine');assert.equal(u.fx_seedN.value,'1');
  await u.styleImport.fire();assert.match(u.status.textContent,/已匯入風格/);assert.equal(u.fx_seedN.value,'77');assert.match(u.styleState.textContent,/手調/);
  await u.styleExport.fire();assert.deepEqual({...JSON.parse(disk.text),name:''},{...file,name:''});
  u.stylePrev.fire();assert.equal(u.fx_seedN.value,'1');u.styleNext.fire();assert.equal(u.fx_seedN.value,'77');
  console.log('PASS the panel writes the look with its hand changes, reads it back as one step, and writes the same file again');
  const kept=u.fx_seedN.value,was=disk.text;
  disk.text=was.replace(/"seed": 77/,'"seed": 7777');await u.styleImport.fire();assert.match(u.status.textContent,/seed 的值 7777 超出範圍。設定沒有改變/);assert.equal(u.fx_seedN.value,kept);
  disk.text='{';await u.styleImport.fire();assert.match(u.status.textContent,/不是正確的 JSON.*設定沒有改變/);
  disk.open=false;await u.styleImport.fire();assert.match(u.status.textContent,/沒有選擇檔案/);disk.save=false;await u.styleExport.fire();assert.match(u.status.textContent,/沒有選擇位置/);
  storage.localFileSystem.getFileForOpening=async()=>{throw Error('denied');};await u.styleImport.fire();assert.match(u.status.textContent,/檔案打不開：denied/);
  console.log('PASS a broken file, a closed picker and a host error each say so and change nothing');
  // History: a full round of every style stays reachable.
  for(let i=0;i<130;i++)(i%2?u.recipe3:u.recipe4).fire();
  assert.match(u.styleState.textContent,/第 120 \/ 120 款/);let back=0;while(u.stylePrev.attributes['aria-disabled']!=='true'&&back<199){u.stylePrev.fire();back++;}assert.equal(back,119);
  assert(roll.recipes.length<120);
  console.log('PASS the history holds 120 styles, more than one round of the library');
})().catch(err=>{console.error(err);process.exit(1);});
