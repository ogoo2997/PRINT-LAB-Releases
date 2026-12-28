'use strict';
const assert=require('node:assert/strict');
const {fixture,load}=require('./fixtures/panel');
(async()=>{
  const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
  const f=fixture({selection:true,pixels:{w,h,n:3,data}}),u=f.els;
  await load(f);
  // Keep holds Classic Dot, so every Random Look picks a dot shape.
  const shapes=['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle'];
  const option={ellipse:['ellipseStretchN',105,200],ring:['ringSizeN',12,36],cross:['crossThinN',2,6],star:['starPointN',2,6],square:['squareRoundN',0,90],diamond:['diamondRoundN',0,90],hex:['hexRoundN',0,90]};
  const rows={ellipse:'ellipseRow',ring:'ringRow',cross:'crossRow',star:'starRow',square:'squareRow',diamond:'diamondRow',hex:'hexRow',triangle:'triangleRow'};
  u.styleLockScreen.fire();
  const seen={};
  for(let k=0;k<400;k++){
    u.lookRandom.fire();
    const shape=shapes[u.dotShape.selectedIndex];assert(shape,String(u.dotShape.selectedIndex));
    for(const [s,row] of Object.entries(rows))assert.equal(u[row].style.display,s===shape?'flex':'none',shape+' '+row);
    const value=shape==='triangle'?u.triangleFlip.attributes['aria-pressed']:option[shape]?u[option[shape][0]].value:null;
    if(value===null)continue;
    if(option[shape]){const n=Number(value);assert(n>=option[shape][1]&&n<=option[shape][2],shape+' '+value);}
    (seen[shape]=seen[shape]||new Set()).add(value);
  }
  for(const shape of [...Object.keys(option),'triangle'])assert(seen[shape]&&seen[shape].size>=2,shape+' '+(seen[shape]?[...seen[shape]].join():'never'));
  console.log('PASS Random Look varies each dot shape\'s own option and shows only its row');
  // Two Color plates can be triangles too, with or without Alternate.
  u.styleLockScreen.fire();
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  let triangles=0;
  // About 1 in 25 Random Two Color draws has a triangle plate; keep drawing
  // until one shows, with a bound far past any plausible run.
  for(let k=0;k<2000&&!triangles;k++){
    u.lookRandom.fire();
    for(const plate of ['plateA','plateB']){u[plate].fire();if(u.plateScreen.selectedIndex===0&&shapes[u.dotShape.selectedIndex]==='triangle'){triangles++;assert.equal(u.triangleRow.style.display,'flex');}}
  }
  assert(triangles>0,'no triangle plate');
  console.log('PASS Random Two Color can pick triangle plates');
})().catch(e=>{console.error(e);process.exitCode=1;});
