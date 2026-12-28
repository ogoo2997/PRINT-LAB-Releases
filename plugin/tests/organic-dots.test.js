'use strict';
// v0.6.113 Organic / 有機: a smooth noise field in document pixels bends
// the dot screen, strongest in the mid tones, so dots become irregular
// blobs. Dot screens on single, Two Color and CMYK plates.
// Regenerate the hashes only on purpose: node tests/organic-dots.test.js --write
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(v,n=120)=>({mode:'layer',width:n,height:n,luma:new Uint8Array(n*n).fill(v),alpha:new Uint8Array(n*n).fill(255)});
const ink=d=>d.reduce((s,x)=>s+x,0)/(255*d.length);

// OD1: off by default, 0% unchanged, and the ink stays with the tone.
assert.equal(e.DEFAULTS.organic,0);assert.equal(e.settings({organic:150}).organic,100);
assert.deepEqual(e.renderMask(flat(128),{spacing:8,organic:0}).data,e.renderMask(flat(128),{spacing:8}).data);
for(const v of [230,190,128,64,20])for(const spacing of [5,8,14]){
  const a=ink(e.renderMask(flat(v),{spacing,organic:100,contrast:0}).data),b=ink(e.renderMask(flat(v),{spacing,contrast:0}).data);
  assert(Math.abs(a-b)<.025,v+' '+spacing+' '+a+' '+b);
}
console.log('PASS Organic is off by default, 0% changes nothing, and flat tones keep their ink within 2.5%');

// OD2: the dots really change shape, more in the mid tones, and the seed
// moves the pattern.
const diff=(a,b)=>a.reduce((s,x,i)=>s+(x!==b[i]),0)/a.length;
const base=e.renderMask(flat(128),{spacing:10,contrast:0}).data;
const mid=diff(e.renderMask(flat(128),{spacing:10,contrast:0,organic:80}).data,base);
const light=diff(e.renderMask(flat(235),{spacing:10,contrast:0,organic:80}).data,e.renderMask(flat(235),{spacing:10,contrast:0}).data);
assert(mid>.15&&mid>light,mid+' '+light);
assert(diff(e.renderMask(flat(128),{spacing:10,organic:80,seed:2}).data,e.renderMask(flat(128),{spacing:10,organic:80,seed:1}).data)>.05);
console.log('PASS organic dots bend most in the mid tones and follow the seed');

// OD3: crops match the full render, and plates and shapes follow it.
const W=200,H=120;
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:W*H},(_,i)=>((i%W)*3+(i/W|0)*2)%256),alpha:new Uint8Array(W*H).fill(255),
  color:{left:0,top:0,width:W,height:H,data:Uint8Array.from({length:W*H*3},(_,i)=>(i*61+(i>>5))%256)}};
const p={spacing:7,angle:30,organic:70};
const view={left:40,top:30,width:60,height:50};
const full=e.render(src,p).data,crop=e.renderPreview(src,p,view).data;
for(let y=0;y<view.height;y++){
  const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
  assert.deepEqual(crop.subarray(j,j+3*view.width),full.subarray(i,i+3*view.width));
}
const H16=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16),out={};
out['single']=H16(full);out['crop']=H16(crop);
for(const shape of ['square','ellipse','woven'])out['shape '+shape]=H16(e.renderMask(src,{...p,dotShape:shape}).data);
out['gradient']=H16(e.renderMask(src,{...p,gradient:60,gradientAngle:45}).data);
out['pair']=H16(e.renderPair(src,e.pairDefaults().map(q=>({...q,organic:60}))).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,organic:60})),100).forEach((m,i)=>out['cmyk '+i]=H16(m.result.data));
assert.deepEqual(e.renderMask(src,{screen:'line',spacing:8,organic:90}).data,e.renderMask(src,{screen:'line',spacing:8}).data);
const file=path.join(__dirname,'fixtures/organic-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS organic crops match the full render, line screens ignore it, and 11 masks match their hashes');

// OD4: the panel slider sits with Gradient and names the layer.
(async()=>{
  const f=fixture({selection:true}),u=f.els;await load(f);
  u.organicN.value='55';u.organicN.fire('change');assert.equal(u.organic.value,55);
  await u.apply.fire();
  assert(f.state.layers.some(l=>/ Or55/.test(l.name)),f.state.layers.map(l=>l.name).join('|'));
  console.log('PASS the Organic slider changes the dots and names the output layer');
})().catch(err=>{console.error(err);process.exit(1);});
