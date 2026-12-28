'use strict';
const assert=require('node:assert/strict');
const {fixture}=require('./fixtures/panel');
const e=require('../engine/halftone');
// Misprint keeps A on register and moves B 4 px right and 3 px down.
const [a,b]=e.pairPreset('Misprint');
assert.deepEqual([a.offsetX,a.offsetY,b.offsetX,b.offsetY],[0,0,4,3]);
assert.deepEqual([a.ink,b.ink,a.spacing,b.spacing],['#F15060','#0078BF',6,6]);
assert.deepEqual(e.pairPreset('Pop').map(p=>p.offsetY),[0,0]);
// A solid square: plate B lands 4 px right and 3 px down, so a blue rim
// prints past the right and bottom edges, and A shows alone along the left
// and top edges. Registered, both rims nearly vanish.
const width=40,height=30,n=width*height,luma=new Uint8Array(n).fill(255);
for(let y=8;y<22;y++)for(let x=10;x<30;x++)luma[y*width+x]=0;
const src={mode:'layer',width,height,luma,alpha:new Uint8Array(n).fill(255)};
const registered=e.pairPreset('Misprint');registered[1].offsetX=registered[1].offsetY=0;
function rims(plates){
  const d=e.renderPair(src,plates).data;
  const count=(x0,x1,y0,y1,f)=>{let c=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const k=3*(y*width+x);if(f(d[k],d[k+2]))c++;}return c;};
  const blue=(r,b)=>b>r+40&&r<120,red=(r,b)=>r>b+40;
  return {d,right:count(31,36,11,21,blue),bottom:count(14,30,23,27,blue),left:count(10,14,11,19,red),top:count(13,30,8,11,red)};
}
const off=rims(e.pairPreset('Misprint')),on=rims(registered);
assert(off.right>=3*on.right&&off.right>=8,'blue rim on the right: '+off.right+' vs '+on.right);
assert(off.bottom>=3*on.bottom&&off.bottom>=12,'blue rim below: '+off.bottom+' vs '+on.bottom);
assert(off.left>=3*on.left&&off.left>=20,'vermilion along the left: '+off.left+' vs '+on.left);
assert(off.top>on.top+10,'vermilion along the top: '+off.top+' vs '+on.top);
assert.deepEqual([...off.d.slice(0,3)],[255,255,255]);
assert.notDeepEqual(off.d,on.d);
console.log('PASS Misprint shifts plate B 4 px right and 3 px down, leaving a vermilion and a blue rim');

const set=(el,v)=>{el.value=String(v);el.fire('change');};
const f=fixture({selection:true}),u=f.els;
u.screenMode.selectedIndex=5;u.screenMode.fire('change');
u.pairMisprint.fire('keydown',{key:' '});
assert.equal(u.pairMisprint.attributes['aria-pressed'],'true');
assert.equal(u.pairMisprint.textContent,'✓ Misprint');
assert.deepEqual([u.ink.value,u.offsetX.value,u.offsetY.value],['#F15060','0','0']);
u.plateB.fire();
assert.deepEqual([u.ink.value,u.offsetX.value,u.offsetY.value],['#0078BF','4','3']);
set(u.offsetY,0);assert.equal(u.pairMisprint.attributes['aria-pressed'],'false');
u.reset.fire();
assert.deepEqual([u.offsetX.value,u.offsetY.value],['4','3']);
assert.equal(u.pairMisprint.attributes['aria-pressed'],'true');
console.log('PASS the Misprint button marks itself, shows both offsets on plate B and Reset B returns to them');
