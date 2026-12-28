'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
// A grey layer separates into K equal to its luma at 100% black generation,
// so a line K plate must equal the single Line Screen mask.
const W=60,H=40,n=W*H;
const grey={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>(i%W)*4%256),alpha:Uint8Array.from({length:n},(_,i)=>i%13?255:0)};
const inks=e.cmykDefaults();inks[3].screen='line';
const plates=e.processMasks(grey,inks,100);
assert.deepEqual(plates[3].result.data,e.renderMask(grey,{...inks[3],screen:'line'}).data);
assert.notDeepEqual(plates[3].result.data,e.processMasks(grey,e.cmykDefaults(),100)[3].result.data);
for(let i=0;i<3;i++)assert.deepEqual(plates[i].result.data,e.processMasks(grey,e.cmykDefaults(),100)[i].result.data);
const odd=e.cmykDefaults();odd[0].screen='hatch';
assert.deepEqual(e.processMasks(grey,odd,100)[0].result.data,e.processMasks(grey,e.cmykDefaults(),100)[0].result.data);
const all=e.cmykDefaults().map(p=>({...p,screen:'line'}));
const proof=e.renderCmyk(grey,all,100),crop=e.renderCmyk(grey,all,100,{left:13,top:7,width:30,height:20});
for(let y=0;y<20;y++)assert.deepEqual(crop.data.subarray(90*y,90*y+90),proof.data.subarray(3*((7+y)*W+13),3*((7+y)*W+13)+90));
console.log('PASS a line K plate equals the single line mask, other plates are unchanged, other screens fall back to dots and crops match');

const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const src={mode:'layer',width:w,height:h,luma:new Uint8Array(w*h),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
function pick(u,id,k){u[id].selectedIndex=k;u[id].fire('change');}
(async()=>{
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  pick(u,'screenMode',7);await load(f);
  assert.equal(u.plateScreenControls.style.display,'flex');assert.equal(u.plateScreen.selectedIndex,0);
  u.process3.fire();pick(u,'plateScreen',1);
  assert.equal(u.shapeControls.style.display,'none');
  assert.match(u.presetCustom.textContent,/✓/);
  u.process0.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.shapeControls.style.display,'flex');
  for(let i=0;i<300&&f.stats.encodes<2;i++)await wait(5);
  await wait(10);
  const expected=e.cmykDefaults();expected[3].screen='line';
  assert.deepEqual([...f.stats.preview],[...e.renderCmyk(src,expected).data]);
  await u.apply.fire();
  const layers=f.state.layers.slice(-6);
  for(const [i,plate] of e.processMasks(src,expected,100).entries())assert.deepEqual([...layers[i+1].mask],[...plate.result.data]);
  u.process3.fire();u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);
  pick(u,'screenMode',0);assert.equal(u.plateScreenControls.style.display,'none');
  console.log('PASS the CMYK plate screen menu follows the selected ink, marks Custom, writes a line K mask and Reset restores dots');
})().catch(e=>{console.error(e);process.exitCode=1;});
