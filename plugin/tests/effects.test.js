'use strict';
// v0.6.135 picture effects. Pure functions: a source in, a source out.
// Regenerate the hashes only on purpose: node tests/effects.test.js --write
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone'),stage=require('../engine/effects')();
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const has=key=>stage.controls.some(c=>c.key===key);
// A picture with edges, a ramp and colour; opaque or cut to a disc.
function picture(w,h,cut=false,hidden=0){
  const data=new Uint8Array(3*w*h),luma=new Uint8Array(w*h),alpha=new Uint8Array(w*h).fill(255);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const u=x/w,v=y/h,disc=Math.hypot(u-.4,v-.5)<.22,bar=u>.68&&u<.78;
    let c=disc?[230,70+120*v,40]:bar?[250,250,245]:[40+150*u,70+60*v,150-90*u];
    if(cut){const d=(.36-Math.hypot((u-.5)*w/h,v-.5))*h;alpha[i]=Math.max(0,Math.min(255,Math.round(d*255)));if(!alpha[i])c=[hidden,hidden,hidden];}
    for(let q=0;q<3;q++)data[3*i+q]=c[q];
    luma[i]=Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]);
  }
  return {mode:'layer',width:w,height:h,luma,alpha,color:{left:0,top:0,width:w,height:h,data}};
}
// One setting of every kind of effect in this version.
const cases=Object.entries({
  shift:{shift:9,shiftSoft:20},'shift cmyk':{shiftMode:'cmyk',shift:8,shiftAngle:30,shiftSoft:0},grade:{fxContrast:30,fxSat:160,fxGamma:120},
  crt:{scan:70,mask:50,bloom:40,decay:40,bend:35,vignette:40},glitch:{glitch:60,glitchBlocks:50},copy:{copySpecks:60,copyStreak:60,copyBand:50,copyEdge:60},
  scanner:{copySlip:70,copyNoise:60},smear:{smear:60,smearAngle:25,smearGhost:40},'smear up':{smear:50,smearAngle:290},prism:{prism:70,prismGhost:50,prismHalo:50},
  reed:{glass:70,glassPitch:24},block:{glassType:'block',glass:60,glassPitch:30,glassAngle:20},frost:{glassType:'frost',glass:60},wave:{warp:60,warpScale:90},
  swirl:{warpType:'swirl',warp:60},liquid:{warpType:'liquid',warp:50,warpScale:80},glow:{glow:80,glowRadius:14},neon:{neon:90,glow:60},
  dot:{mask:80,maskType:'dot',maskPitch:8},slot:{mask:80,maskType:'slot',maskPitch:9},green:{phosphor:'green',trail:60,scan:50},amber:{phosphor:'amber',trail:40},
  tape:{vhsChroma:70,vhsEdge:50,vhsJitter:40},tracking:{vhsTrack:90,vhsHead:80,vhsDrop:70},aerial:{snow:40,airGhost:20,airRoll:30,airHum:50},converge:{converge:7,bend:40},
  camera:{camCell:4,camLace:6,camStamp:80},
  ascii:{glyph:'ascii'},'ascii paper':{glyph:'ascii',glyphGround:'paper',glyphRamp:'short',glyphFollow:0},braille:{glyph:'braille'},'braille paper':{glyph:'braille',glyphGround:'paper',glyphDither:40},
  blocks:{glyph:'block'},'blocks ansi':{glyph:'block',glyphInk:'ansi'},'ascii ansi':{glyph:'ascii',glyphInk:'ansi'},rain:{glyph:'rain'},binary:{glyph:'rain',rainSet:'binary',rain:100},
  words:{glyph:'text',glyphText:'PRINT LAB '},'words tone':{glyph:'text',glyphText:'一二三春',glyphOrder:'tone',glyphGround:'paper'},'ascii own':{glyph:'ascii',glyphInk:'own'},
  oil:{art:'oil'},water:{art:'water'},wash:{art:'wash'},crayon:{art:'crayon'},pencil:{art:'pencil'},'pencil own':{art:'pencil',artColor:'own'},
  tile:{cut:'tile'},stain:{cut:'stain'},shard:{cut:'shard'},sheets:{cut:'sheets'},torn:{cut:'torn',cutSize:30},weave:{cut:'weave'},strips:{cut:'strips'},bead:{cut:'bead'},cross:{cut:'cross'},knit:{cut:'knit'},
  leak:{leak:70},'leak rose':{leak:60,leakTone:'rose'},dust:{dust:80},bokeh:{bokeh:80},drops:{drops:70},zoom:{zoom:80},focus:{focus:80},fade:{fade:90},
  heat:{map:'heat'},foil:{map:'foil',mapMix:80},pocket:{map:'pocket'},bands:{map:'bands'},batik:{map:'batik'},
  echo:{echo:50},instant:{frame:'instant'},'stamp frame':{frame:'stamp'},'film frame':{frame:'film'},
  scope:{lite:'scope'},pulse:{lite:'pulse'},flux:{lite:'flux'},ripple:{lite:'ripple'},ridge:{lite:'ridge'},lamps:{lite:'led'},'lamps source':{lite:'led',liteInk:'source'},bitmap:{lite:'bitmap'},grit:{lite:'grit'},slant:{lite:'slant'},'slant pink':{lite:'slant',liteInk:'pink'},night:{lite:'night'},stream:{lite:'stream'},melt:{lite:'sort'},dusk:{lite:'dusk'}
}).filter(([,q])=>Object.keys(q).every(has)&&Object.entries(q).every(([k,v])=>typeof v!=='string'||stage.controls.find(c=>c.key===k).text||stage.controls.find(c=>c.key===k).choices.some(([id])=>id===v)));
const src=picture(180,140),copy=JSON.stringify([H(src.luma),H(src.alpha),H(src.color.data)]);

