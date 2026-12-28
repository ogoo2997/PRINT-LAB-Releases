'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
// Paper bounds fuzz (v0.6.86): with Layer Bounds (v0.6.85) the sheet is the
// source layer's occupied rectangle, not the canvas. Random small layers on
// random canvases, with random Old Sheet effects, check three things:
//   PB1 a detail crop matches the same pixels of the whole render, in single
//       screens, the torn proof, Two Color, CMYK plates and Gradient Map;
//   PB2 the Paper mask is 0 outside the rectangle and, inside it, equals the
//       mask of a standalone sheet the size of the rectangle;
//   PB3 Solid Ink on the layer sheet equals Solid Ink on that standalone
//       sheet, so every placed effect (all but the document-anchored mottle
//       and dropout grain) moves with the layer.
// A fixed generator keeps the cases the same on every run.
let state=20261222;
const rnd=()=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state/4294967296;};
const pick=a=>a[Math.floor(rnd()*a.length)];
const placed=['fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain'];
const counts={crop:0,tear:0,solid:0};
const same=(crop,full,W,view,channels,label)=>{
  const {left,top,width,height}=view;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<channels;c++)
    if(crop[channels*(y*width+x)+c]!==full[channels*((y+top)*W+x+left)+c])assert.fail(`${label} differs at ${x},${y}`);
  counts.crop++;
};
function layer(){
  const W=30+Math.floor(rnd()*130),H=30+Math.floor(rnd()*130),L=W*H;
  const left=Math.floor(rnd()*W*.5),top=Math.floor(rnd()*H*.5);
  const width=8+Math.floor(rnd()*(W-left-8)),height=8+Math.floor(rnd()*(H-top-8));
  const alpha=new Uint8Array(L);
  for(let y=top;y<top+height;y++)for(let x=left;x<left+width;x++)alpha[y*W+x]=rnd()<.1?0:rnd()<.5?255:180;
  // Opaque corners fix the occupied rectangle; inner gaps are holes in the art.
  alpha[top*W+left]=255;alpha[(top+height-1)*W+left+width-1]=255;
  return {W,H,alpha,rect:{left,top,width,height}};
}
function sheet(keys){
  const o={};for(const k of keys)if(rnd()<.35)o[k]=Math.floor(rnd()*101);
  o.foldLayout=pick(['cross','vertical','horizontal','thirds','crumple']);o.foldShift=Math.floor(rnd()*51)-25;
  o.sheetSeed=Math.floor(rnd()*50);o.inkSeed=1+Math.floor(rnd()*9);
  return o;
}
for(let t=0;t<120;t++){
  const {W,H,alpha,rect}=layer(),L=W*H;
  const src=e.layerPaper({mode:'layer',width:W,height:H,luma:Uint8Array.from({length:L},(_,i)=>(i*37+((i/W)|0)*11)%256),alpha,
    color:{left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*L},(_,i)=>(i*53)%256)}});
  const r=src.paperRect||{left:0,top:0,width:W,height:H};
  assert.deepEqual({left:r.left,top:r.top,width:r.width,height:r.height},rect);
  const o=sheet([...placed,'mottle','dropout']);
  const left=Math.floor(rnd()*W*.6),top=Math.floor(rnd()*H*.6);
  const view={left,top,width:1+Math.floor(rnd()*(W-left-1)),height:1+Math.floor(rnd()*(H-top-1))};
  const label=JSON.stringify({W,H,rect,o,view});
  // PB1
  const q={...o,screen:pick(['dot','line','solid']),spacing:5,paper:'#E8D5AE'};
  same(e.render(src,q,view).data,e.render(src,q).data,W,view,3,'single '+label);
  same(e.tearFrame(e.render(src,q,view),src,view,q).data,e.tearFrame(e.render(src,q),src,{},q).data,W,view,3,'proof '+label);
  const pair=e.pairPreset(pick(['Classic','Misprint'])).map(p=>({...p,...o}));
  same(e.renderPair(src,pair,view,'#E8D5AE').data,e.renderPair(src,pair,{},'#E8D5AE').data,W,view,3,'pair '+label);
  const inks=e.cmykDefaults().map(p=>({...p,...o}));
  const full=e.processMasks(src,inks,100),crop=e.processMasks(src,inks,100,view);
  for(let p=0;p<4;p++)same(crop[p].result.data,full[p].result.data,W,view,1,'cmyk '+p+' '+label);
  const g={...e.gradientDefaults(),...o,grain:Math.floor(rnd()*60)};
  const gf=e.gradientMasks(src,g),gc=e.gradientMasks(src,g,view);
  for(let p=0;p<3;p++)same(gc[p].result.data,gf[p].result.data,W,view,1,'gradient '+p+' '+label);
  // PB2
  const mask=e.paperTear(src,o);
  if(mask){
    const local=e.paperTear({width:r.width,height:r.height},o);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const inside=x>=r.left&&x<r.left+r.width&&y>=r.top&&y<r.top+r.height;
      const want=inside?(local?local[(y-r.top)*r.width+x-r.left]:255):0;
      if(mask[y*W+x]!==want)assert.fail(`tear differs at ${x},${y} ${label}`);
    }
    counts.tear++;
  }
}
// PB3
for(let t=0;t<120;t++){
  const {W,H,alpha,rect:r}=layer();
  const src=e.layerPaper({mode:'layer',width:W,height:H,luma:new Uint8Array(W*H).fill(30),alpha});
  const own=new Uint8Array(r.width*r.height);
  for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++)own[y*r.width+x]=alpha[(y+r.top)*W+x+r.left];
  const alone={mode:'layer',width:r.width,height:r.height,luma:new Uint8Array(r.width*r.height).fill(30),alpha:own};
  const o={...sheet(placed),screen:'solid'};
  const a=e.renderMask(src,o).data,b=e.renderMask(alone,o).data;
  for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++)
    if(a[(y+r.top)*W+x+r.left]!==b[y*r.width+x])assert.fail(`solid differs at ${x},${y} ${JSON.stringify({W,H,r,o})}`);
  counts.solid++;
}
assert.equal(counts.crop,120*10);assert.equal(counts.solid,120);assert(counts.tear>40,'tear cases '+counts.tear);
console.log(`PASS ${counts.crop} Layer Bounds crops match the whole render, ${counts.tear} Paper masks match a standalone sheet and ${counts.solid} Solid Ink sheets move with the layer`);
