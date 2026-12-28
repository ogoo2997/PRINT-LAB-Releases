'use strict';
// Development only. Draw the style library thumbnails (v0.6.133) from the
// project's own sailboat test picture with the shipped engine and recipes.
//   node tools/make-style-thumbs.js
// Reads docs/style-thumb-source.rgb (320 x 240, 8-bit RGB) and writes one
// 160 x 120 PNG per recipe to assets/styles. Run it again after a recipe or
// a screen changes; tests/style-thumbs.test.js checks the set is complete.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.join(__dirname,'..'),e=require('../engine/halftone.js'),roll=require('../engine/random.js')(e);
const proof=require('../tests/fixtures/recipe-proof.js');
const W=320,H=240,w=160,h=120,data=new Uint8Array(fs.readFileSync(path.join(root,'docs/style-thumb-source.rgb')));
if(data.length!==W*H*3)throw Error('style-thumb-source.rgb must be 320 x 240 RGB');
const luma=Uint8Array.from({length:W*H},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]));
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(W*H).fill(255),color:{left:0,top:0,width:W,height:H,data}};
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=buf=>{let c=~0;for(const v of buf)c=crcTable[(c^v)&255]^(c>>>8);return ~c>>>0;};
function chunk(type,body){
  const head=Buffer.alloc(8),tail=Buffer.alloc(4),name=Buffer.from(type);
  head.writeUInt32BE(body.length);name.copy(head,4);tail.writeUInt32BE(crc(Buffer.concat([name,body])));
  return Buffer.concat([head,body,tail]);
}
// Indexed colour: the 256 most useful colours after a 5-bit cut keep each
// file small, and no one sees the difference at 60 px.
function png(rgb){
  const count=new Map(),key=i=>(rgb[i]>>3)<<10|(rgb[i+1]>>3)<<5|rgb[i+2]>>3;
  for(let i=0;i<rgb.length;i+=3){const k=key(i),c=count.get(k)||[0,0,0,0];c[0]++;for(let q=0;q<3;q++)c[q+1]+=rgb[i+q];count.set(k,c);}
  const palette=[...count.values()].sort((a,b)=>b[0]-a[0]).slice(0,256).map(c=>[1,2,3].map(q=>Math.round(c[q]/c[0])));
  const near=new Map(),rows=Buffer.alloc((w+1)*h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=3){
    const k=key(i);
    if(!near.has(k)){let best=0,least=Infinity;palette.forEach((c,n)=>{const d=(c[0]-rgb[i])**2+(c[1]-rgb[i+1])**2+(c[2]-rgb[i+2])**2;if(d<least){least=d;best=n;}});near.set(k,best);}
    rows[y*(w+1)+1+x]=near.get(k);
  }
  const head=Buffer.alloc(13);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=3;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('PLTE',Buffer.from(palette.flat())),chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const out=path.join(root,'assets/styles');
fs.mkdirSync(out,{recursive:true});
const stats=roll.pictureStats(src);let total=0;
for(const {recipe} of roll.recipeList()){
  const item=roll.fitItem(roll.recipeItem(recipe),stats),frame=proof(e,item,src,{outWidth:w,outHeight:h}),file=png(Buffer.from(frame.data));
  fs.writeFileSync(path.join(out,recipe+'.png'),file);total+=file.length;
}
console.log(roll.recipeList().length+' thumbnails, '+Math.round(total/1024)+' KB');