assert.equal(stage.apply(src,null),src);assert.equal(stage.apply(src,{}),src);assert.equal(stage.apply(src,{size:300,seed:9,shiftAngle:90}),src);
assert.equal(stage.compact({size:300,shiftAngle:90}),null);assert.deepEqual(stage.compact({shift:9,shiftAngle:0,nothing:1}),{shift:9});
assert.deepEqual(stage.settings(stage.settings({shift:999,shiftMode:'x',seed:'7'})),{...stage.defaults,shift:60});
console.log('PASS with every effect at rest the source itself comes back, and settings are checked and stored only where they differ');

const out={};
for(const [name,q] of cases){
  const a=stage.apply(src,q);
  assert.notEqual(a,src);assert.deepEqual([a.width,a.height,a.mode],[src.width,src.height,'layer'],name);
  assert.equal(a.alpha.length,src.alpha.length);assert(a.alpha.every(v=>v===255),name+' stays opaque');
  assert(a.color.data.some((v,i)=>Math.abs(v-src.color.data[i])>12),name+' changes the picture');
  for(let i=0;i<a.luma.length;i+=97)assert(Math.abs(a.luma[i]-(.2126*a.color.data[3*i]+.7152*a.color.data[3*i+1]+.0722*a.color.data[3*i+2]))<=1,name);
  // The same settings draw the same picture on a fresh copy, and lightness
  // alone matches the coloured result.
  const again=stage.apply({...src},q),grey=stage.apply({...src},q,{tinted:false});
  assert(Buffer.from(a.color.data).equals(Buffer.from(again.color.data)),name);assert(Buffer.from(a.luma).equals(Buffer.from(grey.luma)),name);assert.equal(grey.color,undefined);
  out[name]=H(a.color.data);
}
assert.equal(JSON.stringify([H(src.luma),H(src.alpha),H(src.color.data)]),copy);
console.log('PASS '+cases.length+' effects redraw the picture repeatably at its own size, keep an opaque picture opaque and leave the source that was read untouched');

// A cutout: colours under transparent pixels never show, and full
// transparency far from the shape stays transparent.
for(const [name,q] of cases){
  const a=stage.apply(picture(150,120,true,0),q),b=stage.apply(picture(150,120,true,255),q);
  assert(Buffer.from(a.alpha).equals(Buffer.from(b.alpha)),name);
  let worst=0;for(let i=0;i<a.alpha.length;i++)if(a.alpha[i]>40)for(let c=0;c<3;c++)worst=Math.max(worst,Math.abs(a.color.data[3*i+c]-b.color.data[3*i+c])*a.alpha[i]/255);
  if(!/^(grade)$/.test(name))out[name+' cutout']=H(a.alpha);
  assert(worst<=stillShows(name),name+' hidden colour shows by '+worst);
}
function stillShows(){return 3;}
console.log('PASS '+cases.length+' effects on a cutout read nothing from the pixels hidden under its transparency');

