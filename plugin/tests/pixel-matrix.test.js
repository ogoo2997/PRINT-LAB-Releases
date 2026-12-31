'use strict';
// v0.6.188. Whole cells, limited palettes and two physical dot surfaces.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),make=require('../engine/effects'),stage=make();
const proof=require('./fixtures/recipe-proof'),{fixture,load,output}=require('./fixtures/panel');
const ids=['pixel-original','pixel-16','pixel-sunset','pixel-pin','pixel-flip'];
const kinds=['source','sixteen','sunset','pin','flip'];
const rgb=(s,x,y)=>Array.from(s.color.data.subarray(3*(y*s.width+x),3*(y*s.width+x+1)));
function picture(width,height,paint){
  const n=width*height,luma=new Uint8Array(n),alpha=new Uint8Array(n),data=new Uint8Array(n*3);
  for(let i=0;i<n;i++){
    const [r,g,b,a=255]=paint(i%width,Math.floor(i/width));
    data.set([r,g,b],i*3);alpha[i]=a;luma[i]=Math.round(.2126*r+.7152*g+.0722*b);
  }
  return {mode:'layer',width,height,luma,alpha,color:{left:0,top:0,width,height,data}};
}
const flat=v=>picture(40,40,()=>[v,v,v]);
{
  const src=picture(5,3,(x,y)=>x===4?[1,2,3]:y===2?[80,70,40]:x===0?[240,0,0,192]:x===1?[0,0,240,64]:[0,255,0,0]);
  const out=stage.apply(src,{pixel:'source',pixelCell:2});
  assert.deepEqual(rgb(out,0,0),[180,0,60]);
  assert.deepEqual(rgb(out,1,1),[180,0,60]);
  assert.deepEqual(rgb(out,0,2),[80,70,40]);
  assert.deepEqual(rgb(out,4,2),[1,2,3]);
  assert.deepEqual(out.alpha,src.alpha);assert.deepEqual(rgb(src,1,1),[0,0,240]);
  assert.equal(stage.apply(src,{pixel:'none',pixelCell:3,pixelDither:44}),src);
  console.log('PASS blocks average straight RGB by alpha, preserve partial edges and handle short last rows and columns');
}
{
  const ramp=picture(256,16,x=>[x,x,x]),swatches=picture(256,16,(x,y)=>[(x%16)*17,Math.floor(x/16)*17,y*17]);
  function colors(src,kind){
    const out=stage.apply(src,{pixel:kind,pixelCell:1,pixelDither:0});
    return new Set(Array.from({length:src.width*src.height},(_,i)=>rgb(out,i%src.width,Math.floor(i/src.width)).join()));
  }
  assert.equal(colors(ramp,'sunset').size,4);
  assert.equal(colors(swatches,'sixteen').size,16);
  for(const pixel of ['sixteen','sunset','flip','pin']){
    const p={pixel,pixelCell:4},src=flat(pixel==='sixteen'?100:128);
    assert.notDeepEqual(stage.apply(src,{...p,pixelDither:0}).luma,stage.apply(src,{...p,pixelDither:100}).luma,pixel);
  }
  console.log('PASS the palettes resolve to 16 and four colours, and the dither control changes all four patterned surfaces');
}
{
  const p={pixel:'pin',pixelCell:5,pixelDiameter:90,pixelDither:100};
  assert(stage.apply(flat(255),p).luma.every(v=>v===255),'no ink on white');
  const black=flat(0),print=stage.apply(black,p),smaller=stage.apply(black,{...p,pixelDiameter:55});
  assert(print.luma[0]>print.luma[82]);assert(smaller.luma[81]>print.luma[81]);
  assert.notDeepEqual(stage.apply(black,{...p,seed:10}).luma,print.luma);
  const board={...p,pixel:'flip'},off=stage.apply(black,board),on=stage.apply(flat(255),board);
  assert.deepEqual(rgb(off,0,0),rgb(on,0,0));assert(off.luma[82]>off.luma[0]);
  const [r,g,b]=rgb(on,2,2);assert(r>200&&g>150&&b<70);
  console.log('PASS white paper stays blank, pin size and ribbon seed affect ink, and the sign keeps both faces of a disc');
}
{
  const src=picture(151,103,(x,y)=>[x*31%256,y*17%256,(x+y)*3%256,x%12<2?0:x%4?255:88]);
  const near={left:29,top:18,width:23,height:27};
  for(const pixel of kinds){
    const p={pixel,pixelCell:7,size:137,seed:29},part=make().apply(src,p,{near}),full=make().apply(src,p);
    assert.deepEqual(part.alpha,src.alpha);assert.deepEqual(full.alpha,src.alpha);
    for(let y=18;y<45;y++)for(let x=29;x<52;x++)assert.deepEqual(rgb(part,x,y),rgb(full,x,y),pixel);
    assert(!stage.reducible({...p,size:600},2));
    assert.deepEqual(stage.apply(src,p,{tinted:false}).luma,full.luma);
    assert.deepEqual(stage.apply(src,p,{scale:4}).color.data,full.color.data);
  }
  console.log('PASS a zoom window midway through a cell, monochrome and the full print all use the same document grid');
}
assert.deepEqual(roll.findStyles('pixel'),ids);
assert.deepEqual(roll.findStyles('pixel','點陣'),ids.slice(3));
assert.deepEqual(roll.findStyles('pixel','pixel art'),ids.slice(1,3));
for(const id of ids){
  for(const x of [0,.5,.999]){
    const item=roll.styleVariant(id,()=>x),fx=roll.fxOf(item.mode,item.state);
    assert.equal(fx.pixel,kinds[ids.indexOf(id)]);
    for(const [key,value] of Object.entries(fx))assert.equal(stage.settings(fx)[key],value,key);
    const state=roll.readStyle(roll.writeStyle(item),stage).state;
    assert.deepEqual(roll.fxOf(item.mode,state),fx);
  }
}
console.log('PASS keyword filters, variation bounds and style files retain all five pixel recipes');
(async()=>{
  const src=picture(20,16,(x,y)=>[x*12,y*15,(x+y)*7]);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:src.color.data}}),u=f.els;
  await load(f);u.styleFit.fire();
  const recipe=id=>u['recipe'+roll.recipeList().findIndex(q=>q.recipe===id)].fire();
  u.styleGroup.selectedIndex=roll.styleGroups.findIndex(([id])=>id==='pixel');u.styleGroup.fire('change');
  const active=()=>roll.recipeList().find((q,i)=>u['recipe'+i].attributes['aria-pressed']==='true').recipe;
  for(let round=0;round<2;round++){
    const picks=ids.map(()=>{u.styleRandom.fire();return active();});
    assert.deepEqual(picks.sort(),ids.slice().sort());
  }
  for(const [i,id] of ids.entries()){
    recipe(id);
    assert.equal(u.fx_pixel.selectedIndex,i+1);
    assert.equal(u.fxRow_pixelCell.style.display,'flex');
    assert.equal(u.fxRow_pixelDither.style.display,i?'flex':'none');
    assert.equal(u.fxRow_pixelDiameter.style.display,i>2?'flex':'none');
  }
  const tune=n=>{u.fx_pixelCellN.value=String(n);u.fx_pixelCellN.fire('change');};
  tune(9);u.lookUndo.fire();assert.equal(u.fx_pixelCellN.value,'5');
  u.lookRedo.fire();assert.equal(u.fx_pixelCellN.value,'9');
  u.styleLockEffect.fire();recipe('pixel-original');assert.equal(u.fx_pixel.selectedIndex,5);
  assert.equal(u.fx_pixelCellN.value,'9');u.styleLockEffect.fire();
  console.log('PASS two panel rounds, conditional controls, effect lock and undo all work after one Read');
  for(const id of ['pixel-16','pixel-pin']){
    recipe(id);
    const it=roll.recipeItem(id);
    if(it.mode==='cmyk'){u.processOutput.selectedIndex=1;u.processOutput.fire('change');}
    else output(u,0);
    tune(3);await u.apply.fire();assert.match(u.status.textContent,/Applied/);
    const fx={...roll.fxOf(it.mode,it.state),pixelCell:3};
    it.state=roll.withFx(it.mode,it.state,fx);
    assert(Buffer.from(f.stats.lastRGB).equals(Buffer.from(proof(e,it,src).data)),id);
  }
  assert.equal(f.stats.reads,1);assert.deepEqual(f.stats.commits,[true,true]);
  assert.deepEqual(f.initial.selected,f.state.selected);
  console.log('PASS immediate Quick Apply writes the final cell size on colour and ribbon prints and keeps the source selected');

  // A transparent hole, a partially opaque column and a transparent
  // perimeter. Check real bytes written through the panel's host adapter.
  const card=picture(20,16,(x,y)=>[20+4*x,30+3*y,64,x<2||x>=18||y<2||y>=14||x===8?0:x===5?128:255]);
  const data=new Uint8Array(4*20*16);
  for(let i=0;i<card.alpha.length;i++){
    data.set(card.color.data.subarray(3*i,3*i+3),4*i);data[4*i+3]=card.alpha[i];
  }
  const g=fixture({selection:true,pixels:{w:20,h:16,n:4,data}}),v=g.els;
  await load(g);v.styleFit.fire();
  const choose=id=>v['recipe'+roll.recipeList().findIndex(q=>q.recipe===id)].fire();
  choose('pixel-pin');
  const pin=roll.recipeItem('pixel-pin').state;
  const mono=stage.apply(card,pin.fx,{tinted:false});
  const ink=e.renderPixelInk(mono,pin),mask=e.renderMask(mono,pin).data;
  for(let i=0;i<mask.length;i++)assert(mask[i]<=card.alpha[i]);
  output(v,2);await v.apply.fire();assert.match(v.status.textContent,/Applied/);
  const plate=g.state.layers.at(-2);
  assert.deepEqual(Array.from(plate.rgba),Array.from(ink.data));
  assert.equal(plate.bounds.left._value,ink.left);assert.equal(plate.bounds.top._value,ink.top);
  output(v,3);await v.apply.fire();assert.match(v.status.textContent,/Applied/);
  assert.deepEqual(Array.from(g.state.layers.at(-2).mask),Array.from(mask));
  choose('pixel-flip');v.processOutput.selectedIndex=0;v.processOutput.fire('change');
  await v.apply.fire();assert.match(v.status.textContent,/Applied/);
  const board=roll.recipeItem('pixel-flip').state,art=stage.apply(card,board.fold.fx);
  const masks=e.processMasks(art,board.inks,board.black),layers=g.state.layers.slice(-6);
  for(const [i,plate] of masks.entries()){
    assert.deepEqual(Array.from(layers[i+1].mask),Array.from(plate.result.data));
  }
  assert.deepEqual(g.stats.commits,[true,true,true]);assert.equal(g.stats.reads,1);
  assert.deepEqual(g.state.selected,g.initial.selected);assert.deepEqual(g.state.selection,g.initial.selection);
  console.log('PASS transparent ink bounds, the editable ribbon mask and all four sign plates agree through the mock host');
})().catch(err=>{console.error(err);process.exitCode=1;});
