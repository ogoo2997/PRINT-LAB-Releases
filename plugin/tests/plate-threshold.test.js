'use strict';
// v0.6.127: Threshold plates. Two Color and CMYK plates can use the
// Threshold screen, each cut at its own level, so two plates print three
// flat tones and four plates a posterised colour picture.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
const W=240,H=160,n=W*H,luma=new Uint8Array(n);
for(let y=0;y<H;y++)for(let x=0;x<W;x++)luma[y*W+x]=Math.round(255*x/(W-1)*(.6+.4*Math.sin(y/9)));
const alpha=new Uint8Array(n).fill(255);for(let x=0;x<W;x++)alpha[x]=0;
const src={mode:'layer',width:W,height:H,luma,alpha};
// Each plate keeps the Threshold screen and its own cutoff.
const plates=[{screen:'threshold',threshold:80,ink:'#202020'},{screen:'threshold',threshold:170,ink:'#E04030'}];
const [A,B]=e.renderPairPlates(src,plates,false).map(r=>r.result.data);
// Toner speckle never stacks: the second plate shifts its seed.
const speckled=e.renderPairPlates(src,plates.map(q=>({...q,threshold:128,toner:60})),false).map(r=>r.result.data);
assert(!Buffer.from(speckled[0]).equals(Buffer.from(speckled[1])));
for(let i=W;i<n;i++){
  assert.equal(A[i],luma[i]<80?255:0,'plate A at '+i);
  assert.equal(B[i],luma[i]<170?255:0,'plate B at '+i);
}
assert.equal(A[0]+B[0],0);
// Three flat tones: both inks, the second alone, bare paper.
const proof=e.renderPair(src,plates,{},'#FFFFFF'),tones=new Set();
for(let i=W;i<n;i++)tones.add(proof.data.slice(3*i,3*i+3).join());
assert.deepEqual([...tones].sort(),['255,255,255','28,8,6','224,64,48'].sort());
console.log('PASS Two Color threshold plates cut at their own levels and print three flat tones');
// Crops, offsets and reduced views match the whole.
const off=[plates[0],{...plates[1],offsetX:3,offsetY:-2,toner:40}];
for(const ps of [plates,off]){
  const full=e.renderPair(src,ps,{},'#F0EEEC');
  for(const v of [{left:50,top:30,width:90,height:70},{left:0,top:0,width:60,height:160}]){
    const part=e.renderPair(src,ps,v,'#F0EEEC');
    for(let y=0;y<v.height;y++){const o=(v.top+y)*W+v.left;
      assert(Buffer.from(part.data.subarray(3*y*v.width,3*(y+1)*v.width)).equals(Buffer.from(full.data.subarray(3*o,3*(o+v.width)))),y);}
  }
}
// CMYK threshold plates: one level per separation, the same in every
// window and at every preview scale, Local Contrast and Toner included.
const color={left:0,top:0,width:W,height:H,data:Uint8Array.from({length:3*n},(_,i)=>luma[i/3|0]^(i%3*70))};
const cs={...src,color};
for(const extra of [{},{localContrast:60,localRadius:20},{toner:50}]){
  const inks=e.cmykPreset('Classic').inks.map(p=>({...p,screen:'threshold',...extra}));
  const full=e.processMasks(cs,inks,100),v={left:47,top:33,width:90,height:70},crop=e.processMasks(cs,inks,100,v),small=e.processMasks(cs,inks,100,{},8);
  full.forEach((m,i)=>{
    assert(new Set(m.result.data).size<=2,'flat plate '+i);
    assert(Buffer.from(m.result.data).equals(Buffer.from(small[i].result.data)),'preview scale '+i);
    for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++)assert.equal(crop[i].result.data[y*v.width+x],m.result.data[(v.top+y)*W+v.left+x]);
  });
}
console.log('PASS threshold plates match in crops, offsets and reduced views, and CMYK plates stay flat with Local Contrast and Toner');
const H1=d=>crypto.createHash('sha256').update(Buffer.from(d)).digest('hex').slice(0,16);
const inks=e.cmykPreset('Classic').inks.map((p,i)=>({...p,screen:'threshold',threshold:100+i*20}));
const out={pair:H1(proof.data),offset:H1(e.renderPair(src,off,{},'#F0EEEC').data),cmyk:H1(e.renderCmyk(cs,inks,100).data)};
const file=path.join(__dirname,'fixtures/plate-threshold-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS threshold plates match their captured hashes');
function pick(u,id,k){u[id].selectedIndex=k;u[id].fire('change');}
(async()=>{
  const px=Uint8Array.from({length:960},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:px}}),u=f.els;
  pick(u,'screenMode',5);await load(f);
  pick(u,'plateScreen',8);
  assert.deepEqual([u.thresholdControls.style.display,u.toneControls.style.display,u.gridControls.style.display,u.shapeControls.style.display],['flex','none','none','none']);
  u.thresholdN.value='90';u.thresholdN.fire('change');assert.equal(u.threshold.value,90);
  u.plateB.fire();assert.equal(u.plateScreen.selectedIndex,0);assert.equal(u.thresholdControls.style.display,'none');assert.equal(u.toneControls.style.display,'flex');
  pick(u,'plateScreen',8);u.thresholdN.value='170';u.thresholdN.fire('change');
  u.plateA.fire();assert.equal(u.plateScreen.selectedIndex,8);assert.equal(u.threshold.value,90);
  await u.apply.fire();
  for(let i=0;i<20;i++)await wait(5);
  pick(u,'screenMode',7);pick(u,'plateScreen',8);assert.equal(u.thresholdControls.style.display,'flex');
  console.log('PASS the Two Color and CMYK plate menus offer Threshold with each plate\'s own cutoff');
})().catch(err=>{console.error(err);process.exitCode=1;});
