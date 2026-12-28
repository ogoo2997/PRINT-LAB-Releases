'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const flat=(w,h,l)=>({width:w,height:h,luma:new Uint8Array(w*h).fill(l)});
const mask=(src,p)=>e.renderMask(src,{contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
// Off is the old output; a sideways shift keeps the mean tone.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
assert.deepEqual(mask(ramp,{wave:0,waveLength:20}),mask(ramp,{}));
for(const shape of ['round','square','star'])for(const spacing of [4,6,12])for(const l of [40,128,215]){
  const w=spacing*30,a=mean(mask(flat(w,w,l),{spacing,dotShape:shape,wave:60,waveLength:30})),b=mean(mask(flat(w,w,l),{spacing,dotShape:shape}));
  assert(Math.abs(a-b)<.01,shape+' '+spacing+' '+l+' '+a+' '+b);
}
console.log('PASS Dot Wave keeps the old output at 0 and the mean tone within 1%');

// At 0° 16 px with a 4 px swing over 48 px, the column at a crest is the
// plain screen moved up 4 px, the one at a trough moved down 4 px.
const a=mask(flat(96,96,128),{spacing:16,angle:0}),b=mask(flat(96,96,128),{spacing:16,angle:0,wave:25,waveLength:48});
for(const [x,d] of [[12,4],[36,-4]]){
  let moved=0,still=0;
  for(let y=8;y<88;y++){moved=Math.max(moved,Math.abs(b[y*96+x]-a[(y+d)*96+x]));still=Math.max(still,Math.abs(b[y*96+x]-a[y*96+x]));}
  assert(moved<=3&&still===255,x+' '+moved+' '+still);
}
// Each cell samples the source where its dot sits: a dark band that follows
// the same wave prints solid rows of dots with no gaps.
const band={width:192,height:112,luma:new Uint8Array(192*112).fill(255)};
for(let x=0;x<192;x++){const off=8*Math.sin(2*Math.PI*x/48);for(let y=0;y<112;y++)if(Math.abs(y+.5-56+off)<6)band.luma[y*192+x]=0;}
const waved=mask(band,{spacing:16,angle:0,wave:50,waveLength:48});
for(let ci=0;ci<12;ci++){
  // The dot of cell row 3 sits 8 sin(...) px above its row; it prints big.
  const off=Math.round(8*Math.sin(2*Math.PI*(ci*16+8)/48));let ink=0;
  for(let y=48-off;y<64-off;y++)for(let x=ci*16;x<ci*16+16;x++)ink+=waved[y*192+x];
  assert(ink>255*256*.65,ci+' '+ink/255);
}
console.log('PASS rows of dots bend with the wave, and cells read the source where they print');

const layer={mode:'layer',width:257,height:41};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:4,width:88,height:29};
for(const options of [{wave:80,waveLength:25,spacing:5.5,angle:25},{wave:40,waveLength:90,spacing:9,angle:70,jitter:40,hybrid:10,twist:60,dotShape:'hex'},{wave:100,waveLength:10,spacing:3,angle:45}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
  }
}
console.log('PASS Dot Wave crops match full renders, fine screens, jitter, hybrid and twist included');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  u.screenMode.selectedIndex=3;u.screenMode.fire('change');assert.equal(u.waveControls.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.waveControls.style.display,'flex');
  u.waveN.value='30';u.waveN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{wave:30}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Classic 5px 45° W30/40');
  u.reset.fire();assert.equal(u.waveN.value,'0');
  console.log('PASS the wave sliders show for Classic Dot, drive the preview and layer name, and Reset clears them');
})().catch(e=>{console.error(e);process.exitCode=1;});
