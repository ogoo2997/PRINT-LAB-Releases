'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const rect={left:37,top:19,width:101,height:83};
const w=172,h=131,alpha=new Uint8Array(w*h);
for(let y=0;y<rect.height;y++)alpha.fill(255,(y+rect.top)*w+rect.left,(y+rect.top)*w+rect.left+rect.width);
const doc={mode:'layer',width:w,height:h,alpha,luma:Uint8Array.from(alpha,(_,i)=>i%256)};
const art=e.layerPaper(doc);
assert.deepEqual(art.paperRect,rect);
assert(!doc.paperRect);
assert.equal(art.alpha,doc.alpha);
const full={...doc,alpha:new Uint8Array(w*h).fill(255)};
assert.equal(e.layerPaper(full),full);
assert.throws(()=>e.layerPaper({...doc,alpha:new Uint8Array(w*h)}),/沒有可輸出/);
const single={...doc,alpha:new Uint8Array(w*h)};
single.alpha[w*h-1]=1;
assert.deepEqual(e.layerPaper(single).paperRect,{left:w-1,top:h-1,width:1,height:1});
const scope=e.paperTear(art,{});
const saved=alpha.slice();
assert.deepEqual(scope,saved);
for(const spec of [
  {left:0,top:0,width:w,height:h,outWidth:w,outHeight:h},
  {left:0,top:0,width:w,height:h,outWidth:49,outHeight:35},
  {left:25,top:9,width:35,height:20,outWidth:140,outHeight:80},
  {left:66,top:20,width:12,height:17,outWidth:27,outHeight:51},
  {left:148,top:100,width:14,height:10,outWidth:14,outHeight:10}
]){
  const {outWidth:width,outHeight:height}=spec;
  const data=new Uint8Array(width*height*3);
  e.paperProof({data,width,height},rect,spec);
  for(let i=0;i<width*height;i++){
    const x=spec.left+Math.floor((i%width+.5)*spec.width/width);
    const y=spec.top+Math.floor((Math.floor(i/width)+.5)*spec.height/height);
    assert.equal(!data[i*3],!!scope[y*w+x]);
  }
}
console.log('PASS layer paper uses an exclusive alpha rectangle and aligns its proof at fit, 400%, off-sheet and partial windows');

const local={mode:'layer',width:rect.width,height:rect.height,luma:new Uint8Array(rect.width*rect.height),alpha:new Uint8Array(rect.width*rect.height).fill(255)};
for(const p of [{torn:70},{pins:60,punch:40,dogEar:80},{torn:65,dogEar:95,pins:40,sheetSeed:3,fold:85,sun:40,stain:10,marks:70,thumb:55,tape:44}]){
  const shape=e.paperTear(art,p),inside=e.paperTear(local,p);
  const solid={screen:'solid',...p};
  const mask=e.renderMask(art,solid).data,expected=e.renderMask(local,solid).data;
  const proof=e.tearFrame({data:new Uint8Array(w*h*3),width:w,height:h},art,{},{...p,paper:'#000000'});
  for(let i=0;i<scope.length;i++){
    if(!scope[i]){assert.equal(shape[i],0);continue;}
    const k=(Math.floor(i/w)-rect.top)*rect.width+(i%w-rect.left);
    assert.equal(shape[i],inside[k]);
    assert.equal(mask[i],expected[k]);
    assert(Math.abs(proof.data[i*3]+shape[i]-255)<=1);
  }
}
console.log('PASS a local sheet places tears, holes, folds, sun, stains and proof marks at the source edges and matches the masked paper');

for(const screen of ['dot','line','hatch','circle','ray','solid','grain','threshold','thermal','dither','stipple','print','xerox']){
  const params={screen,ink:'#254E89',paper:'#EFE7DD',angle:18,spacing:4.3};
  const canvas=e.render(doc,params),crop=e.paperPixels(e.render(art,params,rect),rect);
  for(let i=0;i<rect.width*rect.height;i++){
    const j=3*((Math.floor(i/rect.width)+rect.top)*w+(i%rect.width)+rect.left);
    for(let c=0;c<3;c++)assert.equal(crop.data[4*i+c],canvas.data[j+c],screen+' at '+i);
    assert.equal(crop.data[4*i+3],255);
  }
}
const plates=e.pairDefaults();plates[1].offsetX=11;
const shifted=e.renderPairPlates(art,plates,false)[1].result;
assert(shifted.data.some((v,i)=>v&&!scope[i]));
const old=shifted.data.slice();
e.trimPlate(shifted,rect);
assert(shifted.data.every((v,i)=>v===(scope[i]?old[i]:0)));
assert.deepEqual(doc.alpha,saved);
console.log('PASS layer paper preserves document screen phase in 13 single screens and clips shifted editable coverage without changing the original');
