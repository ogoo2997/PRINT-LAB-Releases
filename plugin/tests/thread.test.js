'use strict';
// v0.6.125: Thread. Line screen stripes, and with Dash each stitch, thin
// towards their edges and ends like a strand of thread.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
assert.deepEqual([e.settings({thread:120}).thread,e.settings({thread:-5}).thread,e.settings({thread:33.3}).thread,e.DEFAULTS.thread],[100,0,33,0]);
const W=200,H=120,n=W*H,luma=new Uint8Array(n);
for(let y=0;y<H;y++)for(let x=0;x<W;x++)luma[y*W+x]=Math.round(x/W*255);
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'line',spacing:8,angle:0,contrast:0};
const plain=e.renderMask(src,q).data,round=e.renderMask(src,{...q,thread:100}).data;
// Never more ink than the plain stripe, solid black and white unchanged.
for(let k=0;k<n;k++)assert(round[k]<=plain[k]);
for(let y=0;y<H;y++){assert.equal(round[y*W],plain[y*W]);assert.equal(round[y*W+W-1],plain[y*W+W-1]);}
// Across a stripe the middle keeps its ink and the edges thin.
const col=60,stripe=[];for(let y=0;y<16;y++)stripe.push([plain[y*W+col],round[y*W+col]]);
assert(stripe.some(([a,b])=>a===255&&b===255),'a stripe keeps a full middle');
assert(stripe.some(([a,b])=>a===255&&b<255),'its edges thin');
assert(Buffer.from(e.renderMask(src,{...q,thread:0}).data).equals(Buffer.from(plain)));
// With Dash, the ink also thins towards each stitch's ends.
const dash=e.renderMask(src,{...q,dash:60}).data,stitch=e.renderMask(src,{...q,dash:60,thread:100}).data;
const sum=d=>d.reduce((t,v)=>t+v,0);
assert(sum(stitch)<sum(dash)*.95&&sum(stitch)>sum(dash)*.4,sum(stitch)+' '+sum(dash));
// Satin stitches (v0.6.134) run up to six pitches: fewer gaps along a stripe
// than plain dashes, and neighbours break in different places.
const gaps=(d,y)=>{let c=0;for(let x=1;x<W;x++)c+=d[y*W+x-1]>0&&d[y*W+x]===0;return c;},rows=[4,12,20,28,36,44].map(y=>y-4);
const mid={...src,luma:new Uint8Array(n).fill(110)},cut=o=>e.renderMask(mid,{...q,...o}).data;
const long=cut({dash:60,thread:100}),short=cut({dash:60});
for(const y of rows){assert(gaps(short,y)>=2.5*gaps(long,y),gaps(short,y)+' '+gaps(long,y));assert(gaps(long,y)>0);}
const starts=new Set(rows.map(y=>{let x=0;while(long[y*W+x])x++;return x;}));assert(starts.size>=4,[...starts].join());
console.log('PASS Thread thins each stripe towards its edges and each stitch towards its ends, keeps solids and leaves 0 untouched');
// Crosshatch, Concentric and Sunburst are untouched by the value.
for(const screen of ['hatch','circle','ray'])assert(Buffer.from(e.renderMask(src,{screen,spacing:6,thread:100}).data).equals(Buffer.from(e.renderMask(src,{screen,spacing:6}).data)),screen);
for(const t of [{thread:80},{thread:80,dash:60,engrave:100},{thread:60,dash:40,bleed:20}]){
  const full=e.render(src,{...q,...t}),ch=full.data.length/n;
  for(const view of [{left:40,top:20,width:70,height:50},{left:150,top:0,width:50,height:120}]){
    const part=e.render(src,{...q,...t},view);
    for(let y=0;y<view.height;y++){const o=(view.top+y)*W+view.left;
      assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(o*ch,(o+view.width)*ch))),JSON.stringify(t)+' '+y);}
  }
}
console.log('PASS Thread leaves Crosshatch, Concentric and Sunburst alone, and crops match with Dash, Engrave and Bleed');
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={round:H1(round),stitch:H1(stitch),preview:H1(e.renderPreview(src,{...q,dash:60,thread:80,engrave:100,paper:'#E6DDCB'}).data)};
const file=path.join(__dirname,'fixtures/thread-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Thread matches its captured hashes');
(async()=>{
  const px=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:px}}),u=f.els;
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  u.threadN.value='70';u.threadN.fire('change');assert.equal(u.thread.value,70);
  await load(f);await u.apply.fire();
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the line screen panel has Thread');
})().catch(err=>{console.error(err);process.exitCode=1;});
