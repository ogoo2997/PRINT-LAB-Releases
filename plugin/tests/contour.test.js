'use strict';
// v0.6.128: Contour. Line screen stripes run parallel to every edge between
// tone bands of the smoothed picture, like contour-line engraving.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
assert.deepEqual([e.settings({contour:120}).contour,e.settings({contour:-5}).contour,e.settings({contour:33.3}).contour,e.DEFAULTS.contour],[100,0,33,0]);
// A dark disc on white: the field is near zero on the disc's edge and grows
// away from it on both sides.
const W=200,H=160,n=W*H,luma=new Uint8Array(n),R=50,CX=100,CY=80;
for(let y=0;y<H;y++)for(let x=0;x<W;x++)luma[y*W+x]=Math.hypot(x+.5-CX,y+.5-CY)<R?40:230;
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const field=e.contourField(src,4);
assert.equal(e.contourField(src,4),field,'cached per picture and band count');
assert.notEqual(e.contourField(src,8),field);
// Smoothing follows the spacing (v0.6.131): radius 2 is the default, and a
// wider radius is a field of its own with fewer, smoother band edges.
assert.equal(e.contourField(src,4,2),field);
const wide=e.contourField(src,4,8);assert.notEqual(wide,field);
const edges=g=>g.d.filter(v=>v<1.5).length;
assert(edges(wide)<=edges(field)*1.2,edges(wide)+' '+edges(field));
const at=(x,y)=>{const fx=Math.min(field.w-1,Math.max(0,x/2-.5)),fy=Math.min(field.h-1,Math.max(0,y/2-.5));return field.d[Math.round(fy)*field.w+Math.round(fx)];};
for(const a of [0,1,2,3,4,5]){
  const edge=at(CX+R*Math.cos(a),CY+R*Math.sin(a)),inside=at(CX+(R-20)*Math.cos(a),CY+(R-20)*Math.sin(a));
  assert(edge<8,'edge '+edge);assert(inside>10&&inside<22,'inside '+inside);
}
console.log('PASS the contour field is zero on band edges, grows with distance and is cached per picture, band count and smoothing');
// Inside the disc, stripes are rings: points at one distance from the edge
// get the same coverage whatever their direction.
const q={screen:'line',spacing:8,angle:0,contrast:0,contour:30};
const ring=e.renderMask(src,q).data,straight=e.renderMask(src,{...q,contour:0}).data;
assert(!Buffer.from(ring).equals(Buffer.from(straight)));
let same=0,tried=0;
for(let r=8;r<40;r+=4){
  const vals=[0,1.6,3.1,4.7].map(a=>ring[Math.round(CY+(R-r)*Math.sin(a))*W+Math.round(CX+(R-r)*Math.cos(a))]);
  tried++;if(Math.max(...vals)-Math.min(...vals)<=128)same++;
}
assert(same>=tried-1,same+'/'+tried);
// The angle shifts contour stripes outwards: 180 degrees is one spacing,
// so it lands back on 0, and 90 moves every ring by half a spacing.
assert(Buffer.from(e.renderMask(src,{...q,angle:180}).data).equals(Buffer.from(ring)));
const half=e.renderMask(src,{...q,angle:90}).data;
assert(!Buffer.from(half).equals(Buffer.from(ring)));
let opposite=0,inked=0;for(let i=0;i<n;i++)if(luma[i]===230&&ring[i]>200){inked++;if(half[i]<128)opposite++;}
assert(opposite>inked*.6,opposite+'/'+inked);
// Contour replaces Engrave's turned stripes.
assert(Buffer.from(e.renderMask(src,{...q,engrave:100}).data).equals(Buffer.from(ring)));
// Other line screens are untouched.
for(const screen of ['hatch','circle','ray','dot'])assert(Buffer.from(e.renderMask(src,{screen,spacing:6,contour:60}).data).equals(Buffer.from(e.renderMask(src,{screen,spacing:6}).data)),screen);
console.log('PASS Contour stripes ring a disc, shift outwards with the angle, replace Engrave and leave other screens alone');
// Crops, reduced views and previews match the whole, with Dash, Thread,
// Line Edge and Bleed; a transparent margin adds the layer's own edge.
const alpha=new Uint8Array(n).fill(255);for(let y=0;y<H;y++)for(let x=0;x<20;x++)alpha[y*W+x]=0;
const cut={...src,alpha};
for(const t of [{contour:30},{contour:60,dash:60,thread:80},{contour:100,lineEdge:40,bleed:30},{contour:10,wave:30}]){
  const p={screen:'line',spacing:5,angle:30,...t};
  const full=e.render(cut,p),ch=full.data.length/n;
  for(const view of [{left:40,top:20,width:70,height:50},{left:150,top:0,width:50,height:160}]){
    const part=e.render(cut,p,view);
    for(let y=0;y<view.height;y++){const o=(view.top+y)*W+view.left;
      assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(o*ch,(o+view.width)*ch))),JSON.stringify(t)+' '+y);}
  }
  const small=e.renderPreview(cut,{...p,paper:'#F0EEEF'},{left:0,top:0,width:W,height:H,outWidth:67,outHeight:53});
  assert.equal(small.data.length,67*53*3);
}
const color={left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*n},(_,i)=>luma[i/3|0]^(i%3*60))};
const inks=e.cmykPreset('Classic').inks.map(p=>({...p,screen:'line',contour:40}));
const whole=e.processMasks({...cut,color},inks,100),v={left:33,top:21,width:90,height:70},crop=e.processMasks({...cut,color},inks,100,v);
whole.forEach((m,i)=>{for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++)assert.equal(crop[i].result.data[y*v.width+x],m.result.data[(v.top+y)*W+v.left+x]);});
console.log('PASS Contour crops match the whole with Dash, Thread, Line Edge, Bleed, Wave and CMYK plates');
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={ring:H1(ring),dash:H1(e.renderMask(cut,{screen:'line',spacing:5,contour:60,dash:60,thread:80}).data),
  preview:H1(e.renderPreview(cut,{screen:'line',spacing:5,contour:30,paper:'#F0EEEF'}).data),cmyk:H1(e.renderCmyk({...cut,color},inks,100).data)};
const file=path.join(__dirname,'fixtures/contour-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Contour matches its captured hashes');
(async()=>{
  const px=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:px}}),u=f.els;
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.contourN.value='40';u.contourN.fire('change');assert.equal(u.contour.value,40);
  await load(f);await u.apply.fire();
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the line screen panel has Contour');
})().catch(err=>{console.error(err);process.exitCode=1;});
