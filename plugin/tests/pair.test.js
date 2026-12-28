'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const e=require('../engine/halftone');
const defaults=e.pairDefaults();
const src={mode:'layer',width:167,height:113};
src.luma=Uint8Array.from({length:src.width*src.height},(_,i)=>(i*17)%256);
src.alpha=src.luma.map((v,i)=>i<352||i%13===0||i>18422?0:(i*31)%256);
const pair=[{...defaults[0],spacing:3.6,dropout:22,bleed:45},{...defaults[1],spacing:6.1,mottle:48,inkSeed:8}];
const plates=e.renderPairPlates(src,pair,false),pixels=e.renderPairPlates(src,pair,true);
const proof=e.renderPair(src,pair);
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const cover=(plate,x,y)=>{
  const {width,height,left,top,data}=plate;
  return x<left||y<top||x>=left+width||y>=top+height?0:data[4*((y-top)*width+x-left)+3];
};
const colors=pair.map(p=>channels(p.ink));
function expected(i,ch,sheet=255){
  for(let k=0;k<2;k++){
    const a=plates[k].result.data[i]/255;
    sheet*=1-a+a*colors[k][ch]/255;
  }
  return Math.round(sheet);
}
for(let i=0;i<src.alpha.length;i++){
  for(let k=0;k<2;k++){
    assert.equal(cover(pixels[k].result,i%src.width,Math.floor(i/src.width)),plates[k].result.data[i]);
  }
  for(let c=0;c<3;c++)assert(Math.abs(proof.data[3*i+c]-expected(i,c))<=1);
}
assert.deepEqual(e.renderPairPlates(src,[pair[0],{...pair[1],angle:20,ink:'#eeeeee'}],false)[0],plates[0]);
assert.deepEqual(e.renderPairPlates(src,[{...pair[0],density:0},pair[1]],false)[1],plates[1]);
console.log('PASS separate crops, transparency, angles, ink wear and two masks match a direct Multiply composite');

const view={left:21,top:13,width:73,height:82};
const crop=e.renderPair(src,pair,view),small=e.renderPair(src,pair,{...view,outWidth:1,outHeight:1});
for(let y=0;y<view.height;y++){
  const first=3*((y+view.top)*src.width+view.left),w=view.width*3;
  assert.deepEqual(crop.data.subarray(w*y,w*(y+1)),proof.data.subarray(first,first+w));
}
for(let c=0;c<3;c++){
  const total=crop.data.reduce((s,v,i)=>i%3===c?s+v:s,0);
  assert(Math.abs(small.data[c]-total/(view.width*view.height))<=1);
}
const solid=e.renderPair(src,pair,view,'#FFE3C0');
assert(solid.data.every((v,i)=>Math.abs(v-crop.data[i]*[255,227,192][i%3]/255)<=1));
console.log('PASS paper tint and native crops match, and fit averages the composite including dot intersections');

for(const stock of e.stocks){
  const levels=e.paperTile(stock,fs.readFileSync(__dirname+'/../assets/paper/'+stock.id+'.bin'));
  const texture=e.paperTexture(levels,100,50);
  const tint=channels(stock.hex),grain=texture.render(view).data;
  const out=e.renderPair(src,pair,view,stock.hex,texture);
  for(let i=0;i<grain.length;i++){
    const b=tint[i%3],lit=Math.min(255,Math.max(0,b+2*(grain[i]-128)));
    const k=Math.floor(i/3),j=(view.top+Math.floor(k/view.width))*src.width+view.left+k%view.width;
    assert(Math.abs(out.data[i]-expected(j,i%3,(b+lit)/2))<=1);
  }
}
console.log('PASS all paper stocks stay underneath both plates and preserve their independent ink colors');

const blank={mode:'layer',width:6000,height:4000,alpha:new Uint8Array(24000000),luma:new Uint8Array(24000000)};
blank.alpha[23999999]=181;
const wet=defaults.map(p=>({...p,bleed:75}));
const edge=e.renderPairPlates(blank,wet,true);
for(const {result:r} of edge)assert.deepEqual([r.left,r.top,r.width,r.height],[5997,3997,3,3]);
assert.throws(()=>e.renderPairPlates(blank,[wet[0],{...wet[1],density:0}],true),/Ink B.*沒有可輸出/);
assert.throws(()=>e.renderPair(src,[pair[0]]),/兩個墨版/);
console.log('PASS 24 MP edge inks use bounded RGBA and an empty second plate is identified before writing');
