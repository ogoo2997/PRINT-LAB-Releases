'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
const source={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
const keys=['dropout','mottle','bleed','ghost','ghostShift','slur','hickey','scratch','scum','hollow','fold','torn','inkSeed'];
const read=u=>keys.map(k=>u[k+'N'].value).join();
const names=['Worn','Wet','Cheap','Stencil','Poster'];
const checked=u=>names.filter(n=>/^✓ /.test(u['texture'+n].textContent));
(async()=>{
  assert.match(html,/id="textureStencil"[^]*id="texturePoster"[^]*id="dropout"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.transferToggle.fire();
  u.inkSeedN.value='4';u.inkSeedN.fire('change');u.foldThirds.fire();
  u.texturePoster.fire('keydown',{key:' '});
  assert.equal(read(u),'15,25,0,0,3,0,0,15,0,0,60,40,4');assert.equal(u.pinsN.value,'50');
  assert.deepEqual(checked(u),['Poster']);assert.equal(u.texturePoster.textContent,'✓ 舊海報');
  assert.equal(u.texturePoster.attributes['aria-pressed'],'true');
  // The preset keeps the chosen fold layout and the ink seed.
  assert.equal(u.foldThirds.attributes['aria-pressed'],'true');
  for(let i=0;i<300&&f.stats.encodes<4;i++)await wait(5);
  await wait(20);
  assert.deepEqual([...f.stats.preview],[...e.render(source,{dropout:15,mottle:25,scratch:15,fold:60,torn:40,pins:50,foldLayout:'thirds',inkSeed:4}).data]);
  console.log('PASS Poster sets fold 60, torn edge 40, pin holes 50, mottle 25, dropout 15 and scratches 15, keeps the seed and fold layout, and drives the proof');
  // Other presets clear the fold; a fold change unmarks Poster.
  u.textureWorn.fire();assert.equal(u.foldN.value,'0');assert.equal(u.tornN.value,'0');assert.deepEqual(checked(u),['Worn']);
  u.texturePoster.fire();u.foldN.value='59';u.foldN.fire('change');assert.deepEqual(checked(u),[]);
  u.foldN.value='60';u.foldN.fire('change');assert.deepEqual(checked(u),['Poster']);
  u.transferClear.fire();assert.deepEqual(checked(u),[]);assert.equal(u.foldN.value,'0');assert.equal(u.tornN.value,'0');
  console.log('PASS other presets clear the fold and torn edge, editing it unmarks Poster and Clear Texture empties it');
})().catch(err=>{console.error(err);process.exitCode=1;});