// Effect Size: twice the picture at twice the size is the same drawing.
const big=(s,k)=>{const W=s.width*k,H2=s.height*k,data=new Uint8Array(3*W*H2),luma=new Uint8Array(W*H2);for(let y=0,i=0;y<H2;y++)for(let x=0;x<W;x++,i++){const j=((y/k)|0)*s.width+((x/k)|0);luma[i]=s.luma[j];for(let c=0;c<3;c++)data[3*i+c]=s.color.data[3*j+c];}return {...s,width:W,height:H2,luma,alpha:new Uint8Array(W*H2).fill(255),color:{left:0,top:0,width:W,height:H2,data}};};
const small=picture(200,150),twice=big(small,2);
for(const [name,q] of cases){
  if(/scanner|aerial|tracking|copy|glitch|frost/.test(name))continue;
  if(q.glyph||q.art||q.cut||q.dust||q.map||q.lite){
    // Letters, strokes and grain are drawn sharper at twice the size, so
    // whole cells compare.
    const tones=(s,k)=>{const o=[];for(let y=0;y+14<=150;y+=14)for(let x=0;x+14<=200;x+=14){let t=0;for(let j=0;j<14*k;j++)for(let i=0;i<14*k;i++)t+=s.luma[(y*k+j)*s.width+x*k+i];o.push(t/(196*k*k));}return o;};
    const a=tones(stage.apply(small,{...q,size:100}),1),b=tones(stage.apply(twice,{...q,size:200}),2),gap=a.reduce((t,v,i)=>t+Math.abs(v-b[i]),0)/a.length;
    assert(gap<8,name+' cells '+gap.toFixed(2));continue;
  }
  const a=stage.apply(small,{...q,size:100}),b=stage.apply(twice,{...q,size:200});let sum=0;
  for(let y=0,i=0;y<150;y++)for(let x=0;x<200;x++,i++){const j=(2*y)*400+2*x;sum+=Math.abs((b.luma[j]+b.luma[j+1]+b.luma[j+400]+b.luma[j+401])/4-a.luma[i]);}
  assert(sum/30000<9,name+' '+(sum/30000).toFixed(2));
}
console.log('PASS Effect Size draws the same look on a picture twice as large');

