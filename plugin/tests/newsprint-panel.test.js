'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*41%256);
const src={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),
  color:{left:0,top:0,width:w,height:h,data}};
const make=opts=>fixture({selection:true,pixels:{w,h,n:3,data},...opts});
function select(el,n){el.selectedIndex=n;el.fire('change');}
function set(el,value,event='change'){el.value=String(value);el.fire(event);}
function active(u,name){
  for(const key of ['Classic','Vintage','Graphic','Newsprint','Vivid','Custom'])
    assert.equal(u['preset'+key].attributes['aria-pressed'],String(key===name),key);
}
async function proof(f,n,preset){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,preset.inks,preset.black).data]);
}
(async()=>{
  const f=make(),u=f.els;
  select(u.screenMode,7);active(u,'Classic');
  assert.equal(u.presetNewsprint.textContent,'News');
  assert.match(require('node:fs').readFileSync(__dirname+'/../index.html','utf8'),/id="presetNewsprint"[^>]*aria-label="Newsprint \/ 報紙印刷">News</);
  u.presetNewsprint.fire('keydown',{key:'Enter'});active(u,'Newsprint');
  assert.equal(u.presetNewsprint.textContent,'✓ News');
  assert.deepEqual([u.spacingN.value,u.blackGenN.value,u.ink.value],['7','100','#1A8BC0']);
  assert.deepEqual([u.offsetX.value,u.offsetY.value],['1','0']);
  u.process1.fire();assert.deepEqual([u.offsetX.value,u.offsetY.value,u.densityN.value],['-1','1','84']);
  await load(f);await proof(f,1,e.cmykPreset('Newsprint'));
  assert.deepEqual(f.stats.commits,[]);
  console.log('PASS Newsprint selects by keyboard, shows a short label and loads coarse dots with C and M misregistration');

  u.zeroOffset.fire();active(u,'Custom');
  assert.deepEqual([u.offsetX.value,u.offsetY.value],['0','0']);
  u.reset.fire();active(u,'Newsprint');
  assert.deepEqual([u.offsetX.value,u.offsetY.value],['-1','1']);
  u.presetClassic.fire();assert.deepEqual([u.offsetX.value,u.offsetY.value],['0','0']);
  u.presetNewsprint.fire();active(u,'Newsprint');
  console.log('PASS zeroing a Newsprint offset becomes Custom and Reset or the preset restores the misregistration');

  const g=make(),v=g.els;
  select(v.screenMode,7);await load(g);v.presetNewsprint.fire();await v.apply.fire();
  const title='PRINT LAB — CMYK Newsprint',{inks,black}=e.cmykPreset('Newsprint');
  assert.equal(g.state.layers.at(-1).name,title);
  for(const [i,{result}] of e.processMasks(src,inks,black).entries()){
    const layer=g.state.layers.at(i-5);
    assert.deepEqual([...layer.mask],[...result.data]);
    assert.deepEqual(layer.color,[1,3,5].map(k=>parseInt(inks[i].ink.slice(k,k+2),16)));
  }
  select(v.processOutput,1);await v.apply.fire();
  assert.equal(g.aboveSource().name,title);
  assert.deepEqual([...g.stats.lastRGB],[...e.renderCmyk(src,inks,black).data]);
  assert.deepEqual(g.stats.commits,[true,true]);assert.equal(g.stats.allocated,g.stats.disposed);
  g.state.selected=[g.aboveSource().layerID];await v.load.fire();
  assert.match(v.status.textContent,/02e.*原始/);
  console.log('PASS Newsprint writes matching editable masks, colors and a named quick output that is not reread as a source');
})().catch(e=>{console.error(e);process.exitCode=1;});
