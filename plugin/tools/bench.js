'use strict';
// Development only. Time the engine on a synthetic RGBA layer, without
// Photoshop, to catch slow paths before a real-device test.
//   node tools/bench.js [--mp 12] [--runs 3] [--json out.json] [--only dither,print]
// Each case reports the median of its runs for a full-resolution mask and a
// 1280 px overview. Timings depend on the machine; compare runs on one host.
const e=require('../engine/halftone.js');
const args=process.argv.slice(2);
const option=(name,fallback)=>{const i=args.indexOf('--'+name);return i>=0?args[i+1]:fallback;};
const mp=Math.max(.01,Number(option('mp',12))),runs=Math.max(1,Math.round(Number(option('runs',3))));
const only=option('only','')?option('only','').split(','):null,jsonPath=option('json',null);

function source(megapixels){
  const width=Math.round(Math.sqrt(megapixels*1e6*1.5)),height=Math.round(width/1.5),n=width*height;
  const luma=new Uint8Array(n),alpha=new Uint8Array(n),rgb=new Uint8Array(n*3);
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++){
    // A diagonal ramp with soft circles, and a transparent left margin.
    const r=Math.hypot(x%400-200,y%400-200);
    const v=Math.max(0,Math.min(255,Math.round(255*(x+y)/(width+height)+(r<120?-60:0))));
    luma[i]=v;alpha[i]=x<width*.05?0:x<width*.08?Math.round(255*(x/width-.05)/.03):255;
    rgb[3*i]=v;rgb[3*i+1]=(v*3)&255;rgb[3*i+2]=255-v;
  }
  return {mode:'layer',width,height,luma,alpha,color:{left:0,top:0,width,height,data:rgb}};
}
const cases=[
  ['dot',src=>e.renderMask(src,{spacing:6,angle:45})],
  ['dot-fine',src=>e.renderMask(src,{spacing:2.5,angle:45})],
  ['dot-square',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'square'})],
  ['dot-ellipse',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'ellipse'})],
  ['dot-cross',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'cross'})],
  ['dot-euclid',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'euclid'})],
  ['dot-ring',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'ring'})],
  ['dot-hex',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'hex'})],
  ['dot-star',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'star'})],
  ['dot-triangle',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'triangle'})],
  ['dot-twist',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'square',twist:100})],
  ['dot-wave',src=>e.renderMask(src,{spacing:6,angle:45,wave:40,waveLength:40})],
  ['dot-square-round',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'square',squareRound:50})],
  ['dot-diamond-round',src=>e.renderMask(src,{spacing:6,angle:45,dotShape:'diamond',diamondRound:50})],
  ['solid',src=>e.renderMask(src,{screen:'solid'})],
  ['line',src=>e.renderMask(src,{screen:'line',spacing:6,angle:30})],
  ['grain',src=>e.renderMask(src,{screen:'grain',grainSize:2.5})],
  ['threshold',src=>e.renderMask(src,{screen:'threshold',toner:60})],
  ['dither',src=>e.renderMask(src,{screen:'dither',ditherCell:2})],
  ['dither-floyd',src=>e.renderMask(src,{screen:'dither',ditherCell:1,ditherPattern:'floyd'})],
  ['dither-stucki',src=>e.renderMask(src,{screen:'dither',ditherCell:1,ditherPattern:'stucki'})],
  ['dither-random',src=>e.renderMask(src,{screen:'dither',ditherCell:1,ditherPattern:'random'})],
  ['dither-blue',src=>e.renderMask(src,{screen:'dither',ditherCell:2,ditherPattern:'blue'})],
  ['thermal',src=>e.renderMask(src,{screen:'thermal',fade:60,streaks:40})],
  ['print',src=>e.renderMask(src,{screen:'print',printLevels:3,printSpread:2,printRough:40})],
  ['xerox',src=>e.renderMask(src,{screen:'xerox',copyGen:4,copyDark:60,copySpeck:40})],
  ['hatch',src=>e.renderMask(src,{screen:'hatch',spacing:6,angle:45,hatchLayers:3})],
  ['circle',src=>e.renderMask(src,{screen:'circle',spacing:6})],
  ['ray',src=>e.renderMask(src,{screen:'ray',rays:120})],
  ['stipple',src=>e.renderMask(src,{screen:'stipple',spacing:5})],
  ['ink-texture',src=>e.renderMask(src,{spacing:6,dropout:30,mottle:30,bleed:30})],
  ['pair',src=>e.renderPairPlates(src,e.pairDefaults(),false)],
  ['gradient',src=>e.gradientMasks(src,{...e.gradientDefaults(),grain:40})],
  ['cmyk',src=>e.processMasks(src,e.cmykDefaults())],
  ['fold',src=>e.renderMask(src,{spacing:6,angle:45,fold:80})],
  ['fold-thirds',src=>e.renderMask(src,{spacing:6,angle:45,fold:80,foldLayout:'thirds'})],
  ['gradient-fold',src=>e.gradientMasks(src,{...e.gradientDefaults(),grain:40,fold:80})],
  ['gradient-wear',src=>e.gradientMasks(src,{...e.gradientDefaults(),grain:40,mottle:60,dropout:30})],
  ['torn',src=>e.renderMask(src,{spacing:6,angle:45,torn:80})],
  ['torn-fold',src=>e.renderMask(src,{spacing:6,angle:45,torn:80,fold:80})],
  ['cmyk-torn',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,torn:80})))],
  ['cmyk-fold',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,fold:80})))],
  ['cmyk-wear',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,mottle:60,dropout:30})))],
  ['sun',src=>e.renderMask(src,{spacing:6,angle:45,sun:80})],
  ['stain',src=>e.renderMask(src,{spacing:6,angle:45,stain:80})],
  ['pins',src=>e.renderMask(src,{spacing:6,angle:45,pins:80})],
  ['dog-ear',src=>e.renderMask(src,{spacing:6,angle:45,dogEar:85})],
  ['crumple',src=>e.renderMask(src,{spacing:6,angle:45,fold:80,foldLayout:'crumple'})],
  ['paper-tear',src=>e.paperTear(src,{torn:60,pins:80,dogEar:85})],
  ['cmyk-dog-ear',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,dogEar:85,pins:60})))],
  ['marks',src=>e.renderMask(src,{spacing:6,angle:45,marks:70})],
  ['cmyk-marks',src=>e.processMasks(src,e.cmykDefaults().map((p,i)=>({...p,marks:70,offsetX:i===1?3:0})))],
  ['gradient-marks',src=>e.gradientMasks(src,{...e.gradientDefaults(),marks:70})],
  ['thumb',src=>e.renderMask(src,{spacing:6,angle:45,thumb:85})],
  ['cmyk-thumb',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,thumb:85})))],
  ['punch',src=>e.renderMask(src,{spacing:6,angle:45,punch:100})],
  ['paper-punch',src=>e.paperTear(src,{punch:100,pins:80})],
  ['cmyk-punch',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,punch:100})))],
  ['cmyk-sun-stain',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,sun:80,stain:80})))],
  ['gradient-sun-stain',src=>e.gradientMasks(src,{...e.gradientDefaults(),grain:40,sun:80,stain:80})],
  // v0.6.117-v0.6.131 textures and screens.
  ['edge-loss',src=>e.renderMask(src,{spacing:6,angle:45,edgeLoss:60})],
  ['fabric',src=>e.renderMask(src,{spacing:6,angle:45,fabric:70})],
  ['film',src=>e.renderMask(src,{spacing:6,angle:45,film:70})],
  ['engrave',src=>e.renderMask(src,{screen:'line',spacing:6,angle:45,engrave:100})],
  ['thread',src=>e.renderMask(src,{screen:'line',spacing:6,angle:45,dash:60,thread:80})],
  ['contour',src=>e.renderMask(src,{screen:'line',spacing:6,angle:45,contour:30})],
  ['contour-dash',src=>e.renderMask(src,{screen:'line',spacing:6,angle:45,contour:30,dash:60,thread:80})],
  ['pair-threshold',src=>e.renderPairPlates(src,e.pairDefaults().map((p,i)=>({...p,screen:'threshold',threshold:i?170:80})),false)],
  ['cmyk-threshold',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,screen:'threshold'})))],
  ['cmyk-contour',src=>e.processMasks(src,e.cmykDefaults().map(p=>({...p,screen:'line',contour:30})))],
  ['preview-dot',src=>e.renderPreview(src,{spacing:6},{outWidth:1280,outHeight:Math.round(1280*src.height/src.width)})],
  ['preview-cmyk',src=>e.renderCmyk(src,e.cmykDefaults(),100,{outWidth:1280,outHeight:Math.round(1280*src.height/src.width)})]
];
function median(values){const s=[...values].sort((a,b)=>a-b);return s[Math.floor(s.length/2)];}
function run(megapixels=mp,count=runs,names=only){
  const src=source(megapixels),results=[];
  for(const [name,fn] of cases){
    if(names&&!names.includes(name))continue;
    const times=[];
    for(let r=0;r<count;r++){const t=process.hrtime.bigint();fn(src);times.push(Number(process.hrtime.bigint()-t)/1e6);}
    results.push({name,ms:Math.round(median(times)),msPerMP:Math.round(median(times)/megapixels)});
  }
  return {node:process.version,megapixels,width:src.width,height:src.height,runs:count,results};
}
module.exports={run,cases:cases.map(c=>c[0])};
if(require.main===module){
  const report=run();
  console.log(`PRINT LAB engine benchmark · ${report.width} × ${report.height} (${report.megapixels} MP) · median of ${report.runs} · Node ${report.node}`);
  for(const r of report.results)console.log(r.name.padEnd(14)+String(r.ms).padStart(8)+' ms'+String(r.msPerMP).padStart(8)+' ms/MP');
  if(jsonPath)require('node:fs').writeFileSync(jsonPath,JSON.stringify(report,null,2)+'\n');
}
