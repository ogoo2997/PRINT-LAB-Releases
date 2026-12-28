'use strict';
// v0.6.117: Edge Loss. Dropout gathered at the rim of the ink, measured
// with the Hollow Solids ring, for every mode that has ink textures.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=200,H=150,n=W*H;
const luma=new Uint8Array(n).fill(255);
// A 100 x 80 solid block and a 3 px stroke.
for(let y=30;y<110;y++)for(let x=30;x<130;x++)luma[y*W+x]=0;
for(let y=20;y<130;y++)for(let x=160;x<163;x++)luma[y*W+x]=0;
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'threshold',threshold:128,contrast:0,inkSeed:5};
const plain=e.renderMask(src,q).data,worn=e.renderMask(src,{...q,edgeLoss:80}).data;
const sum=(d,x0,y0,x1,y1)=>{let s=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)s+=d[y*W+x];return s;};
// The middle of the block keeps every drop of ink.
assert.equal(sum(worn,45,45,115,95),sum(plain,45,45,115,95));
// The rim, two pixels deep, loses a good share of it.
const rim=d=>sum(d,30,30,130,32)+sum(d,30,108,130,110)+sum(d,30,32,32,108)+sum(d,128,32,130,108);
assert(rim(worn)<rim(plain)*.75,'rim '+rim(worn)/rim(plain));
// A thin stroke is rim all through and loses the most.
assert(sum(worn,160,30,163,120)<sum(plain,160,30,163,120)*.75);
// More edge loss never adds ink, and zero is the plain plate.
const mid=e.renderMask(src,{...q,edgeLoss:40}).data;
for(let k=0;k<n;k++){assert(mid[k]<=plain[k]);assert(worn[k]<=mid[k]);}
assert(Buffer.from(e.renderMask(src,{...q,edgeLoss:0}).data).equals(Buffer.from(plain)));
// Paper never gains ink.
for(let k=0;k<n;k++)if(!plain[k])assert.equal(worn[k],0);
console.log('PASS Edge Loss keeps the middle of a solid, starves its rim and thin strokes, grows with the amount and leaves zero untouched');

// Crops and previews match the whole plate, alone and with other textures.
for(const t of [{edgeLoss:60},{edgeLoss:60,hollow:40,bleed:30,mottle:20},{edgeLoss:100,dropout:15}]){
  const full=e.render(src,{...q,...t}),fp=e.renderPreview(src,{...q,...t,paper:'#F4EFE6'});
  const ch=full.data.length/n,cp=fp.data.length/n;
  for(const view of [{left:25,top:25,width:60,height:40},{left:150,top:0,width:50,height:150}]){
    const part=e.render(src,{...q,...t},view),crop=e.renderPreview(src,{...q,...t,paper:'#F4EFE6'},view);
    for(let y=0;y<view.height;y++){
      const at=((view.top+y)*W+view.left);
      assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(at*ch,(at+view.width)*ch))),JSON.stringify(t)+' row '+y);
      assert(Buffer.from(crop.data.subarray(y*view.width*cp,(y+1)*view.width*cp)).equals(Buffer.from(fp.data.subarray(at*cp,(at+view.width)*cp))),JSON.stringify(t)+' preview row '+y);
    }
  }
}
console.log('PASS Edge Loss crops match the whole plate, alone and with Hollow Solids, Bleed, Mottle and Dropout');

// Two Color and CMYK: each plate's own rim.
const color=Uint8Array.from({length:3*n},(_,i)=>luma[i/3|0]?255:(i%3===2?200:30));
const csrc={...src,color:{left:0,top:0,width:W,height:H,data:color}};
const {inks,black}=e.cmykPreset('Graphic');
const a=e.processMasks(csrc,inks,black),b=e.processMasks(csrc,inks.map(p=>({...p,edgeLoss:70,inkSeed:3})),black);
assert(b.some(({result},i)=>!Buffer.from(result.data).equals(Buffer.from(a[i].result.data))),'CMYK unchanged');
const pairA=e.pairDefaults().map(p=>({...p,screen:'threshold'})),pairB=pairA.map(p=>({...p,edgeLoss:70}));
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={
  single:H1(worn),render:H1(e.render(src,{...q,edgeLoss:80}).data),preview:H1(e.renderPreview(src,{...q,edgeLoss:80,paper:'#F4EFE6'}).data),
  cmyk:H1(Buffer.concat(b.map(({result})=>Buffer.from(result.data)))),
  pair:H1(e.renderPair(csrc,pairB,{},'#FFFFFF').data)
};
assert.notEqual(out.pair,H1(e.renderPair(csrc,pairA,{},'#FFFFFF').data));
const file=path.join(__dirname,'fixtures/edge-loss-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Edge Loss works on Two Color and CMYK plates and matches its captured hashes');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  assert.equal(u.edgeLossRow.style.display==='none',false);
  u.edgeLossN.value='45';u.edgeLossN.fire('change');
  assert.equal(u.edgeLoss.value,45);
  // A texture preset sets every amount, Edge Loss to zero.
  u.textureWorn.fire();
  assert.equal(u.edgeLossN.value,'0');
  u.edgeLossN.value='30';u.edgeLossN.fire('change');
  // CMYK shares it across the plates like Hollow Solids.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.notEqual(u.edgeLossRow.style.display,'none');
  u.edgeLossN.value='55';u.edgeLossN.fire('change');
  u.process2.fire();assert.equal(u.edgeLossN.value,'55');
  u.process0.fire();u.presetVintage.fire();assert.equal(u.edgeLossN.value,'55');
  for(let i=0;i<20;i++)await wait(5);
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const preset=e.cmykPreset('Vintage');
  const masks=e.processMasks(srcSmall,preset.inks.map(p=>({...p,edgeLoss:55})),preset.black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS the Ink Texture panel has Edge Loss, presets clear it, CMYK shares it across plates and Editable CMYK writes it');
})().catch(err=>{console.error(err);process.exitCode=1;});
