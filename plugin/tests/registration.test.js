'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {readFileSync}=require('node:fs');
const w=157,h=133;
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>(i*157+13)%254)};
src.alpha=src.luma.map((v,i)=>i%11?(i*123)%256:0);
const [a,b]=e.pairDefaults();
const base=[{...a,spacing:3.5,dropout:24,mottle:50,bleed:66},{...b,spacing:6.1,angle:21}];
const original=e.renderPairPlates(src,base,false);
function moved(dx,dy){return [{...base[0],offsetX:dx,offsetY:dy},{...base[1],offsetX:-dy,offsetY:dx}];}
function translate(data,dx,dy){
  const out=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x+dx,v=y+dy;
    if(u>=0&&u<w&&v>=0&&v<h)out[v*w+u]=data[y*w+x];
  }
  return out;
}
for(const [dx,dy] of [[0,0],[1,0],[0,-2],[-15,-19],[21,-52],[-64,64],[64,64]]){
  const pair=moved(dx,dy);
  const masks=e.renderPairPlates(src,pair,false),rgba=e.renderPairPlates(src,pair,true);
  for(const [i,p] of pair.entries()){
    const expected=translate(original[i].result.data,p.offsetX,p.offsetY);
    assert.deepEqual(masks[i].result.data,expected);
    const frame=rgba[i].result,back=new Uint8Array(w*h);
    for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++){
      back[(y+frame.top)*w+x+frame.left]=frame.data[4*(y*frame.width+x)+3];
    }
    assert.deepEqual(back,expected);
  }
}
console.log('PASS both finished screens, including bleed and dropout, translate exactly and clip at all four edges');

const pair=moved(5,-8);
const stock=e.stocks[5];
const texture=e.paperTexture(e.paperTile(stock,readFileSync(__dirname+'/../assets/paper/'+stock.id+'.bin')),100,50);
const sheet=e.renderPair(src,pair,{},stock.hex,texture);
for(const r of [{left:0,top:0,width:31,height:29},{left:64,top:58,width:16,height:19},{left:w-6,top:h-6,width:6,height:6}]){
  const crop=e.renderPair(src,pair,r,stock.hex,texture);
  for(let y=0;y<r.height;y++){
    const i=3*((r.top+y)*w+r.left);
    assert.deepEqual(crop.data.subarray(y*r.width*3,(y+1)*r.width*3),sheet.data.subarray(i,i+3*r.width));
  }
}
const empty=e.renderPair(src,moved(64,0),{left:0,top:0,width:16,height:16},'#C7A276');
assert(empty.data.every((v,i)=>v===[199,162,118][i%3]));
console.log('PASS paper stays anchored through shifted detail crops, with bare tint in entirely unprinted corners');

const sparse={mode:'layer',width:108,height:98,luma:new Uint8Array(108*98),alpha:new Uint8Array(108*98)};
sparse.alpha[5*108+5]=188;sparse.alpha[89*108+104]=248;
const small=e.renderPairPlates(sparse,[{...a,offsetX:9,offsetY:2},{...b,offsetX:-16,offsetY:-13}],true);
assert.deepEqual(small.map(({result:r})=>[r.left,r.top,r.width,r.height]),[[14,7,1,1],[88,76,1,1]]);
assert.equal(e.offset(-200),-64);assert.equal(e.offset(65),64);
assert.equal(e.offset(12.7),13);assert.equal(e.offset(NaN),0);
for(const pixel of [true,false]){
  assert.throws(()=>e.renderPairPlates(sparse,[a,{...b,offsetX:40,offsetY:-40}],pixel),/Ink B.*歸零/);
}
console.log('PASS clipped sparse RGBA re-trims empty margins, invalid offsets are bounded, and fully lost ink identifies B');

const large={mode:'layer',width:6000,height:4000,alpha:new Uint8Array(24000000),luma:new Uint8Array(24000000)};
large.alpha[23999999]=215;
const edge=e.renderPairPlates(large,[{...a,offsetX:-64},{...b,offsetY:-64}],true);
assert.deepEqual(edge.map(({result:r})=>[r.left,r.top,r.data.length]),[[5935,3999,4],[5999,3935,4]]);
assert.throws(()=>e.renderPairPlates(large,[{...a,offsetY:1},b],true),/Ink A.*超出畫布/);
console.log('PASS 24 MP offset plates allocate only one output pixel per ink and reject full overflow');
