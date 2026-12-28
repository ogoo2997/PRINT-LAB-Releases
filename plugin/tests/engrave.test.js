'use strict';
// v0.6.123: Engrave. Line screen stripes turn with the picture's contours,
// quantised to eight straight screens 22.5 deg apart from the base angle.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
assert.deepEqual([e.settings({engrave:150}).engrave,e.settings({engrave:-1}).engrave,e.settings({engrave:12.4}).engrave,e.DEFAULTS.engrave],[100,0,12,0]);
const W=320,H=240,n=W*H,luma=new Uint8Array(n);
for(let y=0;y<H;y++)for(let x=0;x<W;x++)luma[y*W+x]=Math.max(0,Math.min(255,Math.round(40+Math.hypot(x-160,y-120)*1.4)));
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'line',spacing:5,angle:45,contrast:0};
const plain=e.renderMask(src,q).data;
assert(Buffer.from(e.renderMask(src,{...q,engrave:0}).data).equals(Buffer.from(plain)));
// A flat picture has no contours: every amount keeps the base screen.
const flat={...src,luma:new Uint8Array(n).fill(120)};
assert(Buffer.from(e.renderMask(flat,{...q,engrave:100}).data).equals(Buffer.from(e.renderMask(flat,q).data)));
console.log('PASS Engrave clamps to 0-100, and 0 or a flat picture keeps the straight line screen');

// Round a radial ramp the stripes become rings: vertical to the right of
// the centre, level below it, the base 45 deg screen nowhere near there.
const ring=e.renderMask(src,{...q,engrave:100}).data;
const match=(a,b,x0,y0,x1,y1)=>{let eq=0,c=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){c++;eq+=a[y*W+x]===b[y*W+x];}return eq/c;};
const at=angle=>e.renderMask(src,{...q,angle}).data;
const best=box=>{let top=null;for(let k=0;k<8;k++){const angle=(45+k*22.5)%180,m=match(ring,at(angle),...box);if(!top||m>top.m)top={angle,m};}return top;};
const right=best([250,110,275,130]),below=best([150,200,170,225]);
assert.equal(right.angle,90);assert(right.m>.85,String(right.m));
assert.equal(below.angle,0);assert(below.m>.8,String(below.m));
assert(match(ring,plain,250,110,275,130)<.5);
// The ink of every quantised screen is the same, so the tone holds.
const mean=d=>d.reduce((s,v)=>s+v,0)/d.length;
assert(Math.abs(mean(ring)-mean(plain))<2,mean(ring)+' '+mean(plain));
console.log('PASS Engrave turns the stripes into rings round a radial ramp and keeps the tone');

for(const t of [{engrave:100},{engrave:60,dash:40,relief:30},{engrave:80,wave:30,bleed:20}]){
  const full=e.render(src,{...q,...t}),ch=full.data.length/n;
  for(const view of [{left:100,top:60,width:90,height:70},{left:0,top:180,width:320,height:60}]){
    const part=e.render(src,{...q,...t},view);
    for(let y=0;y<view.height;y++){const o=(view.top+y)*W+view.left;
      assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(o*ch,(o+view.width)*ch))),JSON.stringify(t)+' '+y);}
  }
}
const small=e.renderPreview(src,{...q,engrave:100},{left:0,top:0,width:W,height:H,outWidth:160,outHeight:120});
assert.equal(small.width,160);
// v0.6.134: a picture four times as large, with its spacing and Texture
// Size, turns its lines like the small one.
{
  const make=k=>{const w=240*k,luma=new Uint8Array(w*w);for(let y=0,i=0;y<w;y++)for(let x=0;x<w;x++,i++)luma[i]=40+Math.min(180,Math.hypot((x+.5)/k-120,(y+.5)/k-120)*.9);return{mode:'layer',width:w,height:w,luma,alpha:new Uint8Array(w*w).fill(255)};};
  const view={outWidth:240,outHeight:240},o={screen:'line',angle:45,engrave:100};
  const a=e.renderPreview(make(1),{...o,spacing:6},view).data,b=e.renderPreview(make(4),{...o,spacing:24,wearSize:400},view).data;
  let d=0;for(let i=0;i<a.length;i+=3)d+=Math.abs(a[i]-b[i]);d/=a.length/3;
  assert(d<35,String(d));
  console.log('PASS Engrave turns with the shapes of a large picture as it does with a small one');
}
console.log('PASS Engrave crops match the whole plate, with Dash, Relief, Wave and Bleed, and reduced previews render');

const color=Uint8Array.from({length:3*n},(_,i)=>Math.min(255,luma[i/3|0]+(i%3)*30));
const csrc={...src,color:{left:0,top:0,width:W,height:H,data:color}};
const inks=e.cmykPreset('Classic').inks.map(p=>({...p,screen:'line',spacing:6,engrave:80}));
const masks=e.processMasks(csrc,inks,100);
// Every plate turns with the picture's contours, and crops match.
const v={left:90,top:50,width:120,height:90},crop=e.processMasks(csrc,inks,100,v);
for(let i=0;i<4;i++)for(let y=0;y<v.height;y++)assert(Buffer.from(crop[i].result.data.subarray(y*v.width,(y+1)*v.width)).equals(Buffer.from(masks[i].result.data.subarray((v.top+y)*W+v.left,(v.top+y)*W+v.left+v.width))),'plate '+i+' row '+y);
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={ring:H1(ring),preview:H1(e.renderPreview(src,{...q,engrave:70,paper:'#F4F0E8'}).data),cmyk:H1(Buffer.concat(masks.map(({result})=>Buffer.from(result.data))))};
const file=path.join(__dirname,'fixtures/engrave-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Engrave works on CMYK line plates and matches its captured hashes');

(async()=>{
  const px=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:px}}),u=f.els;
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  assert.equal(u.dashControls.style.display,'flex');
  u.engraveN.value='65';u.engraveN.fire('change');assert.equal(u.engrave.value,65);
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.dashControls.style.display,'none');
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');assert.equal(u.engraveN.value,'65');
  await load(f);await u.apply.fire();
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the line screen panel has Engrave, kept while the screen changes and applied');
})().catch(err=>{console.error(err);process.exitCode=1;});
