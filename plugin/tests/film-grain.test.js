'use strict';
// v0.6.120: Film Grain. Grain added to the picture before any screen,
// strongest in the midtones, shared by every CMYK plate.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
assert.deepEqual([e.settings({film:130}).film,e.settings({film:-3}).film,e.settings({film:33.5}).film,e.DEFAULTS.film],[100,0,34,0]);
assert.equal(e.hasTransfer(e.settings({film:60})),false);
console.log('PASS Film Grain clamps to 0-100, defaults to 0 and is a tone control, not an ink texture');

// Three flat bands: black, mid grey, white. Measure the grain through a
// Threshold screen at 128, which turns every grain pixel into ink or paper.
const W=150,H=60,n=W*H,luma=new Uint8Array(n);
for(let i=0;i<n;i++)luma[i]=i%W<50?0:i%W<100?128:255;
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'grain',grainSize:1,contrast:0};
const mean=(d,x0,x1)=>{let s=0,c=0;for(let y=0;y<H;y++)for(let x=x0;x<x1;x++){s+=d[y*W+x];c++;}return s/c;};
const plain=e.renderMask(src,q).data,grainy=e.renderMask(src,{...q,film:100}).data;
// Black stays solid and white stays paper; the midtone keeps its average.
assert.equal(mean(grainy,2,48),255);assert.equal(mean(grainy,102,148),0);
assert(Math.abs(mean(grainy,52,98)-mean(plain,52,98))<12,mean(grainy,52,98)+' '+mean(plain,52,98));
let changed=0;for(let y=0;y<H;y++)for(let x=52;x<98;x++)changed+=grainy[y*W+x]!==plain[y*W+x];
assert(changed>46*H*.2,changed);
assert(Buffer.from(e.renderMask(src,{...q,film:0}).data).equals(Buffer.from(plain)));
console.log('PASS Film Grain moves the midtones, keeps solid black and white, holds the average and leaves 0 untouched');

const dots={screen:'dot',spacing:6,film:70};
const full=e.render(src,dots),ch=full.data.length/n;
for(const view of [{left:40,top:10,width:50,height:30},{left:0,top:30,width:150,height:30}]){
  const part=e.render(src,dots,view);
  for(let y=0;y<view.height;y++){const at=(view.top+y)*W+view.left;
    assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(at*ch,(at+view.width)*ch))),JSON.stringify(view)+' '+y);}
}
console.log('PASS Film Grain crops match the whole plate');

const color=Uint8Array.from({length:3*n},(_,i)=>[200,120,60][i%3]);
const csrc={...src,luma:new Uint8Array(n).fill(130),color:{left:0,top:0,width:W,height:H,data:color}};
const {inks,black}=e.cmykPreset('Vivid');
const a=e.processMasks(csrc,inks,black),b=e.processMasks(csrc,inks.map(p=>({...p,film:60})),black);
assert(b.every(({result},i)=>!Buffer.from(result.data).equals(Buffer.from(a[i].result.data))),'every plate takes the grain');
const v={left:30,top:20,width:60,height:25},crop=e.processMasks(csrc,inks.map(p=>({...p,film:60})),black,v);
for(let i=0;i<4;i++)for(let y=0;y<v.height;y++)assert(Buffer.from(crop[i].result.data.subarray(y*v.width,(y+1)*v.width)).equals(Buffer.from(b[i].result.data.subarray((v.top+y)*W+v.left,(v.top+y)*W+v.left+v.width))));
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={grain:H1(grainy),dots:H1(full.data),cmyk:H1(Buffer.concat(b.map(({result})=>Buffer.from(result.data)))),
  pair:H1(e.renderPair(csrc,e.pairDefaults().map(p=>({...p,film:50})),{},'#FFFFFF').data)};
const file=path.join(__dirname,'fixtures/film-grain-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Film Grain reaches every CMYK plate from one value, matches crops and its captured hashes');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  assert.notEqual(u.filmRow.style.display,'none');
  u.filmN.value='40';u.filmN.fire('change');assert.equal(u.film.value,40);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.notEqual(u.filmRow.style.display,'none');
  u.filmN.value='55';u.filmN.fire('change');
  u.process2.fire();assert.equal(u.filmN.value,'55');
  u.process0.fire();u.presetGraphic.fire();assert.equal(u.filmN.value,'55');
  for(let i=0;i<20;i++)await wait(5);
  await load(f);await u.apply.fire();
  const lum=new Uint8Array(320);for(let i=0;i<320;i++)lum[i]=Math.round(.2126*small[3*i]+.7152*small[3*i+1]+.0722*small[3*i+2]);
  const srcSmall={mode:'layer',width:20,height:16,luma:lum,alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const preset=e.cmykPreset('Graphic');
  const masks=e.processMasks(srcSmall,preset.inks.map(p=>({...p,film:55})),preset.black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');assert.equal(u.filmRow.style.display,'none');
  console.log('PASS the Tone panel has Film Grain, CMYK shares it across plates and styles, Editable CMYK writes it, Gradient Map hides it');
})().catch(err=>{console.error(err);process.exitCode=1;});
