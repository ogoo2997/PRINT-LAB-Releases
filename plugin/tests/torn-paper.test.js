'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');
const photoshop=require('./fixtures/photoshop');
const host=require('../host/photoshop'),e=require('../engine/halftone');
const orig=Module._load;
let f;
Module._load=function(name,...args){return name==='photoshop'?f.ps:orig.call(this,name,...args);};
const tile=e.paperTile(e.stocks[5],fs.readFileSync(path.join(__dirname,'../assets/paper/handmade.bin')));
const stock={hex:'#DCB982',texture:e.paperTexture(tile,155,73)};
const params={ink:'#254E89',screen:'solid'};
async function start(opts={}){
  f=photoshop({selection:true,...opts});
  return host.capture(undefined,'layer',true);
}
function clean(){
  assert.equal(f.stats.active,0);
  assert.equal(f.stats.allocated,f.stats.disposed);
  assert.deepEqual(f.state.selected,f.initial.selected);
  assert.deepEqual(f.state.layers.slice(0,f.initial.layers.length),f.initial.layers);
}
(async()=>{
  // The paper mask is the ink's tear: 255 inside, 0 at the very edge, and
  // the same shape the RGB proof turns white.
  const W=180,H=140,doc={width:W,height:H};
  assert.equal(e.paperTear(doc,{torn:0}),null);
  const mask=e.paperTear(doc,{torn:80,inkSeed:3});
  assert.equal(mask.length,W*H);
  assert.equal(mask[0],0);assert.equal(mask[(H>>1)*W+(W>>1)],255);
  let partial=0;for(const v of mask)if(v>0&&v<255)partial++;
  assert(partial>50);
  const black={width:W,height:H,data:new Uint8Array(W*H*3)};
  e.tearFrame(black,doc,{},{torn:80,inkSeed:3,paper:'#000000'});
  for(let k=0;k<W*H;k++){
    assert(Math.abs(black.data[3*k]+mask[k]-255)<=1,'pixel '+k);
    assert.equal(black.data[3*k],black.data[3*k+2]);
  }
  // A crop and a reduced overview sample the same tear.
  const crop={width:40,height:30,data:new Uint8Array(3600)};
  e.tearFrame(crop,doc,{left:0,top:0,width:40,height:30},{torn:80,inkSeed:3,paper:'#000000'});
  for(let y=0;y<30;y++)for(let x=0;x<40;x++)assert.equal(crop.data[3*(y*40+x)],black.data[3*(y*W+x)]);
  const small={width:90,height:70,data:new Uint8Array(90*70*3)};
  e.tearFrame(small,doc,{},{torn:80,inkSeed:3,paper:'#000000'});
  assert.equal(small.data[3*(35*90+45)],0);assert(small.data[0]>200);
  // On cream paper the sheet turns white past the tear and ink keeps its
  // own fade; on white paper the proof is unchanged.
  const cream={width:W,height:H,data:new Uint8Array(W*H*3)};
  for(let k=0;k<W*H;k++){cream.data[3*k]=232;cream.data[3*k+1]=213;cream.data[3*k+2]=174;}
  e.tearFrame(cream,doc,{},{torn:80,inkSeed:3,paper:'#E8D5AE'});
  assert.deepEqual([...cream.data.slice(0,3)],[255,255,255]);
  assert.deepEqual([...cream.data.slice(3*((H>>1)*W+(W>>1)),3*((H>>1)*W+(W>>1))+3)],[232,213,174]);
  const inked={width:W,height:H,data:Uint8Array.from({length:W*H*3},(_,i)=>i*7%256)},before=inked.data.slice();
  e.tearFrame(inked,doc,{},{torn:80,inkSeed:3,paper:'#FFFFFF'});assert.deepEqual(inked.data,before);
  // The ink is torn where the paper is: a full solid plate keeps no ink
  // where the paper mask is 0.
  const full={width:W,height:H,mode:'layer',luma:new Uint8Array(W*H),alpha:new Uint8Array(W*H).fill(255)};
  const ink=e.renderMask(full,{screen:'solid',torn:80,inkSeed:3}).data;
  for(let k=0;k<W*H;k++)if(!mask[k])assert.equal(ink[k],0);
  // Without a tear the proof is untouched.
  const same={width:4,height:4,data:new Uint8Array(48).fill(9)};
  e.tearFrame(same,{width:4,height:4},{},{torn:0});assert(same.data.every(v=>v===9));
  console.log('PASS the paper tear matches the ink tear, is 255 inside and 0 at the edge, and turns crops and overviews white in the same places');

  for(const opt of [{},{background:true,noDefaultMask:true},{nested:true,rename:true}]){
    let src=await start(opt);
    const tear=e.paperTear(src,{torn:70,inkSeed:2});
    src=await host.applyEditable(src,e.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,{...stock,tear});
    const layers=f.state.layers.slice(f.initial.layers.length+1,-1);
    assert.deepEqual(layers.map(l=>l.name),['Paper','Paper Texture','Ink']);
    assert(layers[0].hasUserMask);assert.deepEqual([...layers[0].mask],[...tear]);
    assert(layers[1].group);assert(!layers[1].hasUserMask);
    assert.deepEqual(f.stats.commits,[true]);clean();
  }
  // Two Color and Gradient Map tear their new Paper too.
  let src=await start();
  const tear=e.paperTear(src,{torn:55,inkSeed:4});
  await host.applyPair(src,e.renderPairPlates(src,e.pairDefaults(),false),'editable',undefined,{hex:'#F3E9CC',tear});
  let layers=f.state.layers.slice(f.initial.layers.length+1,-1);
  assert.equal(layers[0].name,'Paper');assert.deepEqual([...layers[0].mask],[...tear]);clean();
  src=await start();
  const stops=e.gradientMasks(src,{torn:55});
  await host.applyGradient(src,stops,undefined,{hex:'#F3E9CC',clear:false,tear});
  layers=f.state.layers.slice(f.initial.layers.length+1);
  assert(layers.some(l=>l.name==='Paper'&&l.hasUserMask&&Buffer.from(l.mask).equals(Buffer.from(tear))));clean();
  console.log('PASS editable single, Two Color and Gradient Map outputs put the tear on a masked Paper and keep the texture clipped to it');

  // The shared Independent Ink stack: Apply Paper tears its Paper, later
  // inks accept the masked Paper, and the tear can change or come off.
  src=await start();
  const t1=e.paperTear(src,{torn:60,inkSeed:1}),t2=e.paperTear(src,{torn:30,inkSeed:8});
  src=await host.applyPaper(src,'#DCB982',undefined,null,t1);
  const paperOf=()=>f.state.layers.find(l=>l.name==='Paper');
  assert(paperOf().hasUserMask);assert.deepEqual([...paperOf().mask],[...t1]);
  src=await host.applyMaskedInk(src,e.renderMask(src,{...params,screen:'dot'}),params);
  assert(f.state.layers.some(l=>/^Ink 01/.test(l.name)));assert.deepEqual([...paperOf().mask],[...t1]);
  src=await host.applyPaper(src,'#DCB982',undefined,null,t2);
  assert.deepEqual([...paperOf().mask],[...t2]);
  src=await host.applyPaper(src,'#F3E9CC',undefined,null,null);
  assert(paperOf().hasUserMask);assert.deepEqual([...paperOf().mask],[...t2]);assert.deepEqual(paperOf().color,[243,233,204]);
  assert.equal(f.state.layers.filter(l=>l.name==='Paper').length,1);clean();
  // A stack that has inks but no Paper yet gets a new torn Paper below them.
  src=await start();
  src=await host.applyMaskedInk(src,e.renderMask(src,{...params,screen:'dot'}),params);
  src=await host.applyPaper(src,'#DCB982',undefined,null,t1);
  const names=f.state.layers.map(l=>l.name);
  assert(names.indexOf('Paper')<names.findIndex(n=>/^Ink 01/.test(n)));
  assert.deepEqual([...paperOf().mask],[...t1]);clean();
  console.log('PASS Apply Paper tears the shared Paper, inks still join the stack, a new tear replaces it and no tear keeps it');

  // A clear sheet has no paper to tear; a bad mask rolls everything back.
  src=await start();
  await host.applyEditable(src,e.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,{clear:true,tear});
  assert(!f.state.layers.some(l=>l.name==='Paper'));clean();
  src=await start();
  await assert.rejects(host.applyEditable(src,e.renderMask(src,params),params,'PRINT LAB — Solid Ink',undefined,{...stock,tear:tear.slice(1)}),/撕邊紙張/);
  assert.deepEqual(f.state,f.initial);clean();
  console.log('PASS a clear sheet ignores the tear and a mismatched paper mask changes nothing');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>{Module._load=orig;});
