'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.DEFAULTS.jitter,0);
assert.deepEqual([-4,'x',37.4,250].map(v=>e.settings({jitter:v}).jitter),[0,0,37,100]);
// Paper and solid stay put, and flat tones keep their coverage on average.
for(const shape of ['round','square','euclid'])for(const spacing of [3,8]){
  const p={contrast:0,dotShape:shape,spacing,angle:45,jitter:100};
  assert.deepEqual(e.renderMask(flat(60,60,255),p).data,new Uint8Array(3600));
  assert(e.renderMask(flat(60,60,0),p).data.every(v=>v===255));
  for(const l of [60,128,200]){
    const w=Math.round(spacing*40),target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(e.renderMask(flat(w,w,l),p).data)-target)<.035,shape+' '+spacing+' '+l);
  }
}
const src=flat(80,80,128),plain=e.renderMask(src,{spacing:8}).data;
assert.deepEqual(e.renderMask(src,{spacing:8,jitter:0}).data,plain);
assert.notDeepEqual(e.renderMask(src,{spacing:8,jitter:40}).data,plain);
for(const screen of ['line','grain','circle'])assert.deepEqual(e.renderMask(src,{screen,jitter:80}).data,e.renderMask(src,{screen}).data);
console.log('PASS jitter keeps paper and solid, keeps mean coverage within 3.5%, and only touches dot screens');

// Each cell keeps its own size: a 12 px 0° grid on a flat 50% grey prints
// cells of differing ink, and the pattern is anchored to the document.
const w=120,m=e.renderMask(flat(w,w,128),{contrast:0,spacing:12,angle:0,jitter:100}).data;
const cells=[];
for(let j=0;j<10;j++)for(let i=0;i<10;i++){let s=0;for(let y=0;y<12;y++)for(let x=0;x<12;x++)s+=m[(j*12+y)*w+i*12+x];cells.push(s/255/144);}
assert(Math.max(...cells)-Math.min(...cells)>.5);
const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{jitter:60,spacing:5.5,angle:25},{jitter:30,spacing:3,dotShape:'diamond'},{jitter:90,spacing:14,angle:70,mottle:40}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS jittered cells vary in size and crops match full renders, including fine screens and ink texture');

// Process plates carry their own jitter.
const W=48,H=48,n=W*H,tint=Uint8Array.from({length:n*3},(_,i)=>i%3===1?120:200);
const color={mode:'layer',width:W,height:H,luma:new Uint8Array(n).fill(150),alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data:tint}};
const inks=e.cmykDefaults();inks[1].jitter=70;
const jittered=e.processMasks(color,inks,100),base=e.processMasks(color,e.cmykDefaults(),100);
for(let i=0;i<4;i++)(i===1?assert.notDeepEqual:assert.deepEqual)(jittered[i].result.data,base[i].result.data);
console.log('PASS a CMYK ink with jitter changes only its own plate');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  assert.match(html,/id="shapeControls"[^]*id="jitterControls"[^]*id="jitter" min="0" max="100"/);
  const f=fixture({selection:true}),u=f.els;
  u.jitterN.value='35';u.jitterN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{jitter:35}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° J35');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{jitter:35}).data]);
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  assert.equal(u.jitterControls.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  assert.equal(u.jitterControls.style.display,'flex');
  u.reset.fire();assert.equal(u.jitterN.value,'0');
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const g=fixture({selection:true,pixels:{w,h,n:3,data}}),v=g.els;
  v.screenMode.selectedIndex=7;v.screenMode.fire('change');await load(g);
  assert.equal(v.jitterControls.style.display,'flex');
  v.process1.fire();v.jitter.value=50;v.jitter.fire('input');
  assert.match(v.presetCustom.textContent,/✓/);
  v.plateScreen.selectedIndex=1;v.plateScreen.fire('change');
  assert.equal(v.jitterControls.style.display,'none');
  v.process0.fire();assert.equal(v.jitterControls.style.display,'flex');assert.equal(v.jitterN.value,'0');
  v.process1.fire();assert.equal(v.jitterN.value,'50');
  v.reset.fire();assert.equal(v.jitterN.value,'0');
  console.log('PASS the Jitter slider drives proofs, names and masks, shows only with dot shapes, follows each CMYK ink and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