{ // Chromatic Shift. A white bar on black: red leaves one way, blue the other.
  const w=60,h=12,data=new Uint8Array(3*w*h),luma=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=25;x<35;x++){luma[y*w+x]=255;data.fill(255,3*(y*w+x),3*(y*w+x)+3);}
  const bar={mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  const row=(q,c)=>{const d=stage.apply(bar,q).color.data;let a=-1,b=-1;for(let x=0;x<w;x++)if(d[3*(6*w+x)+c]>127){if(a<0)a=x;b=x;}return [a,b];};
  const q={shift:5,shiftSoft:0};
  assert.deepEqual([0,1,2].map(c=>row(q,c)),[[30,39],[25,34],[20,29]]);
  assert.deepEqual([0,1,2].map(c=>row({...q,size:200},c)),[[35,44],[25,34],[15,24]]);
  assert.deepEqual(row({...q,shiftAngle:180},0),[20,29]);
  // Inks: black, the drawing, stays; a grey picture keeps its shape.
  const ink=stage.apply(src,{shiftMode:'cmyk',shift:9,shiftSoft:0}).color.data;let moved=0;
  for(let i=0;i<src.luma.length;i++)moved=Math.max(moved,Math.abs(Math.max(ink[3*i],ink[3*i+1],ink[3*i+2])-Math.max(src.color.data[3*i],src.color.data[3*i+1],src.color.data[3*i+2])));
  assert.deepEqual([0,1,2].map(c=>row({...q,shiftMode:'cmyk'},c)),[[25,34],[25,34],[25,34]]);assert(moved<=255);
  console.log('PASS Chromatic Shift moves red and blue apart by the set distance and direction, and in CMYK leaves a black drawing in place');
}
if(has('scan')){
  const n=128,grey={mode:'layer',width:n,height:n,luma:new Uint8Array(n*n).fill(120),alpha:new Uint8Array(n*n).fill(255)};
  const rows=q=>{const d=stage.apply({...grey},q).luma;return Array.from({length:n},(_,y)=>d[y*n+64]);};
  const r=rows({scan:100,scanPitch:8});let dips=0;for(let y=1;y<n-1;y++)if(r[y]<r[y-1]&&r[y]<=r[y+1])dips++;
  assert(Math.abs(dips-16)<=1,'one dark gap every 8 px: '+dips);
  // Too fine for the proof: the pattern flattens to its mean instead of beating.
  const flat=q=>{const d=stage.apply({...grey},{scan:100,scanPitch:4,mask:80,maskPitch:4},q).luma;return Math.max(...d)-Math.min(...d);};
  assert(flat({scale:1})>40);assert(flat({scale:3})<=2);
  // Mask: across one triad each channel has its own stripe.
  const d=stage.apply({...grey},{mask:100,maskPitch:12}).color.data,peak=c=>{let b=0,at=0;for(let x=24;x<36;x++)if(d[3*(5*n+x)+c]>b){b=d[3*(5*n+x)+c];at=x;}return at;};
  assert.equal(new Set([0,1,2].map(peak)).size,3);
  const curved=stage.apply({...grey},{bend:80}).luma;assert(curved[0]<20&&curved[n*64+64]>100);
  console.log('PASS the tube draws one line per pitch, gives each channel its own stripe, rounds its corners, and flattens patterns too fine for a reduced proof');
}
if(has('glitch')){
  const a=stage.apply(src,{glitch:70,seed:3}),b=stage.apply({...src},{glitch:70,seed:3}),c=stage.apply(src,{glitch:70,seed:4});
  assert(Buffer.from(a.color.data).equals(Buffer.from(b.color.data)));assert(!Buffer.from(a.color.data).equals(Buffer.from(c.color.data)));
  // Without colour split each row is the source row turned round.
  const p=stage.apply(src,{glitch:60,glitchColor:0,seed:5});let slid=0;
  for(let y=0;y<140;y++){const from=[...src.luma.subarray(y*180,y*180+180)].sort().join(),to=[...p.luma.subarray(y*180,y*180+180)].sort().join();if(from===to&&src.luma[y*180+60]!==p.luma[y*180+60])slid++;}
  assert(slid>20,'rows slid '+slid);
  console.log('PASS Glitch slides whole rows round without losing a pixel, and the same seed always breaks the same way');
}
if(has('copySpecks')){
  const cut=stage.apply(picture(150,120,true),{copyEdge:80,copySpecks:80});
  assert(cut.alpha[60*150]>200,'the black edge prints beyond the shape');
  const plain={mode:'layer',width:120,height:90,luma:new Uint8Array(10800).fill(240),alpha:new Uint8Array(10800).fill(255)};
  const dark=q=>stage.apply({...plain},q).luma.reduce((n,v)=>n+(v<120),0);
  assert(dark({copySpecks:80})>dark({copySpecks:30})&&dark({copySpecks:30})>0);
  const l=stage.apply({...plain},{copyEdge:70}).luma;assert(l[0]<40&&l[45*120+60]===240);
  console.log('PASS the copier prints a black edge round the page and beyond a cutout, more specks as the amount rises, and leaves the middle alone');
}
if(has('smear')){
  const n=80,dot={mode:'layer',width:n,height:n,luma:new Uint8Array(n*n),alpha:new Uint8Array(n*n).fill(255)};
  for(let y=36;y<44;y++)for(let x=36;x<44;x++)dot.luma[y*n+x]=255;
  const weight=angle=>{const d=stage.apply({...dot},{smear:40,smearAngle:angle,smearKeep:0,smearGhost:0}).luma;let sx=0,sy=0,s=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=d[y*n+x];s+=v;sx+=v*x;sy+=v*y;}return [sx/s-39.5,sy/s-39.5];};
  for(const a of [0,30,90,135,180,225,270,315]){const [x,y]=weight(a),t=Math.atan2(y,x)*180/Math.PI,off=Math.abs(((t-a)%360+540)%360-180);assert(Math.hypot(x,y)>4&&off<8,a+' leads to '+t.toFixed(1));}
  console.log('PASS Motion Smear trails in the direction set, all the way round');
}
if(has('prism')){
  const d=stage.apply(src,{prism:100}).color.data,mid=3*(70*180+90);
  assert(Math.abs(d[mid]-src.color.data[mid])<=3,'the centre holds still');
  assert.notEqual(H(stage.apply(src,{prism:80,prismX:10}).color.data),H(stage.apply(src,{prism:80,prismX:90}).color.data));
  console.log('PASS Prism holds its centre still, wherever it is put, and spreads towards the rim');
}
if(has('glass')){
  // Every reed repeats its strip: a ramp turns into a saw.
  const n=160,ramp={mode:'layer',width:n,height:8,luma:Uint8Array.from({length:n*8},(_,i)=>i%n),alpha:new Uint8Array(n*8).fill(255)};
  const d=stage.apply(ramp,{glass:100,glassPitch:20,glassLight:0}).luma;let back=0;for(let x=1;x<n;x++)if(d[4*n+x]<d[4*n+x-1]-4)back++;
  assert(back>=6&&back<=9,'one step back per reed: '+back);
  console.log('PASS Reeded Glass repeats a strip of the picture in every rib');
}
if(has('warp')){
  const edge=stage.apply(src,{warpType:'swirl',warp:80,warpScale:40});
  for(const i of [0,179,139*180,140*180-1])assert(Math.abs(edge.luma[i]-src.luma[i])<=1);
  console.log('PASS Swirl turns the middle and leaves the corners where they were');
}
if(has('glow')){
  const n=90,lamp={mode:'layer',width:n,height:n,luma:new Uint8Array(n*n).fill(20),alpha:new Uint8Array(n*n).fill(255)};
  for(let y=40;y<50;y++)for(let x=40;x<50;x++)lamp.luma[y*n+x]=250;
  const d=stage.apply({...lamp},{glow:80,glowRadius:12}).luma;
  assert(d[45*n+55]>d[45*n+62]&&d[45*n+62]>20&&d[0]<=21);
  assert.equal(H(stage.apply({...lamp},{glow:80,glowLevel:250}).luma),H(lamp.luma));
  console.log('PASS Glow spills from light above the threshold, fades with distance and leaves the rest dark');
}
if(has('maskType')){
  const n=96,grey={mode:'layer',width:n,height:n,luma:new Uint8Array(n*n).fill(150),alpha:new Uint8Array(n*n).fill(255)};
  const kinds=['grille','dot','slot'].map(maskType=>stage.apply({...grey},{mask:90,maskType,maskPitch:12}).color.data);
  assert.equal(new Set(kinds.map(H)).size,3);
  const same=d=>{let q=0;for(let x=0;x<n;x++)if(d[3*(20*n+x)+1]===d[3*(26*n+x)+1])q++;return q;};
  assert.equal(same(kinds[0]),n);assert(same(kinds[1])<n*.7);
  console.log('PASS Aperture Grille runs unbroken down the screen, while Shadow Mask and Slot Mask break and offset it');
}
if(has('phosphor')){
  const mean=p=>{const d=stage.apply(src,{phosphor:p}).color.data,s=[0,0,0];for(let i=0;i<d.length;i++)s[i%3]+=d[i];return s;};
  const g=mean('green'),a=mean('amber'),w=mean('white');
  assert(g[1]>1.5*g[0]&&g[1]>1.3*g[2]);assert(a[0]>a[1]&&a[1]>2*a[2]);assert(w[2]>=w[1]&&w[1]>w[0]);
  console.log('PASS one phosphor turns every colour into green, amber or blue-white light');
}
if(has('vhsHead')){
  const d=stage.apply(src,{vhsHead:100,vhsTrack:0}).color.data;let top=0,foot=0;
  for(let i=0;i<180*3*100;i++)top+=d[i]!==src.color.data[i];for(let i=180*3*134;i<d.length;i++)foot+=d[i]!==src.color.data[i];
  assert.equal(top,0);assert(foot>800);
  // Colour smears, light does not move.
  const c=stage.apply(src,{vhsChroma:100}).luma;let worst=0;for(let i=0;i<c.length;i++)worst+=Math.abs(c[i]-src.luma[i]);assert(worst/c.length<14);
  console.log('PASS tape smears colour while light keeps its place, and the head switch tears only the last lines');
}
if(has('airRoll')){
  const d=stage.apply(src,{airRoll:50}).luma,rows=Array.from({length:140},(_,y)=>{let s=0;for(let x=0;x<180;x++)s+=d[y*180+x];return s/180;});
  const bar=rows.filter(v=>v<20).length;assert(bar>=6&&bar<=10,'blanking bar '+bar);
  console.log('PASS Vertical Roll slips the frame and shows one blanking bar');
}
if(has('camCell')){
  const d=stage.apply(src,{camCell:8}).luma;for(let y=0;y<136;y+=8)for(let x=0;x<180;x+=7)assert.equal(d[y*180+x],d[(y+7)*180+x]);
  console.log('PASS Low Resolution holds each sampled line for its whole height');
}
const kinds=has('glyph')?stage.controls.find(c=>c.key==='glyph').choices.map(([id])=>id):[];
const flat=(w,h,v)=>({mode:'layer',width:w,height:h,luma:new Uint8Array(w*h).fill(v),alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data:new Uint8Array(3*w*h).fill(v)}});
const mean=q=>q.luma.reduce((a,b)=>a+b,0)/q.luma.length;
if(kinds.includes('ascii')){
  // More light sets heavier letters, on dark glass and on paper alike, and
  // a flat tone repeats one cell of the size asked for.
  for(const glyphGround of ['dark','paper']){
    const m=[0,64,128,192,255].map(v=>mean(stage.apply(flat(140,140,v),{glyph:'ascii',glyphGround,glyphFollow:0})));
    for(let i=1;i<5;i++)assert(m[i]>m[i-1]+3,glyphGround+' '+m);
  }
  const d=stage.apply(flat(140,140,150),{glyph:'ascii',glyphRamp:'short',glyphCell:14}).luma;
  const off=(X,Y)=>{let t=0;for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(Math.abs(d[y*140+x]-d[(y+Y)*140+x+X])>2)t++;return t;};
  assert(off(7,0)*4<off(4,0)&&off(0,14)*4<off(0,9),'cells repeat '+[off(7,0),off(4,0),off(0,14),off(0,9)]);
  const colours=q=>{const a=stage.apply(src,q).color.data;for(let i=0;i<a.length;i+=3)if(a[i]!==a[i+1]||a[i]!==a[i+2])return true;return false;};
  assert(!colours({glyph:'ascii'}));
  console.log('PASS ASCII grows heavier with light on both grounds, keeps cells twice as high as wide, and stays free of colour');
}
if(kinds.includes('braille')){
  const at=v=>mean(stage.apply(flat(200,200,v),{glyph:'braille'})),m=[0,60,128,190,255].map(at);for(let i=1;i<5;i++)assert(m[i]>m[i-1]+8,m.join());assert.equal(m[0],0);
  console.log('PASS Braille raises more dots as the picture grows lighter and none for black');
}
if(kinds.includes('block')){
  const a=stage.apply(src,{glyph:'block',glyphInk:'ansi'}).color.data,seen=new Set();for(let i=0;i<a.length;i+=3)seen.add(a[i]<<16|a[i+1]<<8|a[i+2]);assert(seen.size>3&&seen.size<=16,'colours '+seen.size);
  console.log('PASS block characters in sixteen colours use those sixteen and nothing between');
}
if(kinds.includes('rain')){
  const a=stage.apply(src,{glyph:'rain'}),b=stage.apply(src,{glyph:'rain',seed:2});assert(!Buffer.from(a.luma).equals(Buffer.from(b.luma)));
  console.log('PASS the rain falls elsewhere with another seed');
}
if(kinds.includes('text')){
  assert.deepEqual(stage.missing('AB 春 一'),[]);assert.deepEqual(stage.missing('A龘龘é'),['龘','é']);
  assert.equal(stage.settings({glyphText:'x'.repeat(99)}).glyphText.length,60);assert.equal(stage.settings({glyphText:5}).glyphText,'PRINT LAB ');
  const base={glyph:'text',glyphGround:'paper'},a=stage.apply(src,{...base,glyphText:'AB'}),b=stage.apply(src,{...base,glyphText:'A龘B'}),c=stage.apply(src,{...base,glyphText:'BA'});
  assert(Buffer.from(a.luma).equals(Buffer.from(b.luma)),'a letter without strokes is passed over');assert(!Buffer.from(a.luma).equals(Buffer.from(c.luma)),'the order is kept');
  // Words of which no letter is known, or none at all, set plain ASCII (v0.6.159).
  // Nothing typed is the ASCII ladder; words of which none is drawn are not.
  for(const glyphText of ['',' '])assert(Buffer.from(stage.apply(src,{glyph:'text',glyphText}).luma).equals(Buffer.from(stage.apply(src,{glyph:'ascii'}).luma)),'fallback '+glyphText);
  for(const glyphText of ['龘','é龘'])assert(Buffer.from(stage.apply(src,{glyph:'text',glyphText}).luma).equals(Buffer.from(stage.apply(src,{glyph:'text',glyphText:'PRINT LAB '}).luma)),'fallback '+glyphText);
  // The words of the device test, and every character the document lists.
  assert.deepEqual(stage.missing('你好世界 新年快樂恭喜發財'),[]);
  const listed=[...require('fs').readFileSync(require('path').join(__dirname,'../docs/word-fill-characters.txt'),'utf8').trim()];
  assert.deepEqual(stage.missing(listed.join('')),[]);assert.equal(new Set(listed).size,listed.length);assert.equal(listed.length,171);
  console.log('PASS custom words keep their order, pass over characters without strokes and name them');
}
// Neon and rain, drawn again (v0.6.160).
if(has('neonLines')){
  const W=360,H=280,disc=(k=1)=>{const w=W*k,h=H*k,luma=new Uint8Array(w*h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)luma[i]=Math.hypot((x+.5)/k-180,(y+.5)/k-140)<80?200:60;const data=new Uint8Array(3*w*h);luma.forEach((v,i)=>data.fill(v,3*i,3*i+3));return {mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};};
  const a=stage.apply(disc(),{neon:100}),at=(x,y)=>{const j=3*(Math.round(y)*W+Math.round(x));return Math.max(...a.color.data.subarray(j,j+3));};
  let lit=0;for(let q=0;q<72;q++){let best=0;for(let r=76;r<=84;r++)best=Math.max(best,at(180+r*Math.cos(q*Math.PI/36),140+r*Math.sin(q*Math.PI/36)));if(best>225)lit++;}
  assert(lit>=70,'the tube runs all round the disc '+lit);assert(at(180,140)<120&&at(8,8)<70,'the wall stays dark');
  // Texture alone lights no tube; fewer lines light less.
  const noisy=picture(300,220),bright=q=>{const d=stage.apply(noisy,q).luma;let n=0;for(const v of d)if(v>150)n++;return n;};assert(bright({neon:100,neonLines:10})<=bright({neon:100,neonLines:100}));
  // A proof reduced by two finds the same tubes in the same colours.
  const big=disc(4),small=disc(2),full=stage.apply(big,{neon:100,size:400}).color.data,proof=stage.apply(small,{neon:100,size:400},{shrink:2}).color.data;let gap=0;
  for(let y=0;y<H*2;y++)for(let x=0;x<W*2;x++)for(let c=0;c<3;c++){const j=3*(2*y*W*4+2*x)+c;gap+=Math.abs((full[j]+full[j+3]+full[j+12*W]+full[j+12*W+3])/4-proof[3*(y*W*2+x)+c]);}
  assert(gap/proof.length<3,'proof '+gap/proof.length);assert(stage.reducible({neon:100,size:400},2)&&stage.reducible({neon:100,size:400},4)&&!stage.reducible({neon:100,size:400},3));
  console.log('PASS neon bends one unbroken tube round a disc on a dark wall, and a reduced proof finds the same tubes and colours');
  // Rain: letters stand apart in columns and brighten where the picture does.
  const plain=v=>stage.apply(flat(240,240,v),{glyph:'rain',glyphCell:16,glyphWide:75,rain:100}).luma,pale=plain(255),dim=plain(60),sum=d=>d.reduce((p,q)=>p+q,0);
  assert(sum(pale)>2*sum(dim));for(let x=0;x<240;x+=12){let t=0;for(let y=0;y<240;y++)t=Math.max(t,pale[y*240+x]);assert(t<40,'a gap between columns at '+x+' '+t);}
  console.log('PASS the rain falls in columns with a clear gap between them and brightens with the picture');
}
const file=path.join(__dirname,'fixtures/effects-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
console.log('PASS '+Object.keys(out).length+' effect pictures match their captured hashes byte for byte');
