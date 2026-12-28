'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,wait}=require('./fixtures/panel');
const e=require('../engine/halftone');
const width=40,height=30,n=width*height;
const src={mode:'layer',width,height,luma:Uint8Array.from({length:n},(_,i)=>i*7%256),alpha:Uint8Array.from({length:n},(_,i)=>i%17?255:0)};
const plates=e.pairDefaults();plates[1].screen='line';plates[1].angle=0;
const a=e.settings(plates[0]),b=e.settings(plates[1]);
for(const screen of ['thermal','xerox','solid']){
  const odd=e.pairDefaults();odd[0].screen=screen;
  assert.deepEqual(e.renderPairPlates(src,odd,false)[0].result.data,e.renderMask(src,a).data,screen);
}
// The proof is the same Multiply composite of the dot and line masks.
const A=e.renderMask(src,a).data,B=e.renderMask(src,b).data,proof=e.renderPair(src,plates).data;
const ink=[[0xF4,0x70,0x14],[0x25,0x4E,0x89]];
for(let i=0;i<n;i++)for(let c=0;c<3;c++){
  const f=1-A[i]/255*(1-ink[0][c]/255),g=1-B[i]/255*(1-ink[1][c]/255);
  assert(Math.abs(proof[3*i+c]-255*f*g)<=1);
}
assert.notDeepEqual(proof,e.renderPair(src,e.pairDefaults()).data);
const masks=e.renderPairPlates(src,plates,false);
assert.deepEqual(masks[1].result.data,B);
console.log('PASS pair plates keep Line, other screens fall back to dots, and proofs and masks use the line plate');

const select=(el,i)=>{el.selectedIndex=i;el.fire('change');};
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  select(u.screenMode,2);assert.equal(u.plateScreenControls.style.display,'none');
  select(u.screenMode,5);
  assert.equal(u.plateScreenControls.style.display,'flex');assert.equal(u.plateScreen.selectedIndex,0);
  u.plateB.fire();select(u.plateScreen,1);
  assert.equal(u.shapeControls.style.display,'none');
  assert.equal(u.pairClassic.textContent,'Classic');
  u.plateA.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.shapeControls.style.display,'flex');
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,1);
  await load(f);
  for(let i=0;i<300&&f.stats.encodes<1;i++)await wait(5);
  const expected=e.pairDefaults();expected[1].screen='line';
  output(u,1);await u.apply.fire();
  const group=f.state.layers.filter(l=>l.mask);
  assert(group.length>=2);
  const ref=e.renderPairPlates({width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'},expected,false);
  assert.deepEqual([...group.at(-1).mask],[...ref[1].result.data]);
  assert.deepEqual([...group.at(-2).mask],[...ref[0].result.data]);
  u.reset.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.shapeControls.style.display,'flex');
  assert.equal(u.pairClassic.textContent,'✓ Classic');
  select(u.screenMode,0);assert.equal(u.plateScreenControls.style.display,'none');
  console.log('PASS the plate screen menu appears only for Two Color, follows A and B, writes a line mask and Reset restores dots');
})().catch(e=>{console.error(e);process.exitCode=1;});
