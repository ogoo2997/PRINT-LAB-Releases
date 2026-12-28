'use strict';
// v0.6.112 Gradient / 漸變: dots grow towards Gradient Angle across the
// whole document, solid at that end and open at the other at 100%.
// Dot screens on single, Two Color and CMYK plates; other screens ignore it.
// Regenerate the hashes only on purpose: node tests/gradient-halftone.test.js --write
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const W=200,H=120,flat=v=>({mode:'layer',width:W,height:H,luma:new Uint8Array(W*H).fill(v),alpha:new Uint8Array(W*H).fill(255)});
const band=(d,x0,x1)=>{let s=0,n=0;for(let y=0;y<H;y++)for(let x=x0;x<x1;x++){s+=d[y*W+x];n++;}return s/(255*n);};

// GH1: settings, and 0% leaves every dot as it was.
assert.deepEqual([e.DEFAULTS.gradient,e.DEFAULTS.gradientAngle],[0,0]);
assert.deepEqual([e.settings({gradient:140,gradientAngle:-5}).gradient,e.settings({gradient:140,gradientAngle:400}).gradientAngle],[100,359]);
const plain=e.renderMask(flat(128),{spacing:8}).data;
assert.deepEqual(e.renderMask(flat(128),{spacing:8,gradient:0,gradientAngle:90}).data,plain);
console.log('PASS Gradient defaults to off, clamps to 0-100% and 0-359°, and 0% leaves every dot unchanged');

// GH2: along the direction the ink grows; at 100% one end is solid and the
// other open, whatever the tone. 180° turns it round, 90° runs downwards.
const g=e.renderMask(flat(128),{spacing:8,gradient:100,gradientAngle:0,contrast:0}).data;
const thirds=[band(g,0,66),band(g,66,133),band(g,133,200)];
assert(thirds[0]<thirds[1]&&thirds[1]<thirds[2],thirds.join());
assert(band(g,0,12)<.08&&band(g,188,200)>.92,band(g,0,12)+' '+band(g,188,200));
const back=e.renderMask(flat(128),{spacing:8,gradient:100,gradientAngle:180,contrast:0}).data;
assert(band(back,0,12)>.92&&band(back,188,200)<.08);
const down=e.renderMask(flat(128),{spacing:8,gradient:60,gradientAngle:90,contrast:0}).data;
const row=(d,y0,y1)=>{let s=0;for(let y=y0;y<y1;y++)for(let x=0;x<W;x++)s+=d[y*W+x];return s/(255*W*(y1-y0));};
assert(row(down,0,20)<row(down,50,70)&&row(down,50,70)<row(down,100,120));
const half=e.renderMask(flat(128),{spacing:8,gradient:40,gradientAngle:0,contrast:0}).data;
assert(band(half,0,12)>.15&&band(half,188,200)<.9,'40% keeps the image at both ends');
console.log('PASS dots grow along the gradient angle to solid at one end and open at the other');

// GH3: a crop reads the same document positions as the full render.
const src={mode:'layer',width:W,height:H,luma:Uint8Array.from({length:W*H},(_,i)=>((i%W)*3+(i/W|0)*2)%256),alpha:new Uint8Array(W*H).fill(255),
  color:{left:0,top:0,width:W,height:H,data:Uint8Array.from({length:W*H*3},(_,i)=>(i*61+(i>>5))%256)}};
const p={spacing:7,angle:30,gradient:70,gradientAngle:135};
const view={left:40,top:30,width:60,height:50};
const full=e.render(src,p).data,crop=e.renderPreview(src,p,view).data;
for(let y=0;y<view.height;y++){
  const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
  assert.deepEqual(crop.subarray(j,j+3*view.width),full.subarray(i,i+3*view.width));
}
console.log('PASS a cropped gradient matches the same place in the full render');

// GH4: Two Color and CMYK plates follow it; line screens ignore it.
const inks=e.cmykPreset('Classic').inks.map(q=>({...q,gradient:80,gradientAngle:0}));
for(const plate of e.processMasks(flat(160),inks,100))if(plate.result.data.some(Boolean)){const d=plate.result.data;assert(band(d,0,40)<band(d,160,200));}
const pair=e.pairDefaults().map(q=>({...q,gradient:80,gradientAngle:0}));
const lineSame=e.renderMask(flat(128),{screen:'line',spacing:8,gradient:90}).data;
assert.deepEqual(lineSame,e.renderMask(flat(128),{screen:'line',spacing:8}).data);
const H16=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16),out={};
out['single']=H16(full);out['single crop']=H16(crop);
for(const shape of ['round','square','woven'])out['shape '+shape]=H16(e.renderMask(src,{...p,dotShape:shape}).data);
out['pair']=H16(e.renderPair(src,pair).data);
e.processMasks(src,inks,100).forEach((m,i)=>out['cmyk '+i]=H16(m.result.data));
const file=path.join(__dirname,'fixtures/gradient-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS Two Color and CMYK plates follow the gradient, line screens ignore it, and 10 masks match their hashes');

// GH5: the panel shows Gradient for dot screens only and names the layer.
(async()=>{
  const f=fixture({selection:true}),u=f.els;await load(f);
  u.gradientN.value='65';u.gradientN.fire('change');u.gradientAngleN.value='90';u.gradientAngleN.fire('change');
  assert.equal(u.gradient.value,65);assert.equal(u.gradientAngle.value,90);
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');assert.equal(u.gradientControls.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.gradientControls.style.display,'flex');
  assert.equal(u.gradientN.value,'65');
  await u.apply.fire();
  assert(f.state.layers.some(l=>/ G65\/90/.test(l.name)),f.state.layers.map(l=>l.name).join('|'));
  console.log('PASS Gradient shows for dot screens only, keeps its values and names the output layer');
})().catch(err=>{console.error(err);process.exit(1);});
