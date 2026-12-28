'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
assert.equal(e.settings({}).lineEdge,0);assert.equal(e.settings({lineEdge:140}).lineEdge,100);assert.equal(e.settings({lineEdge:-3}).lineEdge,0);assert.equal(e.settings({lineEdge:33.6}).lineEdge,34);
// Sliding a stripe sideways keeps every cross-section's ink.
for(const l of [30,90,128,200,240])for(const angle of [0,30,90])for(const edge of [50,100]){
  const src={width:270,height:270,luma:new Uint8Array(72900).fill(l)},o={screen:'line',spacing:9,angle,contrast:0};
  assert(Math.abs(mean(e.renderMask(src,{...o,lineEdge:edge}).data)-mean(e.renderMask(src,o).data))<.002,l+' '+angle+' '+edge);
}
// Other screens ignore it.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const screen of ['dot','hatch'])assert.deepEqual(e.renderMask(ramp,{screen,lineEdge:80}).data,e.renderMask(ramp,{screen}).data);
console.log('PASS Line Edge keeps the tone, defaults to 0 and leaves other screens alone');

// At 0° 10 px: at 0 a light and a dark stripe share a centre; at 100 they
// share their top edge.
const W=40,H=60,luma=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)luma[y*W+x]=x<20?200:60;
const runs=(edge,x)=>{const m=e.renderMask({width:W,height:H,luma},{screen:'line',spacing:10,angle:0,contrast:0,lineEdge:edge}).data,r=[];let start=-1;
  for(let y=0;y<H;y++){const ink=m[y*W+x]>127;if(ink&&start<0)start=y;if(!ink&&start>=0){r.push([start,y-1]);start=-1;}}return r.filter(([a])=>a>0&&a<H-12);};
const top=(r,y)=>r.find(([a,b])=>b>=y&&a<=y+10);
const light0=runs(0,5),dark0=runs(0,30),light1=runs(100,5),dark1=runs(100,30);
assert(light1.length>=3&&dark1.length>=3);
for(const [a,b] of light1){const d=dark1.find(([c,f])=>c<=b&&f>=a);assert(d&&Math.abs(d[0]-a)<=1,JSON.stringify([light1,dark1]));}
for(const [a,b] of light0){const d=dark0.find(([c,f])=>c<=b&&f>=a);assert(d&&Math.abs((d[0]+d[1])-(a+b))<=1,JSON.stringify([light0,dark0]));}
console.log('PASS at 100 every stripe grows from the same edge; at 0 from its centre');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{screen:'line',lineEdge:100,spacing:5.5,angle:25},{screen:'line',lineEdge:40,spacing:13,angle:70,dash:50,relief:30,wave:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Line Edge crops match full renders, with dash, relief and wave');

(async()=>{
  assert.match(html,/id="relief"[^]*Line Edge \/ 線條靠邊 %[^]*id="lineEdge"[^]*id="lineEdgeN"[^]*id="patternRow"/);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  u.screenToggle.fire();
  u.screenMode.selectedIndex=2;u.screenMode.fire('change');
  assert.equal(u.dashControls.style.display,'flex');
  u.lineEdgeN.value='60';u.lineEdgeN.fire('change');
  await load(f);
  assert.equal(u.lineEdge.value,60);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'line',lineEdge:60}).data]);
  await u.apply.fire();
  assert.match(f.aboveSource().name,/^PRINT LAB — Line 5px 45° Edge60$/);
  u.reset.fire();assert.equal(u.lineEdgeN.value,'0');
  console.log('PASS the Line Edge slider sits under Relief, drives the preview and layer name, and Reset returns to 0');
})().catch(e=>{console.error(e);process.exitCode=1;});
