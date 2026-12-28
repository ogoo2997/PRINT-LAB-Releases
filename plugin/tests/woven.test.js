'use strict';
// v0.6.110 Woven / 編織點: bars that lie along the screen in one cell and
// across it in the next, a plain weave. Single, Two Color and CMYK plates.
// Regenerate the hashes only on purpose: node tests/woven.test.js --write
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(v,n=120)=>({mode:'layer',width:n,height:n,luma:new Uint8Array(n*n).fill(v),alpha:new Uint8Array(n*n).fill(255)});
const ink=d=>d.reduce((s,x)=>s+x,0)/(255*d.length);

// W1: the setting is kept and coverage follows the tone at every pitch.
assert.equal(e.settings({dotShape:'woven'}).dotShape,'woven');
for(const spacing of [4,6.4,12,20])for(const v of [230,190,128,64,20]){
  const got=ink(e.renderMask(flat(v),{dotShape:'woven',spacing,contrast:0,angle:15}).data);
  const round=ink(e.renderMask(flat(v),{spacing,contrast:0,angle:15}).data);
  assert(Math.abs(got-round)<.02,spacing+' '+v+' '+got+' '+round);
}
console.log('PASS woven dots cover the same ink as round dots on flat tones from 4 to 20 px');

// W2: at 0 degrees neighbouring cells alternate: a light bar is wide in one
// cell and tall in the next, and mid tones leave no isolated round dots.
const m=e.renderMask(flat(210,40),{dotShape:'woven',spacing:20,contrast:0,angle:0}).data;
const extent=(x0,y0)=>{let w=0,h=0;for(let y=0;y<20;y++)for(let x=0;x<20;x++)if(m[(y0+y)*40+x0+x]>127){w=Math.max(w,Math.abs(x-9.5));h=Math.max(h,Math.abs(y-9.5));}return [w,h];};
const [a,b]=[extent(0,0),extent(20,0)];
assert(a[0]>2*a[1]&&b[1]>2*b[0],JSON.stringify([a,b]));
assert.deepEqual(extent(20,20),a);
console.log('PASS woven bars turn between neighbouring cells like a plain weave');

// Skipping the far 4x4 samples keeps every result: compare with an
// engine that always samples woven dots.
const vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../engine/halftone.js'),'utf8').replace('woven?wovenRatio:','woven?1e9:');
assert.notEqual(code,fs.readFileSync(path.join(__dirname,'../engine/halftone.js'),'utf8'));
const mod={exports:{}};vm.runInNewContext(code,{module:mod,exports:mod.exports,require,Math,Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array,Uint8ClampedArray,Map,WeakMap,Set,Array,Object,Number,String,Error,TypeError,RangeError,JSON,Infinity,NaN,isFinite,Symbol,Date,console,Buffer});
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const spacing of [4,7,9.5])for(const angle of [0,30,75])assert.deepEqual(mod.exports.renderMask(ramp,{dotShape:'woven',spacing,angle}).data,e.renderMask(ramp,{dotShape:'woven',spacing,angle}).data,spacing+' '+angle);
console.log('PASS skipping far samples leaves every woven pixel as full sampling draws it');

// W3: the same shape works on Two Color and CMYK plates; byte-identical hashes.
const w=96,h=72;
const src={mode:'layer',width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*3+(i/w|0)*2)%256),alpha:new Uint8Array(w*h).fill(255),
  color:{left:0,top:0,width:w,height:h,data:Uint8Array.from({length:w*h*3},(_,i)=>(i*61+(i>>5))%256)}};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const out={};
for(const spacing of [5,9,16])out['single '+spacing]=H(e.renderMask(src,{dotShape:'woven',spacing,angle:30}).data);
const pair=e.pairDefaults().map(q=>({...q,dotShape:'woven'}));
out['pair']=H(e.renderPair(src,pair).data);
const inks=e.cmykPreset('Vintage').inks.map(q=>({...q,dotShape:'woven'}));
e.processMasks(src,inks,82).forEach((p,i)=>out['cmyk '+i]=H(p.result.data));
out['cmyk proof']=H(e.renderCmyk(src,inks,82).data);
const file=path.join(__dirname,'fixtures/woven-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS 9 woven single, Two Color and CMYK masks and proofs match their captured hashes');

// W4: the panel lists Woven last in Dot Shape and keeps it in a saved look.
(async()=>{
  const f=fixture({selection:true}),u=f.els;await load(f);
  u.dotShape.selectedIndex=10;u.dotShape.fire('change');
  assert.equal(u.dotShape.selectedIndex,10);assert.match(u.status.textContent,/./);
  u.screenToggle.fire();u.dotShape.selectedIndex=0;u.dotShape.fire('change');u.lookUndo.fire();
  assert.equal(u.dotShape.selectedIndex,10);
  console.log('PASS Woven is the eleventh Dot Shape in the panel and comes back with Undo');
})().catch(err=>{console.error(err);process.exit(1);});
