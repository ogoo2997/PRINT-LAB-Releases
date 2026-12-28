'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const engine=require('../engine/halftone');
const read=(stock,ext)=>fs.readFileSync(path.join(__dirname,'../assets/paper',stock.id+'.'+ext));
const tiles=engine.stocks.map(stock=>engine.paperTile(stock,read(stock,'bin')));
assert.equal(tiles.length,15);
assert.deepEqual(engine.stocks.slice(11).map(s=>s.id),['flute','kraft','worn','canvas']);
assert.equal(new Set(engine.stocks.map(s=>s.hash)).size,tiles.length);
assert.equal(new Set(engine.stocks.map(s=>s.id)).size,tiles.length);
for(const [i,s] of engine.stocks.entries()){
  const data=read(s,'bin');
  assert.equal(data.length,s.width*s.height);
  const png=read(s,'png');
  assert.equal(png.readUInt32BE(0),0x89504e47);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[96,48]);
  assert.equal((s.width%32)+(s.height%32),0);
  const mean=data.reduce((sum,v)=>sum+v,0)/data.length;
  assert(Math.abs(mean-128)<.3);
  data[5]^=1;
  assert.throws(()=>engine.paperTile(s,data),/不完整/);
  assert.throws(()=>engine.paperTile(s,data.subarray(1)),/不完整/);
  for(const [scale,strength] of [[49,0],[201,5],[60,-1],[60,101],[NaN,5]]){
    assert.throws(()=>engine.paperTexture(tiles[i],scale,strength));
  }
}
console.log('PASS all distinct stock files and thumbnails load, luminance is centered, corrupt files and out-of-range settings fail');

for(const [{width:w,height:h,data:d}] of tiles){
  let x=0,y=0,dx=0,dy=0;
  for(let i=0;i<d.length;i++){
    if(i%w===0)x+=Math.abs(d[i]-d[i+w-1]);else dx+=Math.abs(d[i]-d[i-1]);
    if(i<w)y+=Math.abs(d[i]-d[i+d.length-w]);else dy+=Math.abs(d[i]-d[i-w]);
  }
  for(const ratio of [x*(w-1)/dx,y*(h-1)/dy])assert(ratio>.8&&ratio<1.2);
}
console.log('PASS wrap boundary luminance jumps along both axes are within 20% of the interior average for every stock');

for(const tile of tiles)for(const scale of [50,73,100,125,200]){
  const tex=engine.paperTexture(tile,scale,50);
  const width=53,height=49,left=Math.floor(tile[0].width*scale/100)-8,top=Math.floor(tile[0].height*scale/100)-10;
  const full=tex.render({width,height,left,top});
  for(const n of [1,2,8,16]){
    const offset=3,stride=width*3;
    const crop=tex.render({left:left+offset,top:top+n,width:30,height:17});
    for(let i=0;i<17;i++){
      const start=stride*(i+n)+offset*3;
      assert.deepEqual(crop.data.subarray(i*90,i*90+90),full.data.subarray(start,start+90));
    }
  }
  if(scale===100)assert.equal(full.data[3*(width*10+8)],tile[0].data[0]);
  const tiny=tex.render({width:6000,height:4000,outWidth:32,outHeight:21});
  assert(tiny.data.every(v=>Math.abs(v-128)<10));
}
console.log('PASS scaled and fractional crops across both seams match per-pixel, with filtered fit previews on large documents');

const src={width:118,height:103,mode:'layer',alpha:Uint8Array.from({length:118*103},(_,i)=>i%256),
  luma:Uint8Array.from({length:118*103},(_,i)=>(i*3)%256)};
for(const [index,s] of engine.stocks.entries())for(const screen of ['dot','solid','line','grain']){
  const p={screen,spacing:3.5,contrast:0,ink:'#254E89',paper:s.hex};
  const tex=engine.paperTexture(tiles[index],133,50),texture=tex.render(src);
  const proof=engine.renderPreview(src,p,{},tex),white=engine.render(src,{...p,paper:'#FFFFFF'});
  const base=Buffer.from(s.hex.slice(1),'hex');
  const view={left:7,top:33,width:58,height:30};
  const crop=engine.renderPreview(src,p,view,tex);
  for(let i=0;i<proof.data.length;i++){
    const b=base[i%3],lit=Math.min(255,Math.max(0,b+2*(texture.data[i]-128)));
    assert.equal(proof.data[i],Math.round(Math.round((b+lit)/2)*white.data[i]/255));
  }
  for(let y=0;y<view.height;y++){
    const start=((view.top+y)*src.width+view.left)*3,n=view.width*3;
    assert.deepEqual(crop.data.subarray(n*y,n*y+n),proof.data.subarray(start,start+n));
  }
  assert.deepEqual(engine.renderPixelInk(src,p),engine.renderPixelInk(src,{...p,paper:'#FFFFFF'}));
}
console.log('PASS one-ink Linear Light and Multiply proof matches native crops for transparent Solid, Classic, Line and Grain without tinting RGBA');
