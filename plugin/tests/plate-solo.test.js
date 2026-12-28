'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait,html}=require('./fixtures/panel');
const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const settle=async(f,n)=>{for(let i=0;i<300&&f.stats.encodes<n;i++)await wait(5);await wait(10);};
(async()=>{
  assert.match(html,/id="plateCopy"[^]*id="plateSolo"[^]*id="shapeControls"/);
  // CMYK: Solo shows only the edited ink; switching inks follows it.
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const color={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  select(v.screenMode,7);await load(g);await settle(g,1);
  const all=e.renderCmyk(color,e.cmykDefaults()).data;
  assert.deepEqual([...g.stats.preview],[...all]);
  const only=k=>e.renderCmyk(color,e.cmykDefaults().map((ink,i)=>i===k?ink:{...ink,density:0})).data;
  let n=g.stats.encodes;
  v.plateSolo.fire('click');assert.match(v.plateSolo.textContent,/^✓/);
  await settle(g,n+1);
  assert.deepEqual([...g.stats.preview],[...only(0)]);
  n=g.stats.encodes;v.process2.fire();await settle(g,n+1);
  assert.deepEqual([...g.stats.preview],[...only(2)]);
  assert.notDeepEqual([...only(2)],[...all]);
  n=g.stats.encodes;v.plateSolo.fire('keydown',{key:'Enter'});assert.doesNotMatch(v.plateSolo.textContent,/✓/);
  await settle(g,n+1);
  assert.deepEqual([...g.stats.preview],[...all]);
  console.log('PASS Solo previews only the edited CMYK ink, follows the ink buttons, answers Enter and turns off back to all inks');

  // Two Color: Solo on B shows only B; Apply still writes both plates.
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,5);await load(f);await settle(f,1);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  u.plateB.fire();n=f.stats.encodes;u.plateSolo.fire('click');await settle(f,n+1);
  const plates=e.pairDefaults();
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,[{...plates[0],density:0},plates[1]]).data]);
  n=f.stats.encodes;u.plateA.fire();await settle(f,n+1);
  assert.deepEqual([...f.stats.preview],[...e.renderPair(src,[plates[0],{...plates[1],density:0}]).data]);
  u.outputMode.selectedIndex=1;u.outputMode.fire('change');await u.apply.fire();
  const layers=f.state.layers.filter(l=>l.mask),want=e.renderPairPlates(src,plates,false);
  assert.deepEqual([...layers.at(-2).mask],[...want[0].result.data]);
  assert.deepEqual([...layers.at(-1).mask],[...want[1].result.data]);
  console.log('PASS Solo previews only the edited Two Color plate and Apply still writes both plates');
})().catch(e=>{console.error(e);process.exitCode=1;});
