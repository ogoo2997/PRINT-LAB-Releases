'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,wait}=require('./fixtures/panel');
// Punch Holes (v0.6.73): two or three ring-binder holes along one long
// edge, ripped out to the edge past 50 %, through the ink and the paper,
// placed by the sheet seed.
const sheetOf=(W,H)=>({mode:'layer',width:W,height:H,luma:new Uint8Array(W*H).fill(20),alpha:new Uint8Array(W*H).fill(255)});
const maskOf=(src,o)=>e.renderMask(src,e.settings({screen:'solid',...o})).data;
// PU1: below 50 % the holes stay round, in a row along one long edge.
for(const [W,H] of [[300,240],[240,300]]){
  const src=sheetOf(W,H),n=W*H,solid=maskOf(src,{});
  for(const sheetSeed of [1,2,3,4,5,6]){
    const o={punch:40,sheetSeed},m=maskOf(src,o);
    let changed=0,near=[0,0,0,0];const along=new Set();
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const k=y*W+x;if(m[k]===solid[k])continue;
      assert(m[k]<solid[k]);changed++;
      const d=[x,W-1-x,y,H-1-y];
      // Within a tenth of the short side of one edge, never at a corner.
      const e0=d.indexOf(Math.min(...d));near[e0]++;
      assert(d[e0]<Math.min(W,H)*.1,'hole far from the edge '+d[e0]);
      const t=W<=H?y:x;assert(t>Math.max(W,H)*.1&&t<Math.max(W,H)*.9,'hole near a corner');
      along.add(t);
    }
    assert(changed>40&&changed<1500,'changed '+changed);
    // One long edge only: the left or right of a portrait sheet, the top or
    // bottom of a landscape one.
    const used=near.map((v,i)=>v?i:-1).filter(i=>i>=0);
    assert.equal(used.length,1);assert(W<=H?used[0]<2:used[0]>=2,'edge '+used[0]);
    const ts=[...along].sort((a,b)=>a-b);let groups=1;for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>10)groups++;
    assert(groups===2||groups===3,'two or three separate holes, not '+groups);
    assert(Buffer.from(maskOf(src,{...o,inkSeed:7})).equals(Buffer.from(m)),'placed by the sheet seed, not the ink seed');
  }
  assert(!Buffer.from(maskOf(src,{punch:40,sheetSeed:1})).equals(Buffer.from(maskOf(src,{punch:40,sheetSeed:2}))));
}
assert(e.hasTransfer(e.settings({punch:1})));
assert.equal(e.settings({punch:150}).punch,100);assert.equal(e.settings({punch:-3}).punch,0);
// A crop matches.
{
  const src=sheetOf(300,240),o={screen:'solid',punch:100,sheetSeed:3},full=e.render(src,o).data,crop=e.render(src,o,{left:0,top:0,width:300,height:40}).data;
  for(let k=0;k<300*40*3;k++)assert.equal(crop[k],full[k]);
}
console.log('PASS Punch Holes put two or three round holes along one long edge, by the sheet seed');
// PU2: past 50 % holes rip out to the edge, through the paper too.
{
  const W=300,H=240,src=sheetOf(W,H),n=W*H;let ripped=0;
  for(const sheetSeed of [1,2,3,4,5,6,7,8]){
    const o={punch:100,sheetSeed},mask=e.paperTear(src,o),ink=maskOf(src,o);
    let edge=0;for(let x=0;x<W;x++){if(mask[x]===0)edge++;if(mask[(H-1)*W+x]===0)edge++;}
    if(edge)ripped++;
    for(let k=0;k<n;k++)if(mask[k]===0)assert.equal(ink[k],0,'no ink where the paper is gone');
    const both=e.paperTear(src,{...o,pins:80,torn:30}),pins=e.paperTear(src,{pins:80,torn:30,sheetSeed});
    for(let k=0;k<n;k++)assert.equal(both[k],Math.min(mask[k],pins[k]));
    const frame=e.tearFrame(e.render(src,{screen:'solid',...o,paper:'#E8D5AE'}),src,{},{...o,paper:'#E8D5AE'});
    for(let k=0;k<n;k++)if(mask[k]===0)assert.deepEqual([...frame.data.slice(3*k,3*k+3)],[255,255,255]);
  }
  assert(ripped>=5,'ripped '+ripped);
  // At 40 % nothing reaches the edge.
  for(const sheetSeed of [1,2,3,4,5,6,7,8]){const mask=e.paperTear(src,{punch:40,sheetSeed});for(let x=0;x<W;x++){assert.equal(mask[x],255);assert.equal(mask[(H-1)*W+x],255);}}
  assert.equal(e.paperTear(src,{}),null);
}
console.log('PASS Past 50 % punch holes rip out to the edge, through the ink and the paper, and combine with pins and the torn edge');
// PU3: CMYK and Gradient Map plates are empty in the holes.
{
  const W=300,H=240,n=W*H,flat=sheetOf(W,H),color={...flat,color:{left:0,top:0,width:W,height:H,data:new Uint8Array(3*n).fill(60)}};
  const mask=e.paperTear(flat,{punch:100,inkSeed:2});
  const plates=e.processMasks(color,e.cmykPreset('Classic').inks.map(q=>({...q,punch:100,inkSeed:2})),100);
  const g=e.gradientMasks(flat,{punch:100}),gmask=e.paperTear(flat,{punch:100,inkSeed:1});
  let holes=0;
  for(let k=0;k<n;k++){
    if(mask[k]===0){holes++;for(const {result} of plates)assert.equal(result.data[k],0);}
    if(gmask[k]===0)for(let i=0;i<3;i++)assert.equal(g[i].result.data[k],0);
  }
  assert(holes>40);
}
console.log('PASS CMYK plates and Gradient Map fills are empty in the punch holes');
// PU4: the panel puts it under Pin Holes in all three places and cuts the
// editable Paper with it.
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*41%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  u.paper.value='#deb981';u.paper.fire('change');u.paperDone.fire();
  u.punchN.value='100';u.punchN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  for(let i=0;i<400&&u.previewState.textContent;i++)await wait(5);
  output(u,1);await u.apply.fire();
  const paper=f.state.layers.findLast(l=>l.name==='Paper');
  assert(paper.hasUserMask);assert.deepEqual([...paper.mask],[...e.paperTear({width:w,height:h},{punch:100,inkSeed:1})]);
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.cmykPunchN.value='30';u.cmykPunchN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  u.mappunchN.value='30';u.mappunchN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  console.log('PASS Punch Holes sit under Pin Holes in all three places and cut the editable Paper');
})().catch(err=>{console.error(err);process.exitCode=1;});
