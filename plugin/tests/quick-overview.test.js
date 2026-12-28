'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,wait}=require('./fixtures/panel');
async function settle(f){
  for(let i=0;i<2000&&!/Preview ready/.test(f.els.status.textContent);i++)await wait(5);
  for(let i=0;i<400&&f.els.previewState.textContent;i++)await wait(5);
  assert.equal(f.els.previewState.textContent,'');
}
// Large documents show a live view on a whole-number reduction first, then the
// full 1280 px frame (v0.6.179; before, some screens showed 480 px first).
// Small documents render once.
(async()=>{
  // Engine: a coarse Two Color overview is drawn at the output size, close
  // to the reduced full-resolution proof; plates it can't draw small, and
  // views without the flag, keep the exact proof.
  {
    const W=1200,H=800,n=W*H,luma=new Uint8Array(n);
    for(let i=0;i<n;i++)luma[i]=((i%W)/6+(i/W|0)/4)%256|0;
    const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255)};
    const spec={left:0,top:0,width:W,height:H,outWidth:240,outHeight:160};
    const fine=e.renderPair(src,e.pairPreset('Misprint'),spec),coarse=e.renderPair(src,e.pairPreset('Misprint'),{...spec,coarse:true});
    assert.equal(coarse.data.length,240*160*3);
    let sum=0;for(let i=0;i<fine.data.length;i++)sum+=Math.abs(fine.data[i]-coarse.data[i]);
    assert(sum/fine.data.length<12,'mean '+sum/fine.data.length);
    assert(!Buffer.from(fine.data).equals(Buffer.from(coarse.data)));
    const worn=e.pairPreset('Misprint').map(q=>({...q,mottle:20}));
    assert(Buffer.from(e.renderPair(src,worn,{...spec,coarse:true}).data).equals(Buffer.from(e.renderPair(src,worn,spec).data)));
    const full={left:0,top:0,width:W,height:H};
    assert(Buffer.from(e.renderPair(src,e.pairPreset('Pop'),{...full,coarse:true}).data).equals(Buffer.from(e.renderPair(src,e.pairPreset('Pop'),full).data)));
    assert(e.coarsePlate(e.settings({screen:'dot'})));assert(!e.coarsePlate(e.settings({screen:'grain'})));assert(!e.coarsePlate(e.settings({torn:5})));
    console.log('PASS a coarse Two Color overview stays close to the exact proof, and textured plates or full-size views keep the exact proof');
  }
  const W=2400,H=1500,data=new Uint8Array(W*H*3);
  for(let i=0;i<data.length;i++)data[i]=(i*37+(i>>11))%256;
  const f=fixture({selection:true,width:W,height:H,pixels:{w:W,h:H,n:3,data}}),u=f.els;
  await f.els.load.fire();await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  // The final frame is the full overview, not the placeholder.
  assert.equal(f.stats.preview.length,1280*800*3);
  f.stats.sizes.length=0;
  u.spacingN.value='7';u.spacingN.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  console.log('PASS a large dot screen shows a live view of 600 px, then the full 1280 px frame');
  // Since v0.6.96 ink texture shows the quick overview too: the placeholder
  // leaves the texture out, and the full frame brings it in.
  f.stats.sizes.length=0;
  u.mottleN.value='20';u.mottleN.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  assert.equal(f.stats.preview.length,1280*800*3);
  u.mottleN.value='0';u.mottleN.fire('change');await wait(200);await settle(f);
  f.stats.sizes.length=0;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  // CMYK press textures leave the placeholder too, so it stays quick.
  f.stats.sizes.length=0;
  u.bleedN.value='30';u.bleedN.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  u.bleedN.value='0';u.bleedN.fire('change');await wait(200);await settle(f);
  // Two Color shows it as well.
  f.stats.sizes.length=0;
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  // Textured Two Color plates get it too (v0.6.97).
  f.stats.sizes.length=0;
  u.mottleN.value='25';u.mottleN.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  u.mottleN.value='0';u.mottleN.fire('change');await wait(200);await settle(f);
  f.stats.sizes.length=0;
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');await wait(200);await settle(f);
  assert.deepEqual(f.stats.sizes,[600,1280]);
  console.log('PASS ink texture, CMYK, Two Color and Gradient Map show the live view first');

  const g=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}});
  await g.els.load.fire();await settle(g);
  assert.deepEqual(g.stats.sizes,[20]);
  console.log('PASS small documents render one frame');
})().catch(err=>{console.error(err);process.exitCode=1;});
