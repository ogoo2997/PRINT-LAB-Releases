'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,load}=require('./fixtures/panel');
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
// Concentric and Sunburst keep their ink when the stripes slide.
for(const screen of ['circle','ray'])for(const l of [40,128,220])for(const edge of [50,100]){
  const src={width:300,height:300,luma:new Uint8Array(90000).fill(l)},o={screen,spacing:9,rays:90,contrast:0};
  const a=mean(e.renderMask(src,{...o,lineEdge:edge}).data),b=mean(e.renderMask(src,o).data);
  assert(Math.abs(a-b)<.004,screen+' '+l+' '+edge+' '+a+' '+b);
}
// 0 is the old screen.
const ramp={width:240,height:60,luma:Uint8Array.from({length:14400},(_,i)=>i%240*255/239|0)};
for(const screen of ['circle','ray'])assert.deepEqual(e.renderMask(ramp,{screen,lineEdge:0}).data,e.renderMask(ramp,{screen}).data);
console.log('PASS Line Edge keeps Concentric and Sunburst ink and is the old screen at 0');

// Concentric at 100: along a radius through a light and a dark band each
// ring starts at the same inner radius.
const W=200,luma=new Uint8Array(W*W);for(let y=0;y<W;y++)for(let x=0;x<W;x++)luma[y*W+x]=y<100?200:60;
const runs=(edge,y)=>{const m=e.renderMask({width:W,height:W,luma},{screen:'circle',spacing:10,contrast:0,centerX:0,centerY:50,lineEdge:edge}).data,r=[];let s=-1;
  for(let x=0;x<W;x++){const ink=m[y*W+x]>127;if(ink&&s<0)s=x;if(!ink&&s>=0){r.push([s,x-1]);s=-1;}}return r.filter(([a])=>a>5&&a<W-15);};
const light=runs(100,99),dark=runs(100,101);
assert(light.length>=5,JSON.stringify(light));
for(const [a,b] of light){const d=dark.find(([c,f])=>c<=b&&f>=a);assert(d&&Math.abs(d[0]-a)<=1,JSON.stringify([light,dark]));}
console.log('PASS at 100 every ring grows outwards from the same inner edge');

(async()=>{
  const src={width:20,height:16,luma:new Uint8Array(320).fill(200),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:new Uint8Array(960).fill(200)}}),u=f.els;
  await load(f);
  u.screenToggle.fire();
  const order=['dot','solid','line','grain','threshold','pair','gradient','cmyk','dither','thermal','print','xerox','hatch','circle','ray','stipple'];
  for(const [screen,shown] of [['line','flex'],['dot','none'],['hatch','none'],['circle','flex'],['ray','flex'],['stipple','none']]){
    u.screenMode.selectedIndex=order.indexOf(screen);u.screenMode.fire('change');
    assert.equal(u.edgeControls.style.display,shown,screen);
    assert.equal(u.dashControls.style.display,screen==='line'?'flex':'none',screen);
  }
  u.screenMode.selectedIndex=order.indexOf('circle');u.screenMode.fire('change');
  u.lineEdgeN.value='70';u.lineEdgeN.fire('change');
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'circle',lineEdge:70}).data]);
  await u.apply.fire();
  assert.match(f.aboveSource().name,/^PRINT LAB — Concentric 5px C50\/50 Edge70$/);
  u.reset.fire();assert.equal(u.lineEdgeN.value,'0');
  // Two Color plates show it for line, ring and ray plates.
  u.screenMode.selectedIndex=5;u.screenMode.fire('change');await load(f);
  const plates=['dot','line','grain','stipple','circle','ray','hatch','dither'];
  for(const [screen,shown] of [['dot','none'],['line','flex'],['circle','flex'],['ray','flex'],['hatch','none']]){
    u.plateScreen.selectedIndex=plates.indexOf(screen);u.plateScreen.fire('change');
    assert.equal(u.edgeControls.style.display,shown,'plate '+screen);
  }
  console.log('PASS the Line Edge slider shows for Line, Concentric and Sunburst, drives the preview and name, and Reset returns to 0');
})().catch(e=>{console.error(e);process.exitCode=1;});
