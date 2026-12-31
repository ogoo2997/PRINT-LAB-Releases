'use strict';
// PRINT LAB Random tools (v0.6.105). Pure functions with no panel or
// Photoshop access, so every rule can be tested with a fixed random source.
// The panel embeds this file like the halftone engine and calls
// createRandom(engine) once.
//
// States use the panel's history shapes:
//   single    one settings object
//   pair      [plate A, plate B]
//   cmyk      {inks:[C,M,Y,K], black, base, fold}
//   gradient  gradient settings with colors[3]
module.exports=function createRandom(engine){
  const clone=value=>JSON.parse(JSON.stringify(value));
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const tools=random=>({
    pick:list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],
    int:(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1))),
    nudge:(v,d)=>v+(random()*2-1)*d,
    chance:p=>random()<p
  });

  // Keep items. Each names the settings it protects in each mode.
  const items=['screen','dot','tone','color','texture','sheet','registration'];
  const itemLabels={screen:'網版',dot:'網點',tone:'色調',color:'配色',texture:'質感',sheet:'舊紙',registration:'套印'};
  const sheetKeys=['fold','foldLayout','foldShift','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','sheetSeed'];
  const textureKeys=['dropout','mottle','bleed','ghost','ghostShift','slur','hickey','scratch','scum','hollow','edgeLoss','fabric','impress','pressDown','wearSize','inkSeed'];
  const plateKeys={
    screen:['screen'],
    dot:['spacing','angle','dotShape','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound',
      'triangleFlip','jitter','hybrid','twist','grainSize','grainStretch','seed','threshold','toner','tonerSeed','ditherCell',
      'ditherPattern','fade','streaks','thermalSeed','printLevels','printSpread','printRough','printSeed','printMesh','copyGen',
      'copyDark','copySpeck','copySeed','hatchLayers','hatchAngle','dash','relief','lineEdge','engrave','thread','contour','wave','waveLength','gradient','gradientAngle','organic','centerX',
      'centerY','rays','arms','stippleSeed','stippleSize','invert'],
    tone:['blackPoint','whitePoint','sharpen','film','simplify','contrast','density','gamma','dotGain','minDot','posterize','maxInk','localContrast','localRadius'],
    color:['ink'],
    texture:textureKeys,
    sheet:sheetKeys,
    registration:['offsetX','offsetY','stretch']
  };
  // CMYK keeps its sheet and press textures in one fold object; Gradient Map
  // keeps everything in one object. Mottle and dropout sit with the sheet
  // in both, as the panel shows them there.
  const foldKeys={sheet:[...sheetKeys,'mottle','dropout'],texture:textureKeys.filter(k=>k!=='mottle'&&k!=='dropout'),tone:['film','simplify']};
  const gradientKeys={screen:['levels'],dot:['grain','seed'],tone:['midpoint','blackPoint','whitePoint','sharpen'],
    color:['colors'],sheet:[...sheetKeys,'mottle','dropout']};
  function applicable(mode){
    if(mode==='gradient')return ['screen','dot','tone','color','sheet'];
    if(mode==='single')return ['screen','dot','tone','color','texture','sheet'];
    return items.slice();
  }
  function allLocked(mode,locks){return applicable(mode).every(item=>locks[item]);}
  const copyKeys=(to,from,keys)=>{for(const k of keys)if(from&&Object.prototype.hasOwnProperty.call(from,k))to[k]=clone(from[k]);};
  // Locked items come back from the current state, so Random, Similar and
  // Random Color never overwrite them. Manual edits are untouched.
  function applyLocks(mode,next,current,locks){
    const out=clone(next);
    for(const item of applicable(mode)){
      if(!locks[item])continue;
      if(mode==='single')copyKeys(out,current,plateKeys[item]);
      else if(mode==='pair')out.forEach((plate,i)=>copyKeys(plate,current[i],plateKeys[item]));
      else if(mode==='gradient')copyKeys(out,current,gradientKeys[item]);
      else{
        out.inks.forEach((ink,i)=>copyKeys(ink,current.inks[i],plateKeys[item]));
        if(item==='color')out.base=current.base;
        if(item==='tone')out.black=current.black;
        if(foldKeys[item])copyKeys(out.fold,current.fold,foldKeys[item]);
      }
    }
    return out;
  }

  // Small changes around one state. Used by Subtle and by Similar, which
  // always starts from the same base so the variations never drift.
  const textureAmounts=['dropout','mottle','bleed','ghost','slur','hickey','scratch','scum','hollow','edgeLoss','fabric','impress'];
  const sheetAmounts=['fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain'];
  function nudgePlate(plate,r,{angle=0,spacing=1,textures=true}={}){
    const q=clone(plate);
    q.spacing=Math.round(clamp(q.spacing*spacing,1,200)*10)/10;
    if(angle)q.angle=((Math.round(q.angle+angle)%180)+180)%180;
    for(const [key,d,lo,hi] of [['contrast',8,-100,100],['density',8,10,200],['gamma',8,10,300]]){
      if(Number.isFinite(q[key]))q[key]=Math.round(clamp(r.nudge(q[key],d),lo,hi));
    }
    if(textures)for(const key of textureAmounts)if(q[key]>0)q[key]=Math.round(clamp(r.nudge(q[key],10),1,100));
    return engine.settings(q);
  }
  // One spacing scale and one angle turn for every plate keeps Two Color and
  // CMYK screen angles apart as they were, so a variation never adds moiré.
  function nudge(mode,state,random){
    const r=tools(random),spacing=1+(random()*2-1)*.1,angle=Math.round((random()*2-1)*5);
    if(mode==='single')return nudgePlate(state,r,{angle,spacing});
    if(mode==='pair')return state.map(plate=>nudgePlate(plate,r,{angle,spacing}));
    if(mode==='cmyk'){
      const fold=clone(state.fold);
      for(const key of [...textureAmounts,...sheetAmounts])if(fold[key]>0)fold[key]=Math.round(clamp(r.nudge(fold[key],10),1,100));
      return {...clone(state),inks:state.inks.map(ink=>nudgePlate(ink,r,{angle,spacing,textures:false})),
        black:clamp(state.black+10*r.int(-1,1),0,100),fold};
    }
    const g=clone(state);
    g.midpoint=Math.round(clamp(r.nudge(g.midpoint,5),5,95));
    if(g.grain>0)g.grain=Math.round(clamp(r.nudge(g.grain,10),1,100));
    for(const key of [...sheetAmounts,'mottle','dropout'])if(g[key]>0)g[key]=Math.round(clamp(r.nudge(g[key],10),1,100));
    return engine.gradientSettings(g);
  }

  // Explore: a full Random plus one to three print textures, a tone change
  // and, when allowed, an old sheet. Some draws stay clean on purpose.
  const textureWeights=[['mottle',3,10,45],['dropout',3,5,30],['bleed',2,10,50],['ghost',2,10,45],['slur',1,10,40],
    ['hickey',1,15,60],['scratch',1,15,55],['scum',1,10,40],['hollow',1,15,60]];
  function weighted(list,r,random){
    const total=list.reduce((n,row)=>n+row[1],0);let x=random()*total;
    for(const row of list){x-=row[1];if(x<0)return row;}
    return list[list.length-1];
  }
  function textureMix(random,cmyk=false){
    const r=tools(random),out={};
    for(const [key] of textureWeights)out[key]=0;
    // Edge Loss (v0.6.117) is never drawn, so earlier draws stay the same.
    out.edgeLoss=0;out.fabric=0;out.impress=0;
    if(r.chance(.25))return out; // a clean print now and then
    const count=r.pick([1,1,2,2,3]);
    let pool=textureWeights.filter(row=>!cmyk||!['mottle','dropout'].includes(row[0]));
    for(let i=0;i<count&&pool.length;i++){
      const [key,,lo,hi]=weighted(pool,r,random);
      out[key]=r.int(lo,hi);pool=pool.filter(row=>row[0]!==key);
    }
    out.inkSeed=r.int(1,999);
    return out;
  }
  function wildTone(random){
    const r=tools(random);
    return {contrast:r.int(-10,50),density:r.int(80,120),gamma:r.int(80,125)};
  }
  // Rules that keep a draw readable. They only ever lower an amount.
  function refinePlate(q){
    const out={...q};
    if(out.spacing<=5&&out.bleed>20)out.bleed=20;          // fine dots drown in heavy bleed
    if(out.ghost>0&&out.slur>20)out.slur=20;                // doubling and slur both smear the same way
    if(out.density>115&&out.contrast>35)out.contrast=35;    // dense screens turn to solid black
    const on=textureAmounts.filter(k=>out[k]>0);
    for(const key of on.slice(3))out[key]=0;                // three textures at most
    return out;
  }
  function refine(mode,state){
    if(mode==='single')return engine.settings(refinePlate(state));
    if(mode==='pair')return state.map(plate=>engine.settings(refinePlate(plate)));
    if(mode==='cmyk'){
      const out=clone(state);
      out.inks=out.inks.map(ink=>engine.settings(refinePlate(ink)));
      Object.assign(out.fold,refinePlate({...out.fold,spacing:out.inks[0].spacing,density:100,contrast:0}));
      delete out.fold.spacing;delete out.fold.density;delete out.fold.contrast;
      return out;
    }
    return state;
  }
  function wild(mode,state,random,{sheet=null,zoom=1}={}){
    const r=tools(random);
    if(mode==='single'){
      const q={...state,...wildTone(random),...textureMix(random)};
      if(sheet)Object.assign(q,sheet(random,false));
      return engine.settings(q);
    }
    if(mode==='pair'){
      const shared=textureMix(random),tone=wildTone(random),sheetValues=sheet?sheet(random,false):null;
      // Misregistration up to a few pixels on plate B.
      const shift=r.chance(.5)?{offsetX:Math.round(r.int(-6,6)*zoom),offsetY:Math.round(r.int(-6,6)*zoom)}:{offsetX:0,offsetY:0};
      return state.map((plate,i)=>engine.settings({...plate,...tone,...shared,...(sheetValues||{}),...(i?shift:{})}));
    }
    if(mode==='cmyk'){
      const out=clone(state),mix=textureMix(random,true);
      for(const key of ['bleed','ghost','slur','hickey','scratch','scum','hollow','edgeLoss','fabric','inkSeed'])out.fold[key]=mix[key];
      if(sheet)Object.assign(out.fold,sheet(random,true));
      const tone=wildTone(random);
      out.inks=out.inks.map(ink=>engine.settings({...ink,...tone}));
      return out;
    }
    const g={...state};
    if(r.chance(.6))g.grain=r.int(5,40);
    if(sheet)Object.assign(g,sheet(random,true));
    return engine.gradientSettings(g);
  }

  // Recent draws: a draw that repeats one of the last few is drawn again.
  function signature(state){return JSON.stringify(state);}
  // A draw that repeats a recent one, or the look already on screen
  // (avoid), is drawn again, up to tries times in all.
  function fresh(draw,recent,tries=5,avoid=null){
    let next=draw();
    for(let i=1;i<tries&&(recent.includes(signature(next))||signature(next)===avoid);i++)next=draw();
    recent.push(signature(next));
    if(recent.length>12)recent.shift();
    return next;
  }

  // Print palettes: original combinations in the spirit of risograph,
  // poster and newspaper printing. RGB screen approximations, not spot
  // colour references.
  const palettes=[
    {family:'Classic Riso',label:'經典孔版',inks:['#2F4FA8','#F2583E','#1F2A44'],paper:'#F4EFE3'},
    {family:'Classic Riso',label:'經典孔版',inks:['#3255A4','#FF6C2F','#E8B21E'],paper:'#F7F2E7'},
    {family:'Japanese Retro',label:'日系復古',inks:['#2E5A47','#D9A21B','#3B3A36'],paper:'#EDE3CF'},
    {family:'Japanese Retro',label:'日系復古',inks:['#41624F','#C98C2A','#A34A3C'],paper:'#EFE6D2'},
    {family:'Pop Poster',label:'流行海報',inks:['#FF4F9A','#1F57C3','#121212'],paper:'#FFFFFF'},
    {family:'Pop Poster',label:'流行海報',inks:['#FF3E7F','#00A0C6','#FFD23F'],paper:'#FBFBF8'},
    {family:'Vintage Print',label:'老式印刷',inks:['#4A3326','#B6452F','#7A6A4F'],paper:'#EADCBF'},
    {family:'Vintage Print',label:'老式印刷',inks:['#3D2C22','#C25B3A','#5F7A6A'],paper:'#E9DCC2'},
    {family:'Independent Zine',label:'獨立刊物',inks:['#1E1E1E','#38D66B','#8C8C88'],paper:'#E6E3DA'},
    {family:'Independent Zine',label:'獨立刊物',inks:['#222222','#B8E02D','#E2402F'],paper:'#E4E0D5'},
    {family:'Soft Illustration',label:'柔和插畫',inks:['#7B6E8F','#F29A6B','#5B6F86'],paper:'#FBF4E6'},
    {family:'Soft Illustration',label:'柔和插畫',inks:['#6F6480','#F5A47C','#8FB3A3'],paper:'#FAF3E3'},
    {family:'Newspaper',label:'復古新聞紙',inks:['#3A3A3A','#8E2F2A','#585450'],paper:'#E3DED2'},
    {family:'Newspaper',label:'復古新聞紙',inks:['#2F2F2F','#9A3B30','#4B5563'],paper:'#DDD8CB'},
    {family:'Experimental',label:'實驗配色',inks:['#5B2A86','#F2C230','#1A9E8F'],paper:'#F3F1EA'},
    {family:'Experimental',label:'實驗配色',inks:['#E0218A','#00A651','#1B1B6F'],paper:'#F6F3EC'}
  ];
  // Picture effects (v0.6.135) belong to the picture, not to a plate, so a
  // state carries them once, where its mode keeps shared values. States with
  // no effect have no fx key and read as they did before.
  function fxOf(mode,state){
    const at=mode==='pair'?state&&state[0]:mode==='cmyk'?state&&state.fold:state;
    return at&&at.fx&&typeof at.fx==='object'?at.fx:null;
  }
  function withFx(mode,state,fx){
    const put=q=>{const {fx:_,...rest}=q;return fx?{...rest,fx:{...fx}}:rest;};
    return mode==='pair'?state.map(put):mode==='cmyk'?{...state,fold:put(state.fold||{})}:put(state);
  }
  const hexRGB=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  function lum(hex){
    const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
    const [r,g,b]=hexRGB(hex).map(lin);return .2126*r+.7152*g+.0722*b;
  }
  const contrastRatio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const multiply=(a,b)=>'#'+hexRGB(a).map((v,i)=>Math.round(v*hexRGB(b)[i]/255).toString(16).padStart(2,'0')).join('').toUpperCase();
  const distance=(a,b)=>{const x=hexRGB(a),y=hexRGB(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
  // Inks that read on the paper: enough contrast, and in Two Color a pair
  // whose overprint (Multiply) is darker than either ink and unlike both.
  function readable(inks,paper,min){return inks.filter(ink=>contrastRatio(ink,paper)>=min);}
  // Tone presets (v0.6.121): each palette family by name, in palette order.
  function toneList(){
    const out=[];
    for(const p of palettes)if(!out.some(t=>t.family===p.family))out.push({family:p.family,label:p.label,variants:palettes.filter(q=>q.family===p.family).length});
    return out;
  }
  // A family and variant pick that palette instead of a random one; the
  // random draw for the palette is then skipped.
  function colorize(mode,state,random,{paper,linkPaper=false,cmykStyles=[],family=null,variant=0}={}){
    const pool=family?palettes.filter(p=>p.family===family):null;
    const r=tools(random),palette=pool&&pool.length?pool[((variant%pool.length)+pool.length)%pool.length]:r.pick(palettes),sheetHex=linkPaper?palette.paper:paper;
    const name=palette.label;
    if(mode==='single'){
      const inks=readable(palette.inks,sheetHex,3);
      return {state:engine.settings({...state,ink:r.pick(inks.length?inks:[palette.inks[0]])}),paper:linkPaper?palette.paper:null,name};
    }
    if(mode==='pair'){
      let inks=readable(palette.inks,sheetHex,1.6);
      if(inks.length<2)inks=palette.inks.slice();
      let a=r.pick(inks),rest=inks.filter(ink=>ink!==a&&distance(ink,a)>90),b=r.pick(rest.length?rest:inks.filter(ink=>ink!==a));
      return {state:state.map((plate,i)=>engine.settings({...plate,ink:i?b:a})),paper:linkPaper?palette.paper:null,name,overprint:multiply(a,b)};
    }
    if(mode==='gradient'){
      // Dark, middle and light stops: the darkest ink, another ink, and a
      // light tone from the paper, so the map still runs dark to light.
      const sorted=palette.inks.slice().sort((x,y)=>lum(x)-lum(y));
      const light=lum(palette.paper)>lum(sorted[sorted.length-1])+.1?palette.paper:'#F6F1E6';
      const mid=r.pick(sorted.slice(1));
      return {state:engine.gradientSettings({...state,colors:[sorted[0],mid,light]}),paper:linkPaper?palette.paper:null,name};
    }
    // CMYK keeps its separation: four process inks from one of the presets.
    const styles=cmykStyles.filter(style=>style!==state.base);
    const style=r.pick(styles.length?styles:cmykStyles),inks=engine.cmykPreset(style).inks;
    return {state:{...clone(state),base:style,inks:state.inks.map((ink,i)=>engine.settings({...ink,ink:inks[i].ink}))},
      paper:linkPaper?palette.paper:null,name:style==='Newsprint'?'News':style};
  }

  // Favourites: named looks kept in UXP localStorage, any mode.
  const favoriteVersion=1,favoriteLimit=8;
  const modes=['single','pair','cmyk','gradient'];
  function validState(mode,state){
    if(!state||typeof state!=='object')return false;
    if(mode==='pair')return Array.isArray(state)&&state.length===2&&state.every(p=>p&&typeof p==='object'&&!Array.isArray(p));
    if(Array.isArray(state))return false;
    if(mode==='gradient')return Array.isArray(state.colors)&&state.colors.length===3;
    if(mode==='cmyk')return Array.isArray(state.inks)&&state.inks.length===4&&state.inks.every(ink=>ink&&typeof ink==='object');
    return true;
  }
  function validPaper(paper){
    if(!paper||typeof paper!=='object')return null;
    const hex=typeof paper.hex==='string'&&/^#[0-9A-F]{6}$/i.test(paper.hex)?paper.hex.toUpperCase():'#FFFFFF';
    // v1 stored stock descriptors. Resolve the ID against the installed
    // catalog for the loader's hash, dimensions and selected-chip identity.
    const id=typeof paper.stock==='string'?paper.stock:paper.stock?.id;
    const stock=engine.stocks.find(s=>s.id===id)||null;
    const num=(v,lo,hi,d)=>Number.isFinite(v)?clamp(Math.round(v),lo,hi):d;
    return {hex,stock,scale:num(paper.scale,25,400,100),strength:num(paper.strength,0,100,50),clear:paper.clear===true};
  }
  function readFavorites(text){
    let data;
    try{data=JSON.parse(text);}catch(_){return [];}
    // Version 1 holds {v, items}; anything else is ignored rather than trusted.
    if(!data||typeof data!=='object'||data.v!==favoriteVersion||!Array.isArray(data.items))return [];
    const out=[];
    for(const item of data.items){
      if(!item||typeof item!=='object'||!modes.includes(item.mode)||!validState(item.mode,item.state))continue;
      const name=typeof item.name==='string'&&item.name.trim()?item.name.trim().slice(0,24):'收藏';
      out.push({name,mode:item.mode,state:item.state,paper:validPaper(item.paper)});
      if(out.length>=favoriteLimit)break;
    }
    return out;
  }
  function writeFavorites(list){
    return JSON.stringify({v:favoriteVersion,items:list.slice(0,favoriteLimit).map(item=>({
      name:item.name,mode:item.mode,state:item.state,...(item.paper?{paper:item.paper}:{})}))});
  }

  // Built-in recipes (v0.6.107). A recipe is a read-only favourite that
  // ships with the plug-in: one mode, its whole state across the screen,
  // tone, texture and old sheet sections, plus a default paper stock. Other
  // stocks are chosen in PAPER as usual. It shares the favourite format and
  // loader, takes no favourite slot and leaves the output mode alone (no
  // `clear` key). The values are PRINT LAB's own derivations.
  const recipes=Object.freeze([{
    id:'postcard',name:'老明信片',en:'Aged Postcard',mode:'cmyk',base:'Vintage',black:76,vary:{spacing:[5.8,7.2]},
    // Levels from black 0.09 and white 0.93; the woven dot (v0.6.110)
    // replaces the v0.6.107 stand-in of 160% elliptical dots.
    plate:{blackPoint:23,whitePoint:237,dotShape:'woven'},
    // Vertical fold, torn edge, sun fade, mottle and dropout from Old Sheet;
    // speckle grain from Texture (scumming and hickeys, 18 + 10).
    fold:{fold:22,foldLayout:'vertical',torn:35,sun:15,mottle:25,dropout:12,scum:12,hickey:4},
    paper:{hex:'#E8DCC3',stock:'flute',scale:100,strength:38}
  },{
    // v0.6.108 style library, batch B1 (screens and printing). All values
    // are derived starting points.
    id:'vivid',name:'鮮豔平版',en:'Vivid Offset',mode:'cmyk',base:'Vivid',black:70,vary:{spacing:[4,5.2]},
    fold:{mottle:6},
    paper:{hex:'#FAEED2',stock:'ivory',scale:100,strength:30}
  },{
    // Vintage plates turned and shifted off register: colour fringes.
    id:'misprint',name:'復古套印',en:'Retro Misprint',mode:'cmyk',base:'Vintage',black:82,vary:{offset:[.6,1.5]},
    plate:{contrast:14},plates:[{angle:19,offsetX:5,offsetY:-1},{angle:71,offsetX:-4,offsetY:3},{angle:4,offsetX:2,offsetY:-4},{}],
    fold:{mottle:14,dropout:8},
    paper:{hex:'#E4DCCF',stock:'news',scale:100,strength:35}
  },{
    // Coarse Ben-Day style dots and a dense key plate for bold outlines.
    id:'comic',name:'漫畫網點',en:'Comic Pop',mode:'cmyk',base:'Graphic',black:100,vary:{spacing:[8,11]},
    plate:{spacing:9.5,contrast:38},plates:[{},{},{},{density:125,contrast:60}],
    fold:{simplify:45},
    paper:{hex:'#D9D2CB',stock:'news',scale:100,strength:40}
  },{
    // One coarse black screen with dirt and hickeys on newsprint.
    id:'zine',name:'影印小誌',en:'Zine',mode:'single',vary:{spacing:[6.5,9.5]},
    plate:{screen:'dot',spacing:8,angle:45,contrast:55,gamma:104,density:110,ink:'#1E1C1A'},
    fold:{fold:15,foldLayout:'cross',scum:24,hickey:12,dropout:12},
    paper:{hex:'#D9D2CB',stock:'news',scale:100,strength:55}
  },{
    // Two fluorescent grain plates, slightly off register, simplified shadows.
    id:'riso',name:'孔版雙色',en:'Riso Duotone',mode:'pair',base:'Pop',vary:{grainSize:[1.6,2.6],offset:[.5,2]},
    plate:{screen:'grain',grainSize:2,contrast:24},
    plates:[{ink:'#FF4F9A',contrast:10},{ink:'#109A9A',whitePoint:150,offsetX:2,offsetY:1}],
    fold:{mottle:10},
    paper:{hex:'#EFE7DD',stock:'handmade',scale:100,strength:55}
  },{
    // Fine dots, a deep vertical crease, a light torn edge and sun fade.
    id:'poster',name:'摺疊海報',en:'Folded Poster',mode:'cmyk',base:'Classic',black:100,vary:{spacing:[4.4,6]},
    plate:{spacing:5},
    fold:{fold:70,foldLayout:'vertical',torn:15,sun:30},
    paper:{hex:'#FAEED2',stock:'ivory',scale:100,strength:60}
  },{
    // v0.6.109 Mezzotint: the Grain screen already prints random specks
    // whose density follows the tone continuously, dense in the shadows and
    // sparse in the highlights. Fine specks, deep shadows, dense black ink.
    id:'mezzotint',name:'凹版網點',en:'Mezzotint',mode:'single',vary:{grainSize:[1,1.6]},
    plate:{screen:'grain',grainSize:1.2,contrast:26,gamma:96,density:106,ink:'#141210'},
    fold:{},
    paper:{hex:'#F1E4C8',stock:'ivory',scale:100,strength:40}
  },{
    // v0.6.112 Gradient halftone: coarse dots that grow to solid towards
    // the bottom of the document and open up towards the top.
    id:'gradient',name:'漸變網點',en:'Gradient Halftone',mode:'single',vary:{spacing:[7.5,11]},
    plate:{screen:'dot',spacing:9,angle:45,contrast:35,gamma:95,density:105,ink:'#22324A',gradient:40,gradientAngle:90},
    fold:{},
    paper:{hex:'#F0EEEF',stock:'woodfree',scale:100,strength:35}
  },{
    // v0.6.114 Overprint: two inks of your choice printed over each other.
    // Where both plates print, the inks multiply on the paper, as in Two
    // Color; coarse dots, a little misregistration, paper grain.
    id:'overprint',name:'雙墨套印',en:'Overprint',mode:'pair',base:'Classic',vary:{spacing:[7.5,11],offset:[.5,1.8]},
    plate:{screen:'dot',spacing:9,contrast:15},
    plates:[{ink:'#F0642A'},{ink:'#1F3A68',whitePoint:150,offsetX:3,offsetY:2}],
    fold:{mottle:6},
    paper:{hex:'#F3EEE4',stock:'offset',scale:100,strength:50}
  },{
    // v0.6.115 Letterpress: one solid ink pressed into soft cotton stock.
    // Hollow solids push the ink to the edges as a squeezed rim, a little
    // bleed rounds them, and a strong paper grain stands in for the bite.
    // v0.6.119: Impression 60 presses the forme into the stock.
    id:'letterpress',name:'凸版壓印',en:'Letterpress',mode:'single',vary:{threshold:[105,140]},
    plate:{screen:'threshold',threshold:120,localContrast:45,localRadius:16,contrast:20,ink:'#A3262A'},
    fold:{hollow:35,bleed:15,mottle:8,impress:60,simplify:50},
    paper:{hex:'#F4EFE6',stock:'cold',scale:100,strength:80}
  },{
    // v0.6.115 Hand stamp: vermilion ink with uneven coverage, dropout and
    // spread edges on handmade paper. v0.6.117: the dropout gathers at the
    // rim (Edge Loss 50), with a little left over the whole face.
    id:'stamp',name:'手工印章',en:'Hand Stamp',mode:'single',vary:{threshold:[110,140]},
    plate:{screen:'threshold',threshold:125,localContrast:45,localRadius:16,contrast:30,ink:'#C8352B'},
    fold:{edgeLoss:50,dropout:10,mottle:22,bleed:25,simplify:50},
    paper:{hex:'#EFE7DD',stock:'handmade',scale:100,strength:60}
  },{
    // v0.6.118 Canvas print: one navy ink pulled through a screen onto a
    // tote bag. The weave pushes the ink about and starves the hollows
    // between threads; the Canvas stock shows the same weave.
    id:'canvas',name:'帆布印刷',en:'Canvas Print',mode:'single',vary:{threshold:[110,145]},
    plate:{screen:'threshold',threshold:128,localContrast:45,localRadius:16,contrast:25,ink:'#26324D'},
    fold:{fabric:75,mottle:8,edgeLoss:15,simplify:50},
    paper:{hex:'#E6DDCB',stock:'canvas',scale:100,strength:75}
  },{
    // v0.6.122 Expired film: a faded colour snapshot, its grain picked up
    // by four-colour dots, the corners sun-bleached on ivory stock.
    id:'expired',name:'過期底片',en:'Expired Film',mode:'cmyk',base:'Vintage',black:80,vary:{spacing:[4.5,6]},
    plate:{spacing:5,contrast:10,gamma:105},
    fold:{film:70,sun:25,mottle:15},
    paper:{hex:'#F3E7CF',stock:'ivory',scale:100,strength:35}
  },{
    // v0.6.122 Black-and-white film: a grainy print screened with fine
    // round dots in one near-black ink on smooth stock.
    id:'bwfilm',name:'黑白底片',en:'B&W Film',mode:'single',vary:{spacing:[3.8,5.5]},
    plate:{screen:'dot',spacing:4.5,angle:45,contrast:30,gamma:95,ink:'#1B1B1B'},
    // Film Grain rides with the textures, so a recipe sets it in every mode.
    fold:{film:75},
    paper:{hex:'#F2F0EC',stock:'woodfree',scale:100,strength:30}
  },{
    // v0.6.123 Woodcut: line screen stripes that turn with the picture's
    // contours, each growing from one edge, in warm black on handmade paper.
    id:'woodcut',name:'版畫線條',en:'Woodcut',mode:'single',vary:{spacing:[4.6,6.4]},
    plate:{screen:'line',spacing:5.4,angle:45,engrave:100,lineEdge:40,contrast:40,ink:'#201A16'},
    fold:{simplify:45},
    paper:{hex:'#EFE6D6',stock:'handmade',scale:100,strength:45}
  },{
    // v0.6.125 Embroidery: dashed stripes that follow the contours become
    // rows of satin stitches, each rounded like a strand of thread, on canvas.
    // Two threads since v0.6.134: ochre through the mid tones, wine red in
    // the shadows, so the dark shapes are stitched solid over the light ones.
    id:'embroidery',name:'刺繡',en:'Embroidery',mode:'pair',base:'Classic',vary:{spacing:[5.4,7]},
    plate:{screen:'line',spacing:6,angle:45,engrave:100,dash:30,thread:80,density:100},
    plates:[{ink:'#E39A2E',gamma:55,contrast:62,maxInk:92},{ink:'#6E1A2A',gamma:200,contrast:78,maxInk:94}],
    fold:{simplify:60},
    paper:{hex:'#E6DDCB',stock:'canvas',scale:100,strength:60}
  },{
    // v0.6.127 Screen print: two flat inks, each a threshold plate cut at
    // its own level, so the picture falls into three tones: both inks in the
    // shadows, the orange alone in the mid tones, bare stock in the lights.
    // A little misregistration, uneven pulls and worn edges on rough stock.
    id:'screenprint',name:'網版平塗',en:'Screen Print',mode:'pair',base:'Classic',vary:{thresholdShift:[-15,15],offset:[.5,1.8]},
    plate:{screen:'threshold'},
    plates:[{ink:'#23324A',threshold:80},{ink:'#E8653A',threshold:190,offsetX:2,offsetY:1}],
    fold:{mottle:6,edgeLoss:10,simplify:55},
    paper:{hex:'#F0EEEC',stock:'rough',scale:100,strength:45}
  },{
    // v0.6.128 Contour engraving: line stripes that run parallel to every
    // edge between four tone bands, like a map's contour lines, in deep
    // blue ink on matte woodfree stock. At angle 0 a line is printed on every
    // edge itself, which draws the shape (v0.6.134); at 45 the edges fell in
    // the gap and showed as white rims.
    id:'contour',name:'輪廓線刻',en:'Contour Engraving',mode:'single',vary:{spacing:[5,6.8]},
    plate:{screen:'line',spacing:5.8,angle:0,contour:30,contrast:45,gamma:90,maxInk:86,ink:'#1F2A44'},
    fold:{simplify:70},
    paper:{hex:'#F0EEEF',stock:'woodfree',scale:100,strength:30}
  },{
    // v0.6.129 Cyanotype: Prussian blue in a fine random grain, brushed on
    // by hand, so the coating thins and starves towards its edges, on cold
    // pressed watercolour paper.
    id:'cyanotype',name:'藍曬',en:'Cyanotype',mode:'single',vary:{grainSize:[1.2,1.8]},
    plate:{screen:'grain',grainSize:1.4,contrast:20,gamma:95,ink:'#1F4E8C'},
    fold:{mottle:12,edgeLoss:12},
    paper:{hex:'#F2EEE6',stock:'cold',scale:100,strength:55}
  },{
    // v0.6.129 Etching, redrawn in v0.6.134 as two passes of the needle in
    // one warm black: fine lines that follow the form, then straight lines
    // across them in the shadows only. A light plate tone stays on the wiped
    // plate, on hot pressed cotton paper.
    id:'etching',name:'銅版蝕刻',en:'Etching',mode:'pair',base:'Classic',vary:{spacing:[4,5.4]},
    plate:{screen:'line',spacing:4.6,ink:'#2A221C'},
    plates:[{engrave:100,angle:30,contrast:15,gamma:112,maxInk:70,density:88},{angle:120,contrast:40,gamma:190,maxInk:75,density:100}],
    fold:{scum:14,mottle:4,simplify:15},
    paper:{hex:'#F3F0E6',stock:'hot',scale:100,strength:40}
  },{
    // v0.6.129 Pop art: the four process plates cut flat at one level each,
    // so the picture falls into a handful of bold colour blocks. Magenta is
    // a dot plate stretched between two shares of the picture (share), so it
    // runs from solid red through dots to clean yellow (v0.6.134).
    id:'popart',name:'普普色塊',en:'Pop Art',mode:'cmyk',base:'Vivid',black:100,vary:{thresholdShift:[-20,20]},
    plate:{screen:'threshold',threshold:128},
    plates:[{ink:'#1FA7C9',threshold:90},{ink:'#F0386B',screen:'dot',spacing:9,contrast:0,gamma:100,share:[.12,.62]},{ink:'#FFD21F',threshold:170},{ink:'#1B1A2E',threshold:75}],
    fold:{simplify:60},
    paper:{hex:'#FBF6EA',stock:'woodfree',scale:100,strength:20}
  },{
    // v0.6.135 Chromatic print: red and blue light pulled apart before the
    // separation, so every edge prints with a cyan and a red fringe in dots.
    id:'chroma',name:'色散印刷',en:'Chromatic Print',mode:'cmyk',base:'Vivid',black:80,vary:{spacing:[4.6,6.4]},
    plate:{spacing:5.4,contrast:14},
    fold:{mottle:5},fx:{shift:13,shiftAngle:12,shiftSoft:15},
    paper:{hex:'#F7F4EC',stock:'woodfree',scale:100,strength:30}
  },{
    // v0.6.136 CRT: a colour tube photographed close. Four continuous plates
    // in pure process inks print the effect's own light and colour exactly.
    id:'crt',name:'CRT 螢幕',en:'CRT Screen',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{scan:72,scanPitch:6,mask:45,maskPitch:6,bloom:40,decay:18,bend:35,vignette:45,fxContrast:8,fxSat:115},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.137 Glitch: a frame that lost its place, bands and blocks slid
    // aside with their colours pulled apart, in clean continuous plates.
    id:'glitch',name:'故障切片',en:'Glitch Slices',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{glitch:52,glitchBand:38,glitchBlocks:42,glitchColor:70,shift:4,shiftSoft:0,fxContrast:10,fxSat:115},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.138 Photocopier: the Xerox screen fed a page with an open lid, a
    // scratched glass and loose toner. The effect sits under the copying, so
    // each generation hardens the dirt with the picture.
    id:'copier',name:'影印機',en:'Photocopier',mode:'single',
    plate:{screen:'xerox',copyGen:2,copyDark:46,copySpeck:22,contrast:24,ink:'#1B1B1D'},
    fold:{simplify:12},fx:{copySpecks:58,copyStreak:50,copyBand:35,copyEdge:62},
    paper:{hex:'#F1F0EB',stock:'offset',scale:100,strength:35}
  },{
    // v0.6.138 Scanner noise: the page moved while the lamp passed. Rows
    // slip, the sensor adds coloured noise, and fine dots print it.
    id:'scanner',name:'掃描噪聲',en:'Scanner Noise',mode:'cmyk',base:'Classic',black:100,vary:{spacing:[4,5.2]},
    plate:{spacing:4.4,contrast:10},
    fold:{},fx:{copySlip:75,copyNoise:55,copyBand:55,copyStreak:38,shift:3,shiftSoft:0},
    paper:{hex:'#F4F2EC',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.139 Motion smear: a long exposure in warm and cool dots.
    id:'smear',name:'拖影',en:'Motion Smear',mode:'cmyk',base:'Vivid',black:70,vary:{spacing:[4.4,5.6]},
    plate:{spacing:4.8,contrast:12},
    fold:{},fx:{smear:110,smearAngle:8,smearGhost:30,smearKeep:58,fxSat:120},
    paper:{hex:'#FAF6EC',stock:'ivory',scale:100,strength:25}
  },{
    // v0.6.140 Prism: spectrum rims, two displaced facets and a rainbow arc.
    id:'prism',name:'稜鏡',en:'Prism',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{film:18},fx:{prism:62,prismGhost:45,prismHalo:42,fxContrast:6},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.141 Reeded glass: the picture behind rolled ribs, printed in one
    // deep green and one warm ink through fine dots.
    id:'reeded',name:'條紋玻璃',en:'Reeded Glass',mode:'cmyk',base:'Vivid',black:75,vary:{spacing:[4,5]},
    plate:{spacing:4.4,contrast:12},
    fold:{},fx:{glass:72,glassType:'reed',glassPitch:40,glassLight:55},
    paper:{hex:'#F6F4EE',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.142 Wave warp: the picture drawn on water, in two-colour lines.
    id:'wave',name:'波浪扭曲',en:'Wave Warp',mode:'cmyk',base:'Graphic',black:90,vary:{spacing:[6,8]},
    plate:{spacing:6.8,contrast:24},
    fold:{simplify:15},fx:{warp:92,warpType:'wave',warpScale:130},
    paper:{hex:'#F5EFDF',stock:'news',scale:100,strength:30}
  },{
    // v0.6.143 Neon: the picture at night, its outlines bent in glass tubes
    // of four sign colours (redrawn in v0.6.160).
    id:'neon',name:'霓虹光暈',en:'Neon Glow',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{neon:100,neonLines:62,fxSat:140},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.147 Arcade monitor: coarse lines, a slot mask and loud colour.
    id:'arcade',name:'街機螢幕',en:'Arcade Monitor',cat:'screen',tags:'電視 街機 遊戲 復古 映像管 tv crt retro game',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{simplify:20},fx:{scan:88,scanPitch:9,mask:68,maskType:'slot',maskPitch:9,bloom:45,bend:12,vignette:25,fxSat:165,fxContrast:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.148 Green terminal: one long-lived phosphor and its afterglow.
    id:'terminal',name:'綠色終端',en:'Green Terminal',cat:'screen',tags:'終端機 電腦 綠光 單色螢幕 駭客 crt monitor',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{phosphor:'green',trail:60,scan:66,scanPitch:6,bloom:45,bend:35,vignette:50,fxContrast:26},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.148 Amber terminal: the same tube in amber.
    id:'amber',name:'琥珀終端',en:'Amber Terminal',cat:'screen',tags:'終端機 電腦 琥珀 橘光 單色螢幕 crt monitor',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{phosphor:'amber',trail:60,scan:66,scanPitch:6,bloom:45,bend:35,vignette:50,fxContrast:26},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.149 Home video tape: smeared colour, pale rims, a torn last inch.
    id:'vhs',name:'家用錄影帶',en:'Home Video Tape',cat:'screen',tags:'電視 錄影帶 家庭錄影 復古 80 年代 tv tape',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{vhsChroma:78,vhsEdge:55,vhsJitter:28,vhsHead:60,vhsDrop:24,scan:26,scanPitch:5,fxSat:125},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.149 Bad tracking: the same tape after too many plays.
    id:'tracking',name:'追蹤不良',en:'Bad Tracking',cat:'screen',tags:'電視 錄影帶 雜訊 壞掉 tv tape noise',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{vhsChroma:85,vhsEdge:50,vhsJitter:68,vhsTrack:88,vhsHead:80,vhsDrop:55,scan:26,scanPitch:5,fxSat:80,fxContrast:-8},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.150 Weak signal: ghosts, snow, a slipped frame and washed colour.
    id:'aerial',name:'弱訊號電視',en:'Weak Signal',cat:'screen',tags:'電視 天線 雪花 重影 訊號 雜訊 tv static snow',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{snow:34,airGhost:36,airRoll:24,airHum:55,scan:36,scanPitch:6,bend:25,vignette:35,fxSat:42,fxContrast:-6},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.151 Early colour set: dots, loud colour and guns that miss.
    id:'colortv',name:'早期彩電',en:'Early Color TV',cat:'screen',tags:'電視 復古 圓點 彩色 60 年代 tv crt retro',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{converge:6,mask:66,maskType:'dot',maskPitch:8,scan:22,scanPitch:6,bloom:50,bend:60,vignette:68,fxSat:195},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.152 Security camera: few pixels, torn fields, grey-green light.
    id:'cctv',name:'監視畫面',en:'Security Camera',cat:'screen',tags:'電視 監視器 攝影機 低解析 黑白 surveillance',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{camCell:4,camLace:7,camStamp:80,copyNoise:34,scan:30,scanPitch:4,vignette:58,bend:14,fxSat:10,fxContrast:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.153 Terminal ASCII: one continuous plate, so ink is the dark
    // glass and paper the light of the letters; both can be recoloured.
    id:'ascii',name:'終端 ASCII',en:'Terminal ASCII',cat:'text',tags:'ascii 字元 文字 終端機 電腦 terminal',mode:'single',
    plate:{screen:'tone',contrast:0,density:100,ink:'#0A1210'},
    fold:{},fx:{glyph:'ascii',glyphCell:11,glyphPen:135,fxContrast:26},
    paper:{hex:'#D8F5E3',stock:null,scale:100,strength:0}
  },{
    // v0.6.154 Braille art: eight dots a cell in one blue on cream paper.
    id:'braille',name:'點字藝術',en:'Braille Art',cat:'text',tags:'點字 盲文 圓點 點陣 dots',mode:'single',
    plate:{screen:'tone',contrast:0,density:100,ink:'#1D2B53'},
    fold:{},fx:{glyph:'braille',glyphCell:14,glyphGround:'paper',fxContrast:18},
    paper:{hex:'#F6EFDD',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.155 BBS blocks: shades, halves and sixteen colours.
    id:'bbs',name:'BBS 方塊',en:'BBS Blocks',cat:'text',tags:'bbs 方塊 像素 16 色 ansi 電腦',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{glyph:'block',glyphInk:'ansi',glyphCell:14,fxSat:135,fxContrast:12},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.156 Digital rain: columns of falling zeros and ones on a green phosphor
    // (redrawn in v0.6.160).
    id:'rain',name:'數字雨',en:'Digital Rain',cat:'text',tags:'數字雨 駭客 01 二進位 片假名 綠色 矩陣 matrix code',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{glyph:'rain',rainSet:'binary',glyphCell:12,glyphWide:74,glyphPen:185,rain:85,phosphor:'green',trail:22,bloom:40,scan:24,fxContrast:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.157 Word fill: the user's own words set over and over, heavier
    // where the picture is dark.
    id:'words',name:'文字填充',en:'Word Fill',cat:'text',tags:'文字 自訂 排字 名字 填充 typography',mode:'single',
    plate:{screen:'tone',contrast:0,density:100,ink:'#B3261E'},
    fold:{},fx:{glyph:'text',glyphGround:'paper',glyphCell:10,glyphWide:58,glyphPen:115,fxContrast:38},
    paper:{hex:'#F7F1E3',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.158 Colour ASCII: every letter in the colour of its cell.
    id:'colorascii',name:'彩色 ASCII',en:'Color ASCII',cat:'text',tags:'ascii 字元 文字 彩色 color',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{glyph:'ascii',glyphInk:'own',glyphCell:12,glyphPen:165,fxContrast:14,fxSat:130},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.161 Vinyl Rings: One spiral groove from the middle, thicker where the
    // picture is dark.
    id:'vinyl',name:'同心圓線',en:'Vinyl Rings',cat:'print',tags:'唱片 同心圓 圓圈 線條 雕刻 circle concentric',mode:'single',vary:{},
    plate:{screen:'circle',spacing:6.4,arms:1,contrast:26,gamma:96,ink:'#17324D'},
    fold:{simplify:10},
    paper:{hex:'#F4E9D2',stock:'ivory',scale:100,strength:30}
  },{
    // v0.6.161 Sun Rays: Two inks of rays from a low centre, as on old matchbox
    // labels.
    id:'sunray',name:'放射光芒',en:'Sun Rays',cat:'print',tags:'放射線 光芒 日出 昭和 復古 海報 rays',mode:'pair',base:'Sunset',
    plate:{screen:'ray',rays:260,centerX:50,centerY:62,contrast:34},plates:[{ink:'#F2B632',gamma:82,density:108,angle:0},{ink:'#B9281F',gamma:140,contrast:46,angle:0.5}],
    fold:{simplify:12},
    paper:{hex:'#F7EBD3',stock:'news',scale:100,strength:35}
  },{
    // v0.6.161 Dotwork: Hand-set dots, never on a grid, dense in the dark.
    id:'dotwork',name:'點描插畫',en:'Dotwork',cat:'print',tags:'點描 刺青 細點 手工 插畫 stipple tattoo',mode:'single',
    plate:{screen:'stipple',spacing:4.2,stippleSize:118,contrast:30,gamma:92,ink:'#1B1A1F'},
    fold:{},
    paper:{hex:'#F6F1E6',stock:'hot',scale:100,strength:35}
  },{
    // v0.6.161 Thermal Receipt: A till printer with a few dead dots and a fading
    // band.
    id:'receipt',name:'感熱收據',en:'Thermal Receipt',cat:'print',tags:'感熱紙 收據 發票 標籤 點陣 條碼 thermal',mode:'single',
    plate:{screen:'thermal',ditherCell:3,ditherPattern:'floyd',fade:42,streaks:46,contrast:22,ink:'#2B2A33'},
    fold:{},
    paper:{hex:'#F5F3EC',stock:'offset',scale:100,strength:22}
  },{
    // v0.6.161 Glass Brick: Square glass bricks, each a lens of its own.
    id:'brick',name:'玻璃磚',en:'Glass Brick',cat:'optic',tags:'玻璃 方格 折射 磚 glass block',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{glass:78,glassType:'block',glassPitch:46,glassLight:70,fxSat:118,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.161 Frosted Glass: Seen through sandblasted glass, in fine dots.
    id:'frosted',name:'霧面玻璃',en:'Frosted Glass',cat:'optic',tags:'玻璃 毛玻璃 霧 顆粒 柔和 frosted',mode:'cmyk',base:'Vivid',black:70,vary:{spacing:[3.8,4.8]},
    plate:{spacing:4.2,contrast:14},
    fold:{},fx:{glass:66,glassType:'frost',glassPitch:30,glassLight:46,fxSat:125},
    paper:{hex:'#F8F6F0',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.162 Oil Paint: Three brushes along the forms, with the light on their
    // ridges.
    id:'oil',name:'油畫',en:'Oil Paint',cat:'art',tags:'油彩 筆觸 厚塗 畫布 印象派 painting canvas',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'oil',artSize:135,artDetail:60,artDepth:55,fxSat:122,fxContrast:6},
    paper:{hex:'#FFFFFF',stock:'canvas',scale:100,strength:30}
  },{
    // v0.6.162 Watercolour: Calm washes with darker rims on bare-edged paper.
    id:'watercolor',name:'水彩',en:'Watercolour',cat:'art',tags:'水彩 渲染 手繪 插畫 留白 painting',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'water',artDetail:40,artDepth:58,artEdge:50,fxSat:112},
    paper:{hex:'#FFFFFF',stock:'cold',scale:100,strength:45}
  },{
    // v0.6.162 Ink Wash: Diluted ink pooled in broad shapes, outlines in heavier
    // ink.
    id:'inkwash',name:'水墨',en:'Ink Wash',cat:'art',tags:'水墨 國畫 書法 墨 宣紙 山水 sumi ink',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'wash',artDetail:55,artDepth:60,artEdge:55},
    paper:{hex:'#FBF7EC',stock:'handmade',scale:100,strength:40}
  },{
    // v0.6.162 Crayon: Eighteen plain sticks of wax on toothed school paper.
    id:'crayon',name:'蠟筆畫',en:'Crayon',cat:'art',tags:'蠟筆 油性粉彩 粉彩 童趣 塗鴉 圖畫紙 pastel',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'crayon',artSize:115,artDetail:55,fxSat:115},
    paper:{hex:'#FFFFFF',stock:'school',scale:100,strength:35}
  },{
    // v0.6.162 Pencil Sketch: Outlines, then hatching in up to four directions.
    id:'pencil',name:'鉛筆素描',en:'Pencil Sketch',cat:'art',tags:'鉛筆 素描 手繪 線稿 灰 graphite drawing',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'pencil',artDetail:60},
    paper:{hex:'#FFFFFF',stock:'fine',scale:100,strength:40}
  },{
    // v0.6.162 Coloured Pencil: The same drawing with the picture's own colours
    // in the box.
    id:'colorpencil',name:'色鉛筆',en:'Coloured Pencil',cat:'art',tags:'色鉛筆 手繪 插畫 柔和 drawing',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{art:'pencil',artColor:'own',artDetail:62,artSize:110,fxSat:112},
    paper:{hex:'#FFFFFF',stock:'fine',scale:100,strength:40}
  },{
    // v0.6.163 Mosaic Tiles: Square glass tiles set by hand in pale mortar.
    id:'tiles',name:'馬賽克磁磚',en:'Mosaic Tiles',cat:'craft',tags:'磁磚 馬賽克 浴室 復古 拼貼 mosaic',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'tile',cutSize:40,cutGap:45,cutMove:60,cutThick:58,fxSat:120,fxContrast:14},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.163 Stained Glass: Pure panes cut along the forms, held in lead.
    id:'stained',name:'彩繪玻璃',en:'Stained Glass',cat:'craft',tags:'玻璃 教堂 鉛條 彩色 花窗 window',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'stain',cutSize:38,cutGap:52,cutThick:60},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.163 Shattered Glass: Long splinters round one blow, each off its
    // place.
    id:'shatter',name:'碎玻璃',en:'Shattered Glass',cat:'craft',tags:'玻璃 破裂 裂痕 碎片 broken shards',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'shard',cutSize:52,cutGap:42,cutMove:52,cutThick:55,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.163 Layered Paper: Six sheets of plain paper, darker ones on top.
    id:'papercut',name:'剪紙層疊',en:'Layered Paper',cat:'craft',tags:'剪紙 紙雕 層次 陰影 色塊 papercut',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'sheets',cutSize:36,cutThick:60,fxSat:112,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.163 Torn Collage: The same picture on several papers, torn across and
    // pasted.
    id:'collage',name:'撕紙拼貼',en:'Torn Collage',cat:'craft',tags:'撕紙 拼貼 報紙 普普 雜誌 紅藍黃 collage',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'torn',cutSize:58,cutGap:48,cutMove:36,cutThick:58,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.163 Woven Paper: A colour print and a blue one, cut in strips and
    // woven.
    id:'weave',name:'編織紙條',en:'Woven Paper',cat:'craft',tags:'編織 紙條 格子 手工 交錯 woven',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'weave',cutSize:46,cutGap:30,cutMove:30,cutThick:55,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.163 Sliced Strips: A colour print and a red one, cut upright and slid
    // along.
    id:'strips',name:'切條拼貼',en:'Sliced Strips',cat:'craft',tags:'切條 條紋 錯位 紅 雙版 拼貼 slices',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'strips',cutSize:46,cutGap:34,cutMove:48,cutThick:52,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.177 Fuse Beads: Round plastic beads on a board, in few colours.
    id:'beads',name:'拼豆',en:'Fuse Beads',cat:'craft',tags:'拼豆 豆豆 像素 手作 童趣 貼紙 perler hama',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'bead',cutSize:38,cutGap:35,cutThick:60,fxSat:125,fxContrast:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.177 Cross Stitch: Crossed threads on evenweave cloth.
    id:'crossstitch',name:'十字繡',en:'Cross Stitch',cat:'craft',tags:'十字繡 刺繡 繡布 手作 賀卡 節慶 needlework',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'cross',cutSize:42,cutGap:42,cutThick:55,fxSat:125,fxContrast:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.177 Knitted Wool: Rows of V stitches in a few yarns.
    id:'knit',name:'針織毛衣',en:'Knitted Wool',cat:'craft',tags:'針織 毛衣 毛線 冬天 聖誕 溫暖 sweater jumper',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{cut:'knit',cutSize:36,cutGap:30,cutThick:60,fxSat:120,fxContrast:18},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.164 Light Leak: Edges burnt by stray light on warm film.
    id:'lightleak',name:'漏光底片',en:'Light Leak',cat:'film',tags:'漏光 底片 燒片 橘紅 夏天 lomo burn',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{film:30},fx:{leak:84,dust:22,fxSat:112,fxContrast:-4},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.164 Scratched Reel: A silent film after a few hundred showings.
    id:'oldreel',name:'刮傷老片',en:'Scratched Reel',cat:'film',tags:'老電影 刮痕 灰塵 黑白 默片 cinema damaged',mode:'single',
    plate:{screen:'tone',contrast:6,density:100,ink:'#1E1712'},
    fold:{film:42},fx:{dust:100,vignette:62,copyBand:22,fxContrast:14},
    paper:{hex:'#EFE3C6',stock:null,scale:100,strength:0}
  },{
    // v0.6.164 Bokeh Lights: Out-of-focus lamps round a sharp middle.
    id:'bokeh',name:'散景光點',en:'Bokeh Lights',cat:'optic',tags:'散景 光斑 夜景 夢幻 燈光 聖誕 bokeh',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{bokeh:76,glow:24,glowLevel:170,fxSat:112},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.164 Rainy Window: A misted pane; every drop shows the street upside
    // down.
    id:'raindrops',name:'雨窗',en:'Rainy Window',cat:'optic',tags:'雨滴 玻璃 水珠 霧 窗戶 rain',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{drops:66,fxSat:110,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.164 Zoom Burst: The lens zoomed while the shutter was open.
    id:'burst',name:'放射爆衝',en:'Zoom Burst',cat:'optic',tags:'放射 速度 爆炸 動感 變焦 zoom',mode:'cmyk',base:'Vivid',black:75,vary:{spacing:[4.2,5.4]},
    plate:{spacing:4.6,contrast:14},
    fold:{},fx:{zoom:84,fxSat:128,fxContrast:8},
    paper:{hex:'#FAF6EC',stock:'ivory',scale:100,strength:25}
  },{
    // v0.6.164 Focus Lines: Ink wedges from the edges of a comic panel over
    // dots.
    id:'focus',name:'漫畫集中線',en:'Focus Lines',cat:'print',tags:'漫畫 集中線 速度線 網點 日漫 manga',mode:'cmyk',base:'Vivid',black:90,vary:{spacing:[6,8]},
    plate:{spacing:6.6,contrast:30},
    fold:{simplify:26},fx:{focus:78,fxSat:135,fxContrast:14},
    paper:{hex:'#F6F0E0',stock:'news',scale:100,strength:30}
  },{
    // v0.6.165 Heat Camera: Warm where the picture is light, violet where it is
    // dark.
    id:'heat',name:'熱感應',en:'Heat Camera',cat:'film',tags:'熱像 溫度 紫 橘 紅外線 thermal camera',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{map:'heat',fxContrast:10},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.165 Holographic Foil: The picture pressed into rainbow foil.
    id:'foil',name:'鐳射箔',en:'Holographic Foil',cat:'optic',tags:'雷射 鐳射 彩虹 貼紙 燙箔 全息 hologram',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{map:'foil',fxContrast:12},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.165 Pocket Console: Four greens on a small dot-matrix screen.
    id:'pocket',name:'掌上遊戲機',en:'Pocket Console',cat:'screen',tags:'遊戲機 掌機 像素 綠 4 階 復古 game pixel',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{map:'pocket',fxContrast:10},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.165 Psychedelic Poster: Soft light and dark cut into stripes of loud
    // colour.
    id:'bands',name:'迷幻海報',en:'Psychedelic Poster',cat:'print',tags:'迷幻 60 年代 色帶 流動 海報 acid sixties',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{mottle:6},fx:{map:'bands',fxContrast:-12},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:30}
  },{
    // v0.6.165 Batik: Dyed cloth: wax lines between flat blues, fine cracks.
    id:'batik',name:'蠟染',en:'Batik',cat:'craft',tags:'蠟染 藍染 布料 裂紋 民藝 indigo fabric',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{map:'batik'},
    paper:{hex:'#FFFFFF',stock:'canvas',scale:100,strength:45}
  },{
    // v0.6.166 Three-Ink Echo: Printed three times, each ink larger and further
    // off.
    id:'triple',name:'三色疊影',en:'Three-Ink Echo',cat:'print',tags:'疊影 殘影 三色 套疊 青洋紅黃 echo overprint',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{mottle:6},fx:{echo:52,echoAngle:18},
    paper:{hex:'#FFFFFF',stock:'woodfree',scale:100,strength:30}
  },{
    // v0.6.166 Instant Print: Faded colour in a white instant print.
    id:'instant',name:'拍立得',en:'Instant Print',cat:'film',tags:'拍立得 相紙 白框 復古 快照 polaroid frame',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{film:16},fx:{frame:'instant',leak:14,fxSat:78,fxContrast:-10,fxGamma:108},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.166 Postage Stamp: A line-engraved stamp with its perforations on an
    // album page.
    id:'postage',name:'郵票',en:'Postage Stamp',cat:'print',tags:'郵票 齒孔 線條 雕刻 信封 集郵 stamp',mode:'single',
    plate:{screen:'line',spacing:4.4,angle:20,engrave:70,contrast:26,ink:'#1C5A4A'},
    fold:{},fx:{frame:'stamp',frameSize:50},
    paper:{hex:'#F6F0DF',stock:'woodfree',scale:100,strength:25}
  },{
    // v0.6.166 Film Strip: One frame of black-and-white film, holes and all.
    id:'filmstrip',name:'底片格',en:'Film Strip',cat:'film',tags:'底片 齒孔 印樣 黑白 相機 contact sheet',mode:'single',
    plate:{screen:'tone',contrast:12,density:100,ink:'#141213'},
    fold:{film:34},fx:{frame:'film',dust:20},
    paper:{hex:'#F4F1E8',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Scope Lines: Upright lines pushed aside by the light, from blue
    // to lime.
    id:'scope',name:'聲波線',en:'Scope Lines',cat:'lite',tags:'聲波 波形 螢光 藍 綠 示波器 調變 modulation waveform',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'scope',litePower:55,glow:26,glowLevel:110,glowRadius:12},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Pink Pulse: White-hot threads in a pink glow, broken into sparks
    // at the edges.
    id:'pulse',name:'粉紅脈衝',en:'Pink Pulse',cat:'lite',tags:'脈衝 波紋 粉紅 發光 線條 調變 modulation glow',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'pulse',litePower:58,glow:44,glowLevel:80,glowRadius:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Dusk Waves: Lying threads, orange in the shade and violet in the
    // light.
    id:'flux',name:'橘紫波線',en:'Dusk Waves',cat:'lite',tags:'波浪 橘 紫 兩色 抖色 發光 vaporwave',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'flux',litePower:55,glow:40,glowLevel:80,glowRadius:14},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Ember Ridges: Sections through the picture in fire, with sparks
    // above.
    id:'ridge',name:'熾熱脊線',en:'Ember Ridges',cat:'lite',tags:'脊線 山脈 火 橘紅 火花 等高線 ridge terrain',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'ridge',litePower:52,glow:46,glowLevel:70,glowRadius:14},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Lamp Dots: Warm white lamps sized by the light, a few of them
    // sparkling.
    id:'lamps',name:'發光燈點',en:'Lamp Dots',cat:'lite',tags:'燈泡 圓點 點陣 星光 白 骷髏 led halftone',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'led',litePower:55,glow:42,glowLevel:90,glowRadius:14},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Colour Lamp Wall: The same wall lit in the colours of the
    // picture.
    id:'lampwall',name:'彩色燈牆',en:'Colour Lamp Wall',cat:'lite',tags:'led 燈牆 彩色 演唱會 舞台 看板 display',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'led',liteInk:'source',litePower:75,liteSize:115,glow:44,glowLevel:80,glowRadius:16,fxSat:190},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Amber Bitmap: Square dots of an old amber screen, scattered at
    // the edges.
    id:'amberbit',name:'琥珀點陣',en:'Amber Bitmap',cat:'lite',tags:'琥珀 點陣 方點 橘 復古 電腦 bitmap dither',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'bitmap',litePower:50,glow:46,glowLevel:70,glowRadius:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Cyan Grit: Loose photocopy dots run together, lit in cyan.
    id:'grit',name:'青光碎點',en:'Cyan Grit',cat:'lite',tags:'碎點 青 藍綠 影印 顆粒 發光 photocopy glow',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'grit',litePower:55,glow:48,glowLevel:80,glowRadius:18},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Slanted Weave: Cream dots on slate that join into slanting
    // threads.
    id:'slant',name:'斜織微光',en:'Slanted Weave',cat:'lite',tags:'斜線 編織 米白 抖色 復古 人像 dither diagonal',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'slant',litePower:50,glow:30,glowLevel:120,glowRadius:10},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Night Dither: Blue shadows and amber lights in a coarse ordered
    // dither.
    id:'nightglow',name:'夜光抖色',en:'Night Dither',cat:'lite',tags:'夜晚 藍 橘 像素 抖色 小屋 game dither palette',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'night',litePower:50,glow:34,glowLevel:120,glowRadius:16},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Green Cascade: Short green bars that run down from every light
    // and die away.
    id:'stream',name:'綠光瀑流',en:'Green Cascade',cat:'lite',tags:'駭客 綠 瀑布 直條 光條 matrix falling',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'stream',litePower:62,glow:46,glowLevel:60,glowRadius:14},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Mono Ripple: Black and white threads bent round the forms.
    id:'ripple',name:'黑白波紋',en:'Mono Ripple',cat:'print',tags:'黑白 波紋 雕刻 線條 騎士 金屬 engraving dither',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'ripple',litePower:55},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Pixel Melt: Middle tones put in order down the column, as if
    // melting.
    id:'melt',name:'像素融流',en:'Pixel Melt',cat:'glitch',tags:'像素排序 融化 流動 直條 pixel sort',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'sort',litePower:45,fxSat:118,fxContrast:8},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },{
    // v0.6.168 Dusk Red: Dark grey blocks where only the reds stay lit.
    id:'dusk',name:'暗夜留紅',en:'Dusk Red',cat:'screen',tags:'暗黑 紅 像素 灰 低調 肖像 哥德 moody pixel',mode:'cmyk',base:'Classic',black:100,
    plate:{screen:'tone',contrast:0,gamma:100,density:100},plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}],
    fold:{},fx:{lite:'dusk',litePower:70},
    paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  },
  // Keep paper, ink, cell size and tone identical for side-by-side comparison.
  ...[
    ['bayer','拜耳抖色','Bayer','有序 8×8 ordered'],
    ['blue','藍噪抖色','Blue Noise','藍噪音 顆粒 bluenoise'],
    ['riemersma','曲線擴散','Riemersma','希爾伯特 誤差擴散 hilbert diffusion'],
    ['knoll','諾爾抖色','Knoll','有序 圖樣 8×8 pattern']
  ].map(([pattern,name,en,words])=>({
    id:'dither-'+pattern,name,en,cat:'dither',tags:'黑白抖色 網點 點陣 bitmap dither '+words,mode:'single',
    plate:{screen:'dither',ditherCell:1,ditherPattern:pattern,contrast:20,ink:'#000000'},
    fold:{},paper:{hex:'#FFFFFF',stock:null,scale:100,strength:0}
  })),
  // v0.6.188. Keep the ink ribbon editable as a single tone plate.
  // The other four use continuous CMYK to carry the cell colours.
  ...[
    ['pixel-original','原色方格','True Colour Pixels','source',6,'原色 馬賽克 方塊 mosaic blocks',{}],
    ['pixel-16','16 色像素','16 Colour Pixels','sixteen',5,'街機 復古 限色 色盤 16色 pixel art 16 color retro palette',{pixelDither:64,fxSat:128}],
    ['pixel-sunset','四階暮色','Four Tone Sunset','sunset',5,'夕陽 暖色 四色 復古 限色 4色 4 color pixel art',{pixelDither:76}],
    ['pixel-pin','針式點陣','Dot Matrix Printer','pin',4,'點陣 印表機 針孔 針式打字 色帶 9針 printer ribbon bitmap',{pixelDither:94,pixelDiameter:98}],
    ['pixel-flip','翻點看板','Flip Dot Sign','flip',5,'點陣 車站 看板 翻點 黃 黑 flipdot sign matrix bitmap',{pixelDither:93,pixelDiameter:88}]
  ].map(([id,name,en,pixel,pixelCell,words,detail])=>({
    id,name,en,cat:'pixel',tags:'像素 pixel '+words,
    ...(pixel==='pin'?{mode:'single',plate:{screen:'tone',contrast:0,gamma:100,density:100,ink:'#20223B'}}:
      {mode:'cmyk',base:'Classic',black:100,plate:{screen:'tone',contrast:0,gamma:100,density:100},
        plates:[{ink:'#00FFFF'},{ink:'#FF00FF'},{ink:'#FFFF00'},{ink:'#000000'}]}),
    fold:{},fx:{pixel,pixelCell,...detail},
    paper:{hex:pixel==='pin'?'#FAF7EC':'#FFFFFF',stock:null,scale:100,strength:0}
  }))
  ].map(r=>Object.freeze(r)));
  const sheetFields=['fold','foldLayout','foldShift','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','mottle','dropout','sheetSeed','bleed','ghost','ghostShift','slur','pressDown','hickey','scratch','scum','hollow','edgeLoss','fabric','impress','film','simplify','wearSize','inkSeed'];
  // Style groups and search words (v0.6.144). A recipe added later may
  // carry its own group and words as `cat` and `tags`.
  const styleGroups=[['all','全部'],['print','印刷'],['paper','紙材'],['film','底片'],['glitch','故障'],['optic','光學'],['screen','螢幕'],['text','文字'],['art','手繪'],['craft','拼貼'],['lite','發光'],['dither','抖色'],['pixel','像素']];
  const catalog={
    postcard:['paper','舊 復古 懷舊 明信片 瓦楞紙 摺痕 撕邊 vintage'],vivid:['print','廣告 傳單 彩色 鮮豔 offset'],misprint:['print','錯位 套印 復古 retro'],comic:['print','漫畫 網點 普普 美漫 halftone'],
    zine:['print','影印 小誌 龐克 黑白 xerox'],riso:['print','孔版 雙色 risograph'],poster:['paper','海報 摺痕 舊 日曬'],mezzotint:['print','凹版 顆粒 細點 gravure'],gradient:['print','漸變 圓點 大小'],overprint:['print','疊印 雙墨 橘 藍'],
    letterpress:['paper','凸版 壓痕 卡片 浮凸 紅'],stamp:['print','印章 橡皮章 手工 朱紅'],canvas:['paper','帆布 布紋 布料 織品'],expired:['film','底片 過期 褪色 彩色 顆粒 analog'],bwfilm:['film','底片 黑白 顆粒 analog'],
    woodcut:['print','木刻 版畫 線條 雕刻 engraving'],embroidery:['paper','刺繡 針線 布料 織品 thread'],screenprint:['print','絹印 平塗 色塊 silkscreen'],contour:['print','輪廓線 等高線 線條 雕刻'],cyanotype:['film','藍曬 感光 藍圖 blueprint'],
    etching:['print','銅版 蝕刻 線條 版畫 褐色'],popart:['print','普普 色塊 沃荷風 鮮豔'],
    chroma:['glitch','色散 紅藍 rgb 偏移 3d aberration'],crt:['screen','電視 映像管 掃描線 螢幕 tv scanline'],glitch:['glitch','故障 切片 錯位 數位 datamosh'],copier:['glitch','影印機 黑白 碳粉 黑邊 xerox'],scanner:['glitch','掃描 噪聲 條紋 掃描器 noise'],
    smear:['optic','拖影 動態 模糊 殘影 motion blur'],prism:['optic','稜鏡 彩虹 光譜 分身 rainbow'],reeded:['optic','玻璃 條紋 折射 長虹玻璃 fluted'],wave:['optic','波浪 扭曲 水面 變形 distort'],neon:['optic','霓虹 光暈 夜 發光 glow']
  };
  const modeWords={single:'單色',pair:'雙色',cmyk:'四色',gradient:'漸層'};
  function recipeList(){
    return recipes.map(r=>{
      const [cat,tags]=r.cat?[r.cat,r.tags||'']:catalog[r.id]||['print',''];
      return {recipe:r.id,name:r.name,en:r.en,cat,words:[r.name,r.en,r.id,styleGroups.find(([id])=>id===cat)[1],modeWords[r.mode],tags].join(' ').toLowerCase()};
    });
  }
  // One style as a file (v0.6.144): the look, its paper, and how far its
  // sizes were enlarged for the picture it was made on. Reading checks
  // everything and says in plain words what is wrong; nothing is guessed.
  const styleVersion=1;
  function writeStyle(item,{zoom=1,plugin=''}={}){
    const paper=item.paper?{hex:item.paper.hex,stock:item.paper.stock?item.paper.stock.id||item.paper.stock:null,scale:item.paper.scale,strength:item.paper.strength}:null;
    return JSON.stringify({app:'PRINT LAB',kind:'style',version:styleVersion,plugin,name:item.name,mode:item.mode,zoom:Math.round(zoom*1000)/1000,state:item.state,paper},null,2);
  }
  function readStyle(text,effects=null){
    const fail=why=>{throw Error('風格檔讀不進來：'+why);};
    if(typeof text!=='string'||!text.trim())fail('檔案是空的。');
    if(text.length>200000)fail('檔案太大，不像是單一風格。');
    let d;try{d=JSON.parse(text.replace(/^\uFEFF/,''));}catch(_){fail('不是正確的 JSON，可能沒有存完整。');}
    if(!d||typeof d!=='object'||Array.isArray(d)||d.app!=='PRINT LAB'||d.kind!=='style')fail('這不是 PRINT LAB 匯出的風格檔。');
    if(!Number.isInteger(d.version)||d.version<1)fail('缺少格式版本 version。');
    if(d.version>styleVersion)fail('格式版本是 '+d.version+'，這一版 PRINT LAB 只認得到 '+styleVersion+'。請先更新外掛。');
    if(!modes.includes(d.mode))fail('製版方式 mode「'+String(d.mode).slice(0,20)+'」不認得，應該是 '+modes.join('、')+'。');
    if(!validState(d.mode,d.state))fail({single:'state 應該是一組設定。',pair:'雙色的 state 要有兩個墨版。',cmyk:'四色的 state.inks 要有四個墨版。',gradient:'漸層的 state.colors 要有三個顏色。'}[d.mode]);
    if(typeof d.name!=='string'||!d.name.trim())fail('缺少名稱 name。');
    const zoom=d.zoom===undefined?1:d.zoom;
    if(typeof zoom!=='number'||!(zoom>=.05&&zoom<=20))fail('放大倍率 zoom 應該是 0.05 到 20 的數字。');
    const show=v=>{const t=JSON.stringify(v);return t===undefined?'空白':t.slice(0,40);};
    // Compare a part with what the engine makes of it: anything it would
    // change is out of range or of the wrong kind.
    const check=(given,known,settled,path)=>{
      if(!given||typeof given!=='object'||Array.isArray(given))fail(path+' 應該是一組設定。');
      for(const [k,v] of Object.entries(given)){
        if(!(k in known))fail(path+'.'+k+' 是不認得的設定。');
        if(v===null||typeof v!==typeof known[k])fail(path+'.'+k+' 的值 '+show(v)+' 型別不對。');
        const same=typeof v==='string'&&/^#/.test(v)?v.toUpperCase()===String(settled[k]).toUpperCase():Array.isArray(v)?JSON.stringify(v).toUpperCase()===JSON.stringify(settled[k]).toUpperCase():v===settled[k];
        if(!same)fail(path+'.'+k+' 的值 '+show(v)+' 超出範圍。');
      }
    };
    const plate=(q,known,path)=>{
      if(!q||typeof q!=='object'||Array.isArray(q))fail(path+' 應該是一組設定。');
      const settled=engine.settings({...known,...q});
      for(const k of ['offsetX','offsetY'])if(k in settled)settled[k]=engine.offset(settled[k]);
      if('stretch' in settled)settled.stretch=engine.stretch(settled.stretch);
      check(q,{...engine.settings({}),offsetX:0,offsetY:0,stretch:0,...known},settled,path);
      return settled;
    };
    const fx=fxOf(d.mode,d.state),bare=withFx(d.mode,d.state,null);
    let state;
    if(d.mode==='single')state=plate(bare,engine.settings({}),'state');
    else if(d.mode==='pair')state=bare.map((q,i)=>plate(q,engine.settings(engine.pairDefaults()[i]),'state.'+i));
    else if(d.mode==='gradient'){const known=engine.gradientSettings({});check(bare,known,engine.gradientSettings(bare),'state');state=engine.gradientSettings(bare);}
    else{
      for(const k of Object.keys(bare))if(!['inks','black','base','fold'].includes(k))fail('state.'+k+' 是不認得的設定。');
      const base=bare.base===undefined?'Classic':bare.base;let preset=null;try{preset=engine.cmykPreset(base);}catch(_){}
      if(!preset)fail('四色預設 state.base「'+show(base)+'」不認得。');
      const black=bare.black===undefined?100:bare.black;
      if(!Number.isInteger(black)||black<0||black>100)fail('黑版生成 state.black 的值 '+show(black)+' 應該是 0 到 100。');
      const keep=engine.settings({}),fold=bare.fold===undefined?{}:bare.fold,known={};
      for(const k of sheetFields)known[k]=keep[k];
      check(fold,known,engine.settings(fold),'state.fold');
      state={inks:bare.inks.map((q,i)=>plate(q,engine.settings(preset.inks[i]),'state.inks.'+i)),black,base,fold:{...known,...fold}};
    }
    if(fx){
      if(!effects)fail('這一版沒有特效功能。');
      check(fx,effects.defaults,effects.settings(fx),'特效 fx');
    }
    let paper=null;
    if(d.paper!==undefined&&d.paper!==null){
      const q=d.paper;
      if(typeof q!=='object'||Array.isArray(q))fail('紙張 paper 應該是一組設定。');
      if(!/^#[0-9a-f]{6}$/i.test(q.hex))fail('紙色 paper.hex 的值 '+show(q.hex)+' 不是 #RRGGBB。');
      if(q.stock!==null&&q.stock!==undefined&&!engine.stocks.some(s=>s.id===q.stock))fail('這一版沒有紙材「'+show(q.stock)+'」。');
      for(const [k,lo,hi] of [['scale',25,400],['strength',0,100]])if(q[k]!==undefined&&!(typeof q[k]==='number'&&q[k]>=lo&&q[k]<=hi))fail('紙張 paper.'+k+' 的值 '+show(q[k])+' 應該是 '+lo+' 到 '+hi+'。');
      const {clear,...rest}=validPaper(q);paper=rest;
    }
    return {name:d.name.trim().slice(0,24),mode:d.mode,state:withFx(d.mode,state,fx),paper,recipe:null,fileZoom:zoom};
  }
  // The same look on a picture of another size.
  function rescale(item,ratio){
    if(!(ratio>0)||Math.abs(ratio-1)<.02||item.mode==='gradient')return item;
    const size=q=>{
      const out={...q,wearSize:Math.round(clamp((q.wearSize||100)*ratio,100,600))};
      for(const [key,power,lo,hi,round] of [['spacing',1,2,40,tenth],['grainSize',.65,1,12,tenth],['ditherCell',1,1,8,Math.round],['localRadius',1,2,60,Math.round],['waveLength',1,8,200,Math.round]])
        if(Number.isFinite(q[key]))out[key]=round(clamp(q[key]*ratio**power,lo,hi));
      for(const key of ['offsetX','offsetY'])if(q[key])out[key]=Math.round(clamp(q[key]*ratio,-64,64));
      return out;
    };
    const fx=fxOf(item.mode,item.state),bare=withFx(item.mode,item.state,null);
    let state=item.mode==='cmyk'?{...bare,inks:bare.inks.map(size),fold:{...bare.fold,wearSize:Math.round(clamp((bare.fold.wearSize||100)*ratio,100,600))}}:item.mode==='pair'?bare.map(size):size(bare);
    if(fx)state=withFx(item.mode,state,{...fx,size:Math.round(clamp((fx.size||100)*ratio,25,600))});
    const paper=item.paper&&item.paper.stock?{...item.paper,scale:Math.round(clamp(item.paper.scale*ratio,50,200))}:item.paper;
    return {...item,state,paper};
  }
  // Styles of a group that hold every word typed, in library order.
  function findStyles(group='all',query=''){
    const words=String(query).normalize('NFKC').toLowerCase().split(/[\s,，、]+/).filter(Boolean);
    return recipeList().filter(q=>(group==='all'||q.cat===group)&&words.every(w=>q.words.includes(w))).map(q=>q.recipe);
  }
  // A recipe sets every texture and old sheet field: what it leaves out is
  // off, so the look never mixes with the previous one.
  function recipeItem(id){
    const r=recipes.find(r=>r.id===id);
    if(!r)return null;
    const keep=engine.settings({...r.fold}),fold={};
    for(const k of sheetFields)fold[k]=keep[k];
    const plate=i=>{const {share,...q}={...r.plate,...(r.plates&&r.plates[i])};return q;};
    let state;
    if(r.mode==='cmyk'){
      const preset=engine.cmykPreset(r.base);
      state={inks:preset.inks.map((ink,i)=>engine.settings({...ink,...plate(i)})),black:r.black??preset.black,base:r.base,fold};
    }else if(r.mode==='pair')state=engine.pairPreset(r.base).map((q,i)=>engine.settings({...q,...plate(i),...fold}));
    else state=engine.settings({...plate(0),...fold});
    const {clear,...paper}=validPaper(r.paper);
    const item={name:r.name,mode:r.mode,state:withFx(r.mode,state,r.fx||null),paper,recipe:r.id};
    // A screen picture (v0.6.136) may ask for plain colour, no stock.
    return validState(item.mode,item.state)&&(paper.stock||!r.paper.stock)?item:null;
  }

  // Style library (v0.6.111). A style draw is a recipe with its details
  // varied inside that recipe's own ranges: its `vary` entries, then the
  // shared ones around its own values (contrast and gamma +-6, every old
  // sheet and texture amount it uses x0.7-1.3, paper strength +-10). Only
  // amounts the recipe already uses change, so a style keeps its character.
  const styleShared={contrast:6,gamma:6,strength:10};
  function styleRanges(id){
    const r=recipes.find(r=>r.id===id);
    return r?{...styleShared,...(r.vary||{})}:null;
  }
  const fxShapes=/^(size|seed|fx.*)$|(Angle|Pitch|Level|Radius|Scale|Band|Keep|Soft|Cell|X|Y)$/;
  function styleVariant(id,random){
    const item=recipeItem(id);
    if(!item)return null;
    const v=styleRanges(id),pick=([lo,hi],digits=0)=>{const k=10**digits;return Math.round((lo+random()*(hi-lo))*k)/k;};
    const spacing=v.spacing?pick(v.spacing,1):null,grain=v.grainSize?pick(v.grainSize,1):null,offset=v.offset?pick(v.offset,2):1,cut=v.threshold?pick(v.threshold):null;
    // Plates cut at their own levels move together, keeping their gap.
    const shift=v.thresholdShift?pick(v.thresholdShift):null;
    const dc=Math.round((random()*2-1)*v.contrast),dg=Math.round((random()*2-1)*v.gamma);
    const scale=()=>.7+random()*.6;
    const plate=q=>engine.settings({...q,
      ...(spacing!=null&&(q.screen==='dot'||q.screen==='line')?{spacing}:{}),...(grain!=null&&q.screen==='grain'?{grainSize:grain}:{}),...(cut!=null&&q.screen==='threshold'?{threshold:cut}:{}),...(shift!=null&&q.screen==='threshold'?{threshold:clamp(q.threshold+shift,1,255)}:{}),
      contrast:clamp(q.contrast+dc,-50,80),gamma:clamp(q.gamma+dg,40,200),
      offsetX:Math.round((q.offsetX||0)*offset),offsetY:Math.round((q.offsetY||0)*offset)});
    const amounts=q=>{for(const k of [...textureAmounts,...sheetAmounts])if(q[k]>0)q[k]=Math.round(clamp(q[k]*scale(),1,100));return q;};
    let state;
    if(item.mode==='cmyk')state={...item.state,inks:item.state.inks.map(plate),fold:amounts({...item.state.fold})};
    else if(item.mode==='pair'){const shared=amounts(Object.fromEntries([...textureAmounts,...sheetAmounts].map(k=>[k,item.state[0][k]])));state=item.state.map(q=>({...plate(q),...shared}));}
    else state=amounts(plate(item.state));
    const strength=item.paper.stock?clamp(Math.round(item.paper.strength+(random()*2-1)*v.strength),0,100):item.paper.strength;
    // Effects keep their kind and shape: amounts x0.8-1.2 and a new seed.
    const fx=fxOf(item.mode,item.state);
    if(fx){
      const next={...fx,seed:1+Math.floor(random()*999)};
      for(const [k,q] of Object.entries(fx))if(typeof q==='number'&&q>0&&!fxShapes.test(k))next[k]=Math.max(1,Math.round(q*(.8+random()*.4)));
      if(fx.pixel){
        next.pixelCell=pick([fx.pixelCell-1,fx.pixelCell+1]);
        if(fx.pixelDither)next.pixelDither=Math.min(100,next.pixelDither);
        if(fx.pixelDiameter)next.pixelDiameter=pick([fx.pixelDiameter-8,Math.min(100,fx.pixelDiameter+5)]);
      }
      state=withFx(item.mode,state,next);
    }
    return {...item,state,paper:{...item.paper,strength}};
  }
  // Fit to Picture (v0.6.133). A recipe is drawn for a picture 640 px on its
  // short side. On a larger one every size in it, dots, lines, grain,
  // offsets, blotches, creases and paper fibre, grows by the same factor, so
  // the style looks the same on a 640 px sketch and a 4000 px poster. Then
  // the tone settles on the picture: plates cut at one level keep the share
  // of ink the recipe intends, and screens lift a dark picture or deepen a
  // pale one. Both moves are bounded, so a night scene stays a night scene.
  const fitShort=640,fitMost=6;
  function pictureStats(src){
    const {width:W,height:H,luma,alpha}=src,hist=new Float64Array(256);
    let x0=W,x1=0,y0=H,y1=0,total=0;
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      if(alpha&&alpha[i]<128)continue;
      hist[luma[i]]++;total++;
      if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;if(y>=y1)y1=y+1;
    }
    if(!total)return null;
    const level=share=>{let sum=0;for(let l=0;l<256;l++){sum+=hist[l];if(sum>=share*total)return l;}return 255;};
    // What each process plate reads, as the separation splits it with full
    // black, from every seventh pixel (v0.6.134).
    const c=src.color,plates=[0,1,2,3].map(()=>new Float64Array(256));let seen=0;
    for(let i=0;i<W*H;i+=7){
      if(alpha&&alpha[i]<128)continue;
      const x=i%W,y=(i-x)/W,j=c&&x>=c.left&&y>=c.top&&x<c.left+c.width&&y<c.top+c.height?3*((y-c.top)*c.width+x-c.left):-1;
      const r=j<0?luma[i]:c.data[j],g=j<0?r:c.data[j+1],b=j<0?r:c.data[j+2],peak=Math.max(r,g,b);
      seen++;plates[3][peak]++;
      if(peak){plates[0][Math.round(255*r/peak)]++;plates[1][Math.round(255*g/peak)]++;plates[2][Math.round(255*b/peak)]++;}
      else for(let k=0;k<3;k++)plates[k][255]++;
    }
    const plateLevel=(k,share)=>{let sum=0;for(let l=0;l<256;l++){sum+=plates[k][l];if(sum>=share*seen)return l;}return 255;};
    return {short:Math.min(x1-x0,y1-y0),low:level(.01),mid:level(.5),high:level(.99),level,plateLevel};
  }
  function pictureZoom(stats){return stats?clamp(Math.round(stats.short/fitShort*20)/20,1,fitMost):1;}
  // The sizes of one plate, enlarged alike. The panel uses the same rule for
  // its defaults, presets and Random (v0.6.134).
  const sizeKeys=['spacing','grainSize','ditherCell','localRadius','waveLength','wearSize','offsetX','offsetY'];
  const tenth=v=>Math.round(v*10)/10;
  function sizePlate(q,zoom){
    if(zoom===1)return q;
    const out={...q,wearSize:Math.round(zoom*100)};
    for(const [key,power,lo,hi,round] of [['spacing',1,2,40,tenth],['grainSize',.65,1,12,tenth],['ditherCell',1,1,8,Math.round],['localRadius',1,2,60,Math.round],['waveLength',1,8,200,Math.round]])
      if(Number.isFinite(q[key]))out[key]=round(clamp(q[key]*zoom**power,lo,hi));
    for(const key of ['offsetX','offsetY'])if(q[key])out[key]=Math.round(q[key]*zoom);
    return out;
  }
  const drawn=new Set(['copier','neon','terminal','amber','ascii','braille','bbs','rain','words','colorascii','inkwash','pencil','heat','pocket','bands','batik']);
  function fitItem(item,stats){
    if(!item||!stats||item.mode==='gradient')return item;
    const zoom=pictureZoom(stats),size=q=>sizePlate(q,zoom);
    // Middle grey after the levels, 0 to 1; .5 needs no help.
    // Styles that turn light and dark into a drawing need the whole range of
    // the picture, however pale or dim it is (v0.6.159).
    const wide=drawn.has(item.recipe),low=wide?Math.min(200,stats.low):Math.min(40,stats.low),high=wide?Math.max(low+40,stats.high):Math.max(205,stats.high),mid=clamp((stats.mid-low)/(high-low),.08,.92);
    const lift=clamp((Math.log(mid)/Math.log(.5))**.55,.78,1.45);
    const tone=(q,cut)=>{
      // A continuous plate prints the picture as it is. Its effects take
      // the levels instead, below.
      if(q.screen==='tone')return q;
      if(q.screen==='threshold')return {...q,threshold:Math.round(clamp(cut(q),1,255))};
      // Dirt drawn by an effect stays as it is when the picture is stretched
      // before it, not on the plate.
      return {...q,...(q.blackPoint===0&&q.whitePoint===255&&!wide?{blackPoint:low,whitePoint:high}:{}),gamma:Math.round(clamp(q.gamma*lift,40,200))};
    };
    // Ink share: a level of 128 is meant to print about 45 % of the picture.
    const share=q=>{const own=q.threshold,aim=stats.level(clamp(own/255*.9,.05,.95));return clamp(own*.15+aim*.85,own-80,own+70);};
        // A plate with a share runs from solid at the first share of its own
    // channel to bare paper at the second.
    const recipe=recipes.find(r=>r.id===item.recipe),spread=(q,i)=>{
      const share=recipe&&recipe.plates&&recipe.plates[i]&&recipe.plates[i].share;
      if(!share)return null;
      const black=clamp(stats.plateLevel(i,share[0]),40,200);
      return {...q,blackPoint:black,whitePoint:clamp(stats.plateLevel(i,share[1]),black+40,255)};
    };
    let state;
    if(item.mode==='cmyk')state={...item.state,inks:item.state.inks.map((q,i)=>engine.settings(size(spread(q,i)||tone(q,t=>{
      // Each process plate cuts at its own share of the picture.
      const own=t.threshold,aim=stats.plateLevel(i,clamp(own/255*.9,.05,.95));return clamp(own*.15+aim*.85,own-80,own+70);
    })))),
      fold:{...item.state.fold,wearSize:Math.round(zoom*100)}};
    else if(item.mode==='pair')state=item.state.map(q=>engine.settings(size(tone(q,share))));
    else state=engine.settings(size(tone(item.state,share)));
    const fx=fxOf(item.mode,item.state);
    if(fx){
      const plates=item.mode==='cmyk'?item.state.inks:item.mode==='pair'?item.state:[item.state],next={...fx,size:Math.round(clamp((fx.size||100)*zoom,25,600))};
      const even=plates.every(q=>q.screen==='tone');
      if(even||wide){
        next.fxBlack=fx.fxBlack??Math.round(low);next.fxWhite=fx.fxWhite??Math.round(high);
        if(even)next.fxGamma=Math.round(clamp((fx.fxGamma||100)*lift,40,200));
      }
      state=withFx(item.mode,state,next);
    }
    const paper=item.paper&&item.paper.stock&&zoom>1?{...item.paper,scale:Math.round(clamp(item.paper.scale*zoom,50,200))}:item.paper;
    return {...item,state,paper,zoom};
  }
  // Shuffle a copy of the matching IDs, leaving the library order intact.
  // With two or more choices, avoid a repeat at the round boundary.
  function styleRound(random,last=null,scope=null){
    const ids=scope===null?recipes.map(r=>r.id):Array.from(scope);
    for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
    if(ids.length>1&&ids[0]===last)[ids[0],ids[1]]=[ids[1],ids[0]];
    return ids;
  }
  // Eight Keep items for styles: the seven Random items, which apply when
  // the style uses the current mode, and the paper, which always applies.
  // Effects (v0.6.135) are the ninth and always apply, like the paper.
  const styleItems=[...items,'paper','effect'];
  const styleItemLabels={...itemLabels,paper:'紙材',effect:'特效'};
  function keepForStyle(item,current,locks){
    let out=item;
    if(current&&current.mode===item.mode)out={...out,state:applyLocks(item.mode,item.state,current.state,locks)};
    if(locks.paper)out={...out,paper:null};
    if(locks.effect&&current)out={...out,state:withFx(out.mode,out.state,fxOf(current.mode,current.state))};
    return out;
  }

  return {items,itemLabels,applicable,allLocked,applyLocks,nudge,wild,refine,textureMix,fresh,signature,
    palettes,toneList,lum,contrastRatio,multiply,colorize,readFavorites,writeFavorites,validState,favoriteLimit,clone,
    recipes,recipeList,recipeItem,styleGroups,findStyles,writeStyle,readStyle,rescale,styleRanges,styleVariant,styleRound,pictureStats,pictureZoom,sizeKeys,sizePlate,fitItem,styleItems,styleItemLabels,keepForStyle,fxOf,withFx};
};
