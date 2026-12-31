'use strict';
// PRINT LAB picture effects. Pure functions with no panel or Photoshop
// access. An effect works on the picture before any plate is made: it takes
// the source the panel read (lightness, opacity, colour window) and returns
// another source of the same size, which every screen, plate and output
// then prints as usual. The original source stays untouched, so the host
// still checks the document against the pixels it read.
//
// All lengths are document pixels for a picture 640 px on its short side;
// `size` (25-600 %) enlarges them together. The panel embeds this file like
// the halftone engine and calls createEffects(engine) once.
module.exports=function createEffects(){
  const {floor,ceil,round,min,max,abs,sqrt,sin,cos,exp,pow,hypot,atan2,PI,imul,fround,clz32}=Math;
  const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
  // The words a new Word Fill starts from.
  const stock='PRINT LAB ';
  // One row per control: key, group, lowest, highest, default, label; or a
  // list of [value, label] choices. The panel section, the settings check
  // and the documents all read this table.
  const groups=[['base','整體'],['shift','色散'],['smear','拖影'],['prism','稜鏡'],['glass','玻璃'],['warp','扭曲'],['glow','光暈'],['paint','手繪'],['cut','拼貼'],['lens','鏡頭'],['tones','色階'],['lite','光點'],['pixel','像素'],['echo','疊影'],['frame','外框'],['glitch','故障'],['vhs','錄影'],['air','天線'],['cam','監視'],['crt','螢幕'],['copy','影印'],['text','文字']];
  const controls=[
    {group:'base',key:'size',label:'Effect Size 特效大小 %',lo:25,hi:600,value:100,shapes:true},
    {group:'base',key:'seed',label:'Effect Seed 特效種子',lo:1,hi:999,value:1,shapes:true},
    {group:'base',key:'fxContrast',label:'Contrast 畫面對比',lo:-50,hi:80,value:0},
    {group:'base',key:'fxSat',label:'Saturation 飽和度 %',lo:0,hi:250,value:100},
    {group:'base',key:'fxGamma',label:'Brightness 亮度 Gamma ×100',lo:40,hi:200,value:100},
    {group:'base',key:'fxBlack',label:'Black Point 黑點',lo:0,hi:200,value:0},
    {group:'base',key:'fxWhite',label:'White Point 白點',lo:40,hi:255,value:255},
    {group:'shift',key:'shiftMode',label:'Channels 通道',choices:[['rgb', 'RGB 光色'], ['cmyk', 'CMYK 墨色']],shapes:true},
    {group:'shift',key:'shift',label:'Channel Shift 偏移量 px',lo:0,hi:60,value:0},
    {group:'shift',key:'shiftAngle',label:'Direction 方向 °',lo:0,hi:359,value:0,shapes:true},
    {group:'shift',key:'shiftSoft',label:'Dispersion 邊緣色散 %',lo:0,hi:100,value:30,shapes:true},
    {group:'crt',key:'scan',label:'Scanlines 掃描線 %',lo:0,hi:100,value:0},
    {group:'crt',key:'scanPitch',label:'Line Pitch 掃描線間距 px',lo:2,hi:24,value:5,shapes:true},
    {group:'crt',key:'maskType',label:'Mask 螢光罩形狀',choices:[['grille', '直條'], ['dot', '圓點'], ['slot', '長孔']],shapes:true},
    {group:'crt',key:'mask',label:'RGB Mask 螢光罩強度 %',lo:0,hi:100,value:0},
    {group:'crt',key:'maskPitch',label:'Mask Pitch 螢光罩間距 px',lo:3,hi:24,value:6,shapes:true},
    {group:'crt',key:'bloom',label:'Phosphor Glow 螢光暈開 %',lo:0,hi:100,value:0},
    {group:'crt',key:'decay',label:'Phosphor Decay 螢光衰減 %',lo:0,hi:100,value:0},
    {group:'crt',key:'bend',label:'Curvature 螢幕弧度 %',lo:0,hi:100,value:0},
    {group:'crt',key:'vignette',label:'Vignette 暗角 %',lo:0,hi:100,value:0},
    {group:'crt',key:'phosphor',label:'Phosphor 螢光色',choices:[['none', '彩色'], ['green', '綠光'], ['amber', '琥珀'], ['white', '藍白']]},
    {group:'crt',key:'trail',label:'Afterglow 餘暉 %',lo:0,hi:100,value:0},
    {group:'crt',key:'converge',label:'Convergence 紅藍會聚偏移 px',lo:0,hi:24,value:0},
    {group:'glitch',key:'glitch',label:'Slices 水平切片 %',lo:0,hi:100,value:0},
    {group:'glitch',key:'glitchBand',label:'Slice Height 切片高度 px',lo:4,hi:120,value:34,shapes:true},
    {group:'glitch',key:'glitchBlocks',label:'Blocks 區塊錯位 %',lo:0,hi:100,value:0},
    {group:'glitch',key:'glitchColor',label:'Colour Split 切片色散 %',lo:0,hi:100,value:50,shapes:true},
    {group:'copy',key:'copySpecks',label:'Toner Specks 碳粉斑 %',lo:0,hi:100,value:0},
    {group:'copy',key:'copyStreak',label:'Streaks 掃描條紋 %',lo:0,hi:100,value:0},
    {group:'copy',key:'copyBand',label:'Banding 濃淡橫帶 %',lo:0,hi:100,value:0},
    {group:'copy',key:'copyEdge',label:'Black Edge 邊緣黑邊 %',lo:0,hi:100,value:0},
    {group:'copy',key:'copySlip',label:'Page Slip 走紙抖動 %',lo:0,hi:100,value:0},
    {group:'copy',key:'copyNoise',label:'Sensor Noise 掃描雜訊 %',lo:0,hi:100,value:0},
    {group:'smear',key:'smear',label:'Smear 拖影長度 px',lo:0,hi:240,value:0},
    {group:'smear',key:'smearAngle',label:'Direction 方向 °',lo:0,hi:359,value:0,shapes:true},
    {group:'smear',key:'smearGhost',label:'Echo 殘影 %',lo:0,hi:100,value:0,shapes:true},
    {group:'smear',key:'smearKeep',label:'Keep Subject 保留主體 %',lo:0,hi:100,value:35,shapes:true},
    {group:'prism',key:'prism',label:'Prism 徑向色散 %',lo:0,hi:100,value:0},
    {group:'prism',key:'prismGhost',label:'Facets 折射分身 %',lo:0,hi:100,value:0},
    {group:'prism',key:'prismHalo',label:'Rainbow Halo 彩虹光暈 %',lo:0,hi:100,value:0},
    {group:'prism',key:'prismX',label:'Center X 中心 X %',lo:0,hi:100,value:50,shapes:true},
    {group:'prism',key:'prismY',label:'Center Y 中心 Y %',lo:0,hi:100,value:50,shapes:true},
    {group:'glass',key:'glassType',label:'Glass 玻璃種類',choices:[['reed', '條紋'], ['block', '方格'], ['frost', '霧面']],shapes:true},
    {group:'glass',key:'glass',label:'Refraction 折射強度 %',lo:0,hi:100,value:0},
    {group:'glass',key:'glassPitch',label:'Pattern Pitch 紋路間距 px',lo:4,hi:160,value:36,shapes:true},
    {group:'glass',key:'glassAngle',label:'Angle 角度 °',lo:0,hi:179,value:0,when:{glassType:['reed','block']},shapes:true},
    {group:'glass',key:'glassLight',label:'Highlights 玻璃反光 %',lo:0,hi:100,value:40,shapes:true},
    {group:'warp',key:'warpType',label:'Warp 扭曲種類',choices:[['wave', '波浪'], ['swirl', '漩渦'], ['liquid', '液化']],shapes:true},
    {group:'warp',key:'warp',label:'Strength 扭曲強度 %',lo:0,hi:100,value:0},
    {group:'warp',key:'warpScale',label:'Scale 扭曲尺度 px',lo:20,hi:600,value:180,shapes:true},
    {group:'warp',key:'warpAngle',label:'Angle 角度 °',lo:0,hi:179,value:0,when:{warpType:['wave']},shapes:true},
    {group:'glow',key:'glow',label:'Glow 光暈強度 %',lo:0,hi:100,value:0},
    {group:'glow',key:'glowLevel',label:'Threshold 起始亮度',lo:0,hi:250,value:150,shapes:true},
    {group:'glow',key:'glowRadius',label:'Radius 光暈半徑 px',lo:2,hi:120,value:28,shapes:true},
    {group:'glow',key:'neon',label:'Neon Edges 霓虹輪廓 %',lo:0,hi:100,value:0},
    {group:'glow',key:'neonLines',label:'Neon Lines 線條多寡 %',lo:10,hi:100,value:50,shapes:true},
    {group:'glow',key:'neonColor',label:'Neon Colour 霓虹顏色',choices:[['sign', '招牌彩色'], ['own', '原圖色彩']],shapes:true},
    {group:'paint',key:'art',label:'Hand-made 畫法',choices:[['none', '關'], ['oil', '油畫'], ['water', '水彩'], ['wash', '水墨'], ['crayon', '蠟筆'], ['pencil', '鉛筆']]},
    {group:'paint',key:'artSize',label:'Brush Size 筆觸大小 %',lo:30,hi:300,value:100,shapes:true},
    {group:'paint',key:'artDetail',label:'Detail 細節 %',lo:0,hi:100,value:50,shapes:true},
    {group:'paint',key:'artDepth',label:'Depth 顏料厚薄 %',lo:0,hi:100,value:50,when:{art: ['oil', 'water', 'wash']},shapes:true},
    {group:'paint',key:'artEdge',label:'Bare Rim 畫紙留白 %',lo:0,hi:100,value:50,when:{art: ['water', 'wash']},shapes:true},
    {group:'paint',key:'artColor',label:'Pencil Colour 筆色',choices:[['lead', '鉛筆灰'], ['own', '色鉛筆']],when:{art: ['pencil']},shapes:true},
    {group:'cut',key:'cut',label:'Pieces 拼貼種類',choices:[['none', '關'], ['tile', '磁磚'], ['stain', '彩繪玻璃'], ['shard', '碎玻璃'], ['sheets', '剪紙'], ['torn', '撕紙'], ['weave', '編織'], ['strips', '切條'], ['bead', '拼豆'], ['cross', '十字繡'], ['knit', '針織']]},
    {group:'cut',key:'cutSize',label:'Piece Size 每片大小 px',lo:10,hi:240,value:48,shapes:true},
    {group:'cut',key:'cutGap',label:'Seam 接縫粗細 %',lo:0,hi:100,value:40,when:{cut:['tile','stain','shard','torn','weave','strips','bead','cross','knit']},shapes:true},
    {group:'cut',key:'cutMove',label:'Shift 錯位 %',lo:0,hi:100,value:50,when:{cut:['tile','shard','torn','weave','strips']},shapes:true},
    {group:'cut',key:'cutThick',label:'Thickness 厚度與光影 %',lo:0,hi:100,value:50,shapes:true},
    {group:'lens',key:'leak',label:'Light Leak 漏光 %',lo:0,hi:100,value:0},
    {group:'lens',key:'leakTone',label:'Leak Colour 漏光顏色',choices:[['warm', '橙黃'], ['rose', '粉紫'], ['blue', '藍綠']],shapes:true},
    {group:'lens',key:'dust',label:'Dust and Scratches 灰塵刮痕 %',lo:0,hi:100,value:0},
    {group:'lens',key:'bokeh',label:'Bokeh 散景光點 %',lo:0,hi:100,value:0},
    {group:'lens',key:'drops',label:'Raindrops 雨滴 %',lo:0,hi:100,value:0},
    {group:'lens',key:'zoom',label:'Zoom Burst 放射模糊 %',lo:0,hi:100,value:0},
    {group:'lens',key:'focus',label:'Focus Lines 集中線 %',lo:0,hi:100,value:0},
    {group:'lens',key:'lensX',label:'Center X 中心 X %',lo:0,hi:100,value:50,shapes:true},
    {group:'lens',key:'lensY',label:'Center Y 中心 Y %',lo:0,hi:100,value:50,shapes:true},
    {group:'lens',key:'fade',label:'Progressive Blur 漸層模糊 %',lo:0,hi:100,value:0},
    {group:'lens',key:'fadeAngle',label:'Blur Direction 模糊方向 °',lo:0,hi:359,value:90,shapes:true},
    {group:'tones',key:'map',label:'Tone Map 色階效果',choices:[['none', '關'], ['heat', '熱感應'], ['foil', '鐳射箔'], ['pocket', '掌機'], ['bands', '迷幻色帶'], ['batik', '蠟染']]},
    {group:'tones',key:'mapMix',label:'Mix 混合 %',lo:10,hi:100,value:100,shapes:true},
    {group:'lite',key:'lite',label:'Light Dots 光點種類',choices:[['none', '關'], ['scope', '聲波線'], ['pulse', '脈衝線'], ['flux', '波線雙色'], ['ripple', '黑白波紋'], ['ridge', '熾熱脊線'], ['led', '燈點'], ['bitmap', '方點'], ['grit', '碎點'], ['slant', '斜紋'], ['night', '夜色'], ['stream', '光瀑'], ['sort', '像素融流'], ['dusk', '暗調方塊']]},
    {group:'lite',key:'liteInk',label:'Light Colour 光的顏色',choices:[['own', '原配色'], ['source', '圖片色'], ['acid', '螢光'], ['fire', '火紅'], ['green', '綠'], ['ice', '冰藍'], ['pink', '桃紅']],shapes:true},
    {group:'lite',key:'liteSize',label:'Mark Size 光點大小 %',lo:40,hi:300,value:100,shapes:true},
    {group:'lite',key:'litePower',label:'Strength 起伏與強度 %',lo:0,hi:100,value:50,shapes:true},
    {group:'pixel',key:'pixel',label:'Pixel Style 像素樣式',choices:[['none','關'],['source','原色方格'],['sixteen','16 色像素'],['sunset','四階暮色'],['pin','針式點陣'],['flip','翻點看板']]},
    {group:'pixel',key:'pixelCell',label:'Cell Size 像素格 px',lo:1,hi:40,value:6,shapes:true},
    {group:'pixel',key:'pixelDither',label:'Dither 抖色強度 %',lo:0,hi:100,value:80,when:{pixel:['sixteen','sunset','pin','flip']},shapes:true},
    {group:'pixel',key:'pixelDiameter',label:'Dot Size 點徑 %',lo:50,hi:100,value:90,when:{pixel:['pin','flip']},shapes:true},
    {group:'echo',key:'echo',label:'Three-Ink Echo 三色疊影 %',lo:0,hi:100,value:0},
    {group:'echo',key:'echoAngle',label:'Direction 方向 °',lo:0,hi:359,value:20,shapes:true},
    {group:'frame',key:'frame',label:'Frame 外框',choices:[['none', '關'], ['instant', '拍立得'], ['stamp', '郵票'], ['film', '底片']]},
    {group:'frame',key:'frameSize',label:'Frame Width 邊框寬度 %',lo:0,hi:100,value:50,shapes:true},
    {group:'vhs',key:'vhsChroma',label:'Colour Bleed 色彩抹開 %',lo:0,hi:100,value:0},
    {group:'vhs',key:'vhsEdge',label:'Edge Halo 銳化光暈 %',lo:0,hi:100,value:0},
    {group:'vhs',key:'vhsJitter',label:'Line Jitter 掃描線抖動 %',lo:0,hi:100,value:0},
    {group:'vhs',key:'vhsTrack',label:'Tracking 追蹤噪聲帶 %',lo:0,hi:100,value:0},
    {group:'vhs',key:'vhsHead',label:'Head Switch 底部切換帶 %',lo:0,hi:100,value:0},
    {group:'vhs',key:'vhsDrop',label:'Dropouts 掉幀斑點 %',lo:0,hi:100,value:0},
    {group:'air',key:'snow',label:'Snow 雪花 %',lo:0,hi:100,value:0},
    {group:'air',key:'airGhost',label:'Ghosting 重影距離 px',lo:0,hi:120,value:0},
    {group:'air',key:'airRoll',label:'Vertical Roll 垂直滾動 %',lo:0,hi:100,value:0},
    {group:'air',key:'airHum',label:'Hum Bar 滾動橫條 %',lo:0,hi:100,value:0},
    {group:'cam',key:'camCell',label:'Low Resolution 低解析 px',lo:0,hi:16,value:0},
    {group:'cam',key:'camLace',label:'Interlace 隔行錯位 px',lo:0,hi:40,value:0},
    {group:'cam',key:'camStamp',label:'Stamp Area 時間戳底框 %',lo:0,hi:100,value:0},
    {group:'text',key:'glyph',label:'Characters 字元',choices:[['none', '關'], ['ascii', 'ASCII'], ['braille', '點字'], ['block', '方塊字'], ['rain', '數字雨'], ['text', '自訂文字']]},
    {group:'text',key:'glyphText',label:'Words 自訂文字',text:true,max:60,value:stock,when:{glyph: ['text']},shapes:true},
    {group:'text',key:'glyphOrder',label:'Fill 填字方式',choices:[['run', '循環填滿'], ['tone', '依亮度選字']],when:{glyph: ['text']},shapes:true},
    {group:'text',key:'glyphCell',label:'Character Size 字元高度 px',lo:6,hi:80,value:14,shapes:true},
    {group:'text',key:'glyphWide',label:'Column Width 欄寬（字高的 %）',lo:35,hi:100,value:50,shapes:true},
    {group:'text',key:'glyphPen',label:'Stroke 筆畫粗細 %',lo:50,hi:200,value:100,when:{glyph:['ascii','braille','rain','text']},shapes:true},
    {group:'text',key:'glyphRamp',label:'Ramp 字元階梯',choices:[['fine', '全部 95 字'], ['short', '十階'], ['digits', '數字'], ['marks', '符號']],when:{glyph: ['ascii']},shapes:true},
    {group:'text',key:'glyphFollow',label:'Follow Edges 貼合輪廓 %',lo:0,hi:100,value:60,when:{glyph: ['ascii', 'text']},shapes:true},
    {group:'text',key:'glyphGround',label:'Ground 底色',choices:[['dark', '深底亮字'], ['paper', '紙底墨字']],shapes:true},
    {group:'text',key:'glyphDither',label:'Dither 誤差擴散 %',lo:0,hi:100,value:90,when:{glyph: ['braille', 'block']},shapes:true},
    {group:'text',key:'glyphInk',label:'Letter Colour 字元色彩',choices:[['mono', '單色'], ['ansi', '16 色'], ['own', '原圖色彩']],shapes:true},
    {group:'text',key:'rainSet',label:'Rain Letters 雨的字元',choices:[['kana', '片假名'], ['binary', '二進位']],when:{glyph: ['rain']},shapes:true},
    {group:'text',key:'rain',label:'Rain 雨絲明暗 %',lo:0,hi:100,value:75,when:{glyph: ['rain']},shapes:true}
  ];
  const defaults=Object.freeze(Object.fromEntries(controls.map(c=>[c.key,c.choices?c.choices[0][0]:c.value])));
  // Controls that only shape an effect, with the ones that switch it on.
  // Until one of those is in use they change nothing, so the panel hides
  // them; 'when' does the same for the kinds that have no use for one.
  const needs={shiftAngle:['shift'],shiftSoft:['shift'],smearAngle:['smear'],smearGhost:['smear'],smearKeep:['smear'],
    prismX:['prism','prismGhost','prismHalo'],prismY:['prism','prismGhost','prismHalo'],glassPitch:['glass'],glassAngle:['glass'],glassLight:['glass'],
    warpScale:['warp'],warpAngle:['warp'],glowLevel:['glow'],glowRadius:['glow'],neonLines:['neon'],neonColor:['neon'],artSize:['art'],artDetail:['art'],
    cutSize:['cut'],cutThick:['cut'],leakTone:['leak'],lensX:['zoom','focus','bokeh'],lensY:['zoom','focus','bokeh'],fadeAngle:['fade'],mapMix:['map'],
    liteInk:['lite'],liteSize:['lite'],litePower:['lite'],pixelCell:['pixel'],echoAngle:['echo'],frameSize:['frame'],glitchBand:['glitch'],glitchColor:['glitch','glitchBlocks'],
    scanPitch:['scan'],maskPitch:['mask'],glyphCell:['glyph'],glyphWide:['glyph'],glyphGround:['glyph'],glyphInk:['glyph']};
  const folds=c=>!!(c.when||needs[c.key]);
  const shown=(c,p)=>(!c.when||Object.entries(c.when).every(([key,kinds])=>kinds.includes(p[key])))&&(!needs[c.key]||needs[c.key].some(key=>p[key]!==defaults[key]));
  function settings(input){
    const p={},from=input&&typeof input==='object'?input:{};
    for(const c of controls){
      const v=from[c.key];
      // Free text: one line, characters without a glyph kept for the note.
      if(c.text){p[c.key]=typeof v==='string'?[...v.replace(/\s+/g,' ')].slice(0,c.max).join(''):c.value;continue;}
      if(c.choices)p[c.key]=c.choices.some(([id])=>id===v)?v:c.choices[0][0];
      else{const n=typeof v==='number'?v:NaN;p[c.key]=Number.isFinite(n)?clamp(round(n),c.lo,c.hi):c.value;}
    }
    return p;
  }
  // An effect is on when any control that draws something leaves its
  // default. Size, seed, angles and the like only shape one that is on.
  function active(p,group=null){
    return !!p&&controls.some(c=>!c.shapes&&(!group||c.group===group)&&p[c.key]!==undefined&&p[c.key]!==(c.choices?c.choices[0][0]:c.value));
  }
  // What a look stores: only the controls that differ, or null when off.
  function compact(input){
    const p=settings(input);
    if(!active(p))return null;
    return Object.fromEntries(controls.filter(c=>p[c.key]!==defaults[c.key]).map(c=>[c.key,p[c.key]]));
  }

  // Document-anchored noise.
  function hash(x,y,s){
    let h=imul(x,0x27d4eb2d)^imul(y,0x165667b1)^imul(s,0x9e3779b1);
    h=imul(h^(h>>>15),0x85ebca6b);h=imul(h^(h>>>13),0xc2b2ae35);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function wave1(t,s){const i=floor(t),f=t-i,u=f*f*(3-2*f);return hash(i,0,s)*(1-u)+hash(i+1,0,s)*u;}
  function field2(x,y,s){
    const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
    return (hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v;
  }
  // The same noise along one row: read(v) gives field2(U[x],v,s) for every
  // x at once. The lattice row is hashed once and its two neighbours are
  // kept, so slow noise costs a blend per pixel (v0.6.169; same bits).
  function lane(U,s){
    const W=U.length,I=new Int32Array(W),T=new Float64Array(W),out=new Float64Array(W);
    let lo=Infinity,hi=-Infinity;
    for(let x=0;x<W;x++){const i=floor(U[x]),f=U[x]-i;I[x]=i;T[x]=f*f*(3-2*f);if(i<lo)lo=i;if(i>hi)hi=i;}
    for(let x=0;x<W;x++)I[x]-=lo;
    const rows=[new Float64Array(W),new Float64Array(W)],kept=[NaN,NaN],nodes=new Float64Array(hi-lo+2);
    const node=j=>{
      const k=j&1,o=rows[k];if(kept[k]===j)return o;
      kept[k]=j;for(let i=0;i<nodes.length;i++)nodes[i]=hash(i+lo,j,s);
      for(let x=0;x<W;x++){const i=I[x],u=T[x];o[x]=nodes[i]*(1-u)+nodes[i+1]*u;}
      return o;
    };
    return y=>{const j=floor(y),g=y-j,v=g*g*(3-2*g),a=node(j),b=node(j+1);for(let x=0;x<W;x++)out[x]=a[x]*(1-v)+b[x]*v;return out;};
  }
  const along=(W,fn)=>Float64Array.from({length:W},(_,x)=>fn(x));
  // hash(I[x],j,s) for every x of a row, worked out once per lattice row.
  function speckle(I,s){
    const W=I.length,out=new Float64Array(W);let kept=NaN;
    return j=>{if(kept!==j){kept=j;for(let x=0,was=NaN,v=0;x<W;x++){if(I[x]!==was){was=I[x];v=hash(was,j,s);}out[x]=v;}}return out;};
  }
  const linear=Float32Array.from({length:256},(_,i)=>pow(i/255,2.2));
  const encoded=Uint8Array.from({length:4097},(_,i)=>round(255*pow(i/4096,1/2.2)));
  const toByte=l=>encoded[l<=0?0:l>=1?4096:(l*4096+.5)|0];
  // toByte(1-(1-l)*exp(-g)) for g>=0. A fine table stands in for exp unless
  // the result lies so close to the next step that it could tip over.
  const falls=Float64Array.from({length:16386},(_,i)=>exp(-i/1024));
  function lifted(l,g){
    if(g<16){
      const u=g*1024,i=u|0,v=(1-(1-l)*(falls[i]+(falls[i+1]-falls[i])*(u-i)))*4096+.5,k=v|0,f=v-k;
      if(f>.002&&f<.998&&k>0&&k<4096)return encoded[k];
    }
    return toByte(1-(1-l)*exp(-g));
  }

  // lifted() of a byte, without exp (v0.6.179). More light never darkens, so
  // each byte has one amount of light at which it reaches each value:
  // steps[byte<<8|value]. A coarse table names the values at both ends of the
  // light's own small range, and one comparison picks between them. The few
  // too close to call are worked out in full, so every byte stays the same.
  let lifts=null;
  function liftTables(){
    if(lifts)return lifts;
    const steps=new Int32Array(65537).fill(0x7fffffff),reached=new Uint8Array(4096*256),first=new Float64Array(256);
    for(let v=0,i=0;v<256;v++){while(i<=4096&&encoded[i]<v)i++;first[v]=i>4096?2:(i-.5)/4096;}
    for(let b=0;b<256;b++){
      const l=linear[b];
      for(let q=1;q<256;q++){const x=first[q],g=x<=l?0:x>=1?Infinity:Math.log((1-l)/(1-x));if(g<7.9)steps[b<<8|q]=ceil(g*268435456);}
      // Rows of 1/128 of the light's own size, from 2^-21 up.
      for(let k=0,v=0;k<3200;k++){const e=k>>>7,g=e?(128|k&127)*pow(2,e-1):k;while(v<255&&steps[b<<8|v+1]<=g)v++;reached[k<<8|b]=v;}
    }
    return lifts={steps,reached,light:new Int32Array(0),rows:new Int32Array(0)};
  }
  // One row of light laid over one row of bytes: amount*(a*.95+q*.4)*1.5.
  function liftRow(T,P,o,i,n,a,u,q,v,amount){
    if(T.light.length<n){T.light=new Int32Array(n);T.rows=new Int32Array(n);}
    const {steps,reached,light,rows}=T,k=amount*1.5*268435456,u0=u,v0=v;
    for(let x=0;x<n;x++,u++,v++){const g=min(2147483000,(a[u]*.95+q[v]*.4)*k)|0;light[x]=g;const e=24-clz32(g|255);rows[x]=(((e+1)<<7)+((g>>>e)&127)-(g<128?128:0))<<8;}
    for(let x=0;x<n;x++,i++){
      const z=P[i],r=rows[x]|z,t=reached[r],h=reached[r+256]-t,d=steps[z<<8|t+h]-light[x];
      // Two steps in one range, or a light that lies on the step: ask lifted.
      if(h>1||h&&d+64>>>0<128)o[i]=lifted(linear[z],amount*(a[u0+x]*.95+q[v0+x]*.4)*1.5);
      else o[i]=t+(h&d-1>>31);
    }
  }

  // Working picture: red, green and blue planes, one array three times for
  // a grey picture, and opacity, null while every pixel is opaque. Passes
  // never write into a plane they were given.
  // curve: the picture's levels, laid on while the planes are filled
  // (v0.6.179). Only for a picture without transparency.
  function open(src,curve=null){
    const {width:W,height:H,alpha,color:c}=src,n=W*H;
    const a=alpha&&!allSolid(alpha)?alpha:null;
    const area={Ax:0,Ay:0,Bx:W,By:H},over=c&&!c.left&&!c.top&&c.width===W&&c.height===H,lut=a?null:curve;
    if(!c){
      let l=src.luma;if(lut){const o=new Uint8Array(n);for(let i=0;i<n;i++)o[i]=lut[l[i]];l=o;}
      return {W,H,r:l,g:l,b:l,a,area,curved:!!lut};
    }
    const l=over?null:src.luma,r=l?new Uint8Array(l):new Uint8Array(n),g=l?new Uint8Array(l):new Uint8Array(n),b=l?new Uint8Array(l):new Uint8Array(n),d=c.data;
    if(over&&lut)for(let i=0,j=0;i<n;i++,j+=3){r[i]=lut[d[j]];g[i]=lut[d[j+1]];b[i]=lut[d[j+2]];}
    else if(over)for(let i=0,j=0;i<n;i++,j+=3){r[i]=d[j];g[i]=d[j+1];b[i]=d[j+2];}
    else for(let y=0,j=0;y<c.height;y++)for(let x=0,i=(c.top+y)*W+c.left;x<c.width;x++,i++,j+=3){r[i]=d[j];g[i]=d[j+1];b[i]=d[j+2];}
    return {W,H,r,g,b,a,area,curved:!!(over&&lut)};
  }
  const solid=new WeakMap();
  function allSolid(alpha){
    let v=solid.get(alpha);
    if(v===undefined){
      v=true;const n=alpha.length,whole=alpha.byteOffset&3?null:new Int32Array(alpha.buffer,alpha.byteOffset,n>>2);
      if(whole)for(let i=0;i<whole.length;i++)if(whole[i]!==-1){v=false;break;}
      for(let i=whole?n&~3:0;v&&i<n;i++)if(alpha[i]!==255)v=false;
      solid.set(alpha,v);
    }
    return v;
  }
  function close(s,src,tinted){
    const {W,H,r,g,b}=s,n=W*H,alpha=s.a?s.a:src.alpha&&src.alpha.length===n?(s.opened===s.a?src.alpha:new Uint8Array(n).fill(255)):src.alpha;
    const {Ax,Ay,Bx,By}=s.area,{color,luma:_,...rest}=Object.getOwnPropertyDescriptor(src,'luma').get?plainly(src):src;
    if(tinted){
      const data=new Uint8Array(3*n);
      for(let y=Ay;y<By;y++)for(let i=y*W+Ax,j=3*i,end=y*W+Bx;i<end;i++,j+=3){data[j]=r[i];data[j+1]=g[i];data[j+2]=b[i];}
      // Four Color hardly ever asks for the lightness, so it is worked out
      // when it is first read (v0.6.179).
      const out={...rest,alpha,color:{left:0,top:0,width:W,height:H,data}};
      const read=()=>{const luma=new Uint8Array(n);for(let y=Ay;y<By;y++)for(let i=y*W+Ax,j=3*i,end=y*W+Bx;i<end;i++,j+=3)luma[i]=.2126*data[j]+.7152*data[j+1]+.0722*data[j+2]+.5;return luma;};
      return Object.defineProperty(out,'luma',{configurable:true,enumerable:true,get(){const value=read();Object.defineProperty(out,'luma',{value,enumerable:true,writable:true,configurable:true});return value;}});
    }
    const luma=new Uint8Array(n);
    for(let y=Ay;y<By;y++)for(let i=y*W+Ax,end=y*W+Bx;i<end;i++)luma[i]=.2126*r[i]+.7152*g[i]+.0722*b[i]+.5;
    return {...rest,luma,alpha};
  }
  const plainly=src=>{const o={};for(const key of Object.keys(src))if(key!=='luma')o[key]=src[key];return o;};
  // Run a per-plane pass once for each different plane.
  function planes(s,fn){
    const r=fn(s.r,0),g=s.g===s.r?r:fn(s.g,1),b=s.b===s.r?r:s.b===s.g?g:fn(s.b,2);
    return {...s,r,g,b};
  }
  // Read every pixel from another place, bilinear, edges held. Opacity
  // weighs the colours, so hidden pixels never bleed in.
  function* remap(s,coord,{Ax=0,Ay=0,Bx=s.W,By=s.H}={}){
    const {W,H,a}=s,n=W*H,list=[...new Set([s.r,s.g,s.b])],out=list.map(()=>new Uint8Array(n)),A=a?new Uint8Array(n):null,o={x:0,y:0};
    const three=list.length>1,p0=list[0],p1=list[1]||p0,p2=list[2]||p1,q0=out[0],q1=out[1],q2=out[2];
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;for(let x=Ax,k=y*W+Ax;x<Bx;x++,k++){
      coord(x,y,o);
      const X=o.x<0?0:o.x>W-1?W-1:o.x,Y=o.y<0?0:o.y>H-1?H-1:o.y,x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0;
      const i=y0*W+x0,j=x0+1<W?i+1:i,d=y0+1<H?W:0;
      let e=(1-fx)*(1-fy),f=fx*(1-fy),g=(1-fx)*fy,h=fx*fy;
      if(A){
        e*=a[i];f*=a[j];g*=a[i+d];h*=a[j+d];
        const all=e+f+g+h;
        if(all<.5)continue;
        A[k]=all+.5;e/=all;f/=all;g/=all;h/=all;
      }
      q0[k]=p0[i]*e+p0[j]*f+p0[i+d]*g+p0[j+d]*h+.5;
      if(three){
        q1[k]=p1[i]*e+p1[j]*f+p1[i+d]*g+p1[j+d]*h+.5;
        if(q2)q2[k]=p2[i]*e+p2[j]*f+p2[i+d]*g+p2[j+d]*h+.5;
      }
    }}
    const at=p=>out[list.indexOf(p)];
    return {...s,r:at(s.r),g:at(s.g),b:at(s.b),a:A};
  }
  // Print the three channels away from their places. taps[c] lists where one
  // channel is averaged from, as whole-pixel steps with weights that add up
  // to one. A cutout is laid over white first, as the colours of a
  // separation that ran off its shape would print.
  function* slid(s,taps,{Ay=0,By=s.H}={}){
    const {W,H,a}=s,n=W*H,from=[s.r,s.g,s.b];
    const row=new Float32Array(W),hold=new Float32Array(W),A=a?new Uint8Array(n):null,cover=a?new Float32Array(n):null;
    const out=[];
    for(let c=0;c<3;c++){
      const P=from[c];if(!a&&taps[c].every(([x,y])=>!x&&!y)){out.push(P);continue;}
      const o=new Uint8Array(n);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        row.fill(.5);if(a)hold.fill(0);
        for(const [sx,sy,w] of taps[c]){
          const b=clamp(y+sy,0,H-1)*W,lo=clamp(-sx,0,W),hi=clamp(W-sx,0,W);
          if(a){
            for(let x=0;x<W;x++){const j=b+(x<lo?0:x<hi?x+sx:W-1),q=a[j];hold[x]+=w*q;row[x]+=w*(P[j]*q/255+255-q);}
            continue;
          }
          if(lo){const v=w*P[b];for(let x=0;x<lo;x++)row[x]+=v;}
          for(let x=lo,j=b+lo+sx;x<hi;x++,j++)row[x]+=w*P[j];
          if(hi<W){const v=w*P[b+W-1];for(let x=max(hi,lo);x<W;x++)row[x]+=v;}
        }
        const k=y*W;
        for(let x=0;x<W;x++)o[k+x]=row[x];
        if(a)for(let x=0;x<W;x++)if(hold[x]>cover[k+x])cover[k+x]=hold[x];
      }
      out.push(o);
    }
    if(!a)return {...s,r:out[0],g:out[1],b:out[2]};
    return {...s,...uncover(out,cover,A),a:A};
  }
  // Straight colour whose cover over white gives the same three values.
  function uncover(out,cover,A){
    for(let k=0;k<A.length;k++){
      const q=round(cover[k]);A[k]=q;
      if(q&&q<255)for(const P of out)P[k]=clamp(round(255-(255-P[k])*255/q),0,255);
    }
    return {r:out[0],g:out[1],b:out[2]};
  }
  // One place, whole or between pixels, as weighted whole-pixel steps.
  function between(x,y,w=1){
    const i=floor(x),j=floor(y),u=x-i,v=y-j;
    return [[i,j,w*(1-u)*(1-v)],[i+1,j,w*u*(1-v)],[i,j+1,w*(1-u)*v],[i+1,j+1,w*u*v]].filter(q=>q[2]>1e-6);
  }
  // Read each channel from a run of places on the line through (cx,cy):
  // reach(r2,o) gives the scale of that line, 1-o.pull*middle[c], how far
  // the run spreads about it and how many places it averages. Nearest pixels
  // are enough, as a run averages several. The channels share the ray.
  function* rayed(s,cx,cy,middle,reach,{Ax=0,Ay=0,Bx=s.W,By=s.H}={}){
    const {W,H,a}=s,n=W*H,from=[s.r,s.g,s.b],out=[0,1,2].map(()=>new Uint8Array(n)),A=a?new Uint8Array(n):null,cover=a?new Float32Array(n):null,o={pull:0,wide:0,taps:1};
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const v=y-cy;
      for(let x=Ax,k=y*W+Ax;x<Bx;x++,k++){
        const u=x-cx;reach(u*u+v*v,o);
        const m=o.taps,pull=o.pull,wide=o.wide;
        for(let c=0;c<3;c++){
          const P=from[c],near=1-pull*(middle[c]-wide),far=1-pull*(middle[c]+wide),step=m>1?(far-near)/(m-1):0;let sum=0,held=0,e=near;
          if(m===1){
            let X=cx+u*e,Y=cy+v*e;X=X<0?0:X>W-1?W-1:X;Y=Y<0?0:Y>H-1?H-1:Y;
            const x0=X|0,y0=Y|0,f=X-x0,g=Y-y0,i=y0*W+x0,j=x0+1<W?i+1:i,d=y0+1<H?W:0;
            if(!a){out[c][k]=(P[i]*(1-f)+P[j]*f)*(1-g)+(P[i+d]*(1-f)+P[j+d]*f)*g+.5;continue;}
            const t=g<.5?(f<.5?i:j):(f<.5?i+d:j+d),q=a[t];sum=P[t]*q/255+255-q;held=q;
          }else for(let t=0;t<m;t++,e+=step){
            let X=(cx+u*e+.5)|0,Y=(cy+v*e+.5)|0;X=X<0?0:X>=W?W-1:X;Y=Y<0?0:Y>=H?H-1:Y;
            const j=Y*W+X;
            if(a){const q=a[j];held+=q;sum+=P[j]*q/255+255-q;}else sum+=P[j];
          }
          out[c][k]=sum/m+.5;if(a&&held/m>cover[k])cover[k]=held/m;
        }
      }
    }
    return a?{...s,...uncover(out,cover,A),a:A}:{...s,r:out[0],g:out[1],b:out[2]};
  }
  // Move the three channels apart. taps(x,y,c,visit) names the places one
  // channel is averaged from. A cutout is laid over white first, as the
  // colours of a separation that ran off its shape would print.
  function* split(s,taps){
    const {W,H,a}=s,n=W*H,out=[0,1,2].map(()=>new Uint8Array(n)),A=a?new Uint8Array(n):null,from=[s.r,s.g,s.b];
    let P=null,sum=0,weight=0,cover=0;
    const visit=(px,py)=>{
      const X=px<0?0:px>W-1?W-1:px,Y=py<0?0:py>H-1?H-1:py,x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0;
      const i=y0*W+x0,j=x0+1<W?i+1:i,d=y0+1<H?W:0;
      const e=(1-fx)*(1-fy),f=fx*(1-fy),g=(1-fx)*fy,h=fx*fy;
      weight++;
      if(a){
        const u=e*a[i],v=f*a[j],w=g*a[i+d],z=h*a[j+d],all=u+v+w+z;
        cover+=all;sum+=(P[i]*u+P[j]*v+P[i+d]*w+P[j+d]*z)/255+255-all;
      }else sum+=P[i]*e+P[j]*f+P[i+d]*g+P[j+d]*h;
    };
    for(let y=0,k=0;y<H;y++){if((y&31)===16)yield;for(let x=0;x<W;x++,k++){
      let most=0;
      for(let c=0;c<3;c++){
        P=from[c];sum=weight=cover=0;taps(x,y,c,visit);
        const v=sum/weight;out[c][k]=v+.5;
        if(a)most=max(most,cover/weight);
      }
      if(!A)continue;
      // Straight colour whose cover over white gives the same three values.
      const alpha=round(most);A[k]=alpha;
      if(alpha)for(let c=0;c<3;c++)out[c][k]=clamp(round(255-(255-out[c][k])*255/alpha),0,255);
    }}
    return {...s,r:out[0],g:out[1],b:out[2],a:A};
  }
  // A soft copy of a plane at reduced size: means of f x f cells, three box
  // passes, read back with row(y,out). prepare maps a byte before the means.
  function soft(plane,W,H,radius,prepare=null,wide=radius){
    const f=max(1,floor(min(radius,wide)/3)),w=ceil(W/f),h=ceil(H/f),d=new Float32Array(w*h),lut=prepare||Float32Array.from({length:256},(_,i)=>i);
    for(let y=0;y<H;y++)for(let c=0,o=floor(y/f)*w,i=y*W,row=i+W;c<w;c++,o++){let v=d[o];for(const end=min(row,i+f);i<end;i++)v=fround(v+lut[plane[i]]);d[o]=v;}
    return melted(d,w,h,f,W,H,radius,wide);
  }
  // The second half of soft: cell sums, blurred, and read a row at a time.
  function melted(d,w,h,f,W,H,radius,wide=radius){
    for(let y=0,k=0;y<h;y++){const hh=min(f,H-y*f);for(let x=0;x<w;x++,k++)d[k]/=hh*min(f,W-x*f);}
    const box=(len,lines,step,stride,r)=>{
      if(r<1)return;
      const t=new Float32Array(len),k=1/(2*r+1);
      for(let l=0;l<lines;l++){
        const base=l*stride;let sum=0;
        for(let i=-r;i<=r;i++)sum+=d[base+clamp(i,0,len-1)*step];
        for(let i=0;i<len;i++){t[i]=sum*k;sum+=d[base+min(len-1,i+r+1)*step]-d[base+max(0,i-r)*step];}
        for(let i=0;i<len;i++)d[base+i*step]=t[i];
      }
    };
    // Down the columns, a whole row of running sums at a time.
    const spare=new Float32Array(w*h),run=new Float64Array(w);
    const drop=r=>{
      if(r<1)return;
      const k=1/(2*r+1),t=spare;run.fill(0);
      for(let i=-r;i<=r;i++)for(let x=0,o=clamp(i,0,h-1)*w;x<w;x++,o++)run[x]+=d[o];
      for(let y=0,i=0;y<h;y++)for(let x=0,a=min(h-1,y+r+1)*w,b=max(0,y-r)*w;x<w;x++,i++,a++,b++){t[i]=run[x]*k;run[x]+=d[a]-d[b];}
      d.set(t);
    };
    const rx=max(1,round(wide/f*.6)),ry=max(1,round(radius/f*.6));
    for(let n=0;n<3;n++){box(w,h,1,w,rx);drop(ry);}
    const X0=new Int32Array(W),TX=new Float32Array(W);
    for(let x=0;x<W;x++){const u=clamp((x+.5)/f-.5,0,w-1);X0[x]=min(max(0,w-2),floor(u));TX[x]=w>1?u-X0[x]:0;}
    const next=w>1?1:0,wides=[new Float64Array(W),new Float64Array(W)],kept=[-1,-1];
    const wideRow=j=>{
      const k=j&1,o=wides[k];if(kept[k]===j)return o;
      kept[k]=j;for(let x=0,a=j*w;x<W;x++){const i=a+X0[x],s=TX[x];o[x]=d[i]*(1-s)+d[i+next]*s;}
      return o;
    };
    return {row(y,out){
      const v=clamp((y+.5)/f-.5,0,h-1),y0=min(max(0,h-2),floor(v)),t=h>1?v-y0:0;
      const a=wideRow(y0),b=h>1?wideRow(y0+1):a;
      for(let x=0;x<W;x++)out[x]=a[x]*(1-t)+b[x]*t;
      return out;
    }};
  }

  // The same blur when only an area is asked for (v0.6.175): the three passes
  // look 3r cells far, so a cut on whole cells with that much round it holds
  // every value the area needs. fill(x0,y0,x1,y1) draws the plane of a cut.
  function softCut(W,H,radius,{Ax,Ay,Bx,By}){
    const f=max(1,floor(radius/3)),room=f*(3*max(1,round(radius/f*.6))+3);
    const x0=max(0,floor((Ax-room)/f)*f),y0=max(0,floor((Ay-room)/f)*f),x1=min(W,ceil((Bx+room)/f)*f),y1=min(H,ceil((By+room)/f)*f);
    return (x1-x0)*(y1-y0)>.7*W*H?null:{Ax:x0,Ay:y0,Bx:x1,By:y1};
  }
  function softIn(fill,W,H,radius,prepare,area){
    const at=softCut(W,H,radius,area),{Ax:x0,Ay:y0,Bx:x1,By:y1}=at||{};
    if(!at){const all=soft(fill(0,0,W,H),W,H,radius,prepare);return {row:all.row,left:0};}
    const cut=soft(fill(x0,y0,x1,y1),x1-x0,y1-y0,radius,prepare);
    return {row:(y,out)=>cut.row(y-y0,out),left:x0};
  }

  // Levels, brightness, contrast and saturation of the picture itself.
  function levels(p){
    const {fxBlack:lo,fxWhite:hi,fxContrast:c,fxGamma:gm}=p,gain=c>=0?1/(1-c/100):1+c/100;
    return lo||hi<255||c||gm!==100?Uint8Array.from({length:256},(_,i)=>round(255*clamp((pow(clamp((i-lo)/(hi-lo),0,1),100/gm)-.5)*gain+.5,0,1))):null;
  }
  function* grade(s,p){
    const sat=p.fxSat,lut=s.curved?null:levels(p);
    let q=s.curved?{...s,curved:false}:s;
    if(lut)q=planes(s,P=>{const o=new Uint8Array(P.length);for(let i=0;i<o.length;i++)o[i]=lut[P[i]];return o;});
    if(sat===100||(q.r===q.g&&q.g===q.b))return q;
    // Planes nobody else holds are written over in place.
    const n=s.W*s.H,k=sat/100,{r,g,b}=q,mine=lut||s.curved,R=mine?r:new Uint8Array(n),G=mine?g:new Uint8Array(n),B=mine?b:new Uint8Array(n);
    for(let i=0;i<n;i++){
      const x=r[i],y=g[i],z=b[i],l=.2126*x+.7152*y+.0722*z,u=l+(x-l)*k+.5,v=l+(y-l)*k+.5,w=l+(z-l)*k+.5;
      R[i]=u<0?0:u>255?255:u;G[i]=v<0?0:v>255?255:v;B[i]=w<0?0:w>255?255:w;
    }
    return {...q,r:R,g:G,b:B};
  }
  // Warp (v0.6.142): the picture drawn on water. Wave bends rows and
  // columns by sines, Swirl turns the middle and leaves the rim, Liquid
  // pushes with two sizes of smooth noise.
  function* warped(s,p,L){
    const {W,H}=s,amount=p.warp/100,scale=max(4,L(p.warpScale)),t=p.warpAngle*PI/180,c=cos(t),d=sin(t),mx=W/2,my=H/2;
    if(p.warpType==='swirl'){
      const reach=scale*2.4,turn=amount*4.2;
      return (yield* remap(s,(x,y,o)=>{
        const u=x-mx,v=y-my,q=sqrt(u*u+v*v)/reach;
        if(q>=1){o.x=x;o.y=y;return;}
        const w=(1-q)*(1-q)*turn,e=cos(w),f=sin(w);o.x=mx+u*e-v*f;o.y=my+u*f+v*e;
      },s.area));
    }
    if(p.warpType==='liquid'){
      const push=amount*scale*.95,seed=p.seed+611;
      return (yield* remap(s,(x,y,o)=>{
        const u=x/scale,v=y/scale;
        const a=field2(u,v,seed)+.45*field2(2.3*u,2.3*v,seed+1)-.725,b=field2(u,v,seed+2)+.45*field2(2.3*u,2.3*v,seed+3)-.725;
        o.x=x+2*push*a;o.y=y+2*push*b;
      },s.area));
    }
    const k=2*PI/scale,push=amount*scale*.16;
    return (yield* remap(s,(x,y,o)=>{
      const u=(x-mx)*c+(y-my)*d,v=-(x-mx)*d+(y-my)*c;
      const a=push*(sin(v*k)+.35*sin(2.17*v*k+1.3)),b=push*.45*sin(u*k*.8+.7);
      o.x=x+a*c-b*d;o.y=y+a*d+b*c;
    },s.area));
  }
  // Glass (v0.6.141): the picture behind patterned glass. Each reed or
  // square acts as a lens that squeezes a wider strip of the picture into
  // its own width; Frost scatters. Light catches one side of every rib.
  function* glazed(s,p,L){
    const {W,H}=s,amount=p.glass/100,pitch=max(3,L(p.glassPitch)),t=p.glassAngle*PI/180,c=cos(t),d=sin(t),mx=W/2,my=H/2;
    const shine=p.glassLight/100*.34*min(1,amount*2);
    if(p.glassType==='frost'){
      const seed=p.seed+733,cell=max(1,pitch/16),push=amount*pitch*.62;
      const cells=Int32Array.from({length:W},(_,x)=>floor(x/cell)),slopes=along(W,x=>x/pitch*2.2),jx=speckle(cells,seed),jy=speckle(cells,seed+2),fx=lane(slopes,seed+1),fy=lane(slopes,seed+3);let at=-1,a,b,c1,d1;
      const out=(yield* remap(s,(x,y,o)=>{
        if(y!==at){at=y;const j=floor(y/cell),v=y/pitch*2.2;a=jx(j);b=jy(j);c1=fx(v);d1=fy(v);}
        o.x=x+push*(.34*(a[x]-.5)+.9*(c1[x]-.5));
        o.y=y+push*(.34*(b[x]-.5)+.9*(d1[x]-.5));
      },s.area));
      if(!shine)return out;
      const here=lane(slopes,seed+1),there=lane(slopes.map(v=>v+.25),seed+1);let row=-1,e,f;
      return lit(out,(x,y)=>{if(y!==row){row=y;const v=y/pitch*2.2;e=here(v);f=there(v+.25);}return shine*.7*(e[x]-f[x])*2;},s.area);
    }
    const block=p.glassType==='block',power=amount*(block?2.2:3.4);
    // Slope of the lens at -.5 to .5 across a rib: flat at the ridge, steep
    // in the groove, as in rolled glass.
    const lens=u=>u*(1+power*(.35+2.6*u*u));
    const out=(yield* remap(s,(x,y,o)=>{
      const u=((x-mx)*c+(y-my)*d)/pitch,v=(-(x-mx)*d+(y-my)*c)/pitch,i=floor(u+.5),j=block?floor(v+.5):0;
      const a=(i+lens(u-i))*pitch,b=block?(j+lens(v-j))*pitch:v*pitch;
      o.x=mx+a*c-b*d;o.y=my+a*d+b*c;
    },s.area));
    return shine?lit(out,(x,y)=>{
      const u=((x-mx)*c+(y-my)*d)/pitch,f=u-floor(u+.5);
      let g=-f*1.5+(f<-.36?(-.36-f)*3:0)-(f>.43?.8:0);
      if(block){const v=(-(x-mx)*d+(y-my)*c)/pitch,q=v-floor(v+.5);g=.6*g-q+(q<-.38?.5:0)-(q>.44?.7:0);}
      return shine*g;
    },s.area):out;
  }
  // Lighten towards white for positive k, darken towards black for negative.
  function lit(s,k,{Ax=0,Ay=0,Bx=s.W,By=s.H}={}){
    const {W,H}=s,m=new Float32Array(W*H);
    for(let y=Ay;y<By;y++)for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++)m[i]=clamp(k(x,y),-.9,.9);
    return planes(s,P=>{const o=new Uint8Array(P.length);for(let y=Ay;y<By;y++)for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const v=P[i],q=m[i];o[i]=q>0?v+(255-v)*q+.5:v*(1+q)+.5;}return o;});
  }
  // Motion Smear (v0.6.139): light dragged one way across the sheet. Each
  // plane keeps a running memory along the direction, so the trail is one
  // pass at any length, plus three fading echoes. Keep Subject lays the
  // sharp picture back over it.
  function* smeared(s,p,L){
    const {W,H,a}=s,{Ax,Ay,Bx,By}=s.area,len=max(1,L(p.smear)),t=p.smearAngle*PI/180,dx=cos(t),dy=sin(t),across=abs(dx)>=abs(dy);
    const N=across?W:H,M=across?H:W,step=across?dy/abs(dx):dx/abs(dy),forward=(across?dx:dy)>=0,fade=exp(-2.2/(len*(across?abs(dx):abs(dy))));
    const shift=abs(step)*N,lines=M+ceil(shift)+3,base=step>0?shift+1:1,major=across?1:W,minor=across?W:1;
    const drag=(P,weigh)=>{
      const out=new Float32Array(W*H),acc=new Float32Array(lines),seen=new Uint8Array(lines);
      for(let q=0;q<N;q++){
        const i=forward?q:N-1-q,slide=step*q,o=i*major;
        const lo=max(0,floor(base-slide)),hi=min(lines-1,ceil(M-1+base-slide)+1);
        for(let j=lo;j<=hi;j++){
          const m=clamp(j-base+slide,0,M-1),m0=m|0,f=m-m0,u=o+m0*minor,v=m0+1<M?u+minor:u;
          const x=weigh?(P[u]*a[u]*(1-f)+P[v]*a[v]*f)/255:P[u]*(1-f)+P[v]*f;
          acc[j]=seen[j]?acc[j]*fade+x*(1-fade):x;seen[j]=1;
        }
        for(let m=0;m<M;m++){const j=m+base-slide,j0=j|0,f=j-j0;out[o+m*minor]=acc[j0]*(1-f)+acc[j0+1]*f;}
      }
      return out;
    };
    const cover=a?drag(a,false):null,echo=p.smearGhost/100,keep=p.smearKeep/100;
    const ghost=[1,2,3].map(n=>({x:round(-dx*len*n/3),y:round(-dy*len*n/3),k:echo*[.55,.38,.24][n-1]}));
    const A=a?new Uint8Array(W*H):null;
    if(A)for(let i=0;i<A.length;i++)A[i]=max(cover[i],a[i]*keep)+.5;
    return {...planes(s,P=>{
      const trail=drag(P,!!a),out=new Uint8Array(W*H);
      for(let y=Ay;y<By;y++)for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        let v;
        if(a){const q=a[i]*keep,z=cover[i]*(1-keep);v=q+z<.5?0:(P[i]*q+trail[i]*255*(1-keep))/(q+z);}
        else v=trail[i]*(1-keep)+P[i]*keep;
        if(echo)for(const g of ghost){
          const X=x+g.x,Y=y+g.y;
          if(X<0||Y<0||X>=W||Y>=H)continue;
          const j=Y*W+X;v+=(P[j]-v)*g.k*(a?a[j]/255:1);
        }
        out[i]=clamp(v+.5,0,255);
      }
      return out;
    }),a:A};
  }
  // Prism (v0.6.140): red bends least and blue most, away from the centre.
  // Facets lay two shifted copies of the picture over the rim, and the halo
  // is a soft ring of spectrum light.
  function* prismed(s,p){
    const {W,H}=s,all={Ax:0,Ay:0,Bx:W,By:H},cx=W*p.prismX/100-.5,cy=H*p.prismY/100-.5,half=hypot(W,H)/2,spread=p.prism/100*.085;
    let q=s;
    if(spread){
      const middle=[-.62,0,.62],wide=.38;
      q=(yield* rayed(q,cx,cy,middle,(r2,o)=>{
        const r=sqrt(r2)/half,d=spread*r*r,n=clamp(ceil(2*wide*d*r*half/2.5),1,9);
        o.taps=n;o.pull=d;o.wide=n===1?0:wide;
      },p.prismGhost?all:s.area));
    }
    if(p.prismGhost){
      const {Ax,Ay,Bx,By}=s.area,amount=p.prismGhost/100,m=min(W,H),turns=[.5,2.6,4.7].map((v,i)=>v+hash(i,3,p.seed)*.5),from=[q.r,q.g,q.b],a=q.a;
      const out=from.map(P=>new Uint8Array(P)),A=a?new Uint8Array(a):null;
      turns.forEach((t,n)=>{
        const ct=cos(t),st=sin(t),ox=ct*m*.24,oy=st*m*.24,[P0,P1,P2]=from,[o0,o1,o2]=out;
        const e0=1+.1*(0-1)*amount,e2=1+.1*(2-1)*amount;
        const place=(e,off,size)=>Int32Array.from({length:size},(_,v)=>clamp(round(v-off*e),0,size-1));
        const X0=place(e0,ox,W),X1=place(1,ox,W),X2=place(e2,ox,W),Y0=place(e0,oy,H),Y1=place(1,oy,H),Y2=place(e2,oy,H);
        for(let y=Ay;y<By;y++){
          const v=y-cy,r0=Y0[y]*W,r1=Y1[y]*W,r2=Y2[y]*W;
          for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
            const u=x-cx,side=(u*ct+v*st)/m;if(side<=.13||side>=.62)continue;
            const edge=clamp((side-.13)/.05,0,1)*clamp((.62-side)/.2,0,1);
            if(!edge)continue;
            const k=amount*edge*.78,j0=r0+X0[x],j1=r1+X1[x],j2=r2+X2[x];
            const w0=k*(a?a[j0]/255:1),w1=k*(a?a[j1]/255:1),w2=k*(a?a[j2]/255:1);
            o0[i]=o0[i]*(1-w0)+P0[j0]*w0+.5;o1[i]=o1[i]*(1-w1)+P1[j1]*w1+.5;o2[i]=o2[i]*(1-w2)+P2[j2]*w2+.5;
            if(A)A[i]=max(A[i],a[j1]*w1);
          }
        }
      });
      q={...q,r:out[0],g:out[1],b:out[2],a:A};
    }
    if(p.prismHalo){
      const {Ax,Ay,Bx,By}=s.area,amount=p.prismHalo/100*.95,ring=.6*half,wide=.17*half,out=[q.r,q.g,q.b].map(P=>new Uint8Array(P));
      const bump=(z,m,w)=>exp(-(((z-m)/w)**2)),[o0,o1,o2]=out,low=max(0,ring-2.21*wide)**2,high=(ring+2.21*wide)**2;
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        const v=y-cy;
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const u=x-cx,r2=u*u+v*v;if(r2<low||r2>high)continue;
          const z=(sqrt(r2)-ring)/wide;
          if(z<-2.2||z>2.2)continue;
          const arc=.45+.55*(.5+.5*cos(atan2(v,u)*2-.9)),k0=amount*arc*bump(z,.85,.62),k1=amount*arc*(bump(z,.05,.6)*.85),k2=amount*arc*bump(z,-.8,.62);
          o0[i]=o0[i]+(255-o0[i])*k0+.5;o1[i]=o1[i]+(255-o1[i])*k1+.5;o2[i]=o2[i]+(255-o2[i])*k2+.5;
        }
      }
      q={...q,r:out[0],g:out[1],b:out[2]};
    }
    return q;
  }
  // Chromatic Shift (v0.6.135): the colour channels printed off register.
  // RGB moves the light: red one way, blue the other, green stays. CMYK
  // moves the inks: cyan, magenta and yellow leave along three directions
  // while black, the drawing, stays put. Dispersion spreads each copy from
  // the edge out to its place instead of one hard ghost.
  function* shifted(s,p,L){
    const {W,H}=s,d=L(p.shift),t=p.shiftAngle*PI/180,dx=cos(t)*d,dy=sin(t)*d,softness=p.shiftSoft/100,n=softness?clamp(ceil(softness*abs(d)/1.5),2,12):1;
    // Spread copies land on whole pixels; a single copy may sit between.
    const run=(vx,vy)=>{
      if(n===1)return between(-vx,-vy);
      const all=new Map();
      for(let i=0;i<n;i++){const k=1-softness*i/n,x=round(-vx*k),y=round(-vy*k),key=x+','+y,q=all.get(key);if(q)q[2]+=1/n;else all.set(key,[x,y,1/n]);}
      return [...all.values()];
    };
    if(p.shiftMode!=='cmyk')return (yield* slid(s,[run(dx,dy),[[0,0,1]],run(-dx,-dy)],s.area));
    const N=W*H,ink=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],black=new Uint8Array(N);
    for(let i=0;i<N;i++){
      const peak=max(from[0][i],from[1][i],from[2][i]);black[i]=peak;
      for(let c=0;c<3;c++)ink[c][i]=peak?round(255*from[c][i]/peak):255;
    }
    const third=2*PI/3,move=[0,1,2].map(c=>run(cos(t+c*third)*d,sin(t+c*third)*d));
    const q=(yield* slid({...s,r:ink[0],g:ink[1],b:ink[2]},move,s.area)),a=s.a;
    for(const P of [q.r,q.g,q.b])for(let i=0;i<N;i++)P[i]=P[i]*(a?255-(255-black[i])*a[i]/255:black[i])/255+.5;
    return q;
  }
  // Glitch (v0.6.137): a broken video frame. The sheet falls into bands of
  // random height; some slide sideways, wrap round, and pull their colours
  // apart. Blocks copy small tiles from the wrong place. The same seed
  // always breaks the same way.
  function* glitched(s,p,L){
    const {W,H}=s,seed=p.seed*31+977,amount=p.glitch/100,colour=p.glitchColor/100,N=W*H;
    const rows=[0,1,2].map(()=>new Int32Array(H)),tone=new Uint8Array(H);
    if(amount){
      const tall=max(2,L(p.glitchBand));
      for(let y=0,n=0;y<H;n++){if((y&31)===16)yield;
        // Thin slivers gather between broad calm bands.
        const run=max(1,round(tall*(hash(n,1,seed)<.45?.08+.25*hash(n,2,seed):.35+1.6*hash(n,2,seed)))),on=hash(n,3,seed)<.28+.5*amount;
        const reach=(hash(n,4,seed)*2-1),dx=on?round(reach*abs(reach)*W*(.05+.3*amount)):0,pull=on?round((hash(n,5,seed)*2-1)*W*.05*colour*(.4+amount)):0;
        const dirty=on&&hash(n,6,seed)<.12*amount?1:0;
        for(const end=min(H,y+run);y<end;y++){rows[0][y]=dx+pull;rows[1][y]=dx;rows[2][y]=dx-pull;tone[y]=dirty;}
      }
    }
    // A cutout is torn as it lies on white, with the cover of whichever
    // channel reaches furthest, so nothing hidden comes to light.
    const over=P=>{const o=new Uint8Array(N);for(let i=0;i<N;i++)o[i]=P[i]*s.a[i]/255+255-s.a[i]+.5;return o;};
    const wrap=x=>((x%W)+W)%W,from=[s.r,s.g,s.b].map(P=>s.a?over(P):P),A=s.a?new Uint8Array(N):null,out=from.map((P,c)=>{
      const o=new Uint8Array(N);
      for(let y=0;y<H;y++){
        const base=y*W,d=wrap(rows[c][y]);
        o.set(P.subarray(base,base+W-d),base+d);if(d)o.set(P.subarray(base+W-d,base+W),base);
        // A dirty band loses its low bits, as a lost block does.
        if(tone[y])for(let i=base;i<base+W;i++)o[i]=c===1?o[i]>>1:min(255,(o[i]&0xC0)+90);
      }
      return o;
    });
    if(A)for(let y=0;y<H;y++){if((y&31)===16)yield;for(const q of rows){
      const base=y*W,d=wrap(q[y]);
      for(let x=0;x<W;x++){const v=s.a[base+(x<d?x-d+W:x-d)];if(v>A[base+x])A[base+x]=v;}
    }}
    const blocks=p.glitchBlocks/100;
    if(blocks){
      const unit=max(2,round(L(8))),count=round(6+34*blocks),mid=out.map(P=>new Uint8Array(P)),keep=A?new Uint8Array(A):null;
      for(let n=0;n<count;n++){
        const w=unit*(2+floor(hash(n,11,seed)*hash(n,12,seed)*22)),h=unit*(1+floor(hash(n,13,seed)*hash(n,14,seed)*7));
        const x0=unit*floor(hash(n,15,seed)*W/unit),y0=unit*floor(hash(n,16,seed)*H/unit);
        const dx=unit*round((hash(n,17,seed)*2-1)*14),dy=unit*round((hash(n,18,seed)*2-1)*5),one=hash(n,19,seed)<.3*(.3+colour)?floor(hash(n,20,seed)*3):-1;
        for(let y=y0;y<min(H,y0+h);y++){if((y&31)===16)yield;for(let x=x0,i=y*W+x0;x<min(W,x0+w);x++,i++){
          const j=clamp(y-dy,0,H-1)*W+wrap(x-dx);
          for(let c=0;c<3;c++)if(one<0||one===c)out[c][i]=mid[c][j];
          if(A)A[i]=one<0?keep[j]:max(A[i],keep[j]);
        }}
      }
    }
    return A?{...s,...uncover(out,Float32Array.from(A),A),a:A}:{...s,r:out[0],g:out[1],b:out[2]};
  }
  // VHS (v0.6.149): what tape does to colour television. Colour carries far
  // less detail than light, so it smears right and arrives late; the deck's
  // sharpening leaves a pale rim beside each edge; lines wander; a noise
  // band crosses where tracking fails; the last lines tear at the head
  // switch; and lost oxide shows as short white dashes.
  function* taped(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,seed=p.seed*17+4401,line=max(1,round(L(3.2)));
    let {r,g,b}=s,a=s.a;
    if(p.vhsChroma||p.vhsEdge){
      const k=p.vhsChroma/100,late=round(L(9)*k),reach=max(1,L(34)*k),fade=exp(-1/(reach*.42)),halo=p.vhsEdge/100*1.15,near=exp(-1/max(1,L(3.4)));
      const R=new Uint8Array(N),G=new Uint8Array(N),B=new Uint8Array(N),y1=new Float32Array(W),u1=new Float32Array(W),v1=new Float32Array(W),m=new Float32Array(W);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        const o=y*W,above=k?max(0,y-line)*W:o;
        for(let x=0,i=o,j=above;x<W;x++,i++,j++){
          const l=.299*r[i]+.587*g[i]+.114*b[i];y1[x]=l;
          u1[x]=.5*(b[i]-l+b[j]-(.299*r[j]+.587*g[j]+.114*b[j]));v1[x]=.5*(r[i]-l+r[j]-(.299*r[j]+.587*g[j]+.114*b[j]));
        }
        if(k){
          // A little loss to the left, a long tail to the right.
          for(const P of [u1,v1]){for(let x=1;x<W;x++)P[x]=P[x-1]*fade+P[x]*(1-fade);const back=exp(-1/(1+reach*.12));for(let x=W-2;x>=0;x--)P[x]=P[x+1]*back+P[x]*(1-back);}
        }
        if(halo){m[0]=y1[0];for(let x=1;x<W;x++)m[x]=m[x-1]*near+y1[x]*(1-near);}
        for(let x=0,i=o;x<W;x++,i++){
          const c=max(0,x-late),l=halo?y1[x]+halo*(y1[x]-m[x]):y1[x],u=u1[c],v=v1[c];
          R[i]=clamp(l+v+.5,0,255);B[i]=clamp(l+u+.5,0,255);G[i]=clamp(l-.509*v-.194*u+.5,0,255);
        }
      }
      r=R;g=G;b=B;
    }
    const jitter=p.vhsJitter/100,track=p.vhsTrack/100,head=p.vhsHead/100,drop=p.vhsDrop/100;
    if(jitter||track||head||drop){
      const R=new Uint8Array(N),G=new Uint8Array(N),B=new Uint8Array(N),A=a?new Uint8Array(N):null;
      const bands=track?[0,1].slice(0,track>.5?2:1).map(n=>({y:H*(n?.18+.2*hash(n,41,seed):.56+.26*hash(n,41,seed)),h:H*(.025+.05*track)*(n?.6:1)})):[];
      const foot=H*(.018+.034*head);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        const n=floor(y/line),o=y*W;let dx=0,noise=0;
        if(jitter)dx+=jitter*L(7)*((hash(n,42,seed)-.5)*.7+2*(wave1(y/L(38),seed+5)-.5));
        for(const q of bands){
          const d=abs(y-q.y)/q.h;
          if(d<1.6){const w=exp(-d*d*1.6);noise=max(noise,w*track);dx+=track*w*L(46)*(hash(n,43,seed)-.35);}
        }
        if(head&&y>=H-foot){const d=(y-(H-foot))/foot;noise=max(noise,head*(.35+.65*d));dx+=head*L(70)*(.25+d*d)*(.8+.4*hash(n,44,seed));}
        dx=round(dx);
        for(let x=0,i=o;x<W;x++,i++){
          const j=o+clamp(x-dx,0,W-1);let R0=r[j],G0=g[j],B0=b[j];
          if(noise>.02){
            // Long white and dark streaks a few pixels thick.
            const z=wave1(x/L(26)+hash(n,45,seed)*999,seed+n%4093),t=wave1(x/L(5),seed+n*7+3);
            if(z*.6+t*.4>.98-.58*noise){const e=z>.3?226:24,k=.4+.5*noise;R0+=(e-R0)*k;G0+=(e-G0)*k;B0+=(e-B0)*k;}
            else if(noise>.3){const l=.3*R0+.59*G0+.11*B0,k=noise*.7;R0+=(l-R0)*k;G0+=(l-G0)*k;B0+=(l-B0)*k;}
          }
          R[i]=R0;G[i]=G0;B[i]=B0;if(A)A[i]=a[j];
        }
      }
      if(drop){
        const count=round(W*H/(L(1)*L(1))*drop*.00012)+round(4*drop);
        for(let n=0;n<count;n++){
          const y0=line*floor(hash(n,51,seed)*H/line),x0=floor(hash(n,52,seed)*W),len=L(8+70*hash(n,53,seed)**2),dark=hash(n,54,seed)<.2;
          for(let y=y0;y<min(H,y0+max(1,round(line*.7)));y++){if((y&31)===16)yield;for(let x=x0,i=y*W+x0;x<min(W,x0+len);x++,i++){
            const k=pow(1-(x-x0)/len,.6)*(.75+.25*hash(x,y,seed)),e=dark?10:250;
            R[i]+=(e-R[i])*k;G[i]+=(e-G[i])*k;B[i]+=(e-B[i])*k;
          }}
        }
      }
      r=R;g=G;b=B;a=A;
    }
    return {...s,r,g,b,a};
  }
  // Aerial (v0.6.150): a weak broadcast signal. A delayed copy arrives off a
  // building (ghosting, with a faint negative after it), the frame slips so
  // the blanking bar shows, a hum bar drifts through, and snow fills in.
  function* aired(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,seed=p.seed*13+9041,roll=round(p.airRoll/100*.5*H),bar=p.airRoll?round(H*.055):0,ghost=round(L(p.airGhost)),hum=p.airHum/100,snow=p.snow/100;
    const cell=max(1,L(1.7)),out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],A=s.a?new Uint8Array(N):null,grey=s.r===s.g&&s.g===s.b;
    const span=H+bar,at=H*(.2+.6*hash(1,61,seed));
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const v=(y+roll)%span,blank=bar&&v>=H,o=y*W,yy=(blank?H-1:v)*W,gy=floor(y/cell);
      // The lines beside the bar lean, as sync recovers.
      const lean=bar?round(L(26)*exp(-min(abs(v-H),abs(v),abs(v-span))/(H*.03))):0;
      const d=abs(y-at),dark=hum?1-hum*.52*exp(-((min(d,H-d)/(H*.17))**2)):1,glow=hum?hum*26*exp(-((min(abs(d-H*.24),H)/(H*.1))**2)):0;
      for(let x=Ax,i=o+Ax;x<Bx;x++,i++){
        const j=yy+clamp(x-lean,0,W-1);
        if(A)A[i]=blank?s.a[j]:s.a[j];
        const n=snow?hash(floor(x/(cell*1.35)),gy,seed):0,z=snow?hash(floor(x/(cell*1.35)),gy,seed+1):0;
        for(let c=0;c<(grey?1:3);c++){
          const P=from[c];let e=blank?14:P[j];
          if(ghost&&!blank){
            const g1=yy+max(0,x-lean-ghost),g2=yy+max(0,x-lean-round(ghost*1.7));
            e+=.42*(P[g1]-128)*.8-.16*(P[g2]-128);
          }
          e=e*dark+glow;
          if(snow){const w=z<snow*.8?.35+.65*snow:.32*snow;e+=((n<.5?n*1.2:80+n*175)-e)*w;}
          out[c][i]=clamp(e+.5,0,255);
        }
      }
    }
    return grey?{...s,r:out[0],g:out[0],b:out[0],a:A}:{...s,r:out[0],g:out[1],b:out[2],a:A};
  }
  // Security camera (v0.6.152): few pixels, enlarged without care; odd and
  // even lines from two moments; and a dark strip where the recorder would
  // stamp the time. No characters are drawn.
  function* watched(s,p,L){
    const {W,H}=s,cell=max(1,round(L(p.camCell))),lace=round(L(p.camLace)),row=max(1,p.camCell?cell:round(L(2.4)));
    let q=s;
    if(p.camCell&&cell>1){
      const w=ceil(W/cell),h=ceil(H/cell),cells=Int32Array.from({length:W},(_,x)=>(x/cell)|0),place=along(W,x=>clamp((x+.5)/cell-.5,0,w-1)),left=Int32Array.from(place),part=place.map((v,x)=>v-left[x]);
      q=planes(s,P=>{
        const sum=new Float32Array(w*h),n=new Float32Array(w*h),o=new Uint8Array(P.length);
        for(let y=0,i=0;y<H;y++)for(let x=0,k=floor(y/cell)*w;x<W;x++,i++){const c=k+cells[x],e=s.a?s.a[i]:255;sum[c]+=P[i]*e;n[c]+=e;}
        for(let c=0;c<sum.length;c++)if(n[c])sum[c]/=n[c];
        // Blocky down, soft across, as an analogue line of few samples is.
        for(let y=0,i=0;y<H;y++){const k=floor(y/cell)*w;for(let x=0;x<W;x++,i++){const u0=left[x],u1=min(w-1,u0+1),f=part[x],wa=n[k+u0]?1-f:0,wb=n[k+u1]?f:0;o[i]=wa+wb?(sum[k+u0]*wa+sum[k+u1]*wb)/(wa+wb)+.5:P[i];}}
        return o;
      });
    }
    if(lace)q=(yield* remap(q,(x,y,o)=>{const odd=floor(y/row)&1;o.x=x+(odd?lace/2:-lace/2);o.y=y;}));
    if(p.camStamp){
      const k=p.camStamp/100*.82,m=min(W,H),h=m*.066,w=m*.46,x0=W-m*.04-w,y0=m*.04,out=[q.r,q.g,q.b].map(P=>new Uint8Array(P));
      for(let y=max(0,floor(y0));y<min(H,y0+h);y++){if((y&31)===16)yield;for(let x=max(0,floor(x0)),i=y*W+x;x<min(W,x0+w);x++,i++)for(const P of out)P[i]=P[i]*(1-k)+12*k+.5;}
      q={...q,r:out[0],g:out[1],b:out[2]};
    }
    return q;
  }
  // Glow (v0.6.143): light above a level spills over its surroundings, in
  // linear light. Neon first turns the picture to night and lights its
  // outlines in the picture's own colours.
  // Neon signs (v0.6.160). The outlines of the picture are found on a small
  // grid, traced into long smooth strokes and drawn as glass tubes, each in
  // one colour with a pale core. Fur, grain and other busy texture is held
  // back by its surroundings. The photograph stays as a dark wall that the
  // tubes light up. Worked out in linear light.
  function blurred(P,w,h,sigma){
    const r=max(0,round(sigma*1.02-.5));if(!r)return P;
    let a=P,b=new Float32Array(P.length);const n=1/(2*r+1),t=new Float32Array(P.length),run=new Float64Array(w);
    for(let pass=0;pass<3;pass++){
      for(let y=0;y<h;y++){const o=y*w;let sum=a[o]*r;for(let x=0;x<r;x++)sum+=a[o+min(w-1,x)];
        let x=0;const e=o+w-1,m=min(w,r);for(;x<m;x++){sum+=a[min(e,o+x+r)];t[o+x]=sum*n;sum-=a[o];}
        for(const m=w-r;x<m;x++){sum+=a[o+x+r];t[o+x]=sum*n;sum-=a[o+x-r];}
        for(;x<w;x++){sum+=a[e];t[o+x]=sum*n;sum-=a[o+x-r];}}
      for(let x=0;x<w;x++)run[x]=t[x]*r;
      for(let y=0;y<r;y++)for(let x=0,o=min(h-1,y)*w;x<w;x++,o++)run[x]+=t[o];
      for(let y=0,i=0;y<h;y++)for(let x=0,p=min(h-1,y+r)*w,q=max(0,y-r)*w;x<w;x++,i++,p++,q++){const sum=run[x]+t[p];b[i]=sum*n;run[x]=sum-t[q];}
      if(a===P)a=new Float32Array(P.length);[a,b]=[b,a];
    }
    return a;
  }
  function sampled(P,w,h,x,y){
    x=clamp(x,0,w-1.001);y=clamp(y,0,h-1.001);const i=x|0,j=y|0,u=x-i,v=y-j,o=j*w+i,d=j+1<h?w:0,e=i+1<w?1:0;
    return (P[o]*(1-u)+P[o+e]*u)*(1-v)+(P[o+d]*(1-u)+P[o+d+e]*u)*v;
  }
  // Long smooth strokes along the outlines, as points in picture pixels.
  // The grid is 1, 2, 4 or 8 document pixels, so a proof reduced by as much
  // or less averages the very same squares and finds the same strokes.
  function neonStep(p){return pow(2,clamp(round(Math.log2(p.size/80)),0,3));}
  const stepSums=new WeakMap();
  function strokesOf(s,p,L,shrink){
    const {W,H}=s,step=max(1,neonStep(p)/shrink),w=max(3,ceil(W/step)),h=max(3,ceil(H/step)),n=w*h,G=v=>L(v)/step;
    // Read once for a picture: turning a neon control starts from here.
    let read=stepSums.get(s.r);
    if(!read||read.step!==step||read.g!==s.g||read.b!==s.b){
      const sum=[0,1,2].map(()=>new Float32Array(n)),count=new Float32Array(n),X=Int32Array.from({length:W},(_,x)=>min(w-1,floor((x+.5)/step)));
      summed(s,W,H,X,y=>min(h-1,floor((y+.5)/step)),w,h,sum,count);
      for(const P of sum)for(let i=0;i<n;i++)P[i]/=count[i]||1;
      stepSums.set(s.r,read={step,g:s.g,b:s.b,sum});
    }
    const {sum}=read;
    const near=sum.map(P=>blurred(P,w,h,G(2.7))),m=new Float32Array(n),tx=new Float32Array(n),ty=new Float32Array(n);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      const l=x?1:0,r=x+1<w?1:0,u=y?w:0,d=y+1<h?w:0;let E=0,F=0,K=0;
      for(let q=0;q<3;q++){const P=near[q],gx=P[i+r]-P[i-l],gy=P[i+d]-P[i-u];E+=gx*gx;F+=gx*gy;K+=gy*gy;}
      const root=sqrt((E-K)*(E-K)+4*F*F),big=(E+K+root)/2;let a=F,b=big-E;
      if(abs(a)+abs(b)<1e-6){a=E>=K?1:0;b=E>=K?0:1;}
      const len=hypot(a,b);m[i]=sqrt(big/3)*G(1);tx[i]=-b/len;ty[i]=a/len;
    }
    // Busy texture all round an edge takes from it; then edges gather
    // strength along their own direction.
    const round1=blurred(m,w,h,G(11));for(let i=0;i<n;i++)m[i]=max(0,m[i]-.82*round1[i]);
    let e=m;
    for(let pass=0;pass<2;pass++){
      const o=new Float32Array(n),reach=max(2,round(G(7)));
      for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
        let t=e[i],all=1;
        for(const side of [1,-1]){let X=x,Y=y,ax=tx[i]*side,ay=ty[i]*side;for(let q=1;q<=reach;q++){X+=ax;Y+=ay;if(X<0||Y<0||X>w-1||Y>h-1)break;const j=(Y+.5|0)*w+(X+.5|0),z=ax*tx[j]+ay*ty[j];if(abs(z)<.5)break;t+=e[j];all++;ax=z<0?-tx[j]:tx[j];ay=z<0?-ty[j]:ty[j];}}
        o[i]=t/(2*reach+1)*(all>reach?1:.8);
      }
      e=o;
    }
    // Ridges only.
    const ridge=new Float32Array(n);
    const rim=max(2,round(G(5)));
    for(let y=rim;y<h-rim;y++)for(let x=rim;x<w-rim;x++){const i=y*w+x,v=e[i];if(v<.4)continue;const a=sampled(e,w,h,x-ty[i],y+tx[i]),b=sampled(e,w,h,x+ty[i],y-tx[i]);if(v>=a&&v>b)ridge[i]=v;}
    const all=ridge.filter(v=>v>0).sort(),want=round((w+h)*(.4+p.neonLines/100*3.6)),high=max(1.1,all.length>want?all[all.length-want]:0),low=high*.42;
    const seen=new Uint8Array(n),order=[];for(let i=0;i<n;i++)if(ridge[i]>=high)order.push(i);
    order.sort((a,b)=>ridge[b]-ridge[a]||a-b);
    const least=max(8,G(38)),paths=[];
    for(const from of order){
      if(seen[from])continue;
      const half=[1,-1].map(side=>{
        const list=[];let i=from,ax=tx[i]*side,ay=ty[i]*side,miss=0,X=i%w,Y=i/w|0;
        for(;;){
          let best=-1,score=-1;
          const cx=round(X),cy=round(Y);
          for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
            const len=hypot(dx,dy);if(len<.5)continue;const x=cx+dx,y=cy+dy;if(x<1||y<1||x>=w-1||y>=h-1)continue;
            const j=y*w+x;if(seen[j]||ridge[j]<low)continue;
            const c=(dx*ax+dy*ay)/len,t=abs(tx[j]*ax+ty[j]*ay);if(c<.55||t<.6)continue;
            const q=c+t*.6-len*.25+.1*min(1,ridge[j]/high);if(q>score){score=q;best=j;}
          }
          if(best<0){
            // Step over a short gap along the last direction.
            if(++miss>G(9))break;X+=ax;Y+=ay;if(X<1||Y<1||X>=w-1||Y>=h-1)break;continue;
          }
          miss=0;const x=best%w,y=best/w|0,z=tx[best]*ax+ty[best]*ay;
          for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)seen[(y+dy)*w+x+dx]=1;
          list.push([x,y,ridge[best]]);X=x;Y=y;
          const sx=z<0?-tx[best]:tx[best],sy=z<0?-ty[best]:ty[best];ax=ax*.5+sx*.5;ay=ay*.5+sy*.5;const len=hypot(ax,ay)||1;ax/=len;ay/=len;
        }
        return list;
      });
      seen[from]=1;
      let path=[...half[1].reverse(),[from%w,from/w|0,ridge[from]],...half[0]];
      let len=0;for(let q=1;q<path.length;q++)len+=hypot(path[q][0]-path[q-1][0],path[q][1]-path[q-1][1]);
      if(len<least)continue;
      const closed=len>least*2&&hypot(path[0][0]-path[path.length-1][0],path[0][1]-path[path.length-1][1])<G(9);
      if(closed)path.push(path[0]);
      for(let pass=0,turns=max(3,round(G(5)));pass<turns;pass++)path=path.map((a,q)=>{
        const end=q===0||q===path.length-1;if(end&&!closed)return a;
        const b=path[q?q-1:path.length-2],c=path[q<path.length-1?q+1:1];return [(a[0]*2+b[0]+c[0])/4,(a[1]*2+b[1]+c[1])/4,a[2]];
      });
      paths.push({len:len*step,points:path.map(a=>[(a[0]+.5)*step-.5,(a[1]+.5)*step-.5])});
    }
    return {paths:paths.sort((a,b)=>b.len-a.len).slice(0,250),sum,w,h,step,G};
  }
  function* neoned(s,p,L,shrink){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,k=p.neon/100,{paths,sum,w,h,step,G}=strokesOf(s,p,L,shrink);
    // Sign colours: neighbours differ, long strokes choose first.
    const signs=[[255,20,110],[0,205,255],[255,110,10],[140,50,255]].map(c=>c.map(v=>linear[v])),used=[];
    for(const path of paths){
      const c=path.points[path.points.length>>1];
      if(p.neonColor==='own'){
        const t=[0,0,0];for(const a of path.points){const j=clamp(round(a[1]/step),0,h-1)*w+clamp(round(a[0]/step),0,w-1);for(let q=0;q<3;q++)t[q]+=sum[q][j];}
        const top=max(...t),low=min(...t);path.colour=top-low>top*.06?t.map(v=>linear[round(255*(.04+.96*pow((v-low)/(top-low),1.2)))]):signs[1];
      }else{
        const cost=signs.map((_,q)=>(q>2?.3:0)+.25*hash(q,3,p.seed));
        for(const u of used)cost[u.q]+=1/(1+hypot(u.x-c[0],u.y-c[1])/L(90));
        const q=cost.indexOf(min(...cost));used.push({q,x:c[0],y:c[1]});path.colour=signs[q];
      }
    }
    // Distance to the nearest tube, and whose it is.
    const R=max(.9,L(2.15)),far=R+1,near=new Uint8Array(N).fill(255),whose=new Uint8Array(N),light=[0,1,2].map(()=>new Float32Array(w*h));
    paths.forEach((path,q)=>{
      const P=path.points;
      for(let i=1;i<P.length;i++){
        const [ax,ay]=P[i-1],dx=P[i][0]-ax,dy=P[i][1]-ay,len2=dx*dx+dy*dy||1e-9;
        for(let y=max(Ay,ceil(min(ay,ay+dy)-far)),y1=min(By-1,floor(max(ay,ay+dy)+far));y<=y1;y++)for(let x=max(Ax,ceil(min(ax,ax+dx)-far)),x1=min(Bx-1,floor(max(ax,ax+dx)+far));x<=x1;x++){
          const t=clamp(((x-ax)*dx+(y-ay)*dy)/len2,0,1),d=hypot(x-ax-t*dx,y-ay-t*dy);if(d>=far)continue;
          const v=d/far*254|0,j=y*W+x;if(v<near[j]){near[j]=v;whose[j]=q;}
        }
        const gx=clamp((ax+dx/2+.5)/step-.5,0,w-1.001),gy=clamp((ay+dy/2+.5)/step-.5,0,h-1.001),u=gx|0,v=gy|0,fx=gx-u,fy=gy-v,o=v*w+u,a=sqrt(len2)/step;
        for(let q=0;q<3;q++){const c=path.colour[q]*a;light[q][o]+=c*(1-fx)*(1-fy);light[q][o+1]+=c*fx*(1-fy);light[q][o+w]+=c*(1-fx)*fy;light[q][o+w+1]+=c*fx*fy;}
      }
    });
    const halo=light.map(P=>{const a=blurred(P,w,h,G(3.2)),b=blurred(P,w,h,G(11)),c=blurred(P,w,h,G(38));return [a,b,c];});
    const out=[0,1,2].map(()=>new Uint8Array(N)),night=[.30,.36,1],dark=[.0012,.0014,.006],from=[s.r,s.g,s.b],same=s.r===s.g&&s.g===s.b;
    // Looked up by square root, so dark halos stay free of steps.
    const tone=Uint8Array.from({length:2049},(_,i)=>255*pow(1-exp(-(i/724)*(i/724)),1/2.2)+.5);
    // What a tube throws on the wall is a base and a share that grows with
    // the wall's own light, so nine halos add up to six values a place.
    const unit=G(1),glows=new Float64Array(6*w*h),row=new Float64Array(6*w),cols=new Int32Array(W),part=new Float64Array(W),[p0,p1,p2]=from,[o0,o1,o2]=out;
    halo.forEach(([a,b,c],q)=>{for(let o=0,j=2*q;o<a.length;o++,j+=6){glows[j]=dark[q]+(1.5*a[o]+1.5*b[o]+.9*c[o])*unit;glows[j+1]=.04*night[q]+(4*b[o]+13*c[o])*unit;}});
    for(let x=0;x<W;x++){const gx=clamp((x+.5)/step-.5,0,w-1.001);cols[x]=6*(gx|0);part[x]=gx-(gx|0);}
    const put=(P,O,i,z)=>{const lit=tone[min(2048,sqrt(z)*724+.5|0)];O[i]=k<1?P[i]*(1-k)+lit*k+.5:lit;};
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const gy=clamp((y+.5)/step-.5,0,h-1.001),v=gy|0,fy=gy-v;
      for(let j=0,a=6*v*w,b=a+6*w;j<row.length;j++,a++,b++)row[j]=glows[a]*(1-fy)+glows[b]*fy;
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const f=part[x],a=cols[x],l=.2126*linear[p0[i]]+.7152*linear[p1[i]]+.0722*linear[p2[i]],wall=pow(l,.8);
        let r=row[a]+(row[a+6]-row[a])*f+wall*(row[a+1]+(row[a+7]-row[a+1])*f),g=row[a+2]+(row[a+8]-row[a+2])*f+wall*(row[a+3]+(row[a+9]-row[a+3])*f),e=row[a+4]+(row[a+10]-row[a+4])*f+wall*(row[a+5]+(row[a+11]-row[a+5])*f);
        if(near[i]<255){
          const q=near[i]/254*far,body=clamp(R+.5-q,0,1),t=clamp(1-q/(R*.62),0,1),core=t*t*(3-2*t);
          if(body){const own=paths[whose[i]].colour,tube=(z,c)=>z*(1-body)+body*(c*1.7+.03+core*(.5+1.6*c)+z*.3);r=tube(r,own[0]);g=tube(g,own[1]);e=tube(e,own[2]);}
        }
        put(p0,o0,i,r);put(p1,o1,i,g);put(p2,o2,i,e);
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Its tables hang on the glow's threshold alone, so the last one is kept.
  let spillsOf={cut:-1};
  function spills(cut){
    if(spillsOf.cut===cut)return spillsOf;
    const start=linear[cut],top=1-start,pass=Float32Array.from({length:256},(_,v)=>v>cut?min(1,(linear[v]-start)/(top*.45)):0),spilt=new Uint8Array(65536),gives=new Float32Array(65536);
    for(let k=(cut+1)<<8;k<65536;k++){spilt[k]=255*sqrt(linear[k&255]*pass[k>>8]);gives[k]=(spilt[k]/255)**2;}
    return spillsOf={cut,pass,spilt,gives};
  }
  function* glowed(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,amount=p.glow/100*1.7,cut=p.glowLevel,rad=max(1,L(p.glowRadius)),start=linear[cut],top=1-start;
    // What spills depends on a plane's byte and the pixel's brightest one.
    const N=W*H,{r,g,b,a:cover}=s,{pass,spilt,gives}=spills(cut);
    const spill=P=>(x0,y0,x1,y1)=>{
      const w=x1-x0,o=new Uint8Array(w*(y1-y0));
      for(let y=y0,j=0;y<y1;y++)for(let x=x0,i=y*W+x0;x<x1;x++,i++,j++){
        const u=r[i],v=g[i],z=b[i],m=u>v?u:v,peak=m>z?m:z;
        o[j]=cover?255*sqrt(linear[P[i]]*pass[peak]*(cover[i]/255)):spilt[peak<<8|P[i]];
      }
      return o;
    };
    const back=Float32Array.from({length:256},(_,i)=>(i/255)**2),a=new Float32Array(W),q=new Float32Array(W);
    if(!cover){
      // What spills goes straight into the cells of the two soft copies, all
      // three colours in one walk (v0.6.179; the same bits).
      const one=r===g&&g===b,from=one?[r]:[r,g,b];
      const pool=radius=>{
        const f=max(1,floor(radius/3)),at=softCut(W,H,radius,s.area)||{Ax:0,Ay:0,Bx:W,By:H},x0=at.Ax,y0=at.Ay,cw=at.Bx-x0,ch=at.By-y0,w=ceil(cw/f),h=ceil(ch/f),sums=from.map(()=>new Float32Array(w*h)),[d0,d1,d2]=sums;
        for(let y=0;y<ch;y++){
          let i=(y+y0)*W+x0;const row=i+cw;
          if(one)for(let c=0,o=floor(y/f)*w;c<w;c++,o++){let v=d0[o];for(const end=min(row,i+f);i<end;i++)v=fround(v+gives[r[i]*257]);d0[o]=v;}
          else for(let c=0,o=floor(y/f)*w;c<w;c++,o++){
            let v0=d0[o],v1=d1[o],v2=d2[o];
            for(const end=min(row,i+f);i<end;i++){const u=r[i],v=g[i],z=b[i],m=u>v?u:v,k=(m>z?m:z)<<8;if(k>cut<<8){v0=fround(v0+gives[k|u]);v1=fround(v1+gives[k|v]);v2=fround(v2+gives[k|z]);}}
            d0[o]=v0;d1[o]=v1;d2[o]=v2;
          }
        }
        return sums.map(d=>({read:melted(d,w,h,f,cw,ch,radius),left:x0,top:y0}));
      };
      const T=liftTables(),wides=pool(rad),cores=pool(max(1,rad*.28)),done=[];
      for(let c=0;c<from.length;c++){
        const P=from[c],o=new Uint8Array(N),far=wides[c],core=cores[c];
        for(let y=Ay;y<By;y++){if((y&31)===16)yield;
          far.read.row(y-far.top,a);core.read.row(y-core.top,q);
          liftRow(T,P,o,y*W+Ax,Bx-Ax,a,Ax-far.left,q,Ax-core.left,amount);
        }
        done.push(o);
      }
      return one?{...s,r:done[0],g:done[0],b:done[0]}:{...s,r:done[0],g:done[1],b:done[2]};
    }
    return planes(s,P=>{
      const light=spill(P);let kept=null;
      const once=(...at)=>{const key=at.join();if(!kept||kept.key!==key)kept={key,o:light(...at)};return kept.o;};
      const wideGlow=softIn(once,W,H,rad,back,s.area),core=softIn(once,W,H,max(1,rad*.28),back,s.area),o=new Uint8Array(N);
      for(let y=Ay;y<By;y++){
        wideGlow.row(y,a);core.row(y,q);
        for(let x=Ax,i=y*W+Ax,u=Ax-wideGlow.left,v=Ax-core.left;x<Bx;x++,i++,u++,v++)o[i]=lifted(linear[P[i]],amount*(a[u]*.95+q[v]*.4)*1.5);
      }
      return o;
    });
  }
  // Picture tube (v0.6.136). Worked out in linear light. The beam draws
  // lines whose width grows with brightness, so highlights close up and
  // shadows separate; the mask lets each channel through its own stripe;
  // light lost to both is given back as gain. Curvature bends picture and
  // lines together and leaves the corners black. `fade` flattens a pattern
  // too fine for a reduced proof to its mean, so no moire shows there.
  function* tube(s,p,L,scale){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H;
    // Red and blue guns that miss: further out, further apart (v0.6.151).
    if(p.converge){
      const d=L(p.converge),cx=W/2,cy=H/2,half=hypot(W,H)/2,t=.5+hash(1,71,p.seed)*.6;
      const c0=cos(t)*.55,s0=sin(t)*.35;
      if(s.a)s=(yield* split(s,(x,y,c,visit)=>{
        if(c===1){visit(x,y);return;}
        const side=c?-1:1,u=(x-cx)/half,v=(y-cy)/half,r=.35+1.1*(u*u+v*v),px=side*d*(c0*r+u*.9*r),py=side*d*(s0*r+v*.9*r);
        visit(x-px,y-py);visit(x-px*.8,y-py*.8);
      }));
      else{
        const read=(P,px,py)=>{
          const X=px<0?0:px>W-1?W-1:px,Y=py<0?0:py>H-1?H-1:py,x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,i=y0*W+x0,j=x0+1<W?i+1:i,q=y0+1<H?W:0;
          return P[i]*((1-fx)*(1-fy))+P[j]*(fx*(1-fy))+P[i+q]*((1-fx)*fy)+P[j+q]*(fx*fy);
        };
        const r0=s.r,b0=s.b,R=new Uint8Array(N),B=new Uint8Array(N);
        for(let y=0,k=0;y<H;y++){if((y&31)===16)yield;
          const v=(y-cy)/half,vv=v*v;
          for(let x=0;x<W;x++,k++){
            const u=(x-cx)/half,r=.35+1.1*(u*u+vv),px=d*(c0*r+u*.9*r),py=d*(s0*r+v*.9*r),qx=-d*(c0*r+u*.9*r),qy=-d*(s0*r+v*.9*r);
            R[k]=(read(r0,x-px,y-py)+read(r0,x-px*.8,y-py*.8))/2+.5;B[k]=(read(b0,x-qx,y-qy)+read(b0,x-qx*.8,y-qy*.8))/2+.5;
          }
        }
        s={...s,r:R,b:B};
      }
    }
    // One phosphor: the picture's light in green, amber or blue-white, with
    // a hot core that turns pale (v0.6.148).
    const glass={green:[.06,1,.22],amber:[1,.4,.015],white:[.62,.82,1]}[p.phosphor];
    const dim=p.glyph==='rain'?.0025:.012;
    if(glass){
      const luts=glass.map(k=>Uint8Array.from({length:256},(_,i)=>{const l=linear[i],hot=max(0,l-.55)/.45*.55;return toByte(l*(k+(1-k)*hot)+dim*k);}));
      const l=new Uint8Array(N);for(let i=0;i<N;i++)l[i]=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i]+.5;
      const lift=lut=>{const o=new Uint8Array(N);for(let i=0;i<N;i++)o[i]=lut[l[i]];return o;};
      s={...s,r:lift(luts[0]),g:lift(luts[1]),b:lift(luts[2])};
    }
    const bend=p.bend/100*.16,line=max(1.5,L(p.scanPitch)),triad=max(2,L(p.maskPitch)),fade=q=>clamp((q/scale-1.7)/1.5,0,1);
    const scan=p.scan/100*fade(line),mask=p.mask/100*fade(triad),bloom=p.bloom/100,vig=p.vignette/100,decay=p.decay/100;
    let trail=0;
    trail=p.trail/100;
    if(bend)s=(yield* remap(s,(x,y,o)=>{const u=2*(x+.5)/W-1,v=2*(y+.5)/H-1;o.x=(u*(1+bend*v*v*1.15)+1)*W/2-.5;o.y=(v*(1+bend*u*u)+1)*H/2-.5;},bloom||trail?{}:s.area));
    // Beam profile by brightness (64) and distance from the line (32).
    const beam=new Float32Array(65*33);
    for(let i=0;i<=64;i++){const w=.42+.62*sqrt(i/64);for(let j=0;j<=32;j++)beam[i*33+j]=1-scan*(1-exp(-1.25*(j/32/w)**2*1.4));}
    const gain=1+.62*scan,through=1+1.55*mask,shape=p.maskType||'grille';
    const lights=bloom||trail?[s.r,s.g,s.b].map((P,c,all)=>c&&P===all[c-1]?null:{near:soft(P,W,H,max(1,L(4+3*bloom)),linear),far:trail?soft(P,W,H,max(1,L(20)),linear,max(1,L(34))):soft(P,W,H,max(1,L(17)),linear)}):null;
    const na=[0,1,2].map(()=>new Float32Array(W)),fa=[0,1,2].map(()=>new Float32Array(W)),from=[s.r,s.g,s.b],out=[0,1,2].map(()=>new Uint8Array(N));
    const A=s.a&&bend?new Uint8Array(s.a):s.a,soften=max(.75,L(1.2)),colX=new Float32Array(3*W),colY=new Float32Array(3*W);
    // How open each channel's stripe is at every column; the second set is
    // for rows shifted half a triad.
    const stripe=(x,c,off)=>{const t=(x+.5)/triad+off-(c+.5)/3,d=abs(t-round(t))*3;return clamp((1.05-d)*1.6,0,1);};
    if(mask)for(let x=0;x<W;x++)for(let c=0;c<3;c++){colX[3*x+c]=stripe(x,c,0);colY[3*x+c]=stripe(x,c,.5);}
    const beamAt=H*(.58+.3*hash(2,72,p.seed));
    // The beam by byte and distance, and what the mask lets through a row.
    const lines=new Float64Array(256*33),opens=new Float64Array(3*W).fill(1),[f0,f1,f2]=from,[o0,o1,o2]=out,[n0,n1,n2]=na,[w0,w1,w2]=fa,kn=bloom*.55+trail*.3,kf=bloom*.35+trail*.55;
    for(let v=0;v<256;v++){const l=linear[v],k=((l*64+.5)|0)*33;for(let j=0;j<33;j++)lines[v*33+j]=scan?l*(beam[k+j]*gain):l;}
    if(mask&&shape==='grille')for(let q=0;q<3*W;q++)opens[q]=(1-mask*.93*(1-colX[q]*1))*through;
    const U=along(W,x=>2*(x+.5)/W-1);
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      if(lights)for(let c=0;c<3;c++){const q=lights[c]||lights[c-1]||lights[0];if(lights[c]||!c){q.near.row(y,na[c]);q.far.row(y,fa[c]);}else{na[c].set(na[c-1]);fa[c].set(fa[c-1]);}}
      const v=2*(y+.5)/H-1,since=((beamAt-y)/H+1)%1,held=decay?1-decay*.72*pow(since,.7):1;
      // Dot and slot masks (v0.6.147): round holes in offset rows, or tall
      // slots with bridges between them.
      if(mask&&shape!=='grille'){
        const tall=shape==='dot'?triad*.866:triad*1.5,t=(y+.5)/tall,n=floor(t),q=abs(t-n-.5)*2,stripes=(n&1)===1?colY:colX;
        if(shape==='dot'){const cut=q<1?sqrt(max(0,1-q*q)):0;for(let z=0;z<3*W;z++)opens[z]=(1-mask*.93*(1-(q<1?clamp((stripes[z]-1+cut)*1.35,0,1):0)*1))*through;}
        else{const gap=clamp((.97-q)*5,0,1);for(let z=0;z<3*W;z++)opens[z]=(1-mask*.93*(1-stripes[z]*gap))*through;}
      }
      const level=(v+1)*H/2/line,flat=scan?min(32,(abs(level-floor(level)-.5)*2*32+.5)|0):0;
      for(let x=Ax,i=y*W+Ax,z=3*Ax;x<Bx;x++,i++,z+=3){
        const u=U[x];let shade=held,near=flat;
        if(bend){
          const uy=v*(1+bend*u*u),ux=u*(1+bend*v*v*1.15);
          // Rounded black surround, one soft pixel wide.
          const ex=(1-abs(ux))*W/2,ey=(1-abs(uy))*H/2,rr=.035*min(W,H),q=ex<rr&&ey<rr?rr-hypot(rr-ex,rr-ey):min(ex,ey);
          if(q<=0){o0[i]=o1[i]=o2[i]=6;continue;}
          if(q<soften)shade*=q/soften;
          if(scan){const t=(uy+1)*H/2/line;near=min(32,(abs(t-floor(t)-.5)*2*32+.5)|0);}
        }
        if(vig){const q=u*u*.9+v*v*.9+.35*u*u*v*v;shade*=1-vig*.78*min(1,q*q*.42+q*.16);}
        let r=lines[f0[i]*33+near],g=lines[f1[i]*33+near],b=lines[f2[i]*33+near];
        if(mask){r*=opens[z];g*=opens[z+1];b*=opens[z+2];}
        if(lights){r+=kn*n0[x]*.6+kf*w0[x]*.62;g+=kn*n1[x]*.6+kf*w1[x]*.62;b+=kn*n2[x]*.6+kf*w2[x]*.62;}
        o0[i]=toByte(r*shade);o1[i]=toByte(g*shade);o2[i]=toByte(b*shade);
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2],a:A};
  }
  // Copier and scanner (v0.6.138). Slip nudges rows as the page catches;
  // banding darkens broad strips; streaks are dirt on the glass, drawn the
  // whole way down; the lid left open prints a black edge; specks are stray
  // toner, a few large and many small; sensor noise is fine and coloured.
  function* copied(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,seed=p.seed*7+2203,short=min(W,H);
    if(p.copySlip){
      const k=p.copySlip/100,at=[0,1,2].map(n=>({y:H*(.12+.8*hash(n,31,seed)),d:(hash(n,32,seed)<.5?-1:1)*L(10+30*hash(n,33,seed))*k,h:L(10+60*hash(n,34,seed))}));
      s=(yield* remap(s,(x,y,o)=>{
        let dx=k*L(5)*(wave1(y/L(30),seed+8)-.5),dy=0;
        for(const q of at){const t=(y-q.y)/q.h;if(t>0&&t<1){const e=sin(t*PI);dx+=q.d*e*e;dy-=k*L(16)*(1-t)*t*2;}}
        o.x=x+dx;o.y=y+dy;
      },s.area));
    }
    const band=p.copyBand/100,streak=p.copyStreak/100,edge=p.copyEdge/100,noise=p.copyNoise/100,speck=p.copySpecks/100;
    // Ink laid over the picture, 0 to 1, by column and row.
    const cols=new Float32Array(W),pale=new Float32Array(W);
    if(streak)for(let n=0,count=round(3+15*streak);n<count;n++){
      const x0=hash(n,35,seed)*W,wide=max(.8,L(.5+2.6*hash(n,36,seed)**3)),k=(.25+.6*hash(n,37,seed))*(.4+.6*streak),light=hash(n,38,seed)<.35;
      for(let x=max(0,floor(x0-wide*2));x<min(W,x0+wide*2);x++){const q=k*clamp(1.4-abs(x-x0)/wide,0,1);if(light)pale[x]=max(pale[x],q);else cols[x]=max(cols[x],q);}
    }
    const ink=new Float32Array(W),out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],A=s.a?new Uint8Array(s.a):null;
    const brink=new Float32Array(edge?2*W:0);
    if(edge)for(let x=0;x<W;x++){brink[x]=.6*wave1(x/L(240),seed+15)+.12*wave1(x/L(10),seed+33);brink[W+x]=.7*wave1(x/L(230),seed+16)+.1*wave1(x/L(8),seed+34);}
    const drift=streak?seed+12:0,rim=edge*.05*short;
    const cell=max(4,L(26)),spots=[];
    if(speck)for(let j=-1;j<=H/cell;j++)for(let i=-1;i<=W/cell;i++)for(let n=0;n<3;n++){
      if(hash(i*3+n,j,seed+21)>speck*.62)continue;
      const z=hash(i*3+n,j,seed+22);
      spots.push({x:(i+hash(i*3+n,j,seed+23))*cell,y:(j+hash(i*3+n,j,seed+24))*cell,r:max(.6,L(.45+(z>.965?4.6*hash(i,j,seed+26):1.35*z*z))),k:hash(i*3+n,j,seed+25)<.12?-1:1,s:hash(i,j*3+n,seed+27)*.4});
    }
    spots.sort((a,b)=>a.y-b.y);
    let first=0;const tallest=L(8)+2;
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const b=band?1-band*.42*(wave1(y/L(58),seed+9)*.65+wave1(y/L(13),seed+10)*.35):1,lift=band?band*30*max(0,wave1(y/L(90),seed+11)-.55):0;
      ink.fill(0);
      while(first<spots.length&&spots[first].y<y-tallest)first++;
      for(let n=first;n<spots.length&&spots[n].y<=y+tallest;n++){
        const q=spots[n],dy=(y-q.y)*(1+q.s);
        if(abs(dy)>q.r+1)continue;
        for(let x=max(0,floor(q.x-q.r-1));x<=min(W-1,ceil(q.x+q.r+1));x++){const e=clamp(q.r+.5-hypot(x-q.x,dy),0,1);if(e)ink[x]=q.k>0?max(ink[x],e):min(ink[x],-e);}
      }
      const ragged=edge?[.55*wave1(y/L(210),seed+13)+.12*wave1(y/L(9),seed+31),.7*wave1(y/L(260),seed+14)+.1*wave1(y/L(11),seed+32)]:null;
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        let k=ink[x],w=0;
        if(streak){const on=.55+.45*wave1(y/L(120)+x*.37,drift);k=max(k,cols[x]*on);w=pale[x]*on;}
        if(edge){
          const l=x/(rim*(.15+.8*ragged[0])),r=(W-1-x)/(rim*(.5+2.2*ragged[1])),t=y/(rim*(.12+.7*brink[x])),d=(H-1-y)/(rim*(.3+1.7*brink[W+x]));
          const q=min(l,r,t,d);if(q<1.35)k=max(k,clamp((1.35-q)*1.9,0,1)*.97);
        }
        if(k<0){w=max(w,-k);k=0;}
        const n0=noise?(hash(x,y,seed+17)-.5)*noise*64:0,row=noise?(hash(0,y,seed+18)-.5)*noise*26:0;
        for(let c=0;c<3;c++){
          let v=from[c][i]*b+lift;
          if(noise)v+=n0+row+(hash(x,y,seed+19+c)-.5)*noise*58;
          v+=(250-v)*w;v+=(14-v)*k;
          out[c][i]=clamp(v+.5,0,255);
        }
        if(A&&k>.02){const was=A[i],now=max(was,round(255*k));if(now>was){for(let c=0;c<3;c++)out[c][i]=(out[c][i]*was+14*(now-was))/now;A[i]=now;}}
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2],a:A};
  }
  // Glyph screens (v0.6.153). Every character is drawn here from its own
  // strokes, so no font on the machine is ever asked for. A glyph is a list
  // of strokes on a grid 10 wide and 20 high (20 by 20 for a wide one); a
  // stroke is a run of points, two base-36 digits each, x then y; one point
  // is a dot; "~" rounds the corners between its two ends.
  const strokes={
    '!':'545b 5f','"':'3438 7478','#':'353e 757e 1898 1b9b','$':'~969414199a9f1f1d 535g','%':'~244448181424 ~7b9b9f6f6b7b 941f','&':'~9f363474771b1f6f9b',"'":'5458',
    '(':'~73383b7g',')':'~33787b3g','*':'565e 189c 981c','+':'565e 1a9a',',':'5e4i','-':'2a8a','.':'5f','/':'931g',':':'58 5e',';':'58 5e4i','<':'851a8f','=':'1898 1c9c','>':'259a2f','?':'~16149499595b 5f',
    '@':'~9g1g14949c5c5898','[':'73333g7g','\\\\':'139g',']':'33737g3g','^':'185498','_':'0iai','`':'3456','{':'~83535a2a ~2a5a5g8g','|':'525i','}':'~23535a8a ~8a5a5g2g','~':'~1b185a9c98',
    0:'~54949f1f1454 3c77',1:'26545f 2f8f',2:'~161494991f 1f9f',3:'~1614848949 ~49999f1f1d',4:'7f741b9b',5:'942419 ~19999f1f1d',6:'~84141f9f99191c',7:'14944f',8:'~548489292454 ~59999f1f1959',9:'~2f9f94141a9a97',
    A:'1f549f 3b7b',B:'141f ~14848919 ~19999f1f',C:'~9694141f9f9d',D:'141f ~14949f1f',E:'94141f9f 1979',F:'94141f 1979',G:'~9694141f9f9b 9b6b',H:'141f 949f 1999',I:'2484 2f8f 545f',J:'4494 ~747f1f1c',K:'141f 941a 489f',L:'141f9f',M:'1f1459949f',
    N:'1f149f94',O:'~54949f1f1454',P:'1f14 ~14949a1a',Q:'~54949f1f1454 6b9h',R:'1f14 ~14949a1a 5a9f',S:'~969414199a9f1f1d',T:'1494 545f',U:'~141f9f94',V:'145f94',W:'143f577f94',X:'149f 941f',Y:'145994 595f',Z:'14941f9f',
    a:'~28989f ~9b1b1f9f9c',b:'141f ~1a18989f1f1c',c:'~9a98181f9f9d',d:'949f ~9a98181f9f9c',e:'1b9b ~9b98181f9f9e',f:'~94545f 2989',g:'~989j1j1h ~9a98181f9f9c',h:'141f ~1b18989f',i:'38585f 2f8f 54',j:'4878 ~787j1j1h 74',k:'141f 881c 4a8f',l:'34545f 2f8f',m:'181f ~1a18585f ~5a58989f',
    n:'181f ~1b18989f',o:'~58989f1f1858',p:'181j ~1a18989f1f1c',q:'989j ~9a98181f9f9c',r:'282f ~2b28989a',s:'~9a98181b9b9f1f1d',t:'~444f9f9e 1888',u:'~181f9f9c 989f',v:'185f98',w:'183f5a7f98',x:'189f 981f',y:'185f 984j1j',z:'18981f9f',
    'ア':'159569 585c2g','イ':'941b 585g','ウ':'5457 1a17978c4g','エ':'2686 565f 1f9f','オ':'1797 747g 761e','カ':'17978g6f 544b1g','キ':'1787 1b9b 446g','ク':'4419 36968b3g','ケ':'441a 3797 776c3g','コ':'16969f1f','サ':'1797 343b 747b4g','シ':'2547 193b 1g6d97',
    'ス':'16861g 5b9g','セ':'19977b 343f9f','ソ':'2539 958b3g','タ':'4419 36968b3g 5a8d','チ':'8426 1a9a 555b2g','ツ':'1639 5468 958c4g','テ':'2585 1999 595c2g','ト':'343g 3a8d','ナ':'1898 545b2g','ニ':'2787 1e9e','ヌ':'16861g 3a8f','ネ':'5456 17871d 5a5g 6b9d',
    'ノ':'847b2g','ハ':'361f 669f','ヒ':'242f9f 2a87','フ':'16968b3g','ヘ':'1c489d','ホ':'1898 545g 2b1e 8b9e','マ':'16965c 3a7f','ミ':'2586 2a8b 1e9g','ム':'541e8e 7b9g','メ':'942g 287f','モ':'2686 1a9a 464f9f','ヤ':'19977b 345g',
    'ユ':'26867f 1f9f','ヨ':'16868f1f 1a8a','ラ':'2585 19998c3g','リ':'252b 858b4g','ル':'353b1g 646f9b','レ':'242f9a','ロ':'16969f1f16','ワ':'1a16968b4g','ヲ':'16968b3g 1a8a','ン':'2547 1f6d97',
    '，':'5e4i','。':'~5c7c7f4f4c5c','！':'545b 5f','？':'~16149499595b 5f','・':'5a'
  };
  // Wide characters: numbers, nature, good wishes and everyday words, drawn by
  // hand on a square grid.
  const wide={
    '一':'1aja','二':'36h6 1hjh','三':'35h5 4aga 1hjh','四':'24i4ih2h24 747b4f d4dbgb','五':'34h4 947h 4afafh 1hjh','六':'a1a5 17j7 7a2i dajh','七':'1bj9 828gagigid','八':'743c1i c4fcji','九':'827c1j 37f7fhjhje','十':'1aja a1aj',
    '百':'13j3 9377 47g7gj4j47 4dgd','千':'g243 a3aj 19j9','大':'17j7 a1a71j a7jj','小':'a1aj7h 582e f8ig','上':'a2ai a9h9 1iji','下':'13j3 a3aj a9ge','中':'35h5hd3d35 a1aj','人':'a2a81j a8jj','口':'34h4hh3h34','天':'34h4 1aja a4a91j aajj',
    '日':'53f3fi5i53 5afa','月':'62f2fj 626d2j 67f7 6cfc','火':'a1a91j a9jj 366b h5db','水':'a1aj7i 28781h h5b9jh','木':'17j7 a1aj a71h a7jh','金':'a118 a1j8 58f8 3dhd a8ai 5e7h fedh 1iji','土':'38h8 a2ai 1iji','山':'a2ai 282iiii8','川':'332b1j a3ai h2hj','田':'33h3hh3h33 a3ah 3aha',
    '石':'13j3 831e 6agagj6j6a','米':'a1aj 1aja 4387 g3c7 aa2j aajj','光':'a1a8 4266 g2e6 18j8 793g1j d8dhjhje','雨':'13j3 37h7hjfj 373j a3aj 5a7c 5f7h dafc dffh','雪':'32h2 25i5i8 2528 a2a9 5777 d7f7 4bgbgj4j 4fgf','風':'32g2ghjjjf 322h1j 65d5 58d8de5e58 95ah 4hdh','花':'14j4 6166 e1e6 782e 5b5j h9ad a8ahihif','星':'51f1f95951 55f5 693c 5cgc a9ai 4fgf 1jij',
    '王':'34h4 4aga 1iji a4ai','心':'381e 656hehhd a3c7 g7jc','手':'g243 37h7 1cjc a3aj7i','目':'53f3fi5i53 58f8 5dfd','力':'16h6ghdj 926c1j','文':'a1a5 15j5 e55e1j 56cfjj','字':'a1a3 2724i4i7 58f8ab abaj7i 1cjc','印':'82343h9f 3a8a b4h4hfff b4bj','本':'16j6 a1aj a61g a6jg 6fef','白':'b184 34h4hi3i34 3bhb','車':'33h3 56f6fe5e56 5afa 1gjg a1aj','台':'9138h8 e4i9 4bgbgj4j4b',
    '春':'33h3 46g6 19j9 a1a91g c9jf 6cecej6j6c 6fef','年':'623a 54h4 59g9 595e 1eje a4aj','福':'4143 15751c 4a4j 5a7c 93i3 a5h5h9a9a5 9bibij9j9b 9fif ebej','喜':'33h3 a1a6 46g6 58f8fb5b58 7c8e dcce 1eje 5gfgfj5j5g','吉':'34h4 a1a9 49g9 5cfcfj5j5c','安':'a1a3 2724i4i7 866dgj ea4j 1bjb','平':'33h3 5578 f5d8 1cjc a3aj','生':'523a 46h6 4cgc 1iji a1ai','正':'23i3 a3ai aaha 4a4i 1iji',
    // Everyday words, shop signs and the festive season (v0.6.174).
    '你':'6119 464j a177 94i4g7 d7djbi aa7g faif','好':'513b8h 866c1i 1696 b3h3e7 e7eich aaja','世':'17j7 a1acfcf1 525hih','界':'41g1g94941 45g5 a1a9 a91e a9je 7c4j dcdj','我':'9123 16j6 626j3i 1d9a c1dbiiig h99i f2h4','是':'51f1f75751 54f4 1aja aaah aehe 5c1j 4e9ijj','不':'13j3 b31c a7aj c8id','的':'6144 24949i2i24 2b9b d1a8 c5i5hieh d9fc','有':'15j5 911c 68g8gjei 686j 6cgc 6fgf','在':'14j4 811d 585j 9bib d7di 8iji',
    '來':'14j4 a1aj 562b 578a f6cb f7ia ab2i abii','這':'c1d3 84j4 97i7 99i9 9bhbhf9f9b 3254 18583c5f2i 2i6hjj','了':'33h3a9 a9ai7h','們':'5117 343j 727j 72b2b878 75b5 e2j2jjhi e2e8 e8j8 e5j5','愛':'f143 5466 a4a6 f4d6 2927i7h9 593c 788cecea a8ba g9ib 9c3g 6eee3j 7fhj','新':'5162 1393 3446 8476 17a7 1bab 575j 5c1g 5c9f i1c3 c3ccaj c9j9 g9gj','快':'414j 261a 5578 95h5hb 8bjb d1db7j dbjj','樂':'a193 73d3db7b73 77d7 4115551a5a h1e5i5eaja 1djd abaj ad2j adij','恭':'23i3 7178 d1d8 18j8 782d d8id aaai8h 6d4h dcef gcig','發':'23831a 3557 c1j9 g1d4 i4f6 3a8a8d3d3g8g8j6j c9cbad c9g9gcjc beheaj cfjj',
    '財':'22828e2e22 2686 2a8a 4f1j 6f9i a6j6 g1gjdi g7af','歲':'a1a5 a3g3 5255 25i5 383e1j 38j8 c6eejjjg haai 5bab 7b7e 5e4h 9e5j','周':'323d1j 32h2hjfi 65e5 a3a9 69e9 7cdcdg7g7c','誌':'4152 1484 2777 2a7a 2d7d7i2i2d a4j4 e1e9 b9i9 ac9g cbchhhhf ebfd hcjf','壽':'22i2 a1a6 44g4 16j6 48f8fa4a 1cjc 3e8e8i3i3e aeje gdgjei cgdh','萬':'13j3 7175 d1d5 57f7fd5d57 5afa a7ag 2j2fifijgi 6idh','事':'13j3 a1aj7i 45g5g84845 4agagg4g 1djd','如':'513b8h 866c1i 1696 b5i5igbgb5','意':'a1a3 33h3 6476 e4d6 17j7 59f9fe5e59 5bfb 4f2i 7f7jejeh afbh gfii','龍':'5152 1393 3446 8476 17a7 29999j7i 292j 2c9c 2f9f c1c5j5 c3i3 c8i8ibcb cbcjjjjg eeie ehih',
    '馬':'414d 41g1 45f5 49f9 a1ad 4dhdgjei 3f1j 6f7i 9fah cfdh','羊':'6184 e1c4 25i5 39h9 1eje a5aj','虎':'a1a5 a2h2 35i5h8 353c1j 59f8 969bgb 8d8g5j 8dedeijijg','兔':'8136 73d3b6 36h6hb3b36 a6ab 9b8f2j bbbiiiif eegg','牛':'5127 45i5 1bjb a1aj','魚':'7126 63d3a6 36h6he3e36 3aha a6ae 3g1j 7g8j bgcj ggjj','餘':'5116 5196 36868c3c 3989 363i6g 6c9i e1a7 e1j7 c7h7 aaja e7ej ccah gcjg','紅':'5115561b8b 4c4j 2e1h 6e8g a4i4 e4eh 9hjh','綠':'5115561b8b 4c4j 2e1h 6e8g b2h2h8 b5h5 98j8 e8ejci aacc 9gde iafc fdjh','紙':'5115561b8b 4c4j 2e1h 6e8g i1b3 b3bhef b9j9 e3fcjijf',
    '網':'5115561b8b 4c4j 2e1h 6e8g a2aj a2j2jjhi c4d6 g4f6 b8i8 cbhb cbcfhf','黃':'33h3 7175 d1d5 16j6 58f8fe5e58 5bfb a6ae 7f3j dfhj','黑':'41g1g84841 7375 d3c5 a1ae 3bhb 1eje 3g1j 7g8j cgdj ggjj','東':'13j3 a1aj 46g6gc4c46 49g9 ac2j acij','西':'13j3 26i6ii2i26 73784d c3cbgb','南':'13j3 a1a6 2j26i6ijgi 688a e8ca 5bfb 4fgf abaj','北':'717j 1777 1g7d d1dijijf i5d9','左':'15j5 811h 7bib cbci 5iji','右':'15j5 911e 6bhbhi6i6b','前':'6174 e1d4 15j5 28989j7i 282j 2b9b 2e9e d8dg i7ijfi',
    '後':'6116 661b 494j d195e58aha g7ib ca7f bchc7j adjj','男':'41g1g94941 45g5 a1a9 3chcgjdi a99e2j','女':'915bgj e6be2j 16j6','子':'33g3a8 a8aj7i 1bjb','妹':'513b8h 866c1i 1696 a5j5 a9j9 f1fj f9ag f9jg','弟':'6173 e1d3 34g4g8383chcgheg a4aj ac2j','爸':'7135 d1h5 e33b 63hb 4cgcgg4g 4c4jijih acag','媽':'513b8h 866c1i 1696 b1bc b1i1 b5i5 b8i8 e1ec bcjcjjhi be9i dfdh ffgh','寶':'a1a3 2724i4i7 3696 3898 3aaa 666a c5b6 b6i6 b8i8 e6ea c8cahah8 5cfcfi5i5c 5efe 5gfg 7i3j dihj','貝':'51f1fd5d51 55f5 59f9 7e3j degj',
    '家':'a1a3 2724i4i7 47g7 b73c 8acecj9i ab2g ce2j h9dc ccji','國':'22i2ii2i22 45f5 57a7ab5b57 4eae c3ddghge g8bf','店':'a1a3 34i4 343c1j b6bb b8h8 7bhbhi7i7b','商':'a1a3 13j3 6476 e4d6 2j27i7ijgi 886b c8ea 7cdcdg7g7c','行':'6116 661b 494j a4i4 98j8 f8fjci','號':'2282862622 1999 594d8d7i4h e1e5 e3j3 b5j5j7 b5bc9j d8i7 f6faja dcdgbj dchchijijg','限':'212j 2171477a6d4d a1i1i8a8 a4i4 a1aieg d8ji ibfd','定':'a1a3 2724i4i7 48g8 a8ai acgc 5b1j 4e9ijj','特':'3217 2585 515j 1d9a b3i3 e1e7 97j7 9bjb g8gjei bddf','價':'5117 343j 72j2 84i4i88884 b2b8 f2f8 9ahahg9g9a 9chc 9ehe ag7j ghjj',
    '免':'8136 73d3b6 36h6hb3b36 a6ab 9b8f2j bbbiiiif','運':'7573i3i5 95h5 97h7hd9d97 9aha 8fjf d3dh 3254 18583c5f2i 2i6hjj','送':'a1b3 g1f3 94h4 88j8 d4d8 d89e d8je 3254 18583c5f2i 2i6hjj','買':'32h2h73732 7277 d2d7 59f9fg5g59 5bfb 5efe 7g3j dghj','賣':'32h2 a1a4 54f4 36h6h93936 7679 d6d9 5bfbfh5h5b 5dfd 5fff 7h3j dhhj','全':'a118 a1j8 59f9 5dfd 2iii a9ai','折':'515j2i 1696 1d9a i1b3 b3bc9j b9j9 f9fj','優':'5117 343j 81i1 d1c3 a3g3g8a8a3 a5g5 7b79j9jb acae ccfd cd8h beie8j cfjj','惠':'13j3 a1ab 45g5gb4b45 48g8 2dhc 4f2i 7f7jejeh afbh gfii','元':'43g3 18j8 787c2j c8ciiiif',
    '刷':'22a2a626 222c1j 4g49a9agae 676j e4ef i1ijfi','設':'4152 1484 2777 2a7a 2d7d7i2i2d c2c6a9 c2h2h8j8 acic9j cdjj','計':'4152 1484 2777 2a7a 2d7d7i2i2d a9j9 e1ej','圖':'22i2ii2i22 74d4d67674 48g8 a6a8 5afafh5h5a 8ccccf8f8c','書':'43g3g9 16j6 49g9 a1ac 2cic 5dfdfj5j5d 5gfg','色':'8136 73d3a7 47g7gc4c 474jijig a7ac','點':'1191971711 515c 1999 1cac 2f1i 4f4h 6f7h 9fai e2ea e6j6 bajajibiba','老':'43f3 a1a7 17j7 h21e 7a7iiiig gb7e','復':'6116 661b 494j b185 a3i3 a5h5hbaba5 a8h8 cb8f bdhd8j bejj','古':'15j5 a1a9 49g9gi4i49',
    '予':'43f3a7 75b8 29i9ec a9aj7i','夏':'22i2 a2a4 44g4gc4c44 47g7 49g9 8c2h 6efe3j 7ehj','秋':'8123 1696 525j 581e 589c b6ab i6fa e1eb9j ebjj','冬':'8129 64f42d 66id 8ebg 6gdj','早':'51f1f95951 55f5 1djd a9aj','晚':'13636f1f13 1969 c197 b3g3e6 96i6ib9b96 d6db db7j ebeijijg','夜':'a1a3 13j3 6419 494j c58c b7h77j abce 9ajj','曦':'13535f1f13 1959 91a2 g1f2 83j3 95i5 77j7 d3d7 8aja babj9i 8gdd f8gdjjjg idei','夢':'13j3 7175 d1d5 36g6g93936 7679 c6c9 2d2bibhd 8c3h 7ege3j 7gah','想':'1494 515c 541a 549a c1i1iacac1 c4i4 c7i7 4e2i 7e7jejeh aebg geii',
    '希':'e146 52f6 18j8 962d 5h5bfbfhdg a9aj','望':'5153 1494 343999 b1b79a b1i1ia b4i4 b7i7 3chc 5gfg 1jjj acaj','幸':'43g3 a1a6 16j6 678a d7ca 2aia 1eje aaaj','聖':'1191 313a 717b 3474 3777 1a99 c3i3i9c9c3 3chc 5gfg 1jjj acaj','誕':'4152 1484 2777 2a7a 2d7d7i2i2d i1e3 g3gc dcjc g7j7 d6dc a4c4a9c9af 9bfijj','節':'3115 3373 4455 c1a5 c3i3 d4e5 27878d2d 2a8a 272i7g 6f9i b7i7iffe b7bj','旺':'13636f1f13 1969 93i3 9aia 8iji e3ei','招':'515j2i 1696 1d9a a2i2h8f7 d299 abibiiaiab','柑':'1696 414j 461e 469c 94j4 c1ci h1hi cbhb cihi','仔':'6119 464j a3i3e8 e8ejci 9bjb',
    '蜜':'a1a3 2624i4i6 574a 767aeae8 a5b7 e69b g7i9 5cfcff5f5c abai 3jhi','菇':'13j3 7175 d1d5 563c9i 862j 1a9a a9j9 e6ec bcicijbjbc'
  };
  const pt=c=>parseInt(c,36);
  function outline(code){
    return code.split(' ').filter(Boolean).map(run=>{
      const round=run[0]==='~',q=round?run.slice(1):run,at=[];
      for(let i=0;i<q.length;i+=2)at.push([pt(q[i]),pt(q[i+1])]);
      if(!round)return at;
      const ring=at.length>3&&at[0][0]===at[at.length-1][0]&&at[0][1]===at[at.length-1][1];
      let c=at;
      for(let n=0;n<3;n++){
        const o=ring?[]:[c[0]];
        for(let i=0;i+1<c.length;i++){
          const [a,b]=c[i],[d,e]=c[i+1],lo=!ring&&i===0?0:.25,hi=!ring&&i===c.length-2?1:.75;
          o.push([a+(d-a)*lo,b+(e-b)*lo],[a+(d-a)*hi,b+(e-b)*hi]);
        }
        if(ring)o.push(o[0]);
        c=o;
      }
      return c;
    });
  }
  // One glyph as coverage bytes on w x h pixels. The pen is `pen` tenths of
  // the narrow cell wide, with round ends.
  function inked(char,w,h,pen){
    const out=new Uint8Array(w*h),code=strokes[char];
    const broad=wide[char];
    let list=code,span=10;
    if(!list&&broad){list=broad;span=20;}
    if(!list)return out;
    const ux=w/span,uy=h/20,half=pen*(h/20)/2,most=min(1,2*half),lines=outline(list);
    for(const line of lines)for(let n=0;n<max(1,line.length-1);n++){
      const [a,b]=line[n],[c,d]=line[n+1]||line[n],fat=line.length===1?1.35:1,r=half*fat+.5;
      const x0=a*ux,y0=b*uy,x1=c*ux,y1=d*uy,dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy;
      const L0=max(0,floor(min(x0,x1)-r)),L1=min(w,ceil(max(x0,x1)+r)),T0=max(0,floor(min(y0,y1)-r)),T1=min(h,ceil(max(y0,y1)+r));
      for(let y=T0;y<T1;y++)for(let x=L0;x<L1;x++){
        const px=x+.5-x0,py=y+.5-y0,t=len?clamp((px*dx+py*dy)/len,0,1):0,q=r-hypot(px-t*dx,py-t*dy);
        if(q<=0)continue;
        const v=255*min(1,q)*most+.5|0,i=y*w+x;if(v>out[i])out[i]=v;
      }
    }
    return out;
  }
  // Mean cover of a glyph, whole and in 2 x 4 parts.
  function weigh(cover,w,h){
    const part=new Float32Array(8),n=new Float32Array(8);let all=0;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const q=(y*4/h|0)*2+(x*2/w|0);part[q]+=cover[i];n[q]++;all+=cover[i];}
    for(let q=0;q<8;q++)part[q]=n[q]?part[q]/n[q]/255:0;
    // How far the ink gathers in one column or row: a bar is a poor tint.
    const mean=all/(255*w*h),line=[new Float32Array(5),new Float32Array(5)],m=[new Float32Array(5),new Float32Array(5)];
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)[x*5/w|0,y*5/h|0].forEach((q,t)=>{line[t][q]+=cover[i];m[t][q]++;});
    let clump=0;for(let t=0;t<2;t++)for(let q=0;q<5;q++){const v=(m[t][q]?line[t][q]/m[t][q]/255:mean)-mean;clump+=v*v/10;}
    return {part,mean,clump};
  }
  const ascii=Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).join('');
  const drawn=c=>strokes[c]!==undefined||wide[c]!==undefined;
  const ramps={fine:ascii,short:' .:-=+*#%@',digits:' 0123456789',marks:' .,-~:;=!*<>/|+?#$@'};
  // The sixteen text colours every terminal and board shared.
  const ansi=['#000000','#AA0000','#00AA00','#AA5500','#0000AA','#AA00AA','#00AAAA','#AAAAAA','#555555','#FF5555','#55FF55','#FFFF55','#5555FF','#FF55FF','#55FFFF','#FFFFFF'].map(q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16)));
  const apart=(a,b,c,q)=>{const r=a-q[0],g=b-q[1],l=c-q[2];return .3*r*r+.59*g*g+.11*l*l+.1*(r-g)*(r-g)+.1*(g-l)*(g-l);};
  const nearestInk=(r,g,b,from=0)=>{let best=from,d=1e9;for(let i=from;i<16;i++){const q=apart(r,g,b,ansi[i]);if(q<d){d=q;best=i;}}return best;};
  // One row of the picture added to the parts it falls in.
  function tallied(s,sum,X,o,i,W,a){
    const r=s.r,g=s.g,b=s.b,R=sum[0],G=sum[1],B=sum[2],A=sum[3];
    for(let x=0;x<W;x++,i++){const j=o+X[x],w=a?a[i]:255;R[j]+=w*r[i];G[j]+=w*g[i];B[j]+=w*b[i];A[j]+=w;}
  }
  // The picture set in characters. Every cell reads its tone in 2 x 4 parts
  // and takes the glyph whose own weight lies most like it.
  function* typeset(s,p,shrink,scale){
    const {W,H,a}=s,{Ax,Ay,Bx,By}=s.area,k=shrink,full=v=>v*p.size/100,kind=p.glyph,cellH=max(4,round(full(p.glyphCell)));
    let shape=p.glyphWide/100;
    // Words of which not one is drawn give way to the panel's own words, never
    // to the ASCII ladder: signs nobody typed read as a fault.
    const typed=[...p.glyphText],known=typed.filter(c=>c===' '||drawn(c)),text=typed.some(c=>c.trim())&&!known.some(c=>c!==' ')?[...stock]:known,custom=kind==='text'&&text.some(c=>c!==' ');
    if(custom&&text.some(c=>wide[c]))shape*=2;
    const cellW=max(2,round(cellH*shape)),cols=ceil(W*k/cellW),rows=ceil(H*k/cellH),nx=2*cols,ny=4*rows,dark=p.glyphGround!=='paper';
    // Means of the parts, weighed by opacity.
    const sum=[0,1,2,3].map(()=>new Float32Array(nx*ny)),X=Int32Array.from({length:W},(_,x)=>min(nx-1,floor((x+.5)*k*2/cellW)));
    for(let y=0,i=0;y<H;y++){if((y&31)===16)yield;
      const o=min(ny-1,floor((y+.5)*k*4/cellH))*nx;
      tallied(s,sum,X,o,y*W,W,a);
    }
    const n=cols*rows,cell=[0,1,2,3].map(()=>new Float32Array(n)),part=new Float32Array(8*n),light=(r,g,b)=>(.2126*r+.7152*g+.0722*b)/255;
    for(let j=0,c=0;j<rows;j++)for(let i=0;i<cols;i++,c++){
      for(let q=0;q<8;q++){const o=(4*j+(q>>1))*nx+2*i+(q&1);for(let t=0;t<4;t++)cell[t][c]+=sum[t][o];}
      const w=cell[3][c];if(w)for(let t=0;t<3;t++)cell[t][c]/=w;else cell[0][c]=cell[1][c]=cell[2][c]=dark?0:255;
      const mean=light(cell[0][c],cell[1][c],cell[2][c]);
      for(let q=0;q<8;q++){const o=(4*j+(q>>1))*nx+2*i+(q&1),v=sum[3][o];part[8*c+q]=v?light(sum[0][o]/v,sum[1][o]/v,sum[2][o]/v):mean;}
    }
    // Glyphs in use, the one of each cell, and the colours of each cell.
    const covers=[],glyph=new Int32Array(n),front=new Uint8Array(3*n).fill(dark?255:0),back=new Uint8Array(3*n).fill(dark?0:255);
    const pen=1.75*p.glyphPen/100,ink=t=>dark?t:1-t;
    let pitch=cellW*.8;
    let floor1=null;
    const match=(chars,follow)=>{
      const set=[...new Set(chars)].map(ch=>{const data=inked(ch,cellW,cellH,pen);return {data,...weigh(data,cellW,cellH)};});
      const top=max(1e-3,...set.map(g=>g.mean));
      set.forEach(g=>covers.push(g.data));
      // Every glyph is weighed against every cell. What a glyph costs only
      // grows as its parts are added up, so one that is already dearer than
      // the best so far needs no more counting. The last cell's glyph goes
      // first: neighbours look alike, and that rules out nearly all others.
      const G=set.length,means=Float64Array.from(set,g=>g.mean),clumps=Float64Array.from(set,g=>g.clump),parts=new Float64Array(8*G),tone=new Float64Array(8),wide=9-5*follow;
      set.forEach((g,i)=>parts.set(g.part,8*i));
      const dear=(c,g,want,lump,near,least)=>{
        const m=means[g]-want,even=m*m*wide+clumps[g]*lump;if(even>least)return Infinity;
        let d=even+.004*hash(c,g,p.seed);
        if(follow)for(let q=0;q<8&&d<=least;q++){const e=parts[8*g+q]-tone[q];d+=near*e*e;}
        return d;
      };
      let last=0;
      for(let c=0;c<n;c++){
        let want=0,busy=0;
        for(let q=0;q<8;q++)want+=ink(part[8*c+q]);
        want/=8;
        for(let q=0;q<8;q++)busy+=abs(ink(part[8*c+q])-want);
        for(let q=0;q<8;q++)tone[q]=ink(part[8*c+q])*top*1.25;
        busy=min(1,busy*1.1);want*=top;const near=follow*busy*.6,lump=.9-.8*follow*busy;
        let best=last,least=dear(c,last,want,lump,near,Infinity);
        for(let g=0;g<G;g++){if(g===last)continue;const d=dear(c,g,want,lump,near,least);if(d<least||d===least&&g<best){least=d;best=g;}}
        glyph[c]=last=best;
      }
    };
    if(kind==='ascii')match(ramps[p.glyphRamp],p.glyphFollow/100);
    // Words without a single known letter fall back to plain ASCII.
    if(kind==='text'&&!custom)match(ramps[p.glyphRamp],p.glyphFollow/100);
    // Braille (v0.6.154): eight dots a cell, each on or off, the rounding
    // error of each passed on to its neighbours.
    if(kind==='braille'){
      const wave=new Float32Array(nx*ny),mark=new Uint8Array(nx*ny),spread=p.glyphDither/100;
      for(let c=0;c<n;c++)for(let q=0;q<8;q++)wave[(4*floor(c/cols)+(q>>1))*nx+2*(c%cols)+(q&1)]=ink(part[8*c+q]);
      for(let j=0,i=0;j<ny;j++)for(let x=0;x<nx;x++,i++){
        const v=wave[i],on=v>.5?1:0,e=(v-on)*spread;mark[i]=on;
        if(x+1<nx)wave[i+1]+=e*7/16;
        if(j+1<ny){if(x)wave[i+nx-1]+=e*3/16;wave[i+nx]+=e*5/16;if(x+1<nx)wave[i+nx+1]+=e/16;}
      }
      const seen=new Map(),r=min(cellW/4,cellH/8)*(.5+.32*p.glyphPen/100);
      // The eight dots are drawn once and laid together.
      const dots=Array.from({length:8},(_,q)=>{const d=new Uint8Array(cellW*cellH),cx=cellW*(.25+.5*(q&1)),cy=cellH*(.125+.25*(q>>1));for(let y=max(0,floor(cy-r-1)),y1=min(cellH,ceil(cy+r+1));y<y1;y++)for(let x=max(0,floor(cx-r-1)),x1=min(cellW,ceil(cx+r+1));x<x1;x++)d[y*cellW+x]=clamp(r+.5-hypot(x+.5-cx,y+.5-cy),0,1)*255+.5;return d;});
      pitch=cellW/2;
      for(let c=0;c<n;c++){
        let bits=0;for(let q=0;q<8;q++)if(mark[(4*floor(c/cols)+(q>>1))*nx+2*(c%cols)+(q&1)])bits|=1<<q;
        if(!seen.has(bits)){
          const d=new Uint8Array(cellW*cellH);
          for(let q=0;q<8;q++)if(bits>>q&1){const D=dots[q];for(let i=0;i<D.length;i++)if(D[i]>d[i])d[i]=D[i];}
          seen.set(bits,covers.length);covers.push(d);
        }
        glyph[c]=seen.get(bits);
      }
    }
    // Block characters (v0.6.155): three woven shades, the full block and
    // the four halves. In sixteen colours each cell may also colour its
    // ground, and takes the pair and shade nearest its own colour.
    if(kind==='block'){
      const weave=[[0x11,0x44],[0x55,0xAA],[0xDD,0x77]],draw=on=>{const d=new Uint8Array(cellW*cellH);for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++)d[y*cellW+x]=on(x*8/cellW|0,y*16/cellH|0)?255:0;return d;};
      covers.push(draw(()=>0),...weave.map(w=>draw((x,y)=>w[y&1]>>(7-x)&1)),draw(()=>1),draw((x,y)=>y<8),draw(x=>x<4));
      const level=[0,.25,.5,.75,1];pitch=cellW/3;
      if(p.glyphInk==='ansi'){
        const mix=[];
        for(let f=0;f<16;f++)for(let b=0;b<8;b++)for(let l=1;l<5;l++){
          if(l<4&&f===b)continue;if(l===4&&b)continue;
          const F=ansi[f],B=ansi[b],t=level[l];mix.push({f,b,l,c:[0,1,2].map(q=>B[q]+(F[q]-B[q])*t),rough:l===4?0:apart(...F,B)*.035});
        }
        const half=(c,test)=>{const o=[0,0,0,0,0,0,0,0],j=floor(c/cols),i=c%cols;for(let q=0;q<8;q++){const at=(4*j+(q>>1))*nx+2*i+(q&1),z=test(q)?0:4;for(let t=0;t<4;t++)o[z+t]+=sum[t][at];}return o;};
        for(let c=0;c<n;c++){
          const r=cell[0][c],g=cell[1][c],b=cell[2][c];let best=null,least=1e9;
          for(const m of mix){const d=apart(r,g,b,m.c)+m.rough;if(d<least){least=d;best=m;}}
          let shapeNo=best.l,f=ansi[best.f],back1=ansi[best.b];
          // Two halves win where the cell holds an edge.
          for(const [no,test] of [[5,q=>q<4],[6,q=>!(q&1)]]){
            const o=half(c,test);if(!o[3]||!o[7])continue;
            const one=[o[0]/o[3],o[1]/o[3],o[2]/o[3]],two=[o[4]/o[7],o[5]/o[7],o[6]/o[7]];
            if(apart(...one,two)<2200)continue;
            const F=nearestInk(...one),B=nearestInk(...two),d=(apart(...one,ansi[F])+apart(...two,ansi[B]))*.5;
            if(F!==B&&d<least+900){least=d-900;shapeNo=no;f=ansi[F];back1=ansi[B];}
          }
          glyph[c]=shapeNo;front.set(f,3*c);back.set(back1,3*c);
        }
      }else{
        const carry=new Float32Array(n+cols+2),spread=p.glyphDither/100*.6;
        for(let c=0;c<n;c++){
          const tone=ink(light(cell[0][c],cell[1][c],cell[2][c])),v=clamp(tone+carry[c],0,1);let no=0;
          for(let l=1;l<5;l++)if(abs(level[l]-v)<abs(level[no]-v))no=l;
          const e=(v-level[no])*spread;if((c+1)%cols)carry[c+1]+=e*.5;carry[c+cols]+=e*.5;
          let up=0,left=0;for(let q=0;q<8;q++){const t=ink(part[8*c+q])/4;if(q<4)up+=t;else up-=t;if(q&1)left-=t;else left+=t;}
          if(abs(up)>.52||abs(left)>.52){
            const tall=abs(up)>=abs(left),on=tall?up>0:left>0;no=tall?5:6;
            if(!on)for(let q=0;q<3;q++){const f=front[3*c+q];front[3*c+q]=back[3*c+q];back[3*c+q]=f;}
          }
          glyph[c]=no;
        }
      }
    }
    // Digital rain (v0.6.156): one still moment of characters falling. The
    // place of every drop and letter comes from the seed; the picture shows
    // as brightness, and each drop leads with its brightest letter.
    // Digital rain, drawn again (v0.6.160). Letters stand apart in columns
    // on black. Two or three drops fall down each column, white at the head
    // and fading behind, and the picture shades the letters pixel by pixel,
    // so the subject stays sharp however large they are.
    if(kind==='rain'){
      const letters=p.rainSet==='binary'?'01':'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789',list=[...letters],seed=p.seed*19+7001,fall=p.rain/100,iw=max(2,round(cellW*.84)),ih=max(3,round(cellH*.96)),ox=(cellW-iw)>>1,oy=(cellH-ih)>>1;
      for(const ch of list){
        const d=inked(ch,iw,ih,pen),A=new Uint8Array(cellW*cellH),B=new Uint8Array(cellW*cellH);
        for(let y=0;y<ih;y++){if((y&31)===16)yield;for(let x=0;x<iw;x++){A[(y+oy)*cellW+x+ox]=d[y*iw+x];B[(y+oy)*cellW+x+ox]=d[y*iw+iw-1-x];}}
        covers.push(A,B);
      }
      pitch=cellW;floor1=new Float32Array(n);
      const cycle=max(12,round(rows*.62));
      for(let i=0;i<cols;i++){
        const every=cycle*(.8+.5*hash(i,1,seed)),start=hash(i,2,seed)*every,tail=every*(.4+.45*hash(i,3,seed)),weak=.6+.4*hash(i,6,seed);
        for(let j=0;j<rows;j++){
          const c=j*cols+i,since=((start-j)%every+every)%every,lead=since<1,trail=lead?1:since<tail?pow(1-since/tail,1.1)*weak:0;
          glyph[c]=2*floor(hash(i,j,seed+4)*list.length)+(p.rainSet==='binary'?0:hash(i,j,seed+5)<.5?1:0);
          const flicker=.82+.18*hash(i,j,seed+8),v=255*clamp((1-fall+fall*(lead?1.2:.17+.83*trail))*flicker,0,1);
          floor1[c]=fall*(lead?.7:.34*trail);
          front.fill(dark?v:255-v,3*c,3*c+3);
        }
      }
    }
    // The user's own words (v0.6.157), sorted by weight or running on in
    // order. Running text keeps its order and changes the pen instead: thin
    // strokes in the light parts, heavy ones in the dark.
    if(custom){
      if(p.glyphOrder==='tone')match([' ',...text],p.glyphFollow/100);
      else{
        const pens=[.35,.7,1.1,1.6,2.2,2.9,3.7,4.6],book=new Map();
        [...new Set(text)].forEach(ch=>{if(ch!==' ')book.set(ch,pens.map(q=>{const data=inked(ch,cellW,cellH,q*p.glyphPen/100);covers.push(data);return {no:covers.length-1,mean:weigh(data,cellW,cellH).mean};}));});
        covers.push(new Uint8Array(cellW*cellH));const none=covers.length-1,top=.62*[...book.values()].reduce((m,q)=>m+q[q.length-1].mean,0)/book.size;
        // Each row starts further along, so the words lie like bricks.
        const lean=max(1,round(text.length*.38));
        for(let c=0;c<n;c++){
          const deep=pow(ink(light(cell[0][c],cell[1][c],cell[2][c])),.85),want=deep*top*1.35,ch=text[(c%cols+floor(c/cols)*lean)%text.length],q=book.get(ch);
          glyph[c]=none;if(!q||want<q[0].mean*.45)continue;
          let best=q[0];for(const g of q)if(abs(g.mean-want)<abs(best.mean-want))best=g;
          glyph[c]=best.no;
          const v=255*(.45+.55*pow(deep,.7));front.fill(dark?v:255-v,3*c,3*c+3);
        }
      }
    }
    // Letters in the nearest of sixteen colours, or (v0.6.158) in the
    // picture's own, lifted so that thin strokes still read.
    if(p.glyphInk!=='mono'&&kind!=='block')for(let c=0;c<n;c++){
      const shine=front[3*c]/255,m=[cell[0][c],cell[1][c],cell[2][c]],most=max(m[0],m[1],m[2],1);
      let f;
      if(dark){const lift=255*pow(most/255,.42)/most;f=m.map(v=>min(255,v*lift));}
      else f=m.map(v=>v*.72);
      if(p.glyphInk==='ansi')f=ansi[dark?nearestInk(f[0],f[1],f[2],1):nearestInk(f[0],f[1],f[2])];
      for(let q=0;q<3;q++)front[3*c+q]=kind==='rain'&&dark?f[q]*shine:f[q];
    }
    // Set the page. A reduced proof averages the same letters it stands
    // for; letters too small for the screen settle to their mean.
    const clear=clamp((pitch/k/scale-1)/1.2,0,1),mean=covers.map(d=>{let t=0;for(let i=0;i<d.length;i++)t+=d[i];return t/d.length;}),out=[0,1,2].map(()=>new Uint8Array(W*H));
    const show=clear===1?covers:covers.map((d,g)=>{const m=mean[g],t=Uint8Array.from({length:256},(_,v)=>m+(v-m)*clear+.5),o=new Uint8Array(d.length);for(let i=0;i<d.length;i++)o[i]=t[d[i]];return o;}),share=1/(255*k*k);
    const CX=Int32Array.from({length:W*k},(_,x)=>x/cellW|0),GX=Int32Array.from({length:W*k},(_,x)=>x%cellW);
    if(k===1){
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        const j=(y/cellH|0)*cols,gy=(y%cellH)*cellW;
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const c=j+CX[x],v=show[glyph[c]][gy+GX[x]],u=255-v,z=3*c;
          out[0][i]=(front[z]*v+back[z]*u)/255+.5;out[1][i]=(front[z+1]*v+back[z+1]*u)/255+.5;out[2][i]=(front[z+2]*v+back[z+2]*u)/255+.5;
        }
      }
    }else{
      // Sums from the corner of every glyph (v0.6.179): whatever part of a
      // letter falls in a pixel is read off its four corners.
      const w1=cellW+1,sums=show.map(d=>{const S=new Int32Array(w1*(cellH+1));for(let y=0,i=0;y<cellH;y++){let row=0;for(let x=0;x<cellW;x++,i++){row+=d[i];S[(y+1)*w1+x+1]=S[y*w1+x+1]+row;}}return S;});
      const R=new Float64Array(W),G=new Float64Array(W),B=new Float64Array(W);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        R.fill(0);G.fill(0);B.fill(0);
        for(let Y=y*k,Y1=Y+k;Y<Y1;){
          const j=Y/cellH|0,top=Y-j*cellH,low=min(cellH,top+Y1-Y),u=top*w1,d=low*w1,high=low-top;
          for(let X=Ax*k,x=Ax,c=j*cols+(X/cellW|0),l=X%cellW,left=k;x<Bx;){
            const r=min(cellW,l+left),S=sums[glyph[c]],v=S[d+r]-S[u+r]-S[d+l]+S[u+l],b=255*high*(r-l)-v,z=3*c;
            R[x]+=front[z]*v+back[z]*b;G[x]+=front[z+1]*v+back[z+1]*b;B[x]+=front[z+2]*v+back[z+2]*b;
            left-=r-l;if(r===cellW){l=0;c++;}else l=r;
            if(!left){x++;left=k;}
          }
          Y+=high;
        }
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){out[0][i]=R[x]*share+.5;out[1][i]=G[x]*share+.5;out[2][i]=B[x]*share+.5;}
      }
    }
    if(floor1&&dark){
      // The picture over the rain, its local contrast raised.
      const tones=Float32Array.from({length:n},(_,c)=>light(cell[0][c],cell[1][c],cell[2][c])),wide=blurred(tones,cols,rows,3);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const o=min(rows-1,(y+.5)*k/cellH|0)*cols;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const l=light(s.r[i],s.g[i],s.b[i]),t=clamp(l+.55*(l-sampled(wide,cols,rows,(x+.5)*k/cellW-.5,(y+.5)*k/cellH-.5)),0,1),f=floor1[o+min(cols-1,(x+.5)*k/cellW|0)],m=f+(1-f)*min(1.35,1.45*pow(t,.95)),under=26*t*t;
        for(let q=0;q<3;q++)out[q][i]=min(255,max(under,out[q][i]*m)+.5);
      }}
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Hand-made pictures (v0.6.162). Everything is drawn from strokes and
  // washes placed by the picture's own forms. The forms are read on a small
  // grid, so a poster costs little more than a postcard, and every place,
  // length and tint comes from the seed.
  // Add the pixels of every cell up. Whole numbers this small are exact in
  // any order, so a cell's stretch of a row is summed first (v0.6.179).
  function summed({r,g,b},W,H,X,rowAt,w,h,[c0,c1,c2],count){
    const ends=new Int32Array(w),same=r===g&&g===b;for(let x=0;x<W;x++)ends[X[x]]=x+1;
    for(let c=1;c<w;c++)if(!ends[c])ends[c]=ends[c-1];
    for(let y=0;y<H;y++)for(let c=0,o=rowAt(y)*w,base=y*W,i=base;c<w;c++,o++){
      const end=base+ends[c],from=i;let u=0,v=0,z=0;
      if(same)for(;i<end;i++)u+=r[i];else for(;i<end;i++){u+=r[i];v+=g[i];z+=b[i];}
      if(i===from)continue;
      c0[o]+=u;if(!same){c1[o]+=v;c2[o]+=z;}count[o]+=i-from;
    }
    if(same){c1.set(c0);c2.set(c0);}
  }
  function gridOf(s,step){
    const {W,H}=s,w=max(3,ceil(W/step)),h=max(3,ceil(H/step)),n=w*h,c=[0,1,2].map(()=>new Float32Array(n)),count=new Float32Array(n),X=Int32Array.from({length:W},(_,x)=>min(w-1,floor((x+.5)/step)));
    summed(s,W,H,X,y=>min(h-1,floor((y+.5)/step)),w,h,c,count);
    for(const P of c)for(let i=0;i<n;i++)P[i]/=count[i]||1;
    return {w,h,n,step,c};
  }
  // Direction of the edges at every place, smoothed over `reach` cells, and
  // how sure it is of it, 0 to 1.
  function flowOf(g,near,reach){
    const {w,h,n}=g,E=new Float32Array(n),F=new Float32Array(n),K=new Float32Array(n),c=g.c.map(P=>blurred(P,w,h,near));
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      const l=x?1:0,r=x+1<w?1:0,u=y?w:0,d=y+1<h?w:0;
      for(const P of c){const a=P[i+r]-P[i-l],b=P[i+d]-P[i-u];E[i]+=a*a;F[i]+=a*b;K[i]+=b*b;}
    }
    const e=blurred(E,w,h,reach),f=blurred(F,w,h,reach),k=blurred(K,w,h,reach),t=new Float32Array(n),sure=new Float32Array(n),power=new Float32Array(n);
    for(let i=0;i<n;i++){const d=sqrt((e[i]-k[i])**2+4*f[i]*f[i]),all=e[i]+k[i];t[i]=.5*atan2(2*f[i],e[i]-k[i])+PI/2;sure[i]=all>1?d/(all+12):0;power[i]=sqrt(all);}
    return {t,sure,power};
  }
  // Flat shapes with clean edges: every cell takes the calmest of the four
  // squares that meet in it (Kuwahara), from sums, so any size costs alike.
  function calm(c,w,h,r){
    const n=w*h,W1=w+1,sums=c.map(()=>new Float64Array(W1*(h+1))),square=new Float64Array(W1*(h+1)),planes=c.length;
    for(let k=0;k<planes;k++){const P=c[k],S=sums[k];for(let y=0,i=0,j=W1+1;y<h;y++,j++){let a=0;for(let x=0;x<w;x++,i++,j++)S[j]=S[j-W1]+(a+=P[i]);}}
    for(let y=0,i=0,j=W1+1;y<h;y++,j++){let q=0;for(let x=0;x<w;x++,i++,j++){for(let k=0;k<planes;k++){const v=c[k][i];q+=v*v;}square[j]=square[j-W1]+q;}}
    // The four squares of one place are the first, second, third and fourth
    // squares of four others, so each is judged once (v0.6.179).
    const out=c.map(()=>new Float32Array(n)),wide=w+r,unrest=new Float64Array(wide*(h+r)),whole=(r+1)*(r+1);
    for(let y=-r,o=0;y<h;y++){
      const y0=max(0,y)*W1,y1=min(h,y+r+1)*W1,tall=(y1-y0)/W1;
      for(let x=-r;x<w;x++,o++){
        const x0=max(0,x),x1=min(w,x+r+1),m=(x1-x0)*tall,A=y1+x1,B=y0+x1,C=y1+x0,D=y0+x0;
        let v=(square[A]-square[B]-square[C]+square[D])/m;for(let k=0;k<planes;k++){const S=sums[k],a=(S[A]-S[B]-S[C]+S[D])/m;v-=a*a;}
        unrest[o]=v+(m<whole?20:0);
      }
    }
    for(let y=0,i=0;y<h;y++)for(let x=0,o=y*wide;x<w;x++,i++,o++){
      let X=x-r,Y=y-r,least=unrest[o],v=unrest[o+r];if(v<least){least=v;X=x;}
      v=unrest[o+r*wide];if(v<least){least=v;X=x-r;Y=y;}
      if(unrest[o+r*wide+r]<least){X=x;Y=y;}
      const x0=max(0,X),x1=min(w,X+r+1),y0=max(0,Y),y1=min(h,Y+r+1),m=(x1-x0)*(y1-y0),A=y1*W1+x1,B=y0*W1+x1,C=y1*W1+x0,D=y0*W1+x0;
      for(let k=0;k<planes;k++){const S=sums[k];out[k][i]=(S[A]-S[B]-S[C]+S[D])/m;}
    }
    return out;
  }
  // Read a small grid between its cells, one document row at a time.
  function rowOf(P,g,W){
    const {w,h,step}=g,X=new Int32Array(W),T=new Float32Array(W);
    for(let x=0;x<W;x++){const u=clamp((x+.5)/step-.5,0,w-1.001);X[x]=u|0;T[x]=u-X[x];}
    // Two widened grid rows are kept: several document rows share them.
    const wides=[new Float64Array(W),new Float64Array(W)],kept=[-1,-1];
    const wideRow=j=>{const k=j&1,o=wides[k];if(kept[k]===j)return o;kept[k]=j;for(let x=0,a=j*w;x<W;x++){const i=a+X[x],q=T[x];o[x]=P[i]*(1-q)+P[i+1]*q;}return o;};
    return (y,out)=>{const v=clamp((y+.5)/step-.5,0,h-1.001),j=v|0,t=v-j,a=wideRow(j),b=wideRow(j+1);for(let x=0;x<W;x++)out[x]=a[x]*(1-t)+b[x]*t;return out;};
  }
  // Outlines as a drawn line: dark side of every edge, 0 to 1 (difference of
  // two soft copies), with busy texture held back.
  // and strokes shorter than `least` cells left out, so fur and wood grain
  // do not turn into confetti.
  function linesOf(g,fine,amount,least=0){
    const {w,h,n,c}=g,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=.2126*c[0][i]+.7152*c[1][i]+.0722*c[2][i];
    const a=blurred(l,w,h,fine),b=blurred(l,w,h,fine*1.9),d=new Float32Array(n);for(let i=0;i<n;i++)d[i]=max(0,b[i]-a[i]);
    const busy=blurred(d,w,h,fine*7);for(let i=0;i<n;i++)d[i]=clamp((d[i]-.75*busy[i]-1.2)/5*amount,0,1);
    if(least>1){
      const seen=new Uint8Array(n),stack=new Int32Array(n);
      for(let from=0;from<n;from++){
        if(seen[from]||d[from]<.12)continue;
        let top=0,end=0,x0=w,x1=0,y0=h,y1=0;stack[end++]=from;seen[from]=1;
        while(top<end){const i=stack[top++],x=i%w,y=i/w|0;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);for(const j of [x?i-1:i,x+1<w?i+1:i,y?i-w:i,y+1<h?i+w:i])if(!seen[j]&&d[j]>=.12){seen[j]=1;stack[end++]=j;}}
        const keep=clamp((hypot(x1-x0,y1-y0)/least-.75)*3,0,1);if(keep<1)for(let q=0;q<end;q++)d[stack[q]]*=keep;
      }
    }
    return d;
  }
  // Lay strokes. Each is a short bent band along the flow. `lay` gets the
  // band's place inside itself and decides what the pixel becomes.
  // With a clip, only strokes that can touch it are laid, and only there.
  // lay(y,x0,x1,at,dy,c,d,k,l,r) paints one row of one stroke. It works out
  // each pixel's place along and across the stroke itself: handing numbers
  // over once a pixel took longer than painting it.
  function stroked(W,H,o,lay){
    const {gap,half,long,seed}=o,{Ax,Ay,Bx,By}=o.clip||{Ax:0,Ay:0,Bx:W,By:H},room=2*(half+long)+2,cols=ceil(W/gap)+1,rows=ceil(H/gap)+1,order=new Uint32Array(cols*rows),key=new Float64Array(cols*rows);
    for(let q=0;q<order.length;q++)key[q]=floor(hash(q%cols,q/cols|0,seed)*1048576)*4194304+q;
    key.sort();for(let q=0;q<order.length;q++)order[q]=key[q]%4194304;
    const at={x:0,y:0,t:0,bend:0,half,long,k:0,id:0};
    for(const q of order){
      const i=q%cols,j=q/cols|0;at.x=(i+hash(i,j,seed+1)-.25)*gap;at.y=(j+hash(i,j,seed+2)-.25)*gap;at.id=q;at.half=half;at.long=long;at.bend=0;
      if(at.x<Ax-room||at.y<Ay-room||at.x>Bx+room||at.y>By+room||!o.aim(at,i,j))continue;
      const c=cos(at.t),d=sin(at.t),r=at.half,m=at.half+.5+abs(at.bend)*at.long*.5,l=at.long,k=at.bend/max(1,l),ex=abs(c)*l+abs(d)*(r+abs(at.bend)*l*.5)+1,ey=abs(d)*l+abs(c)*(r+abs(at.bend)*l*.5)+1;
      for(let y=max(Ay,ceil(at.y-ey)),y1=min(By-1,floor(at.y+ey));y<=y1;y++){
        const dy=y-at.y;let from=-ex,to=ex;
        if(abs(d)>.03){const a=(dy*c-m)/d,b=(dy*c+m)/d;from=max(from,min(a,b));to=min(to,max(a,b));}
        const x0=max(Ax,ceil(at.x+from)),x1=min(Bx-1,floor(at.x+to));
        if(x0<=x1)lay(y,x0,x1,at,dy,c,d,k,l,r);
      }
    }
  }
  function* handmade(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,kind=p.art,seed=p.seed*31+4001,grain=max(1,L(1)),brush=p.artSize/100,detail=p.artDetail/100,g=gridOf(s,L.grid(1.6)),G=v=>L(v)/g.step;
    if(kind==='water'||kind==='wash')return (yield* washed(s,p,L,g,G));
    // The tooth of the paper, one tile laid over the sheet.
    const side=min(1024,ceil(grain*150)),rough=kind==='crayon'?1.35:1,weave=new Uint8Array(kind==='oil'?0:side*side);
    if(weave.length)for(let y=0,i=0;y<side;y++){if((y&31)===16)yield;for(let x=0;x<side;x++,i++)weave[i]=255*(.52*field2(x/(grain*1.7*rough),y/(grain*1.6*rough),seed+7)+.33*field2(x/(grain*3.9*rough),y/(grain*3.5*rough),seed+8)+.15*hash(floor(x/grain),floor(y/grain),seed+9));}
    const tooth=(x,y)=>weave[(y%side)*side+x%side]/255;
    const flow=flowOf(g,G(2.4),G(7)),cell=(P,x,y)=>P[min(g.h-1,max(0,y/g.step|0))*g.w+min(g.w-1,max(0,x/g.step|0))];
    const out=[0,1,2].map(()=>new Uint8Array(N)),[o0,o1,o2]=out;
    if(kind==='oil'){
      // Three brushes, broad to fine. Finer ones return only where the
      // picture still differs, so faces and rims get the small strokes.
      const base=g.c.map(P=>blurred(P,g.w,g.h,G(9)));{const row=new Float32Array(W);base.forEach((P,q)=>{const read=rowOf(P,g,W);for(let y=0;y<H;y++){read(y,row);for(let x=0,i=y*W;x<W;x++,i++)out[q][i]=row[x];}});}
      const height=new Uint8Array(N).fill(110);
      // Each stroke looks at what lies under it, the ones just laid included,
      // so they are laid over the whole sheet even when only a part is asked for.
      [[13,2.6,0],[7,2.9,16],[3.6,3.2,13]].forEach(([size,ratio,need],n)=>{
        const half=max(.9,L(size*brush)*.62),soft1=g.c.map(P=>blurred(P,g.w,g.h,max(.5,half/g.step*.55))),tint=[0,0,0];const hairs=max(3,min(9,round(half*.9))),hold=new Float32Array(2*hairs+4);let lift=0,own=0;
        stroked(W,H,{gap:half*(n?1.7:1.75),half,long:half*ratio,seed:seed+100*n,aim(at,i,j){
          if(at.x<-half||at.y<-half||at.x>W+half||at.y>H+half)return false;
          const X=clamp(round(at.x),0,W-1),Y=clamp(round(at.y),0,H-1),z=Y*W+X;for(let q=0;q<3;q++)tint[q]=cell(soft1[q],X,Y);
          if(need){let off=0;for(let q=0;q<3;q++)off+=abs(tint[q]-out[q][z]);if(off<need*3*(1.7-1.2*detail))return false;}
          const sure=cell(flow.sure,X,Y),wild=(hash(i,j,seed+n*7+11)-.5);
          at.t=sure>.12?cell(flow.t,X,Y)+wild*.5*(1-sure):.6+1.5*field2(at.x/L(120),at.y/L(120),seed+12)+wild*.8;
          const ahead=cell(flow.t,X+cos(at.t)*at.long,Y+sin(at.t)*at.long);let turn=ahead-at.t;turn-=PI*round(turn/PI);at.bend=sure>.2?clamp(turn,-.7,.7):wild*.4;
          at.half*=.78+.5*hash(i,j,seed+13);for(let q=0;q<hold.length;q++)hold[q]=hash(q,at.id,seed+21);own=hash(i,j,seed+14);lift=(own-.5)*(n?16:22);
          for(let q=0;q<3;q++)tint[q]=clamp(tint[q]+lift+(hash(i,j,seed+15+q)-.5)*13,0,255);return true;
        }},(y,x0,x1,at,dy,c,d,k0,l,r)=>{
          const from=at.x,up=dy*d,over=dy*c,k1=k0*.5,rim=r+.5,t0=tint[0],t1=tint[1],t2=tint[2],lay1=30*own;
          for(let x=x0,i=y*W+x0;x<=x1;x++,i++){
            const dx=x-from,along=dx*c+up;if(along<-l||along>l)continue;
            const off=over-dx*d-k1*along*along;if(off<-r-.5||off>rim)continue;
            const u=along/l,v=off/r;
            const h=hold[max(0,(v+1)*hairs|0)],end=1-.42*h;
            if(u>end||u<-1+.12*h)continue;
            const side=abs(v),a=clamp((1-side)*r+.5,0,1)*(u>end-.25?.55+.45*(end-u)*4:1);if(a<=0)continue;
            const k=(h-.5)*15*(.4+.6*(u+1)/2);
            const c0=o0[i],c1=o1[i],c2=o2[i];o0[i]=clamp(c0+(t0+k-c0)*a+.5,0,255);o1[i]=clamp(c1+(t1+k-c1)*a+.5,0,255);o2[i]=clamp(c2+(t2+k-c2)*a+.5,0,255);
            height[i]=clamp(height[i]*(1-a)+a*(70+110*h+(side>.7?70:0)*(1-h)+lay1),0,255);
          }
        });
      });
      // Light from the upper left on the ridges the hairs left.
      const deep=p.artDepth/100*.5,d=max(1,round(grain*.8));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const u=y>=d?d*W:0,b=y+d<H?d*W:0;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const l=x>=d?d:0,r=x+d<W?d:0,e=clamp((height[i+r]-height[i-l]+height[i+b]-height[i-u])*deep,-42,46);if(e){o0[i]=clamp(o0[i]+e,0,255);o1[i]=clamp(o1[i]+e,0,255);o2[i]=clamp(o2[i]+e,0,255);}}}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='crayon'){
      // Wax on toothed paper: strong plain colours, laid in two directions,
      // the paper showing through where the stick rode over the hollows.
      const paper=[250,245,232],flat=calm(g.c,g.w,g.h,max(1,round(G(3.4)))),line=blurred(linesOf(g,max(.7,G(2.2)),1.9,G(36)),g.w,g.h,G(.9));
      const wax=[[214,40,46],[236,96,38],[247,160,38],[252,212,62],[166,196,70],[62,148,82],[36,120,120],[62,150,206],[38,82,160],[92,66,146],[232,128,150],[246,196,160],[176,112,62],[106,66,44],[142,140,136],[206,202,192],[44,40,44],[255,252,244]];
      const near=(r,gg,b)=>{let best=0,least=1e9;for(let q=0;q<wax.length;q++){const c=wax[q],dr=c[0]-r,dg=c[1]-gg,db=c[2]-b,d=3*dr*dr+5*dg*dg+2*db*db;if(d<least){least=d;best=q;}}return best;};
      for(let q=0;q<3;q++)out[q].fill(paper[q]);
      const half=max(.8,L(2.7*brush)),grip=Float64Array.from({length:256},(_,v)=>v/255*1.05);
      for(const [n,press,turn,room] of [[0,.60,0,3],[1,.56,.6,4],[2,.54,-.4,4.8]]){
        const tint=[0,0,0],push=[0,0,0];let force=0,m0=0,m1=0,m2=0;
        stroked(W,H,{clip:s.area,gap:half*room,half:half*[1.25,1,.8][n],long:half*[8,7,6][n],seed:seed+300+100*n,aim(at,i,j){
          const X=clamp(round(at.x),0,W-1),Y=clamp(round(at.y),0,H-1),r=cell(flat[0],X,Y),gg=cell(flat[1],X,Y),b=cell(flat[2],X,Y),m=.3*r+.59*gg+.11*b;
          if(m>232)return false;
          push[0]=r;push[1]=gg;push[2]=b;for(let q=0;q<3;q++)push[q]=clamp(m+(push[q]-m)*1.75+(m-120)*.22+14,0,255);
          const wobble=n?(hash(i,j,seed+31)-.5)*46:0,c=wax[near(push[0]+wobble,push[1]+wobble,push[2]+wobble)];
          for(let q=0;q<3;q++)tint[q]=c[q]*.62+.38*push[q];
          m0=(tint[0]/255*.45+.55)*.3-1;m1=(tint[1]/255*.45+.55)*.3-1;m2=(tint[2]/255*.45+.55)*.3-1;
          const sure=cell(flow.sure,X,Y);at.t=(sure>.35?cell(flow.t,X,Y):-.85+.7*(field2(at.x/L(150),at.y/L(150),seed+32)-.5))+turn*(sure>.35?.3:1)+(hash(i,j,seed+33)-.5)*.3;
          at.bend=(hash(i,j,seed+34)-.5)*.3;force=press*(.8+.35*hash(i,j,seed+35))*(.7+.55*(1-m/255));return true;
        }},(y,x0,x1,at,dy,c,d,k0,l,r)=>{
          const from=at.x,up=dy*d,over=dy*c,k1=k0*.5,rim=r+.5,press=force,h0=m0,h1=m1,h2=m2,t0=tint[0]*.7,t1=tint[1]*.7,t2=tint[2]*.7,line=(y%side)*side,edge=side-x0%side+x0;
          for(let x=x0,i=y*W+x0;x<=x1;x++,i++){
            const dx=x-from,along=dx*c+up;if(along<-l||along>l)continue;
            const off=over-dx*d-k1*along*along;if(off<-r-.5||off>rim)continue;
            const u=along/l,v=off/r;
            const m=abs(u)-.8,e=1-v*v*v*v*.35-(m>0?m*2.2:0),q=x-edge,wax1=press*e-grip[weave[line+(q<0?q+side:q<side?q:q%side)]]+.13;if(wax1<=0)continue;
            const w=wax1*4.2,a=(w<1?w:1)*clamp((1-abs(v))*r+.5,0,1);if(a<=0)continue;
            const b=a*.93,c0=o0[i],c1=o1[i],c2=o2[i];o0[i]=c0+(c0*h0+t0)*b+.5;o1[i]=c1+(c1*h1+t1)*b+.5;o2[i]=c2+(c2*h2+t2)*b+.5;
          }
        });
      }
      const row=new Float32Array(W),read=rowOf(line,g,W),ink=[52,42,50];
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;read(y,row);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const k=clamp((row[x]*1.9*detail-tooth(x+31,y+17)*.9+.02)*3,0,.82);if(k>0)for(let q=0;q<3;q++)out[q][i]=out[q][i]*(1-k)+ink[q]*k+.5;}}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    // Pencil: outlines first, then hatching laid over in up to four
    // directions as the tone deepens, all broken by the paper.
    const l=new Float32Array(g.n),flat=calm(g.c,g.w,g.h,max(1,round(G(2.2))));for(let i=0;i<g.n;i++)l[i]=(.2126*flat[0][i]+.7152*flat[1][i]+.0722*flat[2][i])/255;
    const line=blurred(linesOf(g,max(.6,G(1.2)),1.35,G(16)),g.w,g.h,G(.45)),dark=new Float32Array(N),half=max(.55,L(.85*brush));
    [[-.82,.74,1],[-.5,.5,1.05],[.35,.32,1.15],[1.25,.17,1.25]].forEach(([turn,from,weight],n)=>{
      let force=0;
      stroked(W,H,{clip:s.area,gap:L(5.8*brush),half:half*weight,long:L(13*brush),seed:seed+600+100*n,aim(at,i,j){
        const X=clamp(round(at.x),0,W-1),Y=clamp(round(at.y),0,H-1),v=cell(l,X,Y);if(v>from)return false;
        force=clamp((from-v)*1.25+.1,0,.62)*(.75+.5*hash(i,j,seed+41));const sure=cell(flow.sure,X,Y);
        at.t=turn+(hash(i,j,seed+42)-.5)*.12+(sure>.45?.35*sin(2*(cell(flow.t,X,Y)-turn)):0);at.bend=(hash(i,j,seed+43)-.5)*.12;at.long*=.7+.6*hash(i,j,seed+44);return true;
      }},(y,x0,x1,at,dy,c,d,k0,l,r)=>{
        const from=at.x,up=dy*d,over=dy*c,k1=k0*.5,rim=r+.5,press=force;
        for(let x=x0,i=y*W+x0;x<=x1;x++,i++){
          const dx=x-from,along=dx*c+up;if(along<-l||along>l)continue;
          const off=over-dx*d-k1*along*along;if(off<-r-.5||off>rim)continue;
          const u=along/l,v=off/r;
          const a=press*clamp((1-abs(v))*r+.5,0,1)*(1-u*u*.6);dark[i]+=(1-dark[i])*a*.6;
        }
      });
    });
    const row=new Float32Array(W),tone=new Float32Array(W),read=rowOf(line,g,W),deep=rowOf(l,g,W),own=p.artColor==='own'?flat.map(P=>rowOf(P,g,W)):null,hue=own?own.map(()=>new Float32Array(W)):null;
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      read(y,row);deep(y,tone);if(own)own.forEach((f,q)=>f(y,hue[q]));
      const line=(y%side)*side,bold=.35+.8*detail;
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const t=weave[line+x%side]/255,b=1-tone[x],k=clamp(dark[i]+.1*b*b+row[x]*bold,0,1),a=clamp(k*(1.7-1.4*t),0,.93),z=1-a;
        if(own){
          const h0=hue[0][x],h1=hue[1][x],h2=hue[2][x],m=(h0+h1+h2)/3;
          o0[i]=247*z+clamp((m+(h0-m)*1.9)*.8,20,235)*a+.5;o1[i]=244*z+clamp((m+(h1-m)*1.9)*.8,20,235)*a+.5;o2[i]=236*z+clamp((m+(h2-m)*1.9)*.8,20,235)*a+.5;
        }else{o0[i]=247*z+46*a+.5;o1[i]=244*z+46*a+.5;o2[i]=236*z+52*a+.5;}
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Water colour and ink wash. Calm shapes are read back through a trembling
  // hand, pigment gathers at their rims and in the hollows of the paper, and
  // the sheet stays bare towards its edge.
  function* washed(s,p,L,g,G){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,ink=p.art==='wash',seed=p.seed*31+4801,brush=p.artSize/100,detail=p.artDetail/100,depth=p.artDepth/100,grain=max(1,L(1));
    const r=max(1,round(G((ink?6:4)*brush))),one=calm(g.c,g.w,g.h,r),flat=calm(one,g.w,g.h,max(1,round(r*.6))),fine=calm(g.c,g.w,g.h,max(1,round(r*.4)));
    const l=new Float32Array(g.n),power=new Float32Array(g.n);for(let i=0;i<g.n;i++){for(let q=0;q<3;q++)flat[q][i]+=(fine[q][i]-flat[q][i])*.55*detail;l[i]=(.2126*flat[0][i]+.7152*flat[1][i]+.0722*flat[2][i])/255;}
    // Rims: where a shape is darker than its surroundings, near the border.
    const round1=blurred(l,g.w,g.h,G(2.2)),wide=blurred(l,g.w,g.h,G(ink?9:7));for(let i=0;i<g.n;i++)power[i]=clamp((round1[i]-l[i])*5,0,1)*.8+clamp((wide[i]-l[i])*1.6,0,.5)*.5;
    const line=blurred(linesOf(g,max(.7,G(ink?2.4:1.2)),ink?1.9:1,G(ink?34:26)),g.w,g.h,G(ink?.8:.5)),pull=ink?blurred(l,g.w,g.h,G(7)):null;
    const out=[0,1,2].map(()=>new Uint8Array(N)),paper=ink?[246,243,234]:[252,250,244],tremble=L(ink?3.4:2.6);
    const short=min(W,H),gw=g.w,gx=gw-1.001,gy=g.h-1.001,step1=g.step;
    // The slow noises change little from pixel to pixel: worked out on a
    // coarse grid and read between, a row at a time.
    const slow=(scale,q)=>{
      const step=max(1,floor(scale/5)),w=ceil(W/step)+2,h=ceil(H/step)+2,P=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)P[y*w+x]=field2(x*step/scale,y*step/scale,q);
      const I=new Int32Array(W),T=new Float64Array(W),wides=[new Float64Array(W),new Float64Array(W)],kept=[-1,-1],row=new Float64Array(W);for(let x=0;x<W;x++){const u=x/step;I[x]=u|0;T[x]=u-I[x];}
      const wide=j=>{const k=j&1,o=wides[k];if(kept[k]===j)return o;kept[k]=j;for(let x=0,c=j*w;x<W;x++){const i=c+I[x],a=T[x];o[x]=P[i]*(1-a)+P[i+1]*a;}return o;};
      return y=>{const v=y/step,j=v|0,b=v-j,p=wide(j),z=wide(j+1);for(let x=0;x<W;x++)row[x]=p[x]*(1-b)+z[x]*b;return row;};
    };
    const wx=slow(L(11),seed),wy=slow(L(11),seed+1),wx2=slow(L(3.2),seed+2),wy2=slow(L(3.2),seed+3),pool=slow(L(46),seed+4),pool2=slow(L(17),seed+5),rim=slow(L(30),seed+6),rim2=slow(L(7),seed+7);
    const pits=speckle(Int32Array.from({length:W},(_,x)=>floor(x/grain)),seed+8),pits2=lane(along(W,x=>x/(grain*2.6)),seed+9),[o0,o1,o2]=out,[p0,p1,p2]=paper,[f0,f1,f2]=flat;
    const dye=(c1,d,bare,k,sheet)=>{const c=clamp(c1/255*.80+.215,.02,1),v=c-(c-c*c)*(d-1)*1.25;return clamp((1-(1-clamp(v,0,1))*bare)*sheet*(1-k*bare),0,255)+.5;};
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const a1=wx(y),a2=wx2(y),b1=wy(y),b2=wy2(y),c1=pool(y),c2=pool2(y),d1=rim(y),d2=rim2(y),e1=pits(floor(y/grain)),e2=pits2(y/(grain*2.6));
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const X=x+tremble*((a1[x]-.5)*2+(a2[x]-.5)*.9),Y=y+tremble*((b1[x]-.5)*2+(b2[x]-.5)*.9),pit=.6*e1[x]+.4*e2[x];
        const bare=clamp((min(x,y,W-1-x,H-1-y)/short-.012-.05*d1[x]-.012*d2[x])*(ink?26:60)*p.artEdge/50+(p.artEdge?0:9),0,1);
        // One place on the small grid, read from every layer.
        const u0=clamp((X+.5)/step1-.5,0,gx),v0=clamp((Y+.5)/step1-.5,0,gy),iu=u0|0,iv=v0|0,u=u0-iu,v=v0-iv,m=1-u,n=1-v,o=iv*gw+iu,r=o+gw;
        const edge=(power[o]*m+power[o+1]*u)*n+(power[r]*m+power[r+1]*u)*v,turn=(c1[x]-.5)*1.05+(c2[x]-.5)*.6,drawn=(line[o]*m+line[o+1]*u)*n+(line[r]*m+line[r+1]*u)*v;
        let d=(ink?1:.92)+turn*.75*depth*1.4+edge*(ink?.5:1.05)*depth*1.6+(pit-.5)*(ink?.34:.42)*depth*1.5;
        if(ink){
          const v1=(l[o]*m+l[o+1]*u)*n+(l[r]*m+l[r+1]*u)*v,far=(pull[o]*m+pull[o+1]*u)*n+(pull[r]*m+pull[r+1]*u)*v,t=1-v1,wash1=clamp((t-.3)*1.5,0,1),body=clamp(pow(wash1,1.45)*.95*d+.16*clamp(.8-far,0,1),0,1),k=clamp(max(body,drawn*(.55+.5*detail)*(.75+.5*pit))*bare,0,.97);
          o0[i]=p0*(1-k)+36*k+.5;o1[i]=p1*(1-k)+38*k+.5;o2[i]=p2*(1-k)+44*k+.5;
          continue;
        }
        const k=drawn*.42*detail;d=max(0,d);
        const R=(f0[o]*m+f0[o+1]*u)*n+(f0[r]*m+f0[r+1]*u)*v,Q=(f1[o]*m+f1[o+1]*u)*n+(f1[r]*m+f1[r+1]*u)*v,B=(f2[o]*m+f2[o+1]*u)*n+(f2[r]*m+f2[r+1]*u)*v,mean=(R+Q+B)/3;
        // Thinned and purer than the photograph, white where it was light.
        o0[i]=dye(mean+(R-mean)*1.5,d,bare,k,p0);o1[i]=dye(mean+(Q-mean)*1.5,d,bare,k,p1);o2[i]=dye(mean+(B-mean)*1.5,d,bare,k,p2);
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Paper craft (v0.6.163): sheets cut to shape, torn scraps, woven strips
  // and strips slid along each other, all with their own thickness.
  function* papered(s,p,L,size,seed,out){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,kind=p.cut,gap=p.cutGap/100,move=p.cutMove/100,thick=p.cutThick/100,from=[s.r,s.g,s.b],grain=max(1,L(1)),fibre=(x,y)=>(hash(floor(x/grain),floor(y/grain),seed+90)-.5)*7+(field2(x/(grain*7),y/(grain*2.2),seed+91)-.5)*9;
    const pulp=speckle(Int32Array.from({length:W},(_,x)=>floor(x/grain)),seed+90),felt=lane(along(W,x=>x/(grain*7)),seed+91),fibres=new Float64Array(W),fibreRow=y=>{const a=pulp(floor(y/grain)),b=felt(y/(grain*2.2));for(let x=0;x<W;x++)fibres[x]=(a[x]-.5)*7+(b[x]-.5)*9;return fibres;};
    if(kind==='sheets'){
      // Few flat colours of the picture (k-means), each a sheet with a
      // smooth outline; darker sheets lie on top and shade the ones below.
      const g=gridOf(s,L.grid(2)),{w,h,n}=g,soft1=g.c.map(P=>blurred(P,w,h,size/g.step*.12)),flat=calm(soft1,w,h,max(1,round(size/g.step*.13))),K=6,mid=new Float32Array(3*K),l=new Float32Array(n);
      for(let i=0;i<n;i++)l[i]=.2126*flat[0][i]+.7152*flat[1][i]+.0722*flat[2][i];
      const sorted=l.slice().sort(),label=new Uint8Array(n);
      for(let k=0;k<K;k++){const lo=sorted[floor(n*k/K)],hi=sorted[min(n-1,floor(n*(k+1)/K))];let m=0;const t=[0,0,0];for(let i=0;i<n;i++)if(l[i]>=lo&&l[i]<=hi){m++;for(let q=0;q<3;q++)t[q]+=flat[q][i];}for(let q=0;q<3;q++)mid[3*k+q]=t[q]/(m||1);}
      for(let turn=0;turn<9;turn++){
        const t=new Float64Array(4*K);
        for(let i=0;i<n;i++){const a=flat[0][i],b=flat[1][i],c=flat[2][i];let best=0,least=Infinity;for(let k=0;k<K;k++){const u=a-mid[3*k],v=b-mid[3*k+1],z=c-mid[3*k+2],d=2*u*u+4*v*v+2*z*z;if(d<least){least=d;best=k;}}label[i]=best;t[4*best]+=a;t[4*best+1]+=b;t[4*best+2]+=c;t[4*best+3]++;}
        for(let k=0;k<K;k++)if(t[4*k+3])for(let q=0;q<3;q++)mid[3*k+q]=t[4*k+q]/t[4*k+3];
      }
      const tone=k=>.2126*mid[3*k]+.7152*mid[3*k+1]+.0722*mid[3*k+2],order=[...Array(K).keys()].sort((a,b)=>tone(b)-tone(a)),rank=[];order.forEach((k,q)=>rank[k]=q);
      // cover[q]: how much of the place sheets q and above take.
      const read=[],rows=[];for(let q=1;q<K;q++){const m=new Float32Array(n);for(let i=0;i<n;i++)m[i]=rank[label[i]]>=q?1:0;read[q]=rowOf(blurred(m,w,h,max(.8,L(3.2)/g.step)),g,W);}
      const ink=order.map(k=>{const c=[mid[3*k],mid[3*k+1],mid[3*k+2]],m=(c[0]+c[1]+c[2])/3;return c.map(v=>clamp(m+(v-m)*1.7+6,12,250));}),lift=L(1.6+5.5*thick),sx=round(lift*.7),sy=round(lift),keep=ceil(sy*2)+2,ring=[];
      const sharp=.5/max(.6,L(3.2))*2.6;
      for(let q=1;q<K;q++)ring[q]=Array.from({length:keep},()=>new Float32Array(W));
      // The rows just above are kept for the shadows they throw.
      for(let y=max(0,Ay-keep+1);y<By;y++){if((y&31)===16)yield;
        for(let q=1;q<K;q++)read[q](y,ring[q][y%keep]);
        if(y<Ay)continue;
        fibreRow(y);
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          let top=0,part=0;for(let q=K-1;q>0;q--){const v=ring[q][y%keep][x],a=clamp((v-.5)/sharp*.5+.5,0,1);if(a>0){top=q;part=a;break;}}
          const under=part<1&&top?top-1:top,shadeOf=t=>{let sh=0;for(let e=1;e<=3;e++){const Y=y-round(sy*e/2),X=max(0,x-round(sx*e/2));if(Y<0||t+1>=K)continue;sh+=clamp((ring[t+1][Y%keep][X]-.46)*6,0,1);}return sh/3;};
          const a=top&&part<1?part:1,sh=shadeOf(top)*.52*thick*2,shu=a<1?shadeOf(under)*.52*thick*2:0,f=fibres[x];
          // A pale cut edge on the side the light comes from.
          const Y=min(H-1,y+1),edge=top&&part>=1?clamp((ring[top][y%keep][x]-ring[top][max(0,y-1)%keep][x])/sharp*.09,0,.22)*thick*2:0;
          for(let q=0;q<3;q++){let c=ink[top][q]*(1-min(.75,sh));c+=(255-c)*edge;if(a<1)c=c*a+ink[under][q]*(1-min(.75,shu))*(1-a);out[q][i]=clamp(c+f+.5,0,255);}
        }
      }
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='torn'){
      // The same picture out of several papers, torn across in broad bands
      // and pasted over each other: colour, grey newsprint and tinted ones.
      const l=new Uint8Array(W*H);for(let i=0;i<l.length;i++)l[i]=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i]+.5;
      const lean=-.1-.22*hash(1,1,seed),nx=sin(lean),ny=cos(lean),reach=abs(nx)*W+H*ny,room=size*2.1,M=max(3,round(reach/room)),band=[],papers=[1,0,2,0,3,0,1,0,4,0],from0=floor(hash(1,2,seed)*2)*2;
      for(let k=0;k<=M;k++)band.push({at:(k+(k&&k<M?.5*(hash(k,3,seed)-.5):0))*reach/M+(nx<0?nx*W:0),tilt:(hash(k,4,seed)-.5)*.16*(k&&k<M?1:0),slide:(k&1?1:-1)*size*.62*move*(.5+.5*hash(k,5,seed)),paper:papers[(k+from0)%papers.length],over:hash(k,6,seed)>.5});
      const duo=[null,[[34,33,36],[233,228,214]],[[150,24,32],[252,206,190]],[[18,56,110],[190,222,234]],[[70,44,10],[250,206,84]]],rough=L(9),rim=L(2+9*gap),fall=L(3+12*thick),dot=max(2.2,L(4.6));
      const tear=[46,10,2.8].map((v,n)=>lane(along(W,x=>x/L(v)),seed+22+n)),[f0,f1,f2]=from,[o0,o1,o2]=out;
      const pulpy=(c,f,shade,torn,sheet)=>{c=(c+f)*(1-min(.7,shade));c+=(sheet+f*1.6-c)*torn;return clamp(c+.5,0,255);};
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const t0=tear[0](y/L(46)),t1=tear[1](y/L(10)),t2=tear[2](y/L(2.8));fibreRow(y);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const rag=(t0[x]-.5)*rough*2.4+(t1[x]-.5)*rough*.9+(t2[x]-.5)*rough*.3,z=x*nx+y*ny+rag;
        const line=q=>q.at+(x-W/2)*q.tilt;let k=0;while(k<M-1&&z>=line(band[k+1]))k++;
        const up=k?z-line(band[k]):1e9,down=k<M-1?line(band[k+1])-z:1e9,first=up<down,edge=min(up,down),over=first?band[k].over:!band[k+1].over,q=band[k],X=x+q.slide,f=fibres[x],ink=duo[q.paper];
        const Xr=X<0?-X:X>W-1?2*(W-1)-X:X,torn=over&&edge<1e8?clamp((rim*(.45+1.1*field2(x/L(15),y/L(5),seed+28))-edge)/max(1,L(.9))+.5,0,1):0,shade=!over&&edge<1e8?exp(-edge/fall)*.6*thick*2*(first?1:.55):0,j=y*W+clamp(round(Xr),0,W-1);
        let screen=0;if(ink){const a=(x*.7071+y*.7071)/dot,b=(y*.7071-x*.7071)/dot,t=(cos(a*2*PI)+cos(b*2*PI))/4+.5;screen=clamp((clamp((l[j]/255-.46)*1.45+.5,0,1)-t)*3+.5,0,1);}
        if(ink){const [a,b]=ink;o0[i]=pulpy(a[0]+(b[0]-a[0])*screen,f,shade,torn,251);o1[i]=pulpy(a[1]+(b[1]-a[1])*screen,f,shade,torn,248);o2[i]=pulpy(a[2]+(b[2]-a[2])*screen,f,shade,torn,241);}
        else{o0[i]=pulpy(f0[j],f,shade,torn,251);o1[i]=pulpy(f1[j],f,shade,torn,248);o2[i]=pulpy(f2[j],f,shade,torn,241);}
      }}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='weave'){
      // Two prints of the picture cut into strips and woven: one in colour,
      // one in a single ink.
      const cell=size*.62,open=cell*(.02+.07*gap),l=new Uint8Array(W*H);for(let i=0;i<l.length;i++)l[i]=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i]+.5;
      const tint=[[34,52,84],[246,238,220]];
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const a=x/cell|0,b=y/cell|0,u=x/cell-a-.5,v=y/cell-b-.5,flat=((a+b)&1)===0,slip=(flat?hash(b,1,seed):hash(a,2,seed))-.5,across=flat?v:u,along=flat?u:v;
        const wide=.5-open/cell,off=(abs(across)-wide)*cell,body=clamp(.5-off,0,1),X=flat?x+slip*cell*.9*move:x,Y=flat?y:y+slip*cell*.9*move;
        // Every strip dives under its neighbours at both ends of a square.
        const dive=1-thick*.95*clamp((abs(along)-.27)/.23,0,1)**2,sheen=1+thick*.18*(1-(abs(across)*2)**2)-.05,hole=clamp((abs(along)-(.5-open/cell))*cell+.5,0,1)*.7,f=fibre(flat?y:x,flat?x:y);
        for(let q=0;q<3;q++){let c=flat?tint[0][q]+(tint[1][q]-tint[0][q])*pick(l,W,H,X,Y)/255:pick(from[q],W,H,X,Y)*1.04+6;c=(c+f)*dive*sheen*(1-hole*thick);out[q][i]=clamp(26+(c-26)*body+.5,0,255);}
      }}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    // Strips: two prints of the picture, one in colour and one in a single
    // ink, cut into upright bands and set side by side, slid along each other.
    const cols=max(3,round(W/(size*.95))),wide=W/cols,l=new Float32Array(cols+1),bar=max(0,L(5*gap)),duo=[[172,34,34],[246,230,208]],bare=[246,242,233],fall=L(2+10*thick);
    for(let k=0;k<=cols;k++)l[k]=(k&1?-1:1)*(.55+.45*hash(k,1,seed))*size*.75*move;
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;const wob=(field2(y/L(60),1,seed+3)-.5)*L(1.6);fibreRow(y);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
      const k=clamp(floor((x+wob)/wide),0,cols-1),u=x+wob-k*wide,edge=min(k?u:1e9,k<cols-1?wide-u:1e9),high=k&1,f=fibres[x];
      let Y=y+l[k];const outside=Y<0||Y>H-1;Y=Y<0?-Y:Y>H-1?2*(H-1)-Y:Y;
      const shade=high?0:exp(-edge/fall)*.7*thick*2*(k&&u<wide/2?1:.55),slit=clamp(bar/2-edge+.5,0,1),lit2=high?clamp(1-edge/max(1,L(1.2)),0,1)*.5*thick*2:0;
      const j=min(H-1,round(Y))*W+x,m=high?clamp(((.2126*s.r[j]+.7152*s.g[j]+.0722*s.b[j])/255-.5)*1.35+.55,0,1):0;
      for(let q=0;q<3;q++){let c=(high?duo[0][q]+(duo[1][q]-duo[0][q])*m:from[q][j])+f*.7;c+=(255-c)*lit2;c*=1-min(.75,shade);c+=(bare[q]-c)*slit;out[q][i]=clamp(c+.5,0,255);}
    }}
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Pictures put together from pieces (v0.6.163).
  // One pixel of the picture from between pixels, edges held.
  function pick(P,W,H,x,y){return sampled(P,W,H,x,y);}
  // Pieces that follow the picture (SLIC): seeds on a grid gather the cells
  // nearest to them in place and colour, a few times over.
  function gathered(g,size,firm){
    const {w,h,n}=g,c=calm(g.c,w,h,max(1,round(size/9))),cols=max(2,round(w/size)),rows=max(2,round(h/size)),K=cols*rows,at=new Float32Array(5*K),label=new Int32Array(n),best=new Float32Array(n);
    for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){const x=min(w-1,(i+(j&1?.72:.28))*w/cols),y=min(h-1,(j+.5)*h/rows),q=(y|0)*w+(x|0);at.set([x,y,c[0][q],c[1][q],c[2][q]],5*k);}
    const S=max(w/cols,h/rows),pull=firm*firm/(S*S),[c0,c1,c2]=c;
    for(let turn=0;turn<6;turn++){
      best.fill(Infinity);
      for(let k=0;k<K;k++){
        const X=at[5*k],Y=at[5*k+1],a=at[5*k+2],b=at[5*k+3],d=at[5*k+4],R=S*1.6;
        for(let y=max(0,floor(Y-R)),y1=min(h-1,ceil(Y+R));y<=y1;y++)for(let x=max(0,floor(X-R)),x1=min(w-1,ceil(X+R)),i=y*w+x;x<=x1;x++,i++){
          const u=x-X,v=y-Y,r=c0[i]-a,s1=c1[i]-b,t=c2[i]-d,e=r*r+s1*s1+t*t+(u*u+v*v)*pull;if(e<best[i]){best[i]=e;label[i]=k;}
        }
      }
      const sum=new Float64Array(5*K),count=new Float64Array(K);
      for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const k=label[i],j=5*k;count[k]++;sum[j]+=x;sum[j+1]+=y;sum[j+2]+=c0[i];sum[j+3]+=c1[i];sum[j+4]+=c2[i];}
      for(let k=0;k<K;k++)if(count[k])for(let q=0;q<5;q++)at[5*k+q]=sum[5*k+q]/count[k];
    }
    // Crumbs join the piece most of their surroundings belong to.
    const names=new Int32Array(25),tally=new Int32Array(25);
    for(let turn=0;turn<3;turn++){const was=label.slice();for(let y=2;y<h-2;y++)for(let x=2,i=y*w+2,plain=0;x<w-2;x++,i++){
      const own=was[i];
      // Inside a piece every neighbour is of it: how many such columns run on.
      let same=true;for(let u=plain>4?2:-2;same&&u<=2;u++)for(let o=i+u-2*w,e=i+u+2*w;o<=e;o+=w)if(was[o]!==own){same=false;break;}
      if(same){plain=5;continue;}
      plain=0;let len=0,m=0;
      for(let o=i-2*w-2,v=0;v<5;v++,o+=w)for(let u=0;u<5;u++){const k=was[o+u];let j=0;while(j<len&&names[j]!==k)j++;if(j===len){names[len++]=k;tally[j]=0;}tally[j]++;if(k===own)m=tally[j];}
      let top=own;for(let j=0;j<len;j++)if(tally[j]>m){m=tally[j];top=names[j];}
      label[i]=top;
    }}
    return {label,at,K};
  }
  // Beads, cross stitch and knitting (v0.6.177): one grid of cells in few
  // colours, and one drawing of a cell that every cell repeats.
  // A few colours that stand for all cells: the widest group is cut in two
  // until there are enough, then each settles in the middle of its cells.
  function fewColours(cells,n,count){
    const every=max(1,ceil(n/6000)),list=[];for(let k=0;k<n;k+=every)list.push(k);
    let groups=[list];
    while(groups.length<count){
      let best=-1,wide=9,axis=0;
      groups.forEach((g,i)=>{if(g.length<2)return;for(let q=0;q<3;q++){let lo=255,hi=0;for(const k of g){const v=cells[3*k+q];if(v<lo)lo=v;if(v>hi)hi=v;}const w=(hi-lo)*(q===1?1.2:1);if(w>wide){wide=w;best=i;axis=q;}}});
      if(best<0)break;
      const g=groups[best].sort((a,b)=>cells[3*a+axis]-cells[3*b+axis]||a-b),lo=cells[3*g[0]+axis],hi=cells[3*g[g.length-1]+axis],mid=(lo+hi)/2;
      let at=g.findIndex(k=>cells[3*k+axis]>mid);if(at<1)at=g.length>>1;
      groups.splice(best,1,g.slice(0,at),g.slice(at));
    }
    const K=groups.length,tone=new Float64Array(3*K);
    const settle=()=>groups.forEach((g,i)=>{if(!g.length)return;for(let q=0;q<3;q++){let t=0;for(const k of g)t+=cells[3*k+q];tone[3*i+q]=t/g.length;}});
    const nearest=k=>{let best=0,least=Infinity;for(let i=0;i<K;i++){const a=cells[3*k]-tone[3*i],b=cells[3*k+1]-tone[3*i+1],c=cells[3*k+2]-tone[3*i+2],d=2*a*a+4*b*b+3*c*c;if(d<least){least=d;best=i;}}return best;};
    settle();
    for(let turn=0;turn<4;turn++){groups=groups.map(()=>[]);for(const k of list)groups[nearest(k)].push(k);settle();}
    return {tone,nearest};
  }
  // What a cell of u,v in 0..1 looks like: how much of the cell's own colour
  // (mul), light on it (add), how much bare cloth shows, and whether the
  // stitch belongs to the row above or below. px is the cell's size.
  const crafts={
    bead(u,v,px,gap,thick,o){
      const x=u-.5,y=v-.5,r=hypot(x,y)+1e-6,R=.495-.055*gap,h=.1+.1*gap,mid=(R+h)/2,t=(r-mid)/((R-h)/2),body=clamp((R-r)*px+.5,0,1)*clamp((r-h)*px+.5,0,1);
      const lit=-(x*.62+y*.78)/r*t,rim=clamp(1-abs(t),0,1),shine=lit>0?lit**3:0,hole=r<h?.4+.22*clamp((x*.6+y*.8)/h,0,1):.5-.16*thick;
      o.mul=hole+(1+lit*.34*thick*1.6-(1-rim)**3*.16*thick-hole)*body;o.add=(shine*78*thick+rim*5*thick)*body;o.cloth=0;o.row=0;
    },
    cross(u,v,px,gap,thick,o){
      // Two threads corner to corner, the second one over the first, on
      // evenweave with a hole at every corner.
      const half=.235-.085*gap,x=u-.5,y=v-.5;let mul=0,add=0,left=1;
      for(const way of [1,-1]){
        const across=(x+way*y)*.7071,along=(x-way*y)*.7071,end=.7071-.055,edge=min(half-abs(across),(end-abs(along))*1.1),w=clamp(edge*px+.5,0,1);if(!w)continue;
        const t=across/half,ply=.5+.5*cos((along*3.2+across*2.2)*2*PI),round1=sqrt(max(0,1-t*t)),lean=-t*(way>0?.8:.35);
        // The lower thread darkens beside the one that crosses it.
        const under=way<0?0:clamp(1-(abs(along)-half)/.13,0,1)*.75*thick;
        const m=1-(1-round1)*.7*thick+lean*.24*thick-ply*.2*thick-under-(way>0?.16*thick:0),a=way>0?0:round1**6*24*thick;
        mul=mul*(1-w)+m*w;add=add*(1-w)+a*w;left*=1-w;
      }
      const corner=hypot(.5-abs(x),.5-abs(y)),weave=.94+.06*cos(u*8*PI)*cos(v*8*PI)-.5*thick*clamp((.09-corner)*px/2+.4,0,1);
      o.mul=mul+left*.2*weave;o.add=add;o.cloth=left*.7*weave;o.row=0;
    },
    knit(u,v,px,gap,thick,o){
      // A row of V stitches; each one comes out of the stitch below it.
      const side=u<.5?-1:1,x=(u-.5)*side-.245,tilt=.42,c=cos(tilt),d=sin(tilt),wide=.25-.05*gap;
      o.mul=.3;o.add=0;o.cloth=0;o.row=0;
      for(const row of [1,0,-1]){
        const y=(v-.5-row)*.84,a=x*c+y*d,b=-x*d+y*c,long=.63,q=(a/wide)**2+(b/long)**2;if(q>1.6)continue;
        const w=clamp((1-sqrt(q))*min(wide,long)*px+.5,0,1);if(!w)continue;
        const t=a/wide,round1=sqrt(max(0,1-min(1,q))),ply=.5+.5*cos((b*3+a*1.7)*2*PI),low=clamp((b-.2)/.4,0,1);
        const m=1-(1-round1)*.52*thick-t*side*.12*thick-ply*.15*thick-low*.28*thick,l=round1**5*16*thick;
        if(w>=.5||o.mul===.3)o.row=row;o.mul=o.mul*(1-w)+m*w;o.add=o.add*(1-w)+l*w;
      }
    }
  };
  function* crafted(s,p,L,shrink,kind,seed,gap,thick,out){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area;
    // Whole document pixels to a cell, so its drawing repeats exactly and
    // needs working out once.
    const cw=max(3,round(max(3,L(p.cutSize)*shrink)*(kind==='knit'?.4:.36)))/shrink,ch=kind==='knit'?max(3,round(cw*shrink*.84))/shrink:cw,cols=ceil(W/cw),rows=ceil(H/ch),n=cols*rows,cells=new Float32Array(3*n),count=new Float32Array(n);
    const X=Int32Array.from({length:W},(_,x)=>min(cols-1,floor((x+.5)/cw)));
    for(let y=0,i=0;y<H;y++){if((y&31)===16)yield;const j=min(rows-1,floor((y+.5)/ch))*cols;for(let x=0;x<W;x++,i++){const k=j+X[x];cells[3*k]+=s.r[i];cells[3*k+1]+=s.g[i];cells[3*k+2]+=s.b[i];count[k]++;}}
    for(let k=0;k<n;k++)for(let q=0;q<3;q++)cells[3*k+q]/=count[k]||1;
    // Eyes and outlines are a cell or two wide: set them off a little from
    // what is round them before the colours are counted.
    const crisp=new Float32Array(3*n);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i;for(let q=0;q<3;q++){let t=0,m=0;for(let b=max(0,j-1);b<=min(rows-1,j+1);b++)for(let a=max(0,i-1);a<=min(cols-1,i+1);a++){t+=cells[3*(b*cols+a)+q];m++;}const v=cells[3*k+q];crisp[3*k+q]=clamp(v+(v-t/m)*.7,0,255);}}
    const {tone,nearest}=fewColours(crisp,n,kind==='knit'?18:26),paint=new Float32Array(3*n);
    for(let k=0;k<n;k++){const t=3*nearest(k),lift=1+(hash(k%cols,k/cols|0,seed)-.5)*.09;for(let q=0;q<3;q++)paint[3*k+q]=clamp(tone[t+q]*lift,4,252);}
    const whole=Number.isInteger(cw)&&Number.isInteger(ch),o={mul:0,add:0,cloth:0,row:0},draw=crafts[kind],cloth=[236,229,212];
    let mul,add,bare,turn;
    if(whole){
      const size=cw*ch;mul=new Float32Array(size);add=new Float32Array(size);bare=new Float32Array(size);turn=new Int8Array(size);
      for(let y=0,i=0;y<ch;y++){if((y&31)===16)yield;for(let x=0;x<cw;x++,i++){draw((x+.5)/cw,(y+.5)/ch,cw,gap,thick,o);mul[i]=o.mul;add[i]=o.add;bare[i]=o.cloth;turn[i]=o.row;}}
    }
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const j=min(rows-1,floor((y+.5)/ch)),v=(y+.5)/ch-j,t=whole?(y-j*ch)*cw:0;
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const a=X[x];let m,l,b,k;
        if(whole){const e=t+x-a*cw;m=mul[e];l=add[e];b=bare[e];k=turn[e];}
        else{draw((x+.5)/cw-a,v,cw,gap,thick,o);m=o.mul;l=o.add;b=o.cloth;k=o.row;}
        k=3*(clamp(j+k,0,rows-1)*cols+a);
        for(let q=0;q<3;q++){const c=paint[k+q]*m+l+cloth[q]*b+.5;out[q][i]=c<0?0:c>255?255:c;}
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  function* pieced(s,p,L,shrink=1){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,kind=p.cut,seed=p.seed*37+5003,size=max(3,L(p.cutSize)),gap=p.cutGap/100,move=p.cutMove/100,thick=p.cutThick/100,out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b];
    if(crafts[kind])return (yield* crafted(s,p,L,shrink,kind,seed,gap,thick,out));
    if(kind==='tile'){
      // Square glass tiles set by hand in pale mortar: one colour each,
      // none quite level or quite square.
      const cell=size*.36,cols=ceil(W/cell),rows=ceil(H/cell),sum=new Float32Array(4*cols*rows);
      for(let y=0,i=0;y<H;y++){if((y&31)===16)yield;const j=(y/cell|0)*cols;for(let x=0;x<W;x++,i++){const k=4*(j+(x/cell|0));sum[k]+=s.r[i];sum[k+1]+=s.g[i];sum[k+2]+=s.b[i];sum[k+3]++;}}
      const mortar=[222,214,198],half=cell*(.5-.02-.09*gap),bevel=max(.8,cell*.13),turn=new Float32Array(4*cols*rows),grain=max(1,L(1));
      for(let k=0;k<cols*rows;k++){const i=k%cols,j=k/cols|0,t=(hash(i,j,seed)-.5)*.34*move;turn[4*k]=cos(t);turn[4*k+1]=sin(t);turn[4*k+2]=(hash(i,j,seed+1)-.5)*cell*.12*move;turn[4*k+3]=(hash(i,j,seed+2)-.5)*cell*.12*move;for(let q=0;q<3;q++)sum[4*k+q]/=sum[4*k+3]||1;
        const m=(sum[4*k]+sum[4*k+1]+sum[4*k+2])/3,lift=(hash(i,j,seed+3)-.5)*34*move;for(let q=0;q<3;q++)sum[4*k+q]=clamp(m+(sum[4*k+q]-m)*1.5+(m-128)*.14+lift+(hash(i,j,seed+4+q)-.5)*12*move,6,250);}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const a=x/cell|0,b=y/cell|0,k=4*(b*cols+a),u0=x+.5-(a+.5)*cell-turn[k+2],v0=y+.5-(b+.5)*cell-turn[k+3],u=u0*turn[k]+v0*turn[k+1],v=v0*turn[k]-u0*turn[k+1];
        const r=cell*.1,qx=abs(u)-half+r,qy=abs(v)-half+r,d=(qx>0&&qy>0?hypot(qx,qy):max(qx,qy))-r,body=clamp(.5-d,0,1);
        const sh=clamp(1-(d-bevel*.2+(u+v<0?bevel*.6:0))/(bevel*1.1),0,1)*thick*.5,sand=(hash(floor(x/grain),floor(y/grain),seed+9)-.5)*16;
        let light1=0;if(body){const e=clamp(1+d/bevel,0,1),side=abs(u)>abs(v)?(u<0?1:-1):(v<0?1:-1);light1=e*e*side*thick*78+(clamp(1-hypot(u+half*.3,v+half*.36)/(half*.75),0,1)**2)*thick*46+(field2(x/(cell*.4),y/(cell*.9),seed+8)-.5)*14*thick;}
        for(let q=0;q<3;q++){const m=(mortar[q]+sand)*(1-sh);out[q][i]=clamp(m+(sum[k+q]+light1-m)*body+.5,0,255);}
      }}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='stain'){
      // Stained glass: pure panes cut along the picture's own forms, held
      // in round lead.
      const g=gridOf(s,L.grid(1.6)),{label,at,K}=gathered(g,max(4,size/g.step*1.05),34),{w,h,n}=g,rim=new Float32Array(n);
      for(let y=0,i=0;y<h;y++){if((y&31)===16)yield;for(let x=0;x<w;x++,i++)if((x+1<w&&label[i]!==label[i+1])||(y+1<h&&label[i]!==label[i+w]))rim[i]=1;}
      const wide=max(.8,L(1+5*gap)/g.step),lead=blurred(rim,w,h,max(.6,wide*.5)),tone=new Float32Array(3*K),row=new Float32Array(W),read=rowOf(lead,g,W),peak=min(.8,.42/max(.6,wide*.5));
      for(let k=0;k<K;k++){const c=[at[5*k+2],at[5*k+3],at[5*k+4]],m=(c[0]+c[1]+c[2])/3,top=max(...c,1),lift=min(1.9,pow(255/top,.55));for(let q=0;q<3;q++)tone[3*k+q]=clamp((m+(c[q]-m)*2.1)*lift*(.9+.2*hash(k,1,seed)),4,255);}
      const panes=Array.from({length:K},(_,k)=>{const t=hash(k,3,seed)*PI;return {c:cos(t),d:sin(t),x:hash(k,2,seed)-.5,y:hash(k+9,2,seed)-.5};});
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        read(y,row);const j=min(h-1,y/g.step|0)*w;
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const k=label[j+min(w-1,x/g.step|0)],a=clamp((row[x]/peak-.34)*4.4,0,1),{c:ct,d:st,x:sx,y:sy}=panes[k],u=(x*ct+y*st)/L(7),v=(y*ct-x*st)/L(60);
          const swirl=(field2(u,v,seed+20+(k&7))-.5)*.34*thick*2+(sx*(x/g.step-at[5*k])-sy*(y/g.step-at[5*k+1]))/max(4,size/g.step)*.45*thick;
          const round1=clamp((row[x]/peak-.62)*2.4,0,1),metal=20+62*round1*round1*thick;
          for(let q=0;q<3;q++){const c=tone[3*k+q]*(1+swirl)+18*max(0,swirl);out[q][i]=clamp(c+(metal-c)*a+.5,0,255);}
        }
      }
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='shard'){
      // Glass struck at one point. Long cracks run out from it and branch;
      // shorter ones cross between them, so splinters are narrow near the
      // blow and broad further out. Each lies a little off its place.
      const hx=W*(.3+.4*hash(1,1,seed)),hy=H*(.28+.4*hash(1,2,seed)),far=hypot(W,H),M=13,split1=[size*1.5,size*4.4],bound=[];
      for(let k=0;k<M;k++)bound.push((k+.62*(hash(k,3,seed)-.5))*2*PI/M);
      const line=max(.55,L(.5+2.4*gap)),spread=L(7),memo=new Map();
      const plate=(a,n)=>{const id=a*64+n;let q=memo.get(id);if(!q){const t=hash(id,6,seed)*2*PI,d=size*.42*move*(.35+.65*hash(id,7,seed)),e=(hash(id,8,seed)-.5)*.2*move,g=hash(id,10,seed)*2*PI;q={dx:cos(t)*d,dy:sin(t)*d,c:cos(e),s:sin(e),k:(hash(id,9,seed)-.5)*.8*thick*2,gx:cos(g),gy:sin(g)};memo.set(id,q);}return q;};
      // What belongs to one splinter is worked out once: where it branches,
      // how its cross cracks lean and how far out they lie.
      const splinter=Array.from({length:160},(_,id)=>{const cuts=[size*(.3+.3*hash(id,16,seed))];for(let n=0;n<30;n++)cuts.push(cuts[n]*(1.5+.75*hash(id,17+n,seed)));return {open:[0,1].map(e=>split1[e]*(.75+.6*hash(id,11+e,seed))),part:[0,1].map(e=>.36+.28*hash(id,13+e,seed)),tilt:(hash(id,15,seed)-.5)*1.5,cuts};});
      const reach=ceil(far/L(70))+3,shake=new Float64Array(reach*(M+2));for(let j=0;j<M+2;j++)for(let i=0;i<reach;i++)shake[j*reach+i]=hash(i,j,seed+30);
      const [f0,f1,f2]=from,[o0,o1,o2]=out,apart=L(3.4)*move;
      const mix=(c,shine,glint,crack,lit1)=>{c=shine>0?c+(255-c)*min(.8,shine):c*max(.25,1+shine);c+=(lit1?(255-c):-c*.8)*glint;c+=((lit1?252:16)-c)*crack*.94;return clamp(c+.5,0,255);};
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const u=x-hx,v=y-hy,r=sqrt(u*u+v*v)+.01;let t=atan2(v,u);
        const g=r/L(70),gi=floor(g),gf=g-gi,gu=gf*gf*(3-2*gf),go=floor((t+PI)*M/(2*PI))*reach+gi,wob=(shake[go]*(1-gu)+shake[go+1]*gu-.5)*L(5)/max(r,L(5));t+=wob;if(t<bound[0])t+=2*PI;
        let k=M-1;while(k&&t<bound[k])k--;
        let lo=bound[k],hi=k===M-1?bound[0]+2*PI:bound[k+1],id=k;
        // Branch where the splinter has grown wide enough.
        for(let e=0;e<2;e++){const q=splinter[id];if(r>q.open[e]){const m=lo+(hi-lo)*q.part[e];id=id*2+M*(e+1)*2+(t>m?1:0);if(t>m)lo=m;else hi=m;}}
        const {tilt,cuts}=splinter[id],a=(t-lo)*r,b=(hi-t)*r,rr=r*(1+tilt*(t-(lo+hi)/2));
        let n=0;while(rr>cuts[n]&&n<30)n++;
        const near=cuts[n],was=n?cuts[n-1]:0,d=min(a,b),e=min(rr-was,near-rr),edge=min(d,n?e:near-rr),q=plate(id,n),rim=exp(-edge/spread),X=x+u*(q.c-1)-v*q.s+q.dx*(1+.8*rim),Y=y+u*q.s+v*(q.c-1)+q.dy*(1+.8*rim);
        const shine=q.k+(u*q.gx+v*q.gy)/size*.05*thick,w=line*(d<=e?1:.62)*clamp(1.35-r/far*1.1,.4,1.3),crack=clamp(1.15-edge/w,0,1),glint=clamp(1-abs(edge-w*2)/(w*1.7),0,1)*.75*thick*2*.6;
        const lit1=(crack>0||glint>0)&&(d<=e?(a<b?sin(lo)-cos(lo):cos(hi)-sin(hi)):(rr-was<near-rr?-cos(t)-sin(t):cos(t)+sin(t)))>0,off=rim*apart;
        o0[i]=mix(pick(f0,W,H,X-off,Y),shine,glint,crack,lit1);o1[i]=mix(pick(f1,W,H,X,Y),shine,glint,crack,lit1);o2[i]=mix(pick(f2,W,H,X+off,Y),shine,glint,crack,lit1);
      }}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    return (yield* papered(s,p,L,size,seed,out));
  }
  // Lens and light (v0.6.164): what happens between the subject
  // and the film. All in the picture's own pixels, screen light on top.
  const overlay=(v,l)=>255-(255-v)*(1-l);
  function* lensed(s,p,L){
    const {W,H}=s,parts=['zoom','fade','bokeh','drops'],area=s.area;
    // Leaks, dust and lines lie on their own pixels; the first four read round them.
    const areaOf=k=>parts.slice(parts.indexOf(k)+1).some(q=>p[q])?{Ax:0,Ay:0,Bx:W,By:H}:area,N=W*H,seed=p.seed*41+6007,short=min(W,H),cx=W*p.lensX/100-.5,cy=H*p.lensY/100-.5;
    // Zoom burst: every pixel read along its ray from the centre, which
    // stays sharp.
    if(p.zoom){
      const {Ax,Ay,Bx,By}=areaOf('zoom');
      const far=hypot(max(cx,W-cx),max(cy,H-cy)),amount=p.zoom/100*.42,taps=16,from=[...new Set([s.r,s.g,s.b])],out=from.map(()=>new Uint8Array(N));
      // Three planes in one word, so a tap is one read; squares of 64 pixels
      // one after another, so their taps stay in reach of the cache.
      const part=new Float64Array(taps*(taps+1));for(let n=1;n<=taps;n++)for(let t=0;t<n;t++)part[n*taps+t]=t/n;
      const one=from.length===1,two=from.length>2?2:0,packed=new Uint32Array(one?0:N),[P0,P1,P2]=from,[o0,o1,o2]=out;
      if(!one)for(let i=0;i<N;i++)packed[i]=P0[i]|P1[i]<<8|(two?P2[i]<<16:0);
      for(let y0=Ay;y0<By;y0+=64)for(let x0=Ax;x0<Bx;x0+=64)for(let y=y0,y1=min(By,y0+64),x1=min(Bx,x0+64);y<y1;y++){if((y&31)===16)yield;for(let x=x0,i=y*W+x0;x<x1;x++,i++){
        const u=x-cx,v=y-cy,r=sqrt(u*u+v*v)/far,k=r>.6201?amount:amount*clamp((r-.12)/.5,0,1)**1.3;
        if(k*r*far<1){o0[i]=P0[i];if(!one){o1[i]=P1[i];if(two)o2[i]=P2[i];}continue;}
        const n=min(taps,max(3,ceil(k*r*far/1.6))),jump=hash(x,y,seed)/n;let a=0,b=0,c=0,w=0;
        // Every tap lies between the pixel and the centre, so inside the picture.
        if(one)for(let t=n*taps,to=t+n;t<to;t++){const q=part[t]+jump,e=1-k*q,g=1-.65*q;w+=g;a+=g*P0[((cy+v*e+.5)|0)*W+((cx+u*e+.5)|0)];}
        else for(let t=n*taps,to=t+n;t<to;t++){const q=part[t]+jump,e=1-k*q,g=1-.65*q,z=packed[((cy+v*e+.5)|0)*W+((cx+u*e+.5)|0)];w+=g;a+=g*(z&255);b+=g*(z>>8&255);c+=g*(z>>16);}
        o0[i]=a/w+.5;if(!one){o1[i]=b/w+.5;if(two)o2[i]=c/w+.5;}
      }}
      const at=P=>out[from.indexOf(P)];s={...s,r:at(s.r),g:at(s.g),b:at(s.b)};
    }
    // Progressive blur: clear on one side, softer and softer to the other.
    if(p.fade){
      const {Ax,Ay,Bx,By}=areaOf('fade');
      const g=gridOf(s,L.grid(1.5)),t=p.fadeAngle*PI/180,c=cos(t),d=sin(t),span=(abs(c)*W+abs(d)*H)/2,most=p.fade/100*L(46),levels=[.12,.35,1].map(k=>g.c.map(P=>rowOf(blurred(P,g.w,g.h,max(.4,most*k/g.step)),g,W))),rows=levels.map(l=>l.map(()=>new Float32Array(W))),from=[s.r,s.g,s.b],out=from.map(()=>new Uint8Array(N));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        levels.forEach((l,k)=>l.forEach((f,q)=>f(y,rows[k][q])));
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const v=clamp((((x-W/2)*c+(y-H/2)*d)/span+.45)/1.15,0,1),z=v*v*(3-2*v)*3,k=min(2,z|0),f=z-k,n=(hash(x,y,seed+5)-.5)*9*v;
          for(let q=0;q<3;q++){const a=k?rows[k-1][q][x]:from[q][i],b=rows[k][q][x];out[q][i]=clamp(a+(b-a)*f+n+.5,0,255);}
        }
      }
      s={...s,r:out[0],g:out[1],b:out[2]};
    }
    // Out-of-focus lights: the brightest places of the picture and a few
    // strays open into discs with a brighter rim; the scene dims behind.
    if(p.bokeh){
      const {Ax,Ay,Bx,By}=areaOf('bokeh');
      const k=p.bokeh/100,g=gridOf(s,L.grid(3)),{w,h,n}=g,soft1=g.c.map(P=>blurred(P,w,h,L(26)*k/g.step)),read=soft1.map(P=>rowOf(P,g,W)),row=read.map(()=>new Float32Array(W)),lamp=[0,1,2].map(()=>new Float32Array(N)),spots=[],l=new Float32Array(n);
      for(let i=0;i<n;i++)l[i]=.3*g.c[0][i]+.5*g.c[1][i]+.2*g.c[2][i];
      const near=blurred(l,w,h,L(5)/g.step),cell=max(2,round(L(38)/g.step));
      for(let by=0;by<h;by+=cell)for(let bx=0;bx<w;bx+=cell){let best=-1,v=-1;for(let y=by;y<min(h,by+cell);y++){if((y&31)===16)yield;for(let x=bx;x<min(w,bx+cell);x++)if(near[y*w+x]>v){v=near[y*w+x];best=y*w+x;}}
        const X=(best%w+.5)*g.step,Y=((best/w|0)+.5)*g.step,r=hypot((X-cx)/W,(Y-cy)/H),chance=clamp((v-90)/140,0,1)*.5*clamp(r*3-.2,.12,1)+.26*clamp(r*2.6-.35,0,1);if(hash(bx,by,seed)>chance)continue;
        const c=[0,1,2].map(q=>g.c[q][best]),top=max(...c,1),warm=hash(bx,by,seed+1),gold=[[255,196,110],[255,150,90],[255,226,170],[170,210,255]][floor(warm*3.6)];
        spots.push({x:X+(hash(bx,by,seed+2)-.5)*L(20),y:Y+(hash(bx,by,seed+3)-.5)*L(20),r:L(9+30*hash(bx,by,seed+4)**1.6)*(.55+.9*k)*(.55+min(.9,r*1.5)),c:c.map((z,q)=>linear[round(clamp(z/top*130+gold[q]*.5,0,255))]),k:(.16+.42*hash(bx,by,seed+5))*k*(.35+min(.75,r*1.8))});}
      for(const q of spots)for(let y=max(Ay,ceil(q.y-q.r-1)),y1=min(By-1,floor(q.y+q.r+1));y<=y1;y++){if((y&31)===16)yield;for(let x=max(Ax,ceil(q.x-q.r-1)),x1=min(Bx-1,floor(q.x+q.r+1));x<=x1;x++){const dx=x-q.x,dy=y-q.y,d=sqrt(dx*dx+dy*dy),a=clamp(q.r+.5-d,0,1);if(!a)continue;const e=a*q.k*(.72+.75*clamp((d/q.r-.8)*5,0,1));const i=y*W+x;for(let c=0;c<3;c++)lamp[c][i]+=q.c[c]*e;}}
      const from=[s.r,s.g,s.b],out=from.map(()=>new Uint8Array(N));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;read.forEach((f,q)=>f(y,row[q]));const Y=(y-cy)/H,YY=Y*Y;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const X=(x-cx)/W,r=sqrt(X*X+YY),b=clamp((r-.16)*3.2,0,1)*min(1,k*1.4),dim=1-.42*k*clamp(r*1.7,0,1);for(let q=0;q<3;q++){const v=from[q][i]*(1-b)+row[q][x]*b;out[q][i]=lifted(linear[v|0]*dim,lamp[q][i]*1.7);}}}
      s={...s,r:out[0],g:out[1],b:out[2]};
    }
    if(p.drops)s=(yield* rained(s,p,L,seed+100,areaOf('drops')));
    // Light that got into the camera: long soft flares from the edges, white
    // hot, then yellow, orange, red.
    if(p.leak){
      const {Ax,Ay,Bx,By}=area;
      const k=p.leak/100,out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],flare=[];
      for(let q=0;q<4;q++){const side=q<2?(hash(1,1,seed+20)<.5?q:1-q):2+(q&1),t=hash(q,2,seed+20),x=side===0?-.04:side===1?1.04:t,y=side===2?-.06:side===3?1.06:t,turn=(side<2?PI/2:0)+(hash(q,3,seed+20)-.5)*.9;flare.push({x:x*W,y:y*H,c:cos(turn),s:sin(turn),a:short*(.42+.42*hash(q,4,seed+20)),b:short*(.09+.13*hash(q,5,seed+20)),k:[1.7,1.05,.8,.5][q]*(.75+.5*hash(q,6,seed+20))});}
      const cold=p.leakTone==='rose'?[[1,.75],[.16,1.5],[.62,1.1]]:p.leakTone==='blue'?[[.2,1.7],[.55,1.15],[1,.75]]:[[1,.72],[.52,1.25],[.14,2.1]];
      // Flares are soft: a coarse grid holds them, a table their colours.
      const step=max(1,round(L(3))),g={w:max(3,ceil(W/step)),h:max(3,ceil(H/step)),step},glowing=new Float32Array(g.w*g.h),read=rowOf(glowing,g,W),row=new Float32Array(W);
      for(let j=0,i=0;j<g.h;j++)for(let q=0;q<g.w;q++,i++){const x=(q+.5)*step-.5,y=(j+.5)*step-.5;let v=0;for(const f of flare){const u=(x-f.x)*f.c+(y-f.y)*f.s,z=(y-f.y)*f.c-(x-f.x)*f.s;v+=f.k*exp(-.9*((u/f.a)**2+(z/f.b)**2));}glowing[i]=v*k*1.6+k*.012;}
      const table=cold.map(([w,e])=>Float32Array.from({length:2049},(_,i)=>{const v=(i/512)**2/4;return min(.985,(1-exp(-pow(v,e)*(1+w*1.2)))*(.35+.65*w+.5*max(0,v-1)));}));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;read(y,row);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const v=min(2048,sqrt(row[x]*4)*512+.5|0);for(let q=0;q<3;q++)out[q][i]=overlay(from[q][i]*(1-.12*k)+16*k,table[q][v])+.5;}}
      s={...s,r:out[0],g:out[1],b:out[2]};
    }
    // Hairs, dust and long scratches on the film.
    if(p.dust){
      const k=p.dust/100,add=new Float32Array(N),mark=(x,y,v)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<W&&y<H){const i=y*W+x;if(abs(v)>abs(add[i]))add[i]=v;}};
      const dab=(x,y,r,v)=>{for(let b=floor(y-r-1);b<=y+r+1;b++)for(let a=floor(x-r-1);a<=x+r+1;a++){const e=clamp(r+.5-hypot(a-x,b-y),0,1);if(e)mark(a,b,v*e);}};
      for(let n=0,m=round(W*H/(L(1)**2)/640/3.2*k);n<m;n++)dab(hash(n,1,seed+30)*W,hash(n,2,seed+30)*H,max(.45,L(.4+2.1*hash(n,3,seed+30)**5)),(hash(n,4,seed+30)<.16?-1:1)*(.35+.6*hash(n,5,seed+30)));
      for(let n=0,m=round(4+30*k);n<m;n++){let x=hash(n,6,seed+30)*W,y=hash(n,7,seed+30)*H,t=hash(n,8,seed+30)*2*PI;const len=L(12+60*hash(n,9,seed+30)),turn=(hash(n,10,seed+30)-.5)*.16,r=max(.45,L(.5)),v=.55+.45*hash(n,11,seed+30),step=max(.6,r);for(let q=0;q<len;q+=step){dab(x,y,r,v);x+=cos(t)*step;y+=sin(t)*step;t+=turn*step/L(1)+(hash(n,q|0,seed+31)-.5)*.12;}}
      for(let n=0,m=round(3+16*k);n<m;n++){const x0=hash(n,12,seed+30)*W,r=max(.4,L(.45+1*hash(n,13,seed+30)**2)),v=(hash(n,14,seed+30)<.25?-.8:.75)*(.6+.4*hash(n,15,seed+30)),a=hash(n,16,seed+30)*H-H*.3,b=a+H*(.25+.9*hash(n,17,seed+30));
        for(let y=max(0,a|0);y<min(H,b);y++){if((y&31)===16)yield;if(field2(y/L(23),n,seed+32)<.33)continue;const x=x0+(field2(y/L(90),n,seed+33)-.5)*L(9);for(let q=floor(x-r-1);q<=x+r+1;q++)mark(q,y,v*clamp(r+.5-abs(q-x),0,1));}}
      s=planes(s,P=>{const o=new Uint8Array(N);for(let i=0;i<N;i++){const e=add[i],v=P[i];o[i]=e>0?v+(246-v)*e+.5:e<0?v+(14-v)*-e+.5:v;}return o;});
    }
    // Focus lines: ink wedges running in from the edges of a comic panel.
    if(p.focus){
      const {Ax,Ay,Bx,By}=area;
      const k=p.focus/100,M=round(150+110*k),out=[s.r,s.g,s.b].map(P=>new Uint8Array(P)),far=hypot(W,H)/2,rx=W*.5,ry=H*.5,calmZone=.98-.62*k,wedge=new Float32Array(3*M);
      for(let m=0;m<M;m++){wedge[3*m]=.5+(hash(m,1,seed+40)-.5)*.8;wedge[3*m+1]=hash(m,3,seed+40)<.12?1e9:calmZone*(.62+.75*hash(m,2,seed+40)**1.4);wedge[3*m+2]=(.1+.62*hash(m,4,seed+40)**1.5)/M*PI;}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const u=x-cx,v=y-cy,r=sqrt(u/rx*(u/rx)+v/ry*(v/ry));if(r<calmZone*.55)continue;const px=sqrt(u*u+v*v);
        const t=(atan2(v,u)/(2*PI)+.5)*M,n=floor(t);let a=0;
        for(let q=n-1;q<=n+1;q++){const m=q<0?q+M:q>=M?q-M:q,at=q+wedge[3*m],grow=r-wedge[3*m+1];if(grow<=0)continue;const wide=wedge[3*m+2]*min(1,grow*1.35)*px;a=max(a,clamp(wide-abs(t-at)/M*2*PI*px+.5,0,1));}
        if(a){const e=1-a,d=16*a;out[0][i]=out[0][i]*e+d+.5;out[1][i]=out[1][i]*e+d+.5;out[2][i]=out[2][i]*e+d+.5;}
      }}
      s={...s,r:out[0],g:out[1],b:out[2]};
    }
    return s;
  }
  // Rain on a window: the street soft behind misted glass, each drop a small
  // lens that shows it sharp and upside down, runs wiping the mist away.
  function* rained(s,p,L,seed,{Ax,Ay,Bx,By}){
    const {W,H}=s,N=W*H,k=p.drops/100,g=gridOf(s,L.grid(1.6)),fog=g.c.map(P=>rowOf(blurred(P,g.w,g.h,L(4+9*k)/g.step),g,W)),out=[0,1,2].map(()=>new Uint8Array(N)),row=new Float32Array(W),from=[s.r,s.g,s.b],near=g.c.map(P=>blurred(P,g.w,g.h,L(1)/g.step));
    fog.forEach((f,q)=>{for(let y=Ay;y<By;y++){f(y,row);const o=y*W;for(let x=Ax;x<Bx;x++)out[q][o+x]=min(255,row[x]*(1-.16*k)+[40,43,47][q]*k*.62)+.5;}});
    const list=[];
    // Runs: a heavy drop at the foot of a cleared, beaded track.
    for(let n=0,m=round(W/L(74)*(.35+.8*k));n<m;n++){const x=(n+hash(n,1,seed))*W/m,foot=H*(.15+.95*hash(n,2,seed)),top=foot-H*(.2+.7*hash(n,3,seed)),r=L(6+6*hash(n,4,seed));
      for(let y=max(0,top|0);y<min(H,foot);y++){if((y&31)===16)yield;const mid=x+(field2(y/L(38),n,seed+5)-.5)*L(16),wide=r*(.42+.3*field2(y/L(17),n,seed+6)),e0=clamp((y-top)/L(40),0,1);for(let q=max(0,ceil(mid-wide-1));q<=min(W-1,mid+wide+1);q++){const e=clamp(wide-abs(q-mid)+.5,0,1)*e0,i=y*W+q;for(let c=0;c<3;c++)out[c][i]+=(from[c][i]-out[c][i])*e*.9;}}
      for(let y=max(0,top);y<foot;y+=L(9+22*hash(n,y|0,seed+7))){if((y&31)===16)yield;list.push({x:x+(field2(y/L(38),n,seed+5)-.5)*L(16),y,r:L(1+2.4*hash(n,y|0,seed+8)),t:1.15});}
      list.push({x:x+(field2(foot/L(38),n,seed+5)-.5)*L(16),y:foot,r,t:1.45});}
    for(const [cell,lo,hi,share] of [[11,.8,2.4,.7],[30,2.6,7,.62],[76,8,17,.5]]){const c=L(cell);for(let j=-1;j<=H/c;j++)for(let i=-1;i<=W/c;i++)if(hash(i,j,seed+cell)<share*(.35+.75*k))list.push({x:(i+hash(i,j,seed+cell+1))*c,y:(j+hash(i,j,seed+cell+2))*c,r:L(lo+(hi-lo)*hash(i,j,seed+cell+3)**1.7),t:.95+.35*hash(i,j,seed+cell+4)});}
    list.sort((a,b)=>a.r-b.r);
    for(const q of list){
      const r=q.r,ry=r*q.t,wob=hash(q.x|0,q.y|0,seed+9)*6;
      for(let y=max(Ay,ceil(q.y-ry-1)),y1=min(By-1,floor(q.y+ry+L(1.5)));y<=y1;y++){if((y&31)===16)yield;for(let x=max(Ax,ceil(q.x-r-1)),x1=min(Bx-1,floor(q.x+r+1));x<=x1;x++){
        const u=(x-q.x)/r,v=(y-q.y)/ry,a0=atan2(v,u),d=hypot(u,v)*(1+.07*sin(2*a0+wob)+.05*sin(3*a0+wob*2)),a=clamp((1-d)*r+.5,0,1),i=y*W+x;
        if(!a){const sh=clamp(1-abs(d-1.05)*4,0,1)*.2*(v>0?1:.3);if(sh)for(let c=0;c<3;c++)out[c][i]*=1-sh;continue;}
        const bend=1+2.2*d*d,X=clamp(q.x-u*r*bend*2.4,0,W-1),Y=clamp(q.y-v*ry*bend*2.4,0,H-1),gx=X/g.step-.5,gy=Y/g.step-.5,dark=1-.62*clamp((d-.62)*2.6,0,1)*(v<.15?1:.35)+.22*clamp(v,0,1)*(1-d),glint=clamp(1-hypot(u+.34,v+.42)*3.4,0,1)*.9+clamp(1-hypot(u-.3,v-.52)*3,0,1)*.28;
        for(let c=0;c<3;c++){let z=sampled(near[c],g.w,g.h,gx,gy)*dark*1.06+4;z+=(255-z)*min(1,glint);out[c][i]=clamp(out[c][i]*(1-a)+z*a+.5,0,255);}
      }}
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Tone maps (v0.6.165): the picture's light and dark read as heat, foil,
  // a pocket console, poster colours or dyed cloth.
  const ramp=(stops,n=256)=>{const o=new Uint8Array(3*n);for(let i=0;i<n;i++){const t=i/(n-1);let k=0;while(k<stops.length-2&&t>stops[k+1][0])k++;const [a,A]=stops[k],[b,B]=stops[k+1],f=clamp((t-a)/(b-a),0,1),e=f*f*(3-2*f)*.35+f*.65;for(let q=0;q<3;q++)o[3*i+q]=A[q]+(B[q]-A[q])*e+.5;}return o;};
  function* mapped(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,kind=p.map,seed=p.seed*43+7001,k=p.mapMix/100,out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],[r0,g0,b0]=from,[R0,G0,B0]=out,put=(i,r,g,b)=>{R0[i]=clamp(r0[i]+(r-r0[i])*k+.5,0,255);G0[i]=clamp(g0[i]+(g-g0[i])*k+.5,0,255);B0[i]=clamp(b0[i]+(b-b0[i])*k+.5,0,255);};
    const light=i=>.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i];
    if(kind==='heat'){
      const g=gridOf(s,L.grid(2)),{w,h,n}=g,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=.2126*g.c[0][i]+.7152*g.c[1][i]+.0722*g.c[2][i];
      const near=blurred(l,w,h,L(2.6)/g.step),wide=blurred(l,w,h,L(20)/g.step);for(let i=0;i<n;i++)near[i]=clamp(near[i]+.35*(near[i]-wide[i]),0,255);
      const hot=ramp([[0,[8,6,40]],[.16,[36,14,122]],[.34,[132,20,150]],[.5,[214,38,92]],[.66,[246,112,28]],[.82,[254,204,48]],[1,[255,252,226]]]),read=rowOf(near,g,W),row=new Float32Array(W),cell=max(1,round(L(1.4)));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;read(y,row);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const j=3*round(clamp(row[x]+(hash(x/cell|0,y/cell|0,seed)-.5)*9,0,255));put(i,hot[j],hot[j+1],hot[j+2]);}}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='foil'){
      // Holographic foil: soft forms decide the slope, the slope and the
      // place decide the colour that comes back.
      const g=gridOf(s,L.grid(1.6)),{w,h,n}=g,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=.2126*g.c[0][i]+.7152*g.c[1][i]+.0722*g.c[2][i];
      const read=rowOf(blurred(l,w,h,L(3)/g.step),g,W),a=new Float32Array(W),up=new Float32Array(W),d=max(1,round(L(1.5))),drift=lane(along(W,x=>x/L(90)),seed),c33=cos(2*PI*.33),s33=sin(2*PI*.33),c62=cos(2*PI*.62),s62=sin(2*PI*.62);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        read(max(0,y-d),up);read(y,a);const mist=drift(y/L(90));
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const l0=a[x]/255,slope=(a[x]-up[x])/255*3.2,side=(a[x]-a[max(0,x-d)])/255*3.2;
          const t=l0*1.5+slope*1.3+side*1.1+(x*.8+y*.55)/L(330)+.25*mist[x],v=light(i)/255,bright=.5+.5*cos(2*PI*(l0*2.6+side*2+slope*2)),gloss=bright*bright*bright,ct=.32*cos(2*PI*t),st=.32*sin(2*PI*t);
          const base=clamp(.3+.95*v,0,1),r0=(.68+ct)*base,g0=(.68+ct*c33-st*s33)*base,b0=(.68+ct*c62-st*s62)*base,z=gloss*.5*(.35+.65*v);put(i,255*(r0+(1-r0)*z),255*(g0+(1-g0)*z),255*(b0+(1-b0)*z));
        }
      }
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='pocket'){
      // Four greens on a small dot-matrix screen, dithered in threes, the
      // gaps between its dots just showing.
      const cell=max(2,L(4)),cols=ceil(W/cell),rows=ceil(H/cell),sum=new Float32Array(cols*rows),count=new Float32Array(cols*rows),tone=[[32,56,40],[72,104,56],[132,152,58],[186,196,92]],bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
      for(let y=0,i=0;y<H;y++){if((y&31)===16)yield;const j=(y/cell|0)*cols;for(let x=0;x<W;x++,i++){const c=j+(x/cell|0);sum[c]+=light(i);count[c]++;}}
      for(let c=0;c<sum.length;c++)sum[c]/=count[c]||1;
      const wide=blurred(sum,cols,rows,5),pickOf=new Uint8Array(cols*rows);for(let c=0;c<sum.length;c++){const v=clamp((sum[c]+.7*(sum[c]-wide[c]))/255,0,1)*3,t=(bayer[((c/cols|0)&3)*4+(c%cols&3)]+.5)/16;pickOf[c]=min(3,floor(v+t));}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const v=y/cell,b=v|0;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const u=x/cell,a=u|0,c=tone[pickOf[b*cols+a]],e=min(u-a,1-u+a,v-b,1-v+b)*cell,q=clamp(e/max(.6,cell*.14),0,1),z=.84+.16*q;put(i,c[0]*z+tone[3][0]*(1-z),c[1]*z+tone[3][1]*(1-z),c[2]*z+tone[3][2]*(1-z));}}
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    if(kind==='batik'){
      // Wax resist: flat dyes from cream to deep indigo, a white wax line
      // left between them, and fine veins where the wax cracked in the bath.
      const g=gridOf(s,L.grid(1.6)),{w,h,n}=g,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=.2126*g.c[0][i]+.7152*g.c[1][i]+.0722*g.c[2][i];
      const flat=blurred(calm([l],w,h,max(1,round(L(4.4)/g.step)))[0],w,h,L(2.6)/g.step),order=flat.slice().sort(),read=rowOf(flat,g,W),row=new Float32Array(W),down=new Float32Array(W),dye=[[18,30,74],[34,72,136],[86,140,190],[238,230,208]],cut=[[.22,.3],[.52,.52],[.8,.74]].map(([share,own])=>.65*order[n*share|0]/255+.35*own),cell=L(44),grain=max(1,L(1.5));
      // Cracks: the borders of two sets of warped cells, one coarse, one
      // fine, worked out one step of the drawing at a time.
      const fine=max(1,floor(L(1))),vw=ceil(W/fine)+1,vh=ceil(H/fine)+1,veins=new Float32Array(vw*vh),crackRow=new Float32Array(W);
      const spot=q=>(q+.5)*fine-.5,bentX=lane(along(vw,q=>spot(q)/L(24)),seed+4),bentY=lane(along(vw,q=>spot(q)/L(24)),seed+5),nets=[[1,.034],[2.3,.038]].map(([z,wide])=>({z,wide,shown:lane(along(vw,q=>spot(q)/L(52)),seed+z*10+6),px:new Float64Array(9),py:new Float64Array(9),p:NaN,q:NaN}));
      for(let j=0;j<vh;j++){
        const y=spot(j),ex=bentX(y/L(24)),ey=bentY(y/L(24));
        for(const net of nets){
          const {z,wide,px,py}=net,shown=net.shown(y/L(52));
          for(let i1=0,o=j*vw;i1<vw;i1++,o++){
            const show=clamp(shown[i1]*2.6-(z>2?1.15:.75),0,1);if(!show)continue;
            const X=spot(i1)/cell+.55*ex[i1],Y=y/cell+.55*ey[i1],a=X*z,b=Y*z,p0=floor(a),q0=floor(b);
            // The nine points around stay the same for a whole cell.
            if(p0!==net.p||q0!==net.q){net.p=p0;net.q=q0;for(let e=-1,n=0;e<=1;e++)for(let f=-1;f<=1;f++,n++){px[n]=p0+f+hash(p0+f,q0+e,seed+z*10);py[n]=q0+e+hash(p0+f,q0+e,seed+1+z*10);}}
            let one=9,two=9;for(let n=0;n<9;n++){const u=px[n]-a,v=py[n]-b,d=sqrt(u*u+v*v);if(d<one){two=one;one=d;}else if(d<two)two=d;}
            veins[o]=max(veins[o],clamp((wide-(two-one))/wide*1.5,0,1)*show);
          }
        }
      }
      const veinAt=rowOf(veins,{w:vw,h:vh,step:fine},W),sway=lane(along(W,x=>x/L(30)),seed+3),cloud=lane(along(W,x=>x/L(38)),seed+7),flecks=speckle(Int32Array.from({length:W},(_,x)=>floor(x/grain)),seed),[c0,c1,c2]=cut,edge1=L(1.5)+.5;
      const dyed=(k,q,m,wax,crack)=>{const base=dye[k][q]+m*(k===3?.35:1),e=base+(dye[3][q]-base)*wax*.94;return e+(dye[0][q]+16-e)*crack;};
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        read(y,row);read(min(H-1,y+1),down);veinAt(y,crackRow);const bent=sway(y/L(30)),mist=cloud(y/L(38)),fleck=flecks(floor(y/grain));
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const at=row[x],v=at/255+(bent[x]-.5)*.05,u1=row[min(W-1,x+1)]-at,v1=down[x]-at,slope=max(.0012,sqrt(u1*u1+v1*v1)/255),k=(v>c0?1:0)+(v>c1?1:0)+(v>c2?1:0);
          const wax=max(0,clamp(edge1-abs(v-c0)/slope,0,1),clamp(edge1-abs(v-c1)/slope,0,1),clamp(edge1-abs(v-c2)/slope,0,1));
          const m=(fleck[x]-.5)*8+(mist[x]-.5)*14,light1=max(k===3?1:0,wax),crack=crackRow[x]*(k===0?0:.35+.6*light1);
          put(i,dyed(k,0,m,wax,crack),dyed(k,1,m,wax,crack),dyed(k,2,m,wax,crack));
        }
      }
      return {...s,r:out[0],g:out[1],b:out[2]};
    }
    // Poster bands: soft light and dark cut into flowing stripes of loud
    // colour, as the dance posters of the sixties were drawn.
    const g=gridOf(s,L.grid(1.6)),{w,h,n}=g,l=new Float32Array(n);for(let i=0;i<n;i++)l[i]=.2126*g.c[0][i]+.7152*g.c[1][i]+.0722*g.c[2][i];
    const calmed=blurred(calm([l],w,h,max(1,round(L(5.6)/g.step)))[0],w,h,L(4.4)/g.step),read=rowOf(calmed,g,W),row=new Float32Array(W),down=new Float32Array(W),ink=[[34,18,72],[196,24,92],[244,92,36],[255,196,46],[28,150,140],[250,238,206],[232,60,120],[255,150,40],[252,240,214]],M=ink.length;
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;read(y,row);read(min(H-1,y+1),down);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const v=row[x]/255*(M-.01),slope=max(.004,hypot(row[min(W-1,x+1)]-row[x],down[x]-row[x])/255*M),j=v|0,f=v-j,e=clamp((f-1)/slope+1,0,1),line=clamp(1.1-min(f,1-f)/slope/max(1,L(.9)),0,1)*.9*(j?1:0),a=ink[min(M-1,j)],b=ink[min(M-1,j+1)];put(i,(a[0]+(b[0]-a[0])*e)*(1-line)+30*line,(a[1]+(b[1]-a[1])*e)*(1-line)+18*line,(a[2]+(b[2]-a[2])*e)*(1-line)+50*line);}}
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Echo (v0.6.166): the picture printed three times over in three clear
  // inks, each larger and further off than the last.
  function* echoed(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,k=p.echo/100,t=p.echoAngle*PI/180,l=new Uint8Array(N),out=[0,1,2].map(()=>new Uint8Array(N));for(let i=0;i<N;i++)l[i]=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i]+.5;
    const cx=W/2,cy=H/2,reach=L(78)*k,ink=[[0,.62,.82],[.96,.16,.42],[1,.82,.08]],area=gridOf({W,H,r:l,g:l,b:l},L.grid(3)),wide=blurred(area.c[0],area.w,area.h,L(46)/area.step);
    const copy=[[-1,1],[0,1.05],[1,1.1]].map(([m,z])=>({x:cos(t)*reach*m,y:sin(t)*reach*m,z}));
    // A copy's columns and rows are the same all over: their places and
    // weights are worked out once.
    const spots=(size,places,w,limit)=>{const I=new Int32Array(size),F=new Float64Array(size);for(let x=0;x<size;x++){const u=clamp(places[x],0,limit);I[x]=u|0;F[x]=u-I[x];}return [I,F];};
    const lines=copy.map(c=>{
      const X=along(W,x=>{const X=cx+(x-cx-c.x)/c.z;return X<0?-X:X>W-1?2*(W-1)-X:X;}),Y=along(H,y=>{const Y=cy+(y-cy-c.y)/c.z;return Y<0?-Y:Y>H-1?2*(H-1)-Y:Y;});
      return {x:spots(W,X,W,W-1.001),y:spots(H,Y,H,H-1.001),u:spots(W,X.map(v=>v/area.step-.5),0,area.w-1.001),v:spots(H,Y.map(v=>v/area.step-.5),0,area.h-1.001)};
    });
    const R=new Float64Array(W),G=new Float64Array(W),B=new Float64Array(W),blot=wide,aw=area.w;
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      R.fill(1);G.fill(1);B.fill(1);
      for(let q=0;q<3;q++){
        const {x:[I,F],y:[J,K],u:[M,N1],v:[Q,T]}=lines[q],j=J[y],v=K[y],o=j*W,d=j+1<H?W:0,qj=Q[y],qv=T[y],qo=qj*aw,qd=qj+1<area.h?aw:0,i0=1-ink[q][0],i1=1-ink[q][1],i2=1-ink[q][2];
        for(let x=Ax;x<Bx;x++){
          const a=o+I[x],u=F[x],e=I[x]+1<W?1:0,c=(l[a]*(1-u)+l[a+e]*u)*(1-v)+(l[a+d]*(1-u)+l[a+d+e]*u)*v;
          const b=qo+M[x],w=N1[x],f=M[x]+1<aw?1:0,z=((blot[b]*(1-w)+blot[b+f]*w)*(1-qv)+(blot[b+qd]*(1-w)+blot[b+qd+f]*w)*qv)/255;
          const m=clamp((.56+.42*(z-.5)-c/255)*3.1+.16,0,1)*.94;if(!m)continue;
          R[x]*=1-m*i0;G[x]*=1-m*i1;B[x]*=1-m*i2;
        }
      }
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){out[0][i]=R[x]*252+.5;out[1][i]=G[x]*249+.5;out[2][i]=B[x]*240+.5;}
    }
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  // Frames (v0.6.166): the finished picture inside a white instant print, a
  // perforated stamp or a strip of film. The picture shrinks to fill
  // the window from its middle; a cutout gets an opaque sheet.
  function* framed(s,p,L){
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,N=W*H,kind=p.frame,seed=p.seed*47+8009,m=min(W,H),z=p.frameSize/100,A=s.a?new Uint8Array(N).fill(255):null,out=[0,1,2].map(()=>new Uint8Array(N)),from=[s.r,s.g,s.b],grain=max(1,L(1));
    const pad=kind==='instant'?[.075,.075,.075,.21]:kind==='stamp'?[.125,.125,.125,.125]:[.035,W>=H?.135:.035,.035,W>=H?.135:.035],across=W>=H,side=kind==='film'&&!across?[.135,.035,.135,.035]:pad,[l,t,r,b]=side.map(v=>v*m*(.6+.8*z)),w=W-l-r,h=H-t-b,scale=max(w/W,h/H),ox=l+w/2,oy=t+h/2;
    // Where each column and row of the sheet reads the picture.
    const taps=(size,off)=>{const I=new Int32Array(size),F=new Float64Array(size);for(let v=0;v<size;v++){const u=clamp(clamp(size/2+(v-off)/scale,0,size-1),0,size-1.001);I[v]=u|0;F[v]=u-I[v];}return [I,F];};
    const [XI,XF]=taps(W,ox),[YI,YF]=taps(H,oy),[F0,F1,F2]=from,[o0,o1,o2]=out;
    const hole=kind==='stamp'?max(4,.036*m*(.7+.6*z)):0,rim1=hole*.62,w1=W-2*rim1,h1=H-2*rim1,safe=hole*.3+1,c0=[0,0,0];
    for(let y=Ay;y<By;y++){if((y&31)===16)yield;
      const j0=YI[y]*W,gy1=YF[y],down=YI[y]+1<H?W:0;
      for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
        const dx=min(x-l,l+w-1-x),dy=min(y-t,t+h-1-y),near=min(dx,dy),inside=clamp(near+1,0,1);let cover=1;
        if(kind==='stamp'){
          // Half holes along the four sides of the sheet, inside a dark album page.
          const X=x-rim1,Y=y-rim1,edge=min(X,Y,w1-X,h1-Y);
          if(edge<=safe){const ax=w1/round(w1/hole),ay=h1/round(h1/hole),gx=(X/ax-round(X/ax))*ax,gy=(Y/ay-round(Y/ay))*ay,d=min(hypot(gx,min(abs(Y),abs(h1-Y))),hypot(gy,min(abs(X),abs(w1-X))))-hole*.3;cover=clamp(min(d,edge)+.5,0,1);}
        }
        // The sheet itself, only where it shows.
        if(inside<1){
          const n=hash(floor(x/grain),floor(y/grain),seed)-.5;
          if(kind==='instant'){
            const age=field2(x/L(170),y/L(170),seed+1)*5,edge=min(x,y,W-1-x,H-1-y),rim=clamp(1-edge/L(2.4),0,1)*16,lip=clamp(1-abs(near+L(1.2))/L(1.6),0,1)*(near<0?20:0);
            c0[0]=249-age*(1+0*.5)-rim-lip+n*5;c0[1]=246-age*(1+1*.5)-rim-lip+n*5;c0[2]=238-age*(1+2*.5)-rim-lip+n*5;
          }else if(kind==='stamp'){
            const thin=L(1.3),ring=clamp(thin-abs(near+L(6))+.5,0,1),wave=(field2(x/L(4),y/L(9),seed+2)-.5)*7;
            c0[0]=(248+n*8+wave)*(1-ring)+92*ring;c0[1]=(242+n*8+wave)*(1-ring)+40*ring;c0[2]=(226+n*8+wave)*(1-ring)+42*ring;
          }else{
            const u=across?x:y,v=across?y:x,V=across?H:W,step=m*.074,strip=side[across?1:0]*m*(.6+.8*z),gap=(u/step)-floor(u/step)-.5,mid=min(v,V-1-v)-strip*.5,qx=abs(gap*step)-step*.27+step*.09,qy=abs(mid)-strip*.24+step*.09,d=(qx>0&&qy>0?hypot(qx,qy):max(qx,qy))-step*.09,open=clamp(.5-d,0,1);
            c0[0]=22+n*7+open*(244-22);c0[1]=18+n*7+open*(238-18);c0[2]=18+n*7+open*(222-18);
          }
        }
        let r0=c0[0],g0=c0[1],b0=c0[2];
        if(inside){
          const shade=kind==='instant'?1-.16*clamp(1-near/L(9),0,1):1,a=j0+XI[x],f=XF[x],e=1-f,k=XI[x]+1<W?1:0,q=1-gy1;
          const R=(F0[a]*e+F0[a+k]*f)*q+(F0[a+down]*e+F0[a+down+k]*f)*gy1,G=(F1[a]*e+F1[a+k]*f)*q+(F1[a+down]*e+F1[a+down+k]*f)*gy1,B=(F2[a]*e+F2[a+k]*f)*q+(F2[a+down]*e+F2[a+down+k]*f)*gy1;
          if(inside<1){r0=r0*(1-inside)+R*shade*inside;g0=g0*(1-inside)+G*shade*inside;b0=b0*(1-inside)+B*shade*inside;}
          else{r0=R*shade;g0=G*shade;b0=B*shade;}
        }
        if(cover<1){r0=r0*cover+52*(1-cover);g0=g0*cover+58*(1-cover);b0=b0*cover+56*(1-cover);}
        o0[i]=clamp(r0+.5,0,255);o1[i]=clamp(g0+.5,0,255);o2[i]=clamp(b0+.5,0,255);
      }
    }
    return {...s,r:out[0],g:out[1],b:out[2],a:A};
  }
  // Light Dots (v0.6.168): the picture told again by lit marks on a dark
  // ground - scope lines, ridges, lamps, falling light, dithered palettes.
  // Every mark sits on a grid counted from the picture's corner, so a crop,
  // a proof and the print agree. Glow is left to the Glow family.
  const litInks={
    acid:[[0,[5,7,30]],[.26,[18,38,176]],[.46,[24,92,250]],[.62,[40,214,190]],[.8,[104,244,128]],[1,[255,206,92]]],
    fire:[[0,[13,5,8]],[.3,[122,20,14]],[.56,[246,76,32]],[.8,[255,160,66]],[1,[255,240,188]]],
    green:[[0,[1,9,4]],[.3,[6,76,24]],[.6,[36,186,62]],[.85,[128,250,122]],[1,[226,255,214]]],
    lamp:[[0,[13,9,9]],[.28,[86,70,58]],[.58,[196,180,150]],[.82,[246,237,212]],[1,[255,253,242]]],
    ice:[[0,[4,8,20]],[.3,[18,54,128]],[.58,[46,142,236]],[.82,[150,222,255]],[1,[240,252,255]]],
    rose:[[0,[9,3,9]],[.34,[190,26,76]],[.62,[252,84,128]],[.86,[255,178,200]],[1,[255,244,246]]],
    dusk:[[0,[9,5,14]],[.42,[214,100,36]],[.6,[255,144,60]],[.65,[158,70,236]],[.82,[142,146,255]],[1,[246,222,255]]],
    amber:[[0,[16,5,2]],[.3,[84,24,6]],[.55,[226,134,40]],[.8,[255,194,92]],[1,[255,232,172]]],
    pink:[[0,[15,4,24]],[.3,[92,16,124]],[.58,[238,40,150]],[.82,[255,136,172]],[1,[255,230,214]]]
  };
  const noise1=(v,seed)=>{const i=floor(v),f=v-i,e=f*f*(3-2*f);return hash(i,3,seed)*(1-e)+hash(i+1,3,seed)*e;};
  const bayer4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  // Pixels and dot matrices (v0.6.188). Average each complete document
  // cell, even at a cropped view's edges. Alpha weighs the sample but
  // stays on the source, so holes and soft contours print only once.
  const pixel16=[
    [21,22,46],[57,46,85],[97,72,102],[159,76,103],
    [220,78,81],[249,136,79],[255,202,104],[255,244,211],
    [32,68,99],[42,110,173],[81,175,210],[167,226,232],
    [27,108,100],[89,163,97],[170,202,108],[166,148,155]
  ];
  const pixel4=[[30,24,58],[112,62,113],[235,117,101],[255,228,161]];
  function nearestPixel(r,g,b){
    let best=Infinity,which=0;
    for(let i=0;i<pixel16.length;i++){
      const c=pixel16[i],dr=r-c[0],dg=g-c[1],db=b-c[2],d=3*dr*dr+5*dg*dg+2*db*db;
      if(d<best){best=d;which=i;}
    }
    return pixel16[which];
  }
  function* matrix(s,p,shrink){
    const {W,H,a,area:{Ax,Ay,Bx,By}}=s,n=W*H,kind=p.pixel;
    const pin=kind==='pin',flip=kind==='flip',dots=pin||flip;
    // Round the pitch before reduction. Precompute one antialiased disc
    // per pass. A printer advances the ribbon after every nine rows.
    const C=max(1,round(round(p.pixelCell*p.size/100)/shrink));
    const R=new Uint8Array(n),G=pin?R:new Uint8Array(n),B=pin?R:new Uint8Array(n);
    const strength=p.pixelDither/100,disc=dots?new Float32Array(C*C):null;
    if(dots){
      const radius=C*p.pixelDiameter/200;
      for(let y=0,i=0;y<C;y++)for(let x=0;x<C;x++,i++){
        const dx=x+.5-C/2,dy=y+.5-C/2;
        disc[i]=clamp(radius+.5-sqrt(dx*dx+dy*dy),0,1);
      }
    }
    let rows=0;
    for(let cy=floor(Ay/C),y0=cy*C;y0<By;cy++,y0+=C){
      if(rows>=24){rows=0;yield;}rows+=C;
      const bottom=min(H,y0+C),band=floor(cy/9);
      const pressure=pin?(.92+.08*hash(0,band,p.seed))*(cy%9===8?.85:1):1;
      for(let cx=floor(Ax/C),x0=cx*C;x0<Bx;cx++,x0+=C){
        const right=min(W,x0+C);
        let r=0,g=0,b=0,total=0;
        for(let y=y0;y<bottom;y++){
          for(let i=y*W+x0,end=y*W+right;i<end;i++){
            const w=a?a[i]:1;
            r+=s.r[i]*w;g+=s.g[i]*w;b+=s.b[i]*w;total+=w;
          }
        }
        if(!total)continue;
        r/=total;g/=total;b/=total;
        const light=(.2126*r+.7152*g+.0722*b)/255;
        const bias=((bayer4[(cy&3)*4+(cx&3)]+.5)/16-.5)*strength;
        if(dots){
          // Impacts take ink from the ribbon. The sign instead flips a
          // two-sided disc, leaving its dark face visible when switched off.
          // Narrow the pressure transition near either extreme so that
          // unprinted white never acquires a faint repeating screen.
          const soft=min(.1,.5-abs(bias));
          const struck=pin?clamp((.5+bias-light)/(2*soft)+.5,0,1):0;
          const ink=pin?struck*pressure*(.89+.11*hash(cx,cy,p.seed+17)):0;
          const bright=light+bias>=.5;
          for(let y=y0;y<bottom;y++){
            for(let x=x0,i=y*W+x0,j=(y-y0)*C;x<right;x++,i++,j++){
              const m=disc[j];
              if(pin)R[i]=round(255*(1-m*ink));
              else{
                const face=m*(bright?1-.1*(y-y0)/C:1);
                R[i]=round(9+face*(bright?246:17));
                G[i]=round(16+face*(bright?201:19));
                B[i]=round(22+face*(bright?34:17));
              }
            }
          }
          continue;
        }
        if(kind==='sixteen'){
          const t=bias*88,colour=nearestPixel(r+t,g+t,b+t);
          r=colour[0];g=colour[1];b=colour[2];
        }else if(kind==='sunset'){
          const colour=pixel4[clamp(round(light*3+bias),0,3)];
          r=colour[0];g=colour[1];b=colour[2];
        }else{r=round(r);g=round(g);b=round(b);}
        for(let y=y0;y<bottom;y++){
          const end=y*W+right;
          for(let i=y*W+x0;i<end;i++){R[i]=r;G[i]=g;B[i]=b;}
        }
      }
    }
    return {...s,r:R,g:G,b:B};
  }

  // Mean light and colour of cells w x h document pixels, fractions allowed.
  function cellsOf(s,cw,ch,colour){
    const {W,H}=s,cols=ceil(W/cw),rows=ceil(H/ch),n=cols*rows,t=new Float32Array(n),c=colour?[0,1,2].map(()=>new Float32Array(n)):null,k=new Uint32Array(n),at=new Uint32Array(W);
    for(let x=0;x<W;x++)at[x]=min(cols-1,x/cw|0);
    for(let y=0,i=0;y<H;y++){const j=min(rows-1,y/ch|0)*cols;for(let x=0;x<W;x++,i++){const o=j+at[x];t[o]+=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i];if(c){c[0][o]+=s.r[i];c[1][o]+=s.g[i];c[2][o]+=s.b[i];}k[o]++;}}
    for(let o=0;o<n;o++){const q=k[o]||1;t[o]/=255*q;if(c)for(const p of c)p[o]/=q;}
    return {t,c,cols,rows,at};
  }
  // Night falls first: the ends of the picture's own range are stretched and
  // its middle tone sinks to a third, so the marks have a dark to shine in.
  function dimmed(s){
    const N=s.W*s.H,count=new Uint32Array(256),l=new Uint8Array(N);for(let i=0;i<N;i++){l[i]=.2126*s.r[i]+.7152*s.g[i]+.0722*s.b[i]+.5;if(!s.a||s.a[i])count[l[i]]++;}
    let all=0;for(const v of count)all+=v;const at=q=>{let sum=0;for(let v=0;v<256;v++){sum+=count[v];if(sum>=q*all)return v;}return 255;};
    const lo=at(.02),hi=max(lo+24,at(.985)),mid=clamp((at(.5)-lo)/(hi-lo),.12,.88),bend=clamp(Math.log(.3)/Math.log(mid),.75,3),f=new Float32Array(256);for(let v=0;v<256;v++)f[v]=pow(clamp((v-lo)/(hi-lo),0,1),bend)*255/max(1,v);
    const out=[s.r,s.g,s.b].map(()=>new Uint8Array(N));for(let i=0;i<N;i++){const k=f[l[i]];out[0][i]=min(255,s.r[i]*k);out[1][i]=min(255,s.g[i]*k);out[2][i]=min(255,s.b[i]*k);}
    return {...s,r:out[0],g:out[1],b:out[2]};
  }
  function* dotted(s,p,L){
    if(p.lite!=='sort'&&p.lite!=='dusk')s=dimmed(s);
    const {W,H}=s,{Ax,Ay,Bx,By}=s.area,kind=p.lite,seed=p.seed*59+9103,z=p.liteSize/100,k=p.litePower/100,own=p.liteInk==='source',R=new Uint8Array(W*H),G=new Uint8Array(W*H),B=new Uint8Array(W*H);
    const inkOf=name=>ramp(litInks[p.liteInk]||litInks[name]);
    const softLight=(sigma,step=2)=>{const g=gridOf(s,L.grid(step)),l=new Float32Array(g.n);for(let i=0;i<g.n;i++)l[i]=(.2126*g.c[0][i]+.7152*g.c[1][i]+.0722*g.c[2][i])/255;return {g,l:blurred(l,g.w,g.h,max(.4,L(sigma)/g.step))};};
    // A lit pixel of strength a over the dark end of the ink.
    const painter=ink=>(i,tone,a)=>{if(own){const m=max(s.r[i],s.g[i],s.b[i],1),f=a*(70+185*tone)/m,d=1-a;R[i]=min(255,s.r[i]*f+ink[0]*d);G[i]=min(255,s.g[i]*f+ink[1]*d);B[i]=min(255,s.b[i]*f+ink[2]*d);return;}const j=3*(clamp(tone,0,1)*255+.5|0);R[i]=ink[0]+(ink[j]-ink[0])*a;G[i]=ink[1]+(ink[j+1]-ink[1])*a;B[i]=ink[2]+(ink[j+2]-ink[2])*a;};

    if(kind==='scope'){
      // Upright scope lines: light pushes them aside and swells them, and
      // what it pushed keeps swinging for a while to the right.
      const {g,l}=softLight(1.6),{w,h,n}=g,P=max(2.5,L(10)*z),swing=new Float32Array(n),keep=pow(.5,g.step/max(1,L(70))),put=painter(inkOf('acid'));
      const wide=blurred(l,w,h,L(7)/g.step);
      for(let y=0,i=0;y<h;y++){if((y&31)===16)yield;let v=0;for(let x=0;x<w;x++,i++){v=max(wide[i],v*keep);swing[i]=v;}}
      const tone=rowOf(l,g,W),sway=rowOf(blurred(swing,w,h,L(3)/g.step),g,W),a=new Float32Array(W),b=new Float32Array(W),A=P*(.6+4.6*k);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        tone(y,a);sway(y,b);const roll=sin(y/L(8.5))*.62+sin(y/L(19)+1.3)*.5+(noise1(y/L(5),seed)-.5)*.5;
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const t=a[x],v=b[x],u=(x+A*v*(.9+roll*.55*v))/P,d=abs(u-floor(u)-.5)*2,half=clamp(.2+1.05*pow(t,1.15),0,1.3);
          put(i,.3+.72*t,clamp((half-d)*P*.5+.5,0,1));
        }
      }
    }else if(kind==='ridge'){
      // A stack of sections through the picture, near ones hiding far ones.
      const {g,l}=softLight(1.2),P=max(3,L(9)*z),lines=ceil(H/P)+ceil(6*k+3),read=rowOf(l,g,W),A=P*(1+5.5*k),put=painter(inkOf('fire')),step=max(1,L(2.2)),pen=max(.8,L(1.05)*sqrt(z)),level=[];
      for(let q=0;q<lines;q++){const o=new Float32Array(W);read(clamp(q*P,0,H-1),o);level.push(o);}
      const ink=new Float32Array(H),tone=new Float32Array(H);
      for(let x=Ax;x<Bx;x++){
        ink.fill(0);const xq=min(W-1,(floor(x/step)+.5)*step|0),jag=(hash(floor(x/step),7,seed)-.5)*P*.12;
        for(let q=0;q<lines;q++){
          const t=level[q][xq],y0=q*P+P*.4-A*(t*t*.75+t*.25)+jag*t*3,from=max(0,floor(y0-pen-1)),to=min(H-1,ceil(q*P+P*.4+pen));
          for(let y=from;y<=to;y++){if((y&31)===16)yield;const d=y-y0,line=clamp(pen+.5-abs(d),0,1);if(d>0){ink[y]*=1-clamp(d,0,1);}if(line>ink[y]){ink[y]=line;tone[y]=t;}}
        }
        for(let y=Ay,i=y*W+x;y<By;y++,i+=W){if((y&31)===16)yield;put(i,.3+.74*tone[y],ink[y]*(.3+.7*min(1,tone[y]*3)));}
      }
      // Sparks drift off the lit parts.
      const C=max(3,L(9)),cols=ceil(W/C),rows=ceil(H/C),row=new Float32Array(W);
      for(let j=0;j<rows;j++){read(min(H-1,(j+1.5)*C|0),row);for(let c=0;c<cols;c++){const v=row[min(W-1,(c+.5)*C|0)];if(hash(c,j,seed+1)>.05+.16*v)continue;const x0=(c+hash(c,j,seed+2))*C,y0=(j+hash(c,j,seed+3))*C,r=L(.6+1.1*hash(c,j,seed+4));
        for(let y=max(0,floor(y0-r-1));y<=min(H-1,ceil(y0+r+1));y++){if((y&31)===16)yield;for(let x=max(0,floor(x0-r-1));x<=min(W-1,ceil(x0+r+1));x++){const a=clamp(r+.5-hypot(x-x0,y-y0),0,1);if(a>.2&&R[y*W+x]<150)put(y*W+x,.5+.4*v,a);}}}}
    }else if(kind==='led'){
      // A wall of round lamps, sized by the light, with a few sparkling.
      const C=max(3,L(7)*z),{t,c,cols,rows}=cellsOf(s,C,C,own),wide=blurred(t,cols,rows,4),ink=inkOf('lamp'),v=t.map((q,i)=>clamp(q+.55*(q-wide[i]),0,1)),base=[ink[0],ink[1],ink[2]];
      const colour=(o,q)=>{if(own){const m=max(c[0][o],c[1][o],c[2][o],1),f=(60+195*q)/m;return [c[0][o]*f,c[1][o]*f,c[2][o]*f];}const j=3*(clamp(.24+.8*q,0,1)*255|0);return [ink[j],ink[j+1],ink[j+2]];};
      const tones=[];for(let o=0;o<v.length;o++)tones.push(colour(o,v[o]));
      const rad=v.map(q=>C*(.13+(.3+.22*k)*pow(q,.62)));
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0),dy=y+.5-(j+.5)*C;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const e=min(cols-1,x/C|0),o=j*cols+e,a=clamp(rad[o]+.5-hypot(x+.5-(e+.5)*C,dy),0,1),q=tones[o];R[i]=min(255,base[0]+(q[0]-base[0])*a);G[i]=min(255,base[1]+(q[1]-base[1])*a);B[i]=min(255,base[2]+(q[2]-base[2])*a);}}
      for(let j=0;j<rows;j++)for(let e=0;e<cols;e++){const o=j*cols+e;if(hash(e,j,seed)>.004+.006*k||v[o]<.12)continue;const x0=(e+.5)*C,y0=(j+.5)*C,r=C*(1.6+2.4*hash(e,j,seed+1));
        for(let y=max(0,floor(y0-r));y<=min(H-1,ceil(y0+r));y++){if((y&31)===16)yield;for(let x=max(0,floor(x0-r));x<=min(W-1,ceil(x0+r));x++){const dx=abs(x+.5-x0),dy=abs(y+.5-y0),a=clamp(1.1-pow((sqrt(dx/r)+sqrt(dy/r)),1.6),0,1);if(!a)continue;const i=y*W+x,m=own?tones[o].map(q=>min(255,q+90)):[255,250,232];R[i]+=(m[0]-R[i])*a;G[i]+=(m[1]-G[i])*a;B[i]+=(m[2]-B[i])*a;}}}
    }else if(kind==='stream'){
      // Light runs down in columns of short bars and dies away.
      const cw=max(2.5,L(5)*z),ch=max(2,L(3.4)*z),{t,cols,rows}=cellsOf(s,cw,ch,false),wide=blurred(t,cols,rows,6),v=new Float32Array(t.length),put=painter(inkOf('green'));
      for(let e=0;e<cols;e++){const fast=hash(e,1,seed),die=(.01+.05*fast*fast)/(.35+1.3*k),gain=.55+.45*hash(e,2,seed);let run=0;for(let j=0,o=e;j<rows;j++,o+=cols){if(hash(e,j,seed+5)>.994-.004*k)run=max(run,.45+.5*hash(e,j,seed+6));const q=clamp(t[o]+.6*(t[o]-wide[o]),0,1);run=max(run-die,q*gain*(hash(e,j>>3,seed+3)>.25?1:.55));v[o]=max(q*q*1.05,run*.8*(.3+.7*min(1,t[o]*3+.15)));}}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/ch|0),dy=abs(y+.5-(j+.5)*ch);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const e=min(cols-1,x/cw|0),q=clamp(v[j*cols+e],0,1),wq=cw*(.12+.32*q),hq=ch*(.16+.34*min(1,q*1.6)),r=min(wq,hq),dx=abs(x+.5-(e+.5)*cw);put(i,.2+.8*q,q<.045?0:clamp(r+.5-hypot(max(0,dx-wq+r),max(0,dy-hq+r)),0,1));}}
    }else if(kind==='night'){
      // Six flat colours in an ordered dither: shadows cool, lights warm.
      const C=max(1,L(2.2)*z),{t,c,cols,rows,at}=cellsOf(s,C,C,true),wide=blurred(t,cols,rows,10),n=t.length,warm=new Float32Array(n);for(let o=0;o<n;o++)warm[o]=(c[0][o]-c[2][o])/255;
      const mid=[...warm].sort((a,b)=>a-b)[n>>1],cool=[[7,7,13],[20,24,104],[38,74,236],[122,168,255],[232,240,255]],hot=[[7,7,13],[74,14,34],[236,96,22],[255,178,48],[255,240,164]],pick=litInks[p.liteInk]?[0,.27,.52,.78,1].map(q=>{const r=inkOf('acid'),j=3*(q*255|0);return [r[j],r[j+1],r[j+2]];}):null,flat=new Uint8Array(3*n);
      for(let o=0;o<n;o++){const x=o%cols,y=o/cols|0,b=(bayer4[(y&3)*4+(x&3)]+.5)/16,b2=(bayer4[((y+2)&3)*4+((x+1)&3)]+.5)/16,q=clamp(t[o]+.5*(t[o]-wide[o]),0,1),j=min(4,floor(q*(3.4+1.2*k)+b)),pal=pick||((warm[o]-mid)*3+(q-.42)*4.2+.5>b2?hot:cool);let m=pal[j];if(own){const f=j/4*255/max(c[0][o],c[1][o],c[2][o],1);m=[c[0][o]*f+7,c[1][o]*f+7,c[2][o]*f+13];}flat[3*o]=min(255,m[0]);flat[3*o+1]=min(255,m[1]);flat[3*o+2]=min(255,m[2]);}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0)*cols;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const o=3*(j+at[x]);R[i]=flat[o];G[i]=flat[o+1];B[i]=flat[o+2];}}
    }else if(kind==='slant'){
      // One light ink on slate: dots join into slanting threads, threads
      // into cloth, cloth into light.
      const C=max(1,L(2.6)*z),{t,cols,rows,at}=cellsOf(s,C,C,false),wide=blurred(t,cols,rows,9),put=painter(p.liteInk==='own'?ramp([[0,[24,25,38]],[1,[238,232,216]]]):inkOf('lamp')),on=new Uint8Array(t.length),order=[0,2,1,3];
      for(let o=0;o<on.length;o++){const x=o%cols,y=o/cols|0,d=(x+y*3)&3,q=clamp((t[o]+.6*(t[o]-wide[o])-.5)*(1+.8*k)+.5,0,1),th=(order[d]*2+((order[d]&1?x:y>>1)&1)+.5)/8+(hash(x,y,seed)-.5)*.09;on[o]=q>th?1:0;}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0)*cols;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const o=j+at[x];put(i,own?t[o]:1,on[o]);}}
    }else if(kind==='ripple'||kind==='pulse'||kind==='flux'){
      // Threads that bend round the forms and break into grains as the light
      // goes: black and white, glowing upright, or lying in two colours.
      const flat=kind==='flux',{g,l}=softLight(.9,1.4),{w,h}=g,far=blurred(l,w,h,L(30)/g.step),form=rowOf(blurred(l,w,h,L(kind==='pulse'?5:9)/g.step),g,W),near=rowOf(l.map((v,i)=>clamp(v+.75*(v-far[i]),0,1)),g,W),a=new Float32Array(W),b=new Float32Array(W),P=max(2.6,L(flat?6.5:kind==='pulse'?7.4:5.8)*z),Q=P*(flat?1.2:1.55),A=P*(.8+(kind==='ripple'?5:7)*k),two=kind==='ripple'&&p.liteInk==='own';
      const put=painter(two?ramp([[0,[22,20,19]],[1,[246,243,236]]]):inkOf(kind==='ripple'?'lamp':kind==='pulse'?'rose':'dusk')),jag=max(1,L(2.2));
      const swayX=flat?Float32Array.from({length:W},(_,x)=>(noise1(floor(x/jag)*jag/L(14),seed)-.5)*P*.9+(hash(floor(x/jag),5,seed)-.5)*P*.22):null;
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;
        near(y,a);form(y,b);const yq=kind==='pulse'?floor(y/jag):y,sway=kind==='pulse'?(noise1(yq*jag/L(9),seed)-.5)*P*1.1+(hash(yq,5,seed)-.5)*P*.3:(noise1(y/L(16),seed)-.5)*P*.8+sin(y/L(11))*P*.16;
        let was=NaN,start=0;
        for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){
          const run=flat?x:y,u=flat?(y-A*b[x]+swayX[x])/P:(x+A*b[x]+sway)/P,col=floor(u);if(col!==was){was=col;start=hash(col,3,seed)*P*.4;}const v=(run+(col&1?Q/2:0)+start)/Q,rib=.5-.5*cos(2*PI*u),grain=.5-.5*cos(2*PI*v);
          // On black, every sixth lying thread runs on faintly through the dark.
          const t=a[x],th=.04+.92*(1-(rib*.72+grain*.28*(1.15-rib*.5))),faint=flat&&((col%6)+6)%6===0&&t<.4?clamp((rib-.62)*P*.5+.2,0,1)*.62:0,on=clamp((t-th)*P*.62+.5,0,1);
          put(i,two?1:own?t:flat?(on?.3+.75*t+(hash(x/jag|0,y/jag|0,seed)-.5)*.34:.42):.34+.72*t,max(on,faint));
        }
      }
    }else if(kind==='bitmap'){
      // Square dots of an old amber screen, dithered, with dark between.
      const C=max(2.4,L(4.6)*z),{t,cols,rows}=cellsOf(s,C,C,false),wide=blurred(t,cols,rows,7),put=painter(inkOf('amber')),v=t.map((q,o)=>{const x=o%cols,y=o/cols|0,b=((bayer4[(y&3)*4+(x&3)]+.5)/16)*.72+hash(x,y,seed)*.28;return clamp((q+.6*(q-wide[o])-.5)*(1.05+.6*k)+.52,0,1)>b?1:0;}),half=C*.5*(.74+.12*k);
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0),dy=abs(y+.5-(j+.5)*C);for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const e=min(cols-1,x/C|0),o=j*cols+e,d=max(abs(x+.5-(e+.5)*C),dy);put(i,v[o]?.52+.48*t[o]:.3*t[o]+.06,v[o]?clamp(half+.5-d,0,1):.8);}}
    }else if(kind==='grit'){
      // Loose round dots, scattered in the shade, run together in the light.
      const C=max(2.2,L(4)*z),cols=ceil(W/C)+1,rows=ceil(H/C)+1,{t,cols:tc,rows:tr}=cellsOf(s,C,C,false),wide=blurred(t,tc,tr,7),put=painter(p.liteInk==='own'?ramp([[0,[22,27,38]],[.3,[52,120,140]],[.62,[86,206,196]],[1,[196,255,238]]]):inkOf('ice')),r=new Float32Array(cols*rows),X=new Float32Array(cols*rows),Y=new Float32Array(cols*rows);
      for(let j=0,o=0;j<rows;j++)for(let e=0;e<cols;e++,o++){const c=min(tr-1,j)*tc+min(tc-1,e),q=clamp((t[c]+.7*(t[c]-wide[c])-.5)*(1.1+.7*k)+.5,0,1),h=hash(e,j,seed);r[o]=q<.05+h*.38?0:C*(.2+.72*pow(q,1.5)+.12*h);X[o]=(e+.5+(hash(e,j,seed+1)-.5)*.6)*C;Y[o]=(j+.5+(hash(e,j,seed+2)-.5)*.6)*C;}
      const read=rowOf(t,{w:tc,h:tr,step:C},W),a=new Float32Array(W);
      // Each dot is laid into the band of rows its cell looks at; the deepest
      // cover counts. A pixel sees the dots of its own cell and the next.
      const edge=(n,size)=>{const o=new Int32Array(n+3).fill(size);for(let v=size-1;v>=0;v--)o[v/C|0]=v;return o;},EX=edge(cols,W),EY=edge(rows,H);
      const tall=ceil(C)+1,deep=new Float64Array(W*tall);
      for(let j=0;j<rows;j++){
        const top=max(Ay,EY[j]),end=min(By,EY[j+1]);if(top>=end)continue;
        deep.fill(-9);
        for(let q=max(0,j-1);q<=min(rows-1,j+1);q++)for(let f=0;f<cols;f++){
          const o=q*cols+f,R1=r[o];if(!R1)continue;
          const reach=R1+.5,cx=X[o],cy=Y[o],x0=max(EX[max(0,f-1)],ceil(cx-reach-.5)),x1=min(EX[f+2]-1,floor(cx+reach-.5));
          for(let y=max(top,ceil(cy-reach-.5)),y1=min(end-1,floor(cy+reach-.5));y<=y1;y++){if((y&31)===16)yield;
            const v=y+.5-cy,vv=v*v;
            for(let x=x0,k=(y-top)*W+x0;x<=x1;x++,k++){const u=x+.5-cx,d=R1-sqrt(u*u+vv);if(d>deep[k])deep[k]=d;}
          }
        }
        for(let y=top;y<end;y++){if((y&31)===16)yield;read(y,a);for(let x=Ax,i=y*W+Ax,k=(y-top)*W+Ax;x<Bx;x++,i++,k++)put(i,.42+.6*a[x],clamp(deep[k]+.5,0,1));}
      }
    }else if(kind==='sort'){
      // Runs of middle tones are put in order of lightness down the column,
      // so the picture melts where it is neither dark nor bright.
      const C=max(1,L(2)*z),{t,c,cols,rows,at}=cellsOf(s,C,C,true),o2=[0,1,2].map(q=>c[q].slice()),done=new Uint8Array(t.length),most=max(6,rows*(.1+.6*k)|0),lo=.16,hi=.82;
      for(let e=0;e<cols;e++){let j=floor(hash(e,1,seed)*4);while(j<rows){if(t[j*cols+e]<lo||t[j*cols+e]>hi){j++;continue;}const len=max(4,most*(.25+.75*hash(e,j,seed+2))|0);let q=j;while(q<rows&&q-j<len&&t[q*cols+e]>=lo&&t[q*cols+e]<=hi)q++;if(q-j>5){const run=[];for(let y=j;y<q;y++){if((y&31)===16)yield;run.push(y*cols+e);}const by=run.slice().sort((a,b)=>t[b]-t[a]||a-b);for(let y=0;y<run.length;y++){if((y&31)===16)yield;done[run[y]]=1;for(let m=0;m<3;m++)o2[m][run[y]]=c[m][by[y]];}}j=q+1;}}
      const ink=litInks[p.liteInk]?inkOf('pink'):null;
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0)*cols;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const o=j+at[x];let r=s.r[i],gg=s.g[i],b=s.b[i];if(done[o]){r=o2[0][o];gg=o2[1][o];b=o2[2][o];}if(ink){const m=3*(.2126*r+.7152*gg+.0722*b|0);r=ink[m];gg=ink[m+1];b=ink[m+2];}R[i]=r;G[i]=gg;B[i]=b;}}
    }else{
      // Dusk pixels: big calm blocks, nearly no colour, only reds stay lit.
      const C=max(2,L(5)*z),{t,c,cols,rows}=cellsOf(s,C,C,true),flat=calm(c,cols,rows,2),n=t.length,out=new Uint8Array(3*n),ink=litInks[p.liteInk]?inkOf('pink'):null;
      for(let o=0;o<n;o++){const x=o%cols,y=o/cols|0,b=((bayer4[(y&3)*4+(x&3)]+.5)/16-.5),r=flat[0][o],g=flat[1][o],bl=flat[2][o],l=(.2126*r+.7152*g+.0722*bl)/255,m=max(r,g,bl),red=clamp((r-g*1.8-8)/38,0,1)*clamp((g-bl+70)/40,0,1),v=round((pow(l,1.35+1.3*k)*1.12+b*.07)*11)/11;
        const grey=[34+214*v,28+212*v,31+206*v],hot=[70+185*pow(m/255,1.3),14+70*l,22+58*l],f=red*(.6+.4*k);for(let e=0;e<3;e++)out[3*o+e]=clamp(ink?ink[3*(v*255|0)+e]:own?flat[e][o]*(.35+.75*v):grey[e]*(1-f)+hot[e]*f,0,255);}
      for(let y=Ay;y<By;y++){if((y&31)===16)yield;const j=min(rows-1,y/C|0),fy=y+.5-j*C;for(let x=Ax,i=y*W+Ax;x<Bx;x++,i++){const e=min(cols-1,x/C|0),o=3*(j*cols+e),d=min(x+.5-e*C,fy)<max(.7,C*.13)?.86:1;R[i]=out[o]*d;G[i]=out[o+1]*d;B[i]=out[o+2]*d;}}
    }
    return {...s,r:R,g:G,b:B};
  }
  // The order follows the light: the picture, the glass it is seen through,
  // the signal that carries it, the tube that shows it, the copier last.
  // The effects in the order they are laid over each other. reads lists the
  // controls each one looks at besides size and seed, which all of them use;
  // tests/effect-steps.test.js watches every pass to keep the lists honest.
  const keysOf=group=>controls.filter(c=>c.group===group&&c.key!=='size'&&c.key!=='seed').map(c=>c.key);
  const neonKeys=['neon','neonLines','neonColor'],glowKeys=['glow','glowLevel','glowRadius'];
  const passes=[
    {name:'base',reads:keysOf('base'),on:p=>active(p,'base'),run:(s,p)=>grade(s,p)},
    {name:'warp',reads:keysOf('warp'),on:p=>p.warp,run:(s,p,L)=>warped(s,p,L)},
    {name:'cut',reads:keysOf('cut'),on:p=>p.cut!=='none',run:(s,p,L,shrink)=>pieced(s,p,L,shrink)},
    {name:'paint',reads:keysOf('paint'),on:p=>p.art!=='none',run:(s,p,L)=>handmade(s,p,L)},
    {name:'glass',reads:keysOf('glass'),on:p=>p.glass,run:(s,p,L)=>glazed(s,p,L)},
    {name:'tones',reads:keysOf('tones'),on:p=>p.map!=='none',run:(s,p,L)=>mapped(s,p,L)},
    {name:'echo',reads:keysOf('echo'),on:p=>p.echo,run:(s,p,L)=>echoed(s,p,L)},
    {name:'lens',reads:keysOf('lens'),on:p=>active(p,'lens'),run:(s,p,L)=>lensed(s,p,L)},
    {name:'smear',reads:keysOf('smear'),on:p=>p.smear,run:(s,p,L)=>smeared(s,p,L)},
    {name:'prism',reads:keysOf('prism'),on:p=>active(p,'prism'),run:(s,p)=>prismed(s,p)},
    {name:'shift',reads:keysOf('shift'),on:p=>p.shift,run:(s,p,L)=>shifted(s,p,L)},
    {name:'cam',reads:keysOf('cam'),on:p=>active(p,'cam'),run:(s,p,L)=>watched(s,p,L)},
    {name:'vhs',reads:keysOf('vhs'),on:p=>active(p,'vhs'),run:(s,p,L)=>taped(s,p,L)},
    {name:'air',reads:keysOf('air'),on:p=>active(p,'air'),run:(s,p,L)=>aired(s,p,L)},
    {name:'glitch',reads:keysOf('glitch'),on:p=>p.glitch||p.glitchBlocks,run:(s,p,L)=>glitched(s,p,L)},
    {name:'text',reads:keysOf('text'),on:p=>p.glyph!=='none',run:(s,p,L,shrink,scale)=>typeset(s,p,shrink,scale)},
    {name:'pixel',reads:keysOf('pixel'),on:p=>p.pixel!=='none',run:(s,p,L,shrink)=>matrix(s,p,shrink)},
    {name:'lite',reads:keysOf('lite'),on:p=>p.lite!=='none',run:(s,p,L)=>dotted(s,p,L)},
    {name:'neon',reads:neonKeys,on:p=>p.neon,run:(s,p,L,shrink)=>neoned(s,p,L,shrink)},
    {name:'glow',reads:glowKeys,on:p=>p.glow,run:(s,p,L)=>glowed(s,p,L)},
    {name:'crt',reads:[...keysOf('crt'),'glyph'],on:p=>active(p,'crt'),own:p=>!(p.bloom||p.trail||p.bend||p.converge),run:(s,p,L,shrink,scale)=>tube(s,p,L,scale)},
    {name:'copy',reads:keysOf('copy'),on:p=>active(p,'copy'),own:p=>!p.copySlip,run:(s,p,L)=>copied(s,p,L)},
    {name:'frame',reads:keysOf('frame'),on:p=>p.frame!=='none',run:(s,p,L)=>framed(s,p,L)}
  ];
  // The last pass that reads round its pixels. It and what follows (own: each
  // pixel by itself) may be drawn in a part of the picture alone.
  function tail(p){
    let i=passes.length-1;
    for(;i>0;i--)if(passes[i].on(p)&&!(passes[i].own&&passes[i].own(p)))break;
    return i;
  }
  // The first pass two settings differ in; every one before it draws the
  // same picture for both.
  function parting(p,q){
    if(p.size!==q.size||p.seed!==q.seed)return 0;
    const i=passes.findIndex(k=>k.reads.some(key=>p[key]!==q[key]));
    return i<0?passes.length:i;
  }
  // Turning on the glow over the neon used to draw the tubes of the whole
  // picture again, some 4 s at 24 MP. A view of a part needs them only as far
  // as the glow reaches, with room for a wider radius (v0.6.176).
  function under(p,end,area,W,H,L){
    if(!area||passes[end].name!=='glow'||!p.neon)return null;
    const look=radius=>softCut(W,H,max(1,L(radius)),area),need=look(p.glowRadius);
    return need&&{need,draw:look(min(120,p.glowRadius*1.2+3))||need};
  }
  const inside=(a,b)=>!b||!!a&&a.Ax>=b.Ax&&a.Ay>=b.Ay&&a.Bx<=b.Bx&&a.By<=b.By;
  // One pass at a time, so a panel can take a breath, or give up, between
  // two of them. memo remembers what was asked last and the picture as it
  // stood just before the pass that changed: turning one control again
  // starts there instead of at the first pass. With an area the last pass
  // that others do not read round is drawn inside it only.
  function* draw(src,p,{shrink,scale,tinted,slices},memo,about,area){
    const zoom=p.size/100/shrink,L=v=>v*zoom;
    // Cells of the small grids the picture's forms are read on: 1, 2, 4 or 8
    // document pixels, so a reduced proof averages the very same squares.
    L.grid=v=>max(1,pow(2,max(0,round(Math.log2(v*p.size/100))))/shrink);
    const was=memo.last&&memo.last.about===about?memo.last.p:null,end=tail(p),from=was?parting(p,was):0,turn=area?end:from;
    memo.last={p,about};
    const part=under(p,end,area,src.width,src.height,L);
    let mark=memo.mark,s,opened,i=0;
    if(mark&&(mark.about!==about||parting(p,mark.p)<mark.at||mark.area&&!inside(part&&part.need,mark.area)))mark=memo.mark=null;
    if(mark){({s,opened,at:i}=mark);}
    else{
      // The levels go on while the picture is opened, unless the step before
      // them is the one to be kept.
      s=open(src,passes[0].on(p)&&!(turn===0&&area)?levels(p):null);opened=s.a;
      // Colours hidden under full transparency count as bare white, so no
      // pass can bring them to light.
      if(s.a)s=planes(s,P=>{const o=new Uint8Array(P);for(let i=0;i<o.length;i++)if(!s.a[i])o[i]=255;return o;});
    }
    let worked=!!mark||!!area,cut=mark?mark.area:null;
    for(;i<passes.length;i++){
      // Worth keeping only when something was drawn before it.
      if(i===turn&&worked&&!(mark&&mark.at===i))memo.mark={p,about,at:i,s,opened,area:cut};
      if(!passes[i].on(p))continue;
      if(area&&i>=end)s={...s,area};
      else if(part&&passes[i].name==='neon'){cut=part.draw;s={...s,area:cut};}
      // A pass pauses every few rows. Only a caller who asked for slices gets
      // to see that; for the others it runs through (v0.6.179).
      const run=passes[i].run(s,p,L,shrink,scale);
      if(slices)s=yield* run;else for(;;){const r=run.next();if(r.done){s=r.value;break;}}
      worked=true;
      yield passes[i].name;
    }
    return close({...s,opened},src,tinted);
  }
  // The part to draw: what is asked for and a quarter more on every side.
  // None when it would be most of the picture, or when an effect in the middle
  // was just changed: the step before that one is then worth more than the
  // one before the last.
  function nearArea(src,p,near,was){
    const {width:W,height:H}=src,x=near.width>>2,y=near.height>>2,a={Ax:max(0,floor(near.left-x)),Ay:max(0,floor(near.top-y)),Bx:min(W,ceil(near.left+near.width+x)),By:min(H,ceil(near.top+near.height+y))};
    if((a.Bx-a.Ax)*(a.By-a.Ay)>.6*W*H||a.Bx<=a.Ax||a.By<=a.Ay)return null;
    if(was){const from=parting(p,was);if(from<tail(p)&&passes.some((k,i)=>i&&i<from&&k.on(p)))return null;}
    return a;
  }
  // Keep the last two results of each picture: the fitted proof and the
  // document pixels. A WeakMap never keeps a source alive.
  const cache=new WeakMap(),large=4e6;
  // steps(...) hands back an iterator: every next() draws one effect, and the
  // last one returns the picture. slices adds pauses inside the effects, with
  // no name to them. apply(...) runs them all at once. near, a
  // rectangle {left,top,width,height}, says which part is going to be read:
  // only that part, and some room to pan in, is then sure to be drawn.
  function* steps(src,input,{shrink=1,scale=1,tinted=true,near=null,slices=false}={}){
    if(!input||!src)return src;
    const p=settings(input);
    if(!active(p))return src;
    const about=shrink+'/'+(patterned(p)?round(scale*20)/20:1),key=JSON.stringify([p,about,tinted]);
    let kept=cache.get(src);
    if(!kept)cache.set(src,kept={list:[],last:null,mark:null});
    const holds=(a,n)=>!a||!!n&&a.Ax<=n.left&&a.Ay<=n.top&&a.Bx>=n.left+n.width&&a.By>=n.top+n.height;
    let hit=kept.list.find(k=>k.key===key&&holds(k.area,near));
    if(!hit){
      const area=near&&nearArea(src,p,near,kept.last&&kept.last.about===about?kept.last.p:null);
      const out=yield* draw(src,p,{shrink,scale,tinted,slices},kept,about,area);
      kept.list=kept.list.filter(k=>k.key!==key);
      hit={key,about,area,out};
      // A large picture with a held step gives up its older result for it.
      if(kept.mark&&src.width*src.height>large)kept.list=kept.list.filter(k=>k.about!==about);
      while(kept.list.length>1)kept.list.shift();
      kept.list.push(hit);
    }
    return hit.out;
  }
  function apply(src,input,options){
    const run=steps(src,input,options);
    for(;;){const r=run.next();if(r.done)return r.value;}
  }
  // Only the tube's fine patterns depend on how far a proof is reduced.
  function patterned(p){return p.scan>0||p.mask>0;}
  // May the fitted proof be drawn on a picture k times smaller? Fine
  // patterns need room; everything else follows its size.
  function reducible(input,k){
    const p=settings(input),px=v=>v*p.size/100/k;
    if(!active(p))return true;
    // A reduced source would round cell means before quantisation and
    // move dot edges. Keep the final proof on the document grid.
    if(p.pixel!=='none'&&k>1)return false;
    if(p.neon&&neonStep(p)%k)return false;
    if(p.scan&&px(p.scanPitch)<3)return false;
    if(p.mask&&px(p.maskPitch)<3)return false;
    // The finest light dots are 2.2 px at 100% and need a pixel and a half.
    if(p.lite!=='none'&&px(2.2*p.liteSize/100)<1.5)return false;
    return p.size>=70*k;
  }
  // Characters of a text that have no strokes yet and are passed over.
  const missing=text=>[...new Set(String(text).replace(/\s/g,''))].filter(c=>!drawn(c));
  // A long list of kinds is a menu in the panel, a short one is buttons.
  const menu=c=>!!c.choices&&c.choices.length>4;
  return {groups,controls,defaults,settings,active,compact,apply,steps,passes,reducible,missing,menu,folds,shown};
};
