'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html,wait}=require('./fixtures/panel');
assert.equal(e.DEFAULTS.pressDown,false);
assert.deepEqual([true,'true',1,undefined].map(v=>e.settings({pressDown:v}).pressDown),[true,false,false,false]);
assert.equal(e.hasTransfer(e.settings({pressDown:true})),false);
// A vertical press is the horizontal one turned a quarter: transposing the
// source and the result gives the same doubling and slur.
const W=48,H=36,n=W*H;
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:n},(_,i)=>((i%W)*7+(i/W|0)*11)%256),alpha:Uint8Array.from({length:n},(_,i)=>i%W<4||(((i%W)>>2)+((i/W|0)>>2))%2?0:255)};
const t={mode:'layer',width:H,height:W,luma:new Uint8Array(n),alpha:new Uint8Array(n)};
for(let y=0;y<H;y++)for(let x=0;x<W;x++){t.luma[x*H+y]=src.luma[y*W+x];t.alpha[x*H+y]=src.alpha[y*W+x];}
for(const opts of [{ghost:80,ghostShift:5},{slur:100},{ghost:40,ghostShift:8,slur:60,bleed:30,dropout:20}]){
  const right=e.renderMask(t,{screen:'solid',...opts}).data,down=e.renderMask(src,{screen:'solid',...opts,pressDown:true}).data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!opts.dropout)assert.equal(down[y*W+x],right[x*H+y],JSON.stringify(opts)+x+','+y);
  assert.notDeepEqual(down,e.renderMask(src,{screen:'solid',...opts}).data);
}
// Without doubling or slur the direction changes nothing.
assert.deepEqual(e.renderMask(src,{spacing:5,bleed:50,mottle:40,pressDown:true}).data,e.renderMask(src,{spacing:5,bleed:50,mottle:40}).data);
console.log('PASS vertical press runs doubling and slur down the page and leaves other textures alone');
// Crops match the full render near the top edge.
const opts={spacing:6,ghost:70,ghostShift:8,slur:80,pressDown:true},full=e.render(src,opts);
for(const view of [{left:0,top:0,width:20,height:12},{left:9,top:5,width:30,height:25}]){
  const crop=e.renderPreview(src,opts,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
const card={mode:'layer',width:40,height:40,luma:new Uint8Array(1600),alpha:new Uint8Array(1600)};
for(let y=10;y<20;y++)for(let x=10;x<20;x++)card.alpha[y*40+x]=255;
const ink=e.renderPixelInk(card,{screen:'solid',slur:100,pressDown:true});
assert.deepEqual([ink.left,ink.top,ink.width,ink.height],[10,10,10,16]);
console.log('PASS vertical press crops match full renders and pixel plates hold the downward trail');

(async()=>{
  assert.match(html,/id="slur"[^]*id="pressDown"[^]*id="transferClear"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.transferToggle.fire();
  u.slurN.value='60';u.slurN.fire('change');
  u.pressDown.fire();
  assert.match(u.pressDown.textContent,/^✓ /);assert.equal(u.pressDown.attributes['aria-pressed'],'true');
  for(let i=0;i<200&&f.stats.encodes<3;i++)await wait(5);
  await wait(20);
  const source={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.deepEqual([...f.stats.preview],[...e.render(source,{slur:60,pressDown:true}).data]);
  u.pressDown.fire('keydown',{key:'Enter'});assert.doesNotMatch(u.pressDown.textContent,/✓/);
  u.pressDown.fire();u.transferClear.fire();
  assert.doesNotMatch(u.pressDown.textContent,/✓/);assert.equal(u.slurN.value,'0');
  u.pressDown.fire();u.reset.fire();assert.doesNotMatch(u.pressDown.textContent,/✓/);
  console.log('PASS the Vertical Press toggle drives the proof, answers Enter and clears with the ink texture');
})().catch(e=>{console.error(e);process.exitCode=1;});
