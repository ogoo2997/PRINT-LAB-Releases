'use strict';
// v0.6.118: Fabric. A plain weave in document coordinates pushes the ink
// off the thread crowns and starves the hollows; the Canvas stock is the
// same weave.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
assert.deepEqual([e.settings({fabric:130}).fabric,e.settings({fabric:-1}).fabric,e.settings({fabric:40.4}).fabric,e.DEFAULTS.fabric],[100,0,40,0]);
assert.equal(e.hasTransfer(e.settings({fabric:1})),true);
// The weave: 7 px threads, holes near 0, crowns near 1, a 1120 px repeat.
let lo=1,hi=0;
for(let y=0;y<70;y++)for(let x=0;x<70;x++){const h=e.weaveHeight(x,y);lo=Math.min(lo,h);hi=Math.max(hi,h);
  assert.equal(h,e.weaveHeight(x+1120,y+2240));assert.equal(h,e.weaveHeight(x-1120,y));}
assert(lo<.1&&hi>.95,lo+' '+hi);
console.log('PASS Fabric clamps to 0-100, turns ink texture on, and the weave repeats every 1120 px with holes and crowns');

const W=200,H=150,n=W*H,luma=new Uint8Array(n).fill(255);
for(let y=30;y<110;y++)for(let x=30;x<130;x++)luma[y*W+x]=0;
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'threshold',threshold:128,contrast:0,inkSeed:5};
const plain=e.renderMask(src,q).data,woven=e.renderMask(src,{...q,fabric:100}).data;
assert(Buffer.from(e.renderMask(src,{...q,fabric:0}).data).equals(Buffer.from(plain)));
// Inside the block the ink follows the weave: full on crowns, 45 % in holes.
for(let y=40;y<100;y++)for(let x=40;x<120;x++){
  const h=e.weaveHeight(x,y),v=woven[y*W+x];
  assert(Math.abs(v-255*(1-.55*(1-h)))<=1,x+','+y);
}
// The edge is pushed about by up to two pixels: some outside pixels gain
// ink and some inside lose it, but never more than two pixels out.
let gained=0,lost=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;if(!plain[k]&&woven[k])gained++;if(plain[k]&&!woven[k])lost++;
  if(woven[k]){assert(x>=28&&x<132&&y>=28&&y<112,x+','+y);}}
assert(gained>0&&lost>0,gained+' '+lost);
console.log('PASS Fabric follows the weave inside a solid and pushes its edge by at most two pixels');

for(const t of [{fabric:60},{fabric:60,edgeLoss:30,mottle:20},{fabric:100,hollow:40,bleed:30}]){
  const full=e.render(src,{...q,...t}),fp=e.renderPreview(src,{...q,...t,paper:'#E6DDCB'});
  const ch=full.data.length/n,cp=fp.data.length/n;
  for(const view of [{left:25,top:25,width:60,height:40},{left:120,top:0,width:80,height:150}]){
    const part=e.render(src,{...q,...t},view),crop=e.renderPreview(src,{...q,...t,paper:'#E6DDCB'},view);
    for(let y=0;y<view.height;y++){
      const at=(view.top+y)*W+view.left;
      assert(Buffer.from(part.data.subarray(y*view.width*ch,(y+1)*view.width*ch)).equals(Buffer.from(full.data.subarray(at*ch,(at+view.width)*ch))),JSON.stringify(t)+' row '+y);
      assert(Buffer.from(crop.data.subarray(y*view.width*cp,(y+1)*view.width*cp)).equals(Buffer.from(fp.data.subarray(at*cp,(at+view.width)*cp))),JSON.stringify(t)+' preview row '+y);
    }
  }
}
console.log('PASS Fabric crops and previews match the whole plate, alone and with other textures');

// The Canvas stock is the same weave: brighter tile pixels on the crowns.
const stock=e.stocks.find(s=>s.id==='canvas');
assert.deepEqual([stock.label,stock.hex,stock.width,stock.height],['帆布','#E6DDCB',1120,1120]);
const tile=e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper/canvas.bin')))[0].data;
let up=0,down=0;for(let y=0;y<140;y++)for(let x=0;x<140;x++){const h=e.weaveHeight(x+7,y+9),v=tile[y*1120+x];if(h>.8)up+=v>128;if(h<.2)down+=v<128;}
assert(up>1500&&down>300,up+' '+down);
const color=Uint8Array.from({length:3*n},(_,i)=>luma[i/3|0]?255:(i%3===2?200:30));
const csrc={...src,color:{left:0,top:0,width:W,height:H,data:color}};
const {inks,black}=e.cmykPreset('Classic');
const a=e.processMasks(csrc,inks,black),b=e.processMasks(csrc,inks.map(p=>({...p,fabric:70})),black);
assert(b.some(({result},i)=>!Buffer.from(result.data).equals(Buffer.from(a[i].result.data))));
const pairB=e.pairDefaults().map(p=>({...p,screen:'threshold',fabric:70}));
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const texture=e.paperTexture(e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper/canvas.bin'))),100,75);
const out={mask:H1(woven),preview:H1(e.renderPreview(src,{...q,fabric:75,paper:'#E6DDCB'},{},texture).data),
  cmyk:H1(Buffer.concat(b.map(({result})=>Buffer.from(result.data)))),pair:H1(e.renderPair(csrc,pairB,{},'#E6DDCB',texture).data)};
const file=path.join(__dirname,'fixtures/fabric-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS the Canvas stock is the same weave, Fabric works on Two Color and CMYK plates, and matches its captured hashes');

(async()=>{
  const small=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:small}}),u=f.els;
  assert.notEqual(u.fabricRow.style.display,'none');
  u.fabricN.value='60';u.fabricN.fire('change');assert.equal(u.fabric.value,60);
  u.textureWet.fire();assert.equal(u.fabricN.value,'0');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.fabricN.value='40';u.fabricN.fire('change');
  u.process1.fire();assert.equal(u.fabricN.value,'40');
  for(let i=0;i<20;i++)await wait(5);
  await load(f);await u.apply.fire();
  const srcSmall={mode:'layer',width:20,height:16,luma:new Uint8Array(320),alpha:new Uint8Array(320).fill(255),color:{left:0,top:0,width:20,height:16,data:small}};
  const preset=e.cmykPreset('Classic');
  const masks=e.processMasks(srcSmall,preset.inks.map(p=>({...p,fabric:40})),preset.black);
  for(const [i,{result}] of masks.entries())assert.deepEqual([...f.state.layers.at(i-5).mask],[...result.data]);
  console.log('PASS the Ink Texture panel has Fabric, presets clear it, CMYK shares it and Editable CMYK writes it');
})().catch(err=>{console.error(err);process.exitCode=1;});
