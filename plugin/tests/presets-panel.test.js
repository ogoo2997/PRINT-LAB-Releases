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
  for(const key of ['Classic','Vintage','Graphic','Custom'])
    assert.equal(u['preset'+key].attributes['aria-pressed'],String(key===name),key);
}
async function proof(f,n,preset){
  for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);
  assert.equal(f.stats.encodes,n);
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,preset.inks,preset.black).data]);
}
(async()=>{
  const f=make(),u=f.els;
  u.presetGraphic.fire();
  select(u.screenMode,7);active(u,'Classic');
  assert.equal(u.presetCustom.attributes['aria-disabled'],'true');
  u.presetCustom.fire();active(u,'Classic');
  u.presetGraphic.fire('keydown',{key:'Enter',repeat:true});active(u,'Classic');
  u.presetVintage.fire('keydown',{key:' '});active(u,'Vintage');
  assert.equal(u.blackGenN.value,'82');assert.equal(u.ink.value,'#2C7581');
  assert.equal(f.stats.reads,0);
  await load(f);await proof(f,1,e.cmykPreset('Vintage'));
  u.presetClassic.fire();u.presetGraphic.fire('keydown',{key:'Enter'});
  await proof(f,2,e.cmykPreset('Graphic'));active(u,'Graphic');
  assert.deepEqual(f.stats.commits,[]);assert.deepEqual(f.state,f.initial);
  console.log('PASS keyboard, disabled and rapid preset switches only update the cached preview before Apply');

  u.presetVintage.fire();u.process1.fire();set(u.density,47,'input');active(u,'Custom');
  assert.equal(u.presetCustom.attributes['aria-disabled'],'false');
  set(u.ink,'#982244');u.process3.fire();set(u.angleN,38);set(u.blackGenN,34);
  const manual=e.cmykPreset('Vintage');
  manual.black=34;manual.inks[1].density=47;manual.inks[1].ink='#982244';manual.inks[3].angle=38;
  u.presetClassic.fire();u.presetGraphic.fire();select(u.screenMode,5);
  u.presetCustom.fire();select(u.screenMode,7);active(u,'Graphic');
  u.presetCustom.fire();active(u,'Custom');assert.equal(u.angleN.value,'38');
  assert.equal(u.blackGenN.value,'34');assert.equal(u.reset.textContent,'Reset K 版');
  await proof(f,3,manual);
  u.reset.fire();assert.equal(u.angleN.value,'45');assert.equal(u.spacingN.value,'6.4');
  assert.equal(u.blackGenN.value,'34');u.process1.fire();
  assert.equal(u.densityN.value,'47');assert.equal(u.ink.value,'#982244');
  u.reset.fire();assert.equal(u.ink.value,'#CA5053');active(u,'Custom');
  set(u.blackGen,82,'input');active(u,'Vintage');
  u.presetClassic.fire();set(u.blackGen,70,'input');active(u,'Custom');
  u.presetVintage.fire();u.presetCustom.fire();assert.equal(u.blackGenN.value,'70');
  assert.equal(u.ink.value,'#E60C80');assert.equal(f.stats.reads,1);
  console.log('PASS latest manual set restores all four inks and global black, with per-plate reset relative to the chosen style');

  for(const name of ['Classic','Vintage','Graphic']){
    const g=make(),v=g.els;
    select(v.screenMode,7);await load(g);v['preset'+name].fire();
    const write=v.apply.fire();
    assert.equal(v.presetGraphic.attributes['aria-disabled'],'true');
    v[name==='Graphic'?'presetClassic':'presetGraphic'].fire();await v.apply.fire();
    await write;active(v,name);assert.deepEqual(g.stats.commits,[true]);
    assert.equal(v.presetGraphic.attributes['aria-disabled'],'false');
    const title='PRINT LAB — CMYK '+name;
    assert.equal(g.state.layers.at(-1).name,title);
    const {inks,black}=e.cmykPreset(name);
    for(const [i,{result}] of e.processMasks(src,inks,black).entries()){
      const layer=g.state.layers.at(i-5);
      assert.deepEqual([...layer.mask],[...result.data]);
      assert.deepEqual(layer.color,[1,3,5].map(k=>parseInt(inks[i].ink.slice(k,k+2),16)));
    }
    select(v.processOutput,1);await v.apply.fire();
    assert.equal(g.aboveSource().name,title);
    assert.deepEqual([...g.stats.lastRGB],[...e.renderCmyk(src,inks,black).data]);
    assert.deepEqual(g.stats.commits,[true,true]);assert.equal(g.stats.reads,1);
    g.state.selected=[g.aboveSource().layerID];await v.load.fire();
    assert.match(v.status.textContent,/02e.*原始/);assert.equal(g.stats.allocated,g.stats.disposed);
  }
  console.log('PASS each style writes matching editable masks, colors and named quick output and blocks reprocessing and duplicate Apply');

  const r=make({fail:'write',at:4}),v=r.els;
  select(v.screenMode,7);await load(r);v.presetGraphic.fire();set(v.spacingN,11);
  v.presetVintage.fire();await v.apply.fire();assert.match(v.status.textContent,/Error/);
  assert.deepEqual(r.state,r.initial);assert.deepEqual(r.stats.commits,[false]);
  v.presetCustom.fire();assert.equal(v.spacingN.value,'11');
  r.options.fail=null;await v.apply.fire();assert.equal(r.state.layers.at(-1).name,'PRINT LAB — CMYK Custom');
  assert.deepEqual(r.stats.commits,[false,true]);assert.equal(r.stats.reads,1);
  console.log('PASS a late failure restores the document and retains the manual set for retry');
})().catch(e=>{console.error(e);process.exitCode=1;});
