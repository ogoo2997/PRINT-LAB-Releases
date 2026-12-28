'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const width=111,height=83,n=width*height;
const src={width,height,mode:'layer',
  luma:Uint8Array.from({length:n},(_,i)=>i*31%256),
  alpha:Uint8Array.from({length:n},(_,i)=>i%5?i*17%256:0),
  color:{left:9,top:12,width:80,height:65,data:Uint8Array.from({length:80*65*3},(_,i)=>i*67%256)}};
const moves=[[6,-2],[-9,1],[4,7],[-5,-6]];
const {inks,black}=e.cmykPreset('Vintage');
const shifted=inks.map((ink,i)=>({...ink,offsetX:moves[i][0],offsetY:moves[i][1]}));
for(const scale of [1,9]){
  const reference=e.processMasks(src,inks,black,{},scale);
  const actual=e.processMasks(src,shifted,black,{},scale);
  for(const [i,[dx,dy]] of moves.entries()){
    const old=reference[i].result.data,now=actual[i].result.data;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const valid=x>=dx&&x-dx<width&&y>=dy&&y-dy<height;
      assert.equal(now[y*width+x],valid?old[(y-dy)*width+x-dx]:0);
    }
  }
  for(const [left,top] of [[0,0],[25,30],[91,68]]){
    const crop=e.processMasks(src,shifted,black,{left,top,width:20,height:15},scale);
    for(let k=0;k<4;k++)for(let y=0;y<15;y++){
      const start=(top+y)*width+left;
      assert.deepEqual(crop[k].result.data.slice(y*20,(y+1)*20),actual[k].result.data.slice(start,start+20));
    }
  }
}
console.log('PASS four independent offsets translate finished masks with exact clipping and edge crops for native and unresolved screens');

const stock=e.stocks[5];
const texture=e.paperTexture(e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper/handmade.bin'))),160,85);
const paper={hex:'#D4E5F6',texture},tint=[212,229,246];
const map={grain:60,midpoint:38,levels:5};
const renders=[
  (view,sheet)=>e.renderCmyk(src,shifted,black,view,sheet),
  (view,sheet)=>e.renderGradient(src,map,view,sheet)
];
for(const render of renders){
  const print=render({},paper);
  for(const view of [{width,height},{left:0,top:0,width:28,height:29},
    {left:81,top:62,width:30,height:21},{left:7,top:9,width:81,height:59,outWidth:17,outHeight:12}]){
    const white=render(view),color=render(view,{hex:paper.hex}),grain=render(view,paper);
    assert.deepEqual(render(view,{...paper,clear:true}),white);
    const fibers=texture.render(view).data;
    for(let i=0;i<white.data.length;i++){
      const base=tint[i%3],lit=Math.max(0,Math.min(255,base+2*(fibers[i]-128)));
      assert.equal(color.data[i],Math.round(base*white.data[i]/255));
      assert.equal(grain.data[i],Math.round(Math.round(base+(lit-base)*.85)*white.data[i]/255));
    }
    if(!view.outWidth)for(let y=0;y<view.height;y++){
      const first=((y+(view.top||0))*width+(view.left||0))*3;
      assert.deepEqual(grain.data.slice(y*view.width*3,(y+1)*view.width*3),print.data.slice(first,first+view.width*3));
    }
  }
}
console.log('PASS both color screens multiply the finished image by one stationary paper including native, cropped and reduced proofs');

function checkClear(source,plates,white){
  const result=e.renderClearColor(source,plates);
  assert.equal(result.components,4);
  const masks=plates.map(p=>p.result.data);
  let minX=source.width,minY=source.height,maxX=0,maxY=0;
  for(let y=0,i=0;y<source.height;y++)for(let x=0;x<source.width;x++,i++){
    const alpha=plates.length===3?source.alpha[i]:Math.round(255*(1-masks.reduce((blank,mask)=>blank*(1-mask[i]/255),1)));
    if(alpha){
      minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);
    }
    const dx=x-result.left,dy=y-result.top;
    if(dx<0||dy<0||dx>=result.width||dy>=result.height){assert.equal(alpha,0);continue;}
    const j=(dy*result.width+dx)*4;
    assert.equal(result.data[j+3],alpha);
    for(let c=0;c<3;c++){
      if(!alpha)assert.equal(result.data[j+c],0);
      const onWhite=Math.round(result.data[j+c]*alpha/255+255-alpha);
      assert(Math.abs(onWhite-white.data[i*3+c])<=1);
    }
  }
  assert.deepEqual([result.left,result.top,result.width,result.height],[minX,minY,maxX-minX+1,maxY-minY+1]);
}
const ramp={width:256,height:256,mode:'layer',alpha:Uint8Array.from({length:65536},(_,i)=>i>>8),
  luma:Uint8Array.from({length:65536},(_,i)=>i%256)};
for(const levels of [3,9,256]){
  const settings={...map,levels};
  checkClear(ramp,e.gradientMasks(ramp,settings),e.renderGradient(ramp,settings));
}
console.log('PASS paperless gradient keeps all 65,536 luma and alpha combinations with grain, holes and a tight crop');

const sparse={...src,alpha:src.alpha.map((a,i)=>i%width<31||i%width>72||i<width*25||i>=width*50?0:a)};
for(const target of [src,sparse]){
  checkClear(target,e.processMasks(target,shifted,black),e.renderCmyk(target,shifted,black));
}
const empty={...src,alpha:new Uint8Array(n)};
for(const plates of [e.gradientMasks(empty,map),e.processMasks(empty,shifted)]){
  assert.throws(()=>e.renderClearColor(empty,plates),/沒有可輸出/);
  assert.throws(()=>e.renderClearColor(empty,plates.slice(1)),/透明輸出/);
}
console.log('PASS transparent CMYK retains displaced pixels beyond the source, composes within one RGB level and rejects empty or incomplete plates');
