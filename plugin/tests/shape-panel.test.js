'use strict';
const assert=require('node:assert/strict');
const {fixture,output,load,html}=require('./fixtures/panel');
const e=require('../engine/halftone');
const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
function set(u,id,v){u[id].value=String(v);u[id].fire('change');}
function pick(u,id,index){u[id].selectedIndex=index;u[id].fire('change');}
(async()=>{
  assert.match(html,/Round \/ 圓點[^]*Square \/ 方點[^]*Diamond \/ 菱形點[^]*Ellipse \/ 橢圓點/);
  const f=fixture({selection:true}),u=f.els;
  for(const [index,hidden] of [[2,true],[3,true],[8,true],[6,true],[5,false],[7,false],[0,false]]){
    pick(u,'screenMode',index);
    assert.equal(u.shapeControls.style.display,hidden?'none':'flex',String(index));
  }
  set(u,'spacingN',8);set(u,'angleN',30);set(u,'ink','#254E89');
  pick(u,'dotShape',1);
  await load(f);
  const p={dotShape:'square',spacing:8,angle:30,ink:'#254E89'};
  assert.deepEqual([...f.stats.preview],[...e.render(src,p).data]);
  const write=u.apply.fire();
  assert(u.dotShape.disabled);
  await write;
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 8px 30° Square');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,p).data]);
  console.log('PASS shape menu shows for Classic Dot, Riso and CMYK only, previews and writes square dots');

  pick(u,'dotShape',2);
  output(u,3);await u.apply.fire();
  const layer=f.state.layers[f.state.layers.findIndex(l=>l.name==='PRINT LAB')-1];
  assert.deepEqual([...layer.mask],[...e.renderMask(src,{...p,dotShape:'diamond'}).data]);
  pick(u,'screenMode',2);pick(u,'screenMode',0);
  assert.equal(u.dotShape.selectedIndex,2);
  u.reset.fire();
  assert.equal(u.dotShape.selectedIndex,0);assert.equal(u.spacingN.value,'5');
  pick(u,'dotShape',3);
  output(u,0);await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° Ellipse');
  assert.deepEqual([...f.stats.lastRGB],[...e.render(src,{dotShape:'ellipse',ink:u.ink.value}).data]);
  assert.equal(f.stats.reads,1);
  assert.equal(f.stats.allocated,f.stats.disposed);
  console.log('PASS ellipse quick apply, diamond masked plate, shape kept across screens and cleared by Reset');
})().catch(e=>{console.error(e);process.exitCode=1;});
