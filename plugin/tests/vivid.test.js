'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load,wait}=require('./fixtures/panel');
// Vivid: bright process inks, fine 4.5 px dots, standard angles and 70%
// black generation. Each call returns fresh plates.
const vivid=e.cmykPreset('Vivid');
assert.equal(vivid.black,70);
assert.deepEqual(vivid.inks.map(p=>p.ink),['#00AEEF','#FF1F8E','#FFF200','#231F20']);
assert.deepEqual(vivid.inks.map(p=>p.angle),[15,75,0,45]);
assert.deepEqual(vivid.inks.map(p=>p.density),[108,110,106,96]);
for(const p of vivid.inks){assert.deepEqual(p,e.settings(p));assert.deepEqual([p.spacing,p.contrast,p.gamma],[4.5,18,96]);}
vivid.inks[0].ink='#000000';assert.equal(e.cmykPreset('Vivid').inks[0].ink,'#00AEEF');
// A colour wheel strip prints more saturated than Classic on average.
const w=60,h=24,n=w*h,data=new Uint8Array(3*n);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=3*(y*w+x),t=x/w*6,f=t%1,s=[[1,f,0],[1-f,1,0],[0,1,f],[0,1-f,1],[f,0,1],[1,0,1-f]][Math.floor(t)];
  for(let c=0;c<3;c++)data[k+c]=Math.round(255*(.15+.7*s[c]));
}
const luma=new Uint8Array(n);for(let i=0;i<n;i++)luma[i]=Math.round(.299*data[3*i]+.587*data[3*i+1]+.114*data[3*i+2]);
const src={mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:w,height:h,data}};
function chroma(preset){
  const out=e.renderCmyk(src,preset.inks,preset.black).data;let sum=0;
  for(let i=0;i<n;i++){const r=out[3*i],g=out[3*i+1],b=out[3*i+2];sum+=Math.max(r,g,b)-Math.min(r,g,b);}
  return sum/n;
}
const bright=chroma(e.cmykPreset('Vivid')),classic=chroma(e.cmykPreset('Classic'));
assert(bright>classic*1.05,'Vivid chroma '+bright.toFixed(1)+' vs Classic '+classic.toFixed(1));
console.log('PASS Vivid has bright inks, fine dots, 70% black and prints more saturated than Classic');

const make=()=>fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}});
function active(u,name){for(const key of ['Classic','Vintage','Graphic','Newsprint','Vivid','Custom'])assert.equal(u['preset'+key].attributes['aria-pressed'],String(key===name),key);}
(async()=>{
  const f=make(),u=f.els;
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.presetVivid.fire('keydown',{key:'Enter'});active(u,'Vivid');
  assert.equal(u.presetVivid.textContent,'✓ Vivid');
  assert.deepEqual([u.spacingN.value,u.blackGenN.value,u.ink.value],['4.5','70','#00AEEF']);
  u.process1.fire();assert.deepEqual([u.ink.value,u.densityN.value],['#FF1F8E','110']);
  u.densityN.value='90';u.densityN.fire('change');active(u,'Custom');
  u.reset.fire();active(u,'Vivid');assert.equal(u.densityN.value,'110');
  await load(f);await u.apply.fire();
  for(let i=0;i<50&&!f.state.layers.some(l=>l.name==='PRINT LAB — CMYK Vivid');i++)await wait(5);
  assert(f.state.layers.some(l=>l.name==='PRINT LAB — CMYK Vivid'),'editable group is named Vivid');
  assert.deepEqual(f.stats.commits,[true]);
  console.log('PASS the Vivid button marks itself, Reset returns a plate to Vivid and the editable group is named Vivid');
})().catch(err=>{console.error(err);process.exitCode=1;});
