'use strict';
const assert=require('node:assert/strict');
const {fixture,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const names=['Classic','Pop','Sunset','Mint','Misprint'];
assert.deepEqual(e.pairPreset(),e.pairDefaults());
assert.throws(()=>e.pairPreset('Custom'),/預設/);
const looks=names.map(n=>e.pairPreset(n));
for(const plates of looks){
  assert.deepEqual(plates.map(p=>p.angle),[15,75]);
  for(const p of plates)assert.deepEqual(p,e.settings(p));
  assert(plates[1].gamma>plates[0].gamma);
}
assert.deepEqual(looks.map(p=>p.map(q=>q.ink)),[['#F47014','#254E89'],['#FF48B0','#0078BF'],['#FFB511','#F15060'],['#00838A','#765BA7'],['#F15060','#0078BF']]);
assert.deepEqual(looks.map(p=>p[1].offsetX),[0,1,0,0,4]);
assert.deepEqual(looks.map(p=>p.map(q=>q.offsetY)),[[0,0],[0,0],[0,0],[0,0],[0,3]]);
looks[1][0].ink='#000000';assert.equal(e.pairPreset('Pop')[0].ink,'#FF48B0');
const width=30,height=20,n=width*height;
const src={mode:'layer',width,height,luma:Uint8Array.from({length:n},(_,i)=>i*7%256),alpha:new Uint8Array(n).fill(255)};
const proofs=names.map(name=>e.renderPair(src,e.pairPreset(name)).data);
for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)assert.notDeepEqual(proofs[i],proofs[j]);
console.log('PASS five reproducible two-color styles with standard angles and distinct proofs');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
const set=(el,v)=>{el.value=String(v);el.fire('change');};
function marked(u,name){for(const k of names)assert.equal(u['pair'+k].attributes['aria-pressed'],String(k===name),k);}
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  u.pairPop.fire();assert.equal(u.ink.value,'#171717');
  select(u.screenMode,5);
  assert.equal(u.pairPresets.style.display,'flex');marked(u,'Classic');
  assert.equal(u.pairClassic.textContent,'✓ Classic');
  u.pairSunset.fire('keydown',{key:'Enter'});marked(u,'Sunset');
  assert.deepEqual([u.ink.value,u.spacingN.value],['#FFB511','6']);
  u.plateB.fire();assert.equal(u.ink.value,'#F15060');
  set(u.densityN,50);marked(u,null);
  u.reset.fire();marked(u,'Sunset');assert.equal(u.densityN.value,'92');
  u.pairPop.fire();marked(u,'Pop');assert.equal(u.offsetX.value,'1');
  set(u.offsetX,0);marked(u,null);u.zeroOffset.fire();
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const plates=e.pairPreset('Pop');plates[1].offsetX=0;
  const luma=Uint8Array.from({length:320},()=>128);
  assert.deepEqual([...f.stats.preview],[...e.renderPair({mode:'layer',width:20,height:16,luma,alpha:new Uint8Array(320).fill(255)},plates).data]);
  select(u.screenMode,0);assert.equal(u.pairPresets.style.display,'none');
  select(u.screenMode,5);u.pairMint.fire();marked(u,'Mint');
  set(u.ink,'#123456');marked(u,null);u.inkPreset8.fire();marked(u,null);u.reset.fire();marked(u,'Mint');
  console.log('PASS style buttons replace both plates, unmark on edits, drive Reset and the proof, and hide for single screens');
})().catch(e=>{console.error(e);process.exitCode=1;});
