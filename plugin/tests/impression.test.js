'use strict';
// v0.6.119: Impression. The paper grain picks up a relief from the single
// plate, lit from the upper left; it lives on the Paper Texture layer.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
assert.deepEqual([e.settings({impress:130}).impress,e.settings({impress:-4}).impress,e.settings({impress:20.6}).impress,e.DEFAULTS.impress],[100,0,21,0]);
assert.equal(e.hasTransfer(e.settings({impress:80})),false);
const stock=e.stocks.find(s=>s.id==='cold');
const tile=e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper/cold.bin')));
const texture=e.paperTexture(tile,100,80);
const W=120,H=90,n=W*H,luma=new Uint8Array(n).fill(255);
for(let y=30;y<60;y++)for(let x=40;x<90;x++)luma[y*W+x]=0;
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
const q={screen:'threshold',threshold:128,contrast:0};
assert.equal(e.impressTexture(texture,src,{...q,impress:0}),texture);
assert.equal(e.impressTexture(null,src,{...q,impress:50}),null);
console.log('PASS Impression clamps to 0-100, leaves the ink alone and returns the plain texture at 0');

const plain=texture.render({left:0,top:0,width:W,height:H}).data;
const pressed=e.impressTexture(texture,src,{...q,impress:80});
const full=pressed.render({left:0,top:0,width:W,height:H}).data;
const at=(d,x,y)=>d[3*(y*W+x)];
// Shadow just above and left of the block, highlight just below and right.
let shade=0,light=0;
for(let x=45;x<85;x++){shade+=at(plain,x,29)-at(full,x,29);light+=at(full,x,60)-at(plain,x,60);}
for(let y=35;y<55;y++){shade+=at(plain,39,y)-at(full,39,y);light+=at(full,90,y)-at(plain,90,y);}
assert(shade>60*15&&light>60*15,shade+' '+light);
// Far from any edge, and inside the block, the grain is untouched.
for(const [x,y] of [[5,5],[110,80],[60,45],[70,40]])assert.equal(at(full,x,y),at(plain,x,y),x+','+y);
// Grey channels stay grey.
for(let k=0;k<full.length;k+=3)assert(full[k]===full[k+1]&&full[k]===full[k+2]);
console.log('PASS Impression shades the paper above and left of the ink and lights it below and right, leaving the rest of the grain');

for(const view of [{left:30,top:20,width:40,height:30},{left:85,top:55,width:35,height:35}]){
  const crop=pressed.render(view).data;
  for(let y=0;y<view.height;y++)for(let x=0;x<view.width;x++)
    assert.equal(crop[3*(y*view.width+x)],at(full,view.left+x,view.top+y),JSON.stringify(view)+' '+x+','+y);
}
// Enlarged views sample the same document pixels; reduced views keep the plain grain.
const big=pressed.render({left:36,top:26,width:10,height:10,outWidth:40,outHeight:40}).data;
for(let y=0;y<40;y++)for(let x=0;x<40;x++)assert.equal(big[3*(y*40+x)]-texture.render({left:36,top:26,width:10,height:10,outWidth:40,outHeight:40}).data[3*(y*40+x)],
  at(full,36+(x>>2),26+(y>>2))-at(plain,36+(x>>2),26+(y>>2)));
const reduced={left:0,top:0,width:W,height:H,outWidth:60,outHeight:45};
assert.deepEqual([...pressed.render(reduced).data],[...texture.render(reduced).data]);
console.log('PASS Impression crops and enlarged views match the whole sheet, and reduced views keep the plain grain');

const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const out={texture:H1(full),preview:H1(e.renderPreview(src,{...q,impress:80,paper:'#F4EFE6'},{},pressed).data)};
const file=path.join(__dirname,'fixtures/impression-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Impression matches its captured hashes');

(async()=>{
  const w=20,h=16,px=new Uint8Array(w*h*3).fill(240);
  for(let y=4;y<12;y++)for(let x=5;x<15;x++)px.fill(10,3*(y*w+x),3*(y*w+x)+3);
  const f=fixture({selection:true,storage,pixels:{w,h,n:3,data:px}}),u=f.els;
  u.screenMode.selectedIndex=4;u.screenMode.fire('change');
  assert.notEqual(u.impressRow.style.display,'none');
  u.impressN.value='70';u.impressN.fire('change');assert.equal(u.impress.value,70);
  u.paperSwatch.fire();u.stock3.fire();
  await load(f);
  // Editable: the Paper Texture layer carries the relief of this plate.
  output(u,1);await u.apply.fire();
  const layer=f.state.layers.find(l=>l.name==='Paper Texture');
  const lum=new Uint8Array(w*h);for(let i=0;i<w*h;i++)lum[i]=Math.round(.2126*px[3*i]+.7152*px[3*i+1]+.0722*px[3*i+2]);
  const s={mode:'layer',width:w,height:h,luma:lum,alpha:new Uint8Array(w*h).fill(255)};
  const p=e.settings({...e.DEFAULTS,screen:'threshold',impress:70});
  const tex=e.impressTexture(e.paperTexture(tile,100,50),s,{...p,threshold:Number(u.thresholdN.value),contrast:Number(u.contrastN.value)});
  const expected=tex.render({left:0,top:0,width:w,height:h}).data;
  assert.deepEqual([...layer.texture],[...expected]);
  assert.notDeepEqual([...layer.texture],[...e.paperTexture(tile,100,50).render({left:0,top:0,width:w,height:h}).data]);
  // A texture preset sets it back to 0; two-color and CMYK hide the row.
  u.textureWorn.fire();assert.equal(u.impressN.value,'0');
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');assert.equal(u.impressRow.style.display,'none');
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.impressRow.style.display,'none');
  for(let i=0;i<20;i++)await wait(5);
  console.log('PASS the Ink Texture panel has Impression for single screens, writes it into the Paper Texture layer, and presets clear it');
})().catch(err=>{console.error(err);process.exitCode=1;});
