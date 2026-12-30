'use strict';
// Styles built on picture effects (v0.6.135 on). Regenerate the hashes only
// on purpose: node tests/effect-recipes.test.js --write
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone'),stage=require('../engine/effects')(),roll=require('../engine/random')(e),proof=require('./fixtures/recipe-proof');
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const w=211,h=157,n=w*h,data=Uint8Array.from({length:3*n},(_,i)=>{const p=i/3|0,x=p%w,y=p/w|0;return Math.hypot(x-90,y-80)<44?[225,90+y,50][i%3]:[x,120-y/3,200-x/2][i%3]&255;});
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:n},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2])),alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:w,height:h,data}};
const styles=roll.recipes.slice(22),known=new Set(stage.controls.map(c=>c.key)),out={};
for(const r of styles){
  const item=roll.recipeItem(r.id),fx=roll.fxOf(item.mode,item.state);
  assert(item&&r.en,r.id);
  // A few later styles (v0.6.161) are plain screens with no effect.
  if(!r.fx){assert.equal(fx,null,r.id);assert(['circle','ray','stipple','thermal','dither'].includes(r.plate.screen),r.id);continue;}
  // Every key the recipe names exists, is in range and stays as written.
  for(const [k,v] of Object.entries(r.fx)){assert(known.has(k),r.id+' '+k);assert.equal(stage.settings(r.fx)[k],v,r.id+' '+k);}
  assert(stage.active(stage.settings(fx)));
  const text=roll.writeFavorites([{name:item.name,mode:item.mode,state:item.state,paper:{...item.paper,stock:item.paper.stock&&item.paper.stock.id}}]);
  assert.deepEqual(roll.fxOf(item.mode,roll.readFavorites(text)[0].state),fx);
}
console.log('PASS '+styles.length+' effect styles name only known effects inside their ranges and survive the favourite format');
for(const r of styles){
  const item=roll.recipeItem(r.id),whole=proof(e,item,src);
  // 100 % view and output: any window is the same bytes as the whole.
  const v={left:60,top:40,width:70,height:50},crop=proof(e,item,src,v);
  for(let y=0;y<v.height;y++)assert(Buffer.from(crop.data.subarray(3*y*v.width,3*(y+1)*v.width)).equals(Buffer.from(whole.data.subarray(3*((y+v.top)*w+v.left),3*((y+v.top)*w+v.left+v.width)))),r.id+' row '+y);
  out[r.id]=H(whole.data);
}
console.log('PASS every window of '+styles.length+' effect styles is byte for byte the same as the whole print');
for(const r of styles){
  const item=roll.recipeItem(r.id);
  // Fit to Picture grows the effect with the picture and, on continuous
  // plates, takes the levels the plates leave alone.
  const big={short:1920,low:12,mid:70,high:225,level:s=>Math.round(s*255),plateLevel:(k,s)=>Math.round(s*255)},fit=roll.fitItem(item,big),fx=roll.fxOf(fit.mode,fit.state);
  if(!r.fx){assert.equal(fx,null);continue;}
  assert.equal(fx.size,300);
  const plates=fit.mode==='cmyk'?fit.state.inks:fit.mode==='pair'?fit.state:[fit.state];
  if(plates.every(q=>q.screen==='tone')){assert.equal(fx.fxBlack,r.fx.fxBlack??12);assert.equal(fx.fxWhite,r.fx.fxWhite??225);assert((fx.fxGamma||100)>(r.fx.fxGamma||100));plates.forEach(q=>assert.equal(q.gamma,100));}
  else assert.equal(fx.fxGamma,r.fx.fxGamma);
}
console.log('PASS Fit to Picture enlarges each effect with the picture and settles tone once, on the plates or in the effect');
// Pale and dim pictures (v0.6.159): styles that draw with light and dark
// print them as they print the same picture over the full range.
{
  const W=240,H=160,disc=(lo,hi)=>{const luma=new Uint8Array(W*H),data=new Uint8Array(3*W*H);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const t=Math.hypot(x-120,y-80)<50?1-x/600:x/600+y/800;luma[i]=Math.round(lo+(hi-lo)*t);data.fill(luma[i],3*i,3*i+3);}return {mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(W*H).fill(255),color:{left:0,top:0,width:W,height:H,data}};};
  // Dots fall elsewhere, so tones compare over squares of 20 px.
  const print=(id,src)=>{const d=proof(e,roll.fitItem(roll.recipeItem(id),roll.pictureStats(src)),src).data,o=new Array(96).fill(0);for(let i=0;i<W*H;i++)o[((i/W|0)/20|0)*12+(i%W/20|0)]+=(d[3*i]+d[3*i+1]+d[3*i+2])/1200;return o;},drawn=['copier','neon','terminal','amber','ascii','braille','bbs','rain','words','colorascii',...['inkwash','pencil','heat','pocket','bands','batik'].filter(id=>roll.recipes.some(r=>r.id===id))];
  for(const id of drawn){
    const full=print(id,disc(0,255));
    for(const [lo,hi] of [[190,248],[4,74]]){const part=print(id,disc(lo,hi)),gap=part.reduce((t,v,i)=>t+Math.abs(v-full[i]),0)/part.length;assert(gap<9,id+' '+lo+'-'+hi+' '+gap.toFixed(1));}
  }
  console.log('PASS '+drawn.length+' styles that draw with light and dark print a pale and a dim picture as they print the full range');
}
const file=path.join(__dirname,'fixtures/effect-recipes-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS '+styles.length+' effect style proofs match their captured hashes byte for byte');
