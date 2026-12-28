'use strict';
// Development only. Time every picture effect on synthetic colour pictures:
// a proof reduced from 24 MP to 1.5 MP, 6 MP and 24 MP, each with the effect
// enlarged for its picture as Fit to Picture does.
//   node tools/effect-bench.js [--runs 3] [--mp 24] [--json out.json]
const stage=require('../engine/effects')();
const args=process.argv.slice(2),option=(name,fallback)=>{const i=args.indexOf('--'+name);return i>=0?args[i+1]:fallback;};
const runs=Math.max(1,Number(option('runs',3))),mp=Math.max(.02,Number(option('mp',24))),json=option('json',null);
const cases=[
  ['通道偏移','shift',{shift:13}],['故障切片','glitch',{glitch:52,glitchBlocks:42}],['影印／掃描','copySpecks',{copySpecks:58,copyStreak:50,copyBand:35,copyEdge:62,copyNoise:30}],
  ['CRT 螢幕','scan',{scan:72,mask:45,bloom:40,bend:35,vignette:45}],['拖影','smear',{smear:120,smearAngle:8,smearGhost:38}],['稜鏡','prism',{prism:62,prismGhost:45,prismHalo:42}],
  ['條紋玻璃','glass',{glass:72}],['波浪扭曲','warp',{warp:62}],['光暈','glow',{glow:80}],['霓虹燈管','neon',{neon:100}],['街機螢光罩','maskType',{scan:88,mask:68,maskType:'slot',bloom:45}],
  ['單色終端','phosphor',{phosphor:'green',trail:60,scan:66,bloom:45}],['錄影帶','vhsChroma',{vhsChroma:78,vhsEdge:55,vhsJitter:28,vhsHead:60,vhsTrack:60,vhsDrop:24}],
  ['天線訊號','snow',{snow:34,airGhost:36,airRoll:24,airHum:55}],['紅藍會聚','converge',{converge:6}],['監視器','camCell',{camCell:4,camLace:7,camStamp:80}],
  ['ASCII','glyph',{glyph:'ascii',glyphCell:11}],['點字','glyph',{glyph:'braille'}],['方塊字 16 色','glyph',{glyph:'block',glyphInk:'ansi'}],
  ['數字雨','glyph',{glyph:'rain',glyphCell:12,phosphor:'green',trail:22,bloom:40,scan:24}],['文字填充','glyph',{glyph:'text',glyphGround:'paper',glyphCell:10}],['彩色 ASCII','glyph',{glyph:'ascii',glyphInk:'own',glyphCell:12}]
].filter(([,,fx])=>Object.entries(fx).every(([key,v])=>{const c=stage.controls.find(c=>c.key===key);return c&&(typeof v!=='string'||c.choices.some(([id])=>id===v));}));
function picture(area){
  const width=Math.round(Math.sqrt(area*1e6*1.5)),height=Math.round(width/1.5),n=width*height,data=new Uint8Array(3*n),luma=new Uint8Array(n);
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++){
    const v=Math.max(0,Math.min(255,Math.round(255*(x+y)/(width+height)+(Math.hypot(x%400-200,y%400-200)<120?-60:0))));
    data[3*i]=v;data[3*i+1]=(v*3)&255;data[3*i+2]=255-v;luma[i]=.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]+.5;
  }
  return {mode:'layer',width,height,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width,height,data}};
}
const rows=cases.map(([name,key])=>({name,key})),sizes=[['a',mp/16,4],['b',mp/4,1],['c',mp,1]];
for(const [field,area,shrink] of sizes){
  const src=picture(area),short=Math.min(src.width,src.height)*shrink;
  cases.forEach(([,,fx],i)=>{
    const t=[];
    for(let run=0;run<runs;run++){const from=process.hrtime.bigint();stage.apply({...src},{size:Math.min(600,Math.round(short/6.4)),...fx},{shrink,scale:1});t.push(Number(process.hrtime.bigint()-from)/1e6);}
    rows[i][field]=Math.round(t.sort((p,q)=>p-q)[t.length>>1]);
  });
}
console.log('effect'.padEnd(12)+(mp/16+' MP').padStart(10)+(mp/4+' MP').padStart(10)+(mp+' MP').padStart(10));
for(const r of rows)console.log(r.name.padEnd(12)+(r.a+' ms').padStart(10)+(r.b+' ms').padStart(10)+(r.c+' ms').padStart(10));
if(json)require('node:fs').writeFileSync(json,JSON.stringify({rows},null,1));
