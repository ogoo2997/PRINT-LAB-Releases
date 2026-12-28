'use strict';
// v0.6.172: the controls used every day stay in sight, the rest wait in a box
// at the end of their section and open by themselves when they are in use.
const assert=require('node:assert/strict');
const {fixture,load,wait,html,read}=require('./fixtures/panel');
const boxes={
  screenMore:['jitter','hybrid','twist','wave','waveLength','gradient','gradientAngle','organic','dash','relief','engrave','thread','contour','lineEdge'],
  toneMore:['film','simplify','dotGain','minDot','posterize','maxInk'],
  textureMore:['slur','hickey','scum','hollow','edgeLoss','fabric','impress'],
  sheetMore:['pins','punch','dogEar','tape','marks','thumb'],
  cmykSheetMore:['cmykPins','cmykPunch','cmykDogEar','cmykTape','cmykMarks','cmykThumb'],
  mapSheetMore:['mappins','mappunch','mapdogEar','maptape','mapmarks','mapthumb']
};
const parents={},stack=[];
for(const [tag] of html.matchAll(/<\/?(?:div|sp-slider|sp-dropdown|sp-button|sp-textfield)\b[^>]*>/g)){
  if(tag.startsWith('</')){stack.pop();continue;}
  const id=/\bid="([^"]+)"/.exec(tag)?.[1];if(id)parents[id]=stack.slice();stack.push(id);
}
for(const [box,ids] of Object.entries(boxes)){
  for(const id of ids){assert(parents[id].includes(box),id);assert(parents[id+'N'].includes(box),id);}
  assert.match(html,new RegExp('id="'+box+'Toggle"[^>]*role="button"[^>]*tabindex="0"[^>]*aria-expanded="false"[^>]*aria-controls="'+box+'"'));
  const inside=Object.keys(parents).filter(id=>parents[id].includes(box)&&html.includes('<sp-slider id="'+id+'"'));
  assert.deepEqual(inside.sort(),ids.slice().sort(),box+' holds nothing else');
}
const css=read('styles.css');
for(const id of ['jitterControls','waveControls','gradientControls','dashControls','edgeControls'])
  assert(css.split('\n').some(l=>l.includes('#'+id+',')&&l.includes('flex-direction:column')),id+' stacks its lines');
assert.match(css,/\.moreBox\{display:none;flex-direction:column/);
console.log('PASS every rarely used control sits in the box of its own section');

const w=20,h=16,data=Uint8Array.from({length:w*h*3},(_,i)=>i*47%256);
const kept=new Map(),localStorage={getItem:k=>kept.has(k)?kept.get(k):null,setItem:(k,v)=>kept.set(k,String(v))};
const make=()=>fixture({selection:true,localStorage,pixels:{w,h,n:3,data}});
const set=(u,id,n)=>{u[id].value=String(n);u[id].fire('change');};
const seen=(u,box,open,dot)=>{
  assert.equal(u[box].style.display,open?'flex':'none',box);
  assert.equal(u[box+'Toggle'].attributes['aria-expanded'],String(open),box);
  if(open)assert.equal(u[box+'Toggle'].textContent,'▴ 收起');
  else{assert.match(u[box+'Toggle'].textContent,/^▾ 更多/);assert.equal(/•/.test(u[box+'Toggle'].textContent),!!dot,box);}
};
const settle=async f=>{for(let i=0;i<200&&f.els.previewState.textContent;i++)await wait(5);};
(async()=>{
  const f=make(),u=f.els;await load(f);
  for(const [toggle,box] of [['screenToggle','screenMore'],['toneToggle','toneMore'],['transferToggle','textureMore'],['sheetToggle','sheetMore']]){u[toggle].fire();seen(u,box,false);}
  const before=Buffer.from(f.stats.preview);

  // Opening and closing a box draws nothing and changes nothing.
  const encodes=f.stats.encodes;
  u.toneToggle.fire();u.toneMoreToggle.fire();seen(u,'toneMore',true);assert.equal(kept.get('printlab.more'),'tone');
  u.toneMoreToggle.fire();seen(u,'toneMore',false);
  await wait(40);assert.equal(f.stats.encodes,encodes);assert(before.equals(Buffer.from(f.stats.preview)));
  console.log('PASS boxes start closed, open and close, and leave the picture alone');

  // In use: open by itself; back at zero it stays until the section opens again.
  u.screenToggle.fire();
  set(u,'jitter',40);await settle(f);seen(u,'screenMore',true);
  set(u,'jitter',0);await settle(f);seen(u,'screenMore',true);
  u.screenToggle.fire();u.screenToggle.fire();seen(u,'screenMore',false);
  // Closed by hand while in use: the dot says so.
  set(u,'jitter',40);await settle(f);u.screenMoreToggle.fire();seen(u,'screenMore',false,true);
  set(u,'jitter',0);await settle(f);
  u.toneToggle.fire();u.toneMoreToggle.fire();set(u,'maxInk',80);await settle(f);u.toneMoreToggle.fire();seen(u,'toneMore',false,true);
  set(u,'maxInk',100);await settle(f);seen(u,'toneMore',false);
  console.log('PASS a box opens for what is in use and marks what it hides');

  // Shaping controls appear with the control they shape.
  for(const [row,by] of [['gradientAngleRow','gradient'],['localRadiusRow','localContrast'],['tonerSeedRow','toner'],['waveLengthRow','wave']]){
    assert.equal(u[row].style.display,'none',row);set(u,by,30);await settle(f);assert.equal(u[row].style.display,'flex',row);
    set(u,by,0);await settle(f);assert.equal(u[row].style.display,'none',row);
  }
  // A screen with none of these has no button at all.
  u.screenMode.selectedIndex=[...html.match(/<sp-dropdown id="screenMode"[^]*?<\/sp-dropdown>/)[0].matchAll(/<sp-menu-item[^>]*>([^<]+)/g)].findIndex(m=>/點描/.test(m[1]));
  u.screenMode.fire('change');await settle(f);
  assert.equal(u.screenMoreToggle.style.display,'none');assert.equal(u.screenMore.style.display,'none');
  console.log('PASS helpers follow their control and an empty box has no button');

  // The three sheets share one choice, and a box left open is open next time.
  u.sheetToggle.fire();u.sheetMoreToggle.fire();
  for(const box of ['sheetMore','cmykSheetMore','mapSheetMore'])seen(u,box,true);
  const g=make();await load(g);g.els.sheetToggle.fire();seen(g.els,'sheetMore',true);
  g.els.sheetMoreToggle.fire();seen(g.els,'sheetMore',false);assert.equal(kept.get('printlab.more'),'');
  console.log('PASS a box left open is remembered');
})().catch(e=>{console.error(e);process.exit(1);});
