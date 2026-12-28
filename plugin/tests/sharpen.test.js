'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,html}=require('./fixtures/panel');
assert.equal(e.settings({sharpen:150}).sharpen,100);assert.equal(e.settings({sharpen:-80}).sharpen,-50);
// The engine output equals the plain screen of a hand-sharpened source:
// l + sharpen/50 (l - mean of the clipped 5 x 5 box), rounded and clamped.
const W=67,H=43,luma=Uint8Array.from({length:W*H},(_,i)=>{const x=i%W,y=i/W|0;return Math.round(128+90*Math.sin(x/5)*Math.cos(y/7));});
const src={width:W,height:H,luma};
function manual(amount){
  const out=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let s=0,n=0;
    for(let yy=Math.max(0,y-2);yy<=Math.min(H-1,y+2);yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(W-1,x+2);xx++){s+=luma[yy*W+xx];n++;}
    const l=luma[y*W+x];out[y*W+x]=Math.max(0,Math.min(255,Math.round(l+amount/50*(l-s/n))));
  }
  return {width:W,height:H,luma:out};
}
for(const amount of [30,100])for(const screen of ['dot','line','grain','threshold','dither','stipple']){
  const p={screen,ditherPattern:'floyd'};
  assert.deepEqual(e.renderMask(src,{...p,sharpen:amount}).data,e.renderMask(manual(amount),p).data,screen+' '+amount);
}
assert.deepEqual(e.renderMask(src,{sharpen:0}).data,e.renderMask(src,{}).data);
const flat={width:30,height:30,luma:new Uint8Array(900).fill(90)};
assert.deepEqual(e.renderMask(flat,{sharpen:100}).data,e.renderMask(flat,{}).data);
console.log('PASS Sharpen equals an unsharp mask of the source before every screen, and leaves 0 and flat areas unchanged');
const layer={mode:'layer',width:257,height:61};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>((i*37)%256+(i>>4))%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:99,top:24,width:88,height:29};
for(const options of [{sharpen:60,spacing:6},{screen:'dither',ditherPattern:'atkinson',sharpen:80,mottle:30}]){
  const full=e.render(layer,options),crop=e.renderPreview(layer,options,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),JSON.stringify(options));
  }
}
// Two Color plates sharpen on their own; CMYK plates ignore it.
const [A,B]=e.pairPreset('Classic');
assert.notDeepEqual(e.renderPair(src,[{...A,sharpen:70},B]).data,e.renderPair(src,[A,B]).data);
const csrc={...src,alpha:new Uint8Array(W*H).fill(255)},inks=e.cmykDefaults();
assert.deepEqual(e.processMasks(csrc,inks.map(i=>({...i,sharpen:90}))).map(m=>m.result.data),e.processMasks(csrc,inks).map(m=>m.result.data));
console.log('PASS Sharpen crops match full renders, Two Color plates sharpen separately, CMYK plates ignore it');
(async()=>{
  assert.match(html,/id="autoLevels"[^]*id="sharpen"[^]*id="contrast"/);
  const f=fixture({selection:true}),u=f.els;
  await load(f);
  u.sharpenN.value='45';u.sharpenN.fire('change');assert.equal(u.sharpen.value,45);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.sharpenRow.style.display,'none');
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');assert.equal(u.sharpenRow.style.display,'flex');assert.equal(u.sharpenN.value,'45');
  u.reset.fire();assert.equal(u.sharpenN.value,'0');
  console.log('PASS the Sharpen slider is kept per screen, hides for CMYK, and Reset clears it');
})().catch(e=>{console.error(e);process.exitCode=1;});
