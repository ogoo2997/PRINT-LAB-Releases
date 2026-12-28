'use strict';
// Every single screen against every recent option set: values stay in
// range, crops match full renders and reduced overviews keep their size.
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const W=181,H=67;
const layer={mode:'layer',width:W,height:H};
layer.luma=Uint8Array.from({length:W*H},(_,i)=>((i%W)*1.4+Math.floor(i/W)*2.1)%256|0);
layer.alpha=Uint8Array.from({length:W*H},(_,i)=>i%W<6?0:i%17===0?128:255);
const screens=['dot','solid','line','grain','threshold','dither','thermal','print','xerox','hatch','circle','ray','stipple'];
const extras=[{},{invert:true,posterize:4,minDot:8,dotGain:15},{jitter:70,dotShape:'euclid'},{dotShape:'ring',spacing:9},{dash:60,relief:50,wave:30},
  {hatchAngle:40,hatchLayers:2},{ditherPattern:'cluster'},{ditherPattern:'atkinson',ditherCell:2},{ditherPattern:'floyd'},{grainStretch:4},{arms:2},
  {stippleSeed:77,spacing:3},{mottle:30,bleed:20,ghost:20,slur:20,dropout:10}];
const view={left:37,top:11,width:70,height:33},overview={left:0,top:0,width:W,height:H,outWidth:60,outHeight:22};
let count=0;
for(const screen of screens)for(const extra of extras){
  const opts={screen,...extra},label=JSON.stringify(opts);
  const full=e.render(layer,opts),mask=e.renderMask(layer,opts);
  assert.equal(full.data.length,W*H*3,label);assert.equal(mask.data.length,W*H,label);
  const crop=e.renderPreview(layer,opts,view);
  for(let y=0;y<view.height;y++){
    const i=3*((view.top+y)*W+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width),label);
  }
  const small=e.renderPreview(layer,opts,overview);
  assert.equal(small.width,60,label);assert.equal(small.height,22,label);
  // Ink texture may spread ink a few pixels; every other option keeps the
  // transparent margin clear.
  if(!extra.mottle)for(let y=0;y<H;y++)for(let x=0;x<6;x++)assert.equal(mask.data[y*W+x],0,label);
  count++;
}
console.log(`PASS ${count} screen and option combinations render at full size, crop exactly and keep transparent margins clear without ink texture`);

// Two Color and CMYK with plate options on alternate plates.
const n=W*H,data=Uint8Array.from({length:n*3},(_,i)=>(i*29+(i%3)*80)%256);
const src={...layer,color:{left:0,top:0,width:W,height:H,data}};
const plateView={left:23,top:9,width:50,height:30};
let plateCount=0;
for(const mod of [{},{screen:'line',dash:50,relief:40,wave:20},{screen:'grain'},{screen:'stipple'},{jitter:60,dotShape:'ring'},{minDot:10,posterize:3,dotGain:12},{screen:'hatch'}]){
  const inks=e.cmykDefaults().map((p,i)=>({...p,...(i%2?mod:{})}));
  const plates=e.pairDefaults().map((p,i)=>({...p,...(i?mod:{})}));
  for(const [full,crop] of [[e.renderCmyk(src,inks,100),e.renderCmyk(src,inks,100,plateView)],[e.renderPair(src,plates),e.renderPair(src,plates,plateView)]]){
    for(let y=0;y<plateView.height;y++){
      const i=3*((plateView.top+y)*W+plateView.left),j=3*y*plateView.width;
      assert.deepEqual(crop.data.subarray(j,j+3*plateView.width),full.data.subarray(i,i+3*plateView.width),JSON.stringify(mod));
    }
  }
  plateCount++;
}
console.log(`PASS ${plateCount} plate option sets crop exactly in Two Color and CMYK`);
