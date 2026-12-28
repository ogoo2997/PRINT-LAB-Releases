// Prints a picture in the visitor's browser with the engine of the plugin.
// halftone.js, random.js and effects.js are unchanged copies of the files in
// plugin/engine of PRINT LAB v0.6.183. paper/ holds the same textures as PNG.
self.module={};
importScripts('halftone.js'+location.search);self.printEngine=module.exports;
importScripts('random.js'+location.search);self.printStyles=module.exports(printEngine);
importScripts('effects.js'+location.search);self.printStage=module.exports();
(()=>{
const e=printEngine,styles=printStyles,stage=printStage,papers=new Map();
let src=null,stats=null,waiting=null;
const plain={hex:'#FFFFFF',stock:null,scale:100,strength:0};
// The two plain screens of the gallery are not styles of the library.
const screens={
  cmyk(){
    const preset=e.cmykPreset('Classic'),keep=e.settings({}),fold={};
    for(const key of Object.keys(styles.recipeItem('comic').state.fold))fold[key]=keep[key];
    return {mode:'cmyk',state:{inks:preset.inks.map(ink=>e.settings({...ink,spacing:10})),black:preset.black,base:'Classic',fold},
      paper:{hex:'#FFF9E8',stock:e.stocks.find(s=>s.id==='ivory'),scale:100,strength:18}};
  },
  dot:()=>({mode:'single',state:e.settings({spacing:9,contrast:20}),paper:plain})
};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function tuned(item,{size,contrast,density}){
  item=styles.rescale(item,size/100);
  const plate=q=>({...q,contrast:clamp((q.contrast||0)+contrast,-100,100),density:clamp((q.density??100)*density/100,10,150)});
  const s=item.state;
  return {...item,state:item.mode==='cmyk'?{...s,inks:s.inks.map(plate)}:item.mode==='pair'?s.map(plate):plate(s)};
}
function texture(paper){
  if(!paper.stock||!paper.strength)return null;
  const {id,width,height}=paper.stock;
  if(!papers.has(id))papers.set(id,new Promise(done=>{waiting=done;postMessage({paper:id,width,height});}).then(data=>[{width,height,data}]));
  return papers.get(id).then(tile=>e.paperTexture(tile,paper.scale,paper.strength));
}
const effects=item=>item.mode==='pair'?item.state[0].fx:item.mode==='cmyk'?item.state.fold.fx:item.state.fx;
// The same steps as the preview of the panel.
async function print(style,tune){
  const item=tuned(styles.fitItem(screens[style]?screens[style]():styles.recipeItem(style),stats),tune);
  const paper=await texture(item.paper),hex=item.paper.hex,view={outWidth:src.width,outHeight:src.height};
  const picture=stage.apply(src,effects(item),{tinted:item.mode==='cmyk',scale:1});
  let frame,tear;
  if(item.mode==='cmyk'){
    const inks=item.state.inks.map(ink=>({...ink,...item.state.fold}));
    frame=e.renderCmyk(picture,inks,item.state.black,view,{hex,clear:false,texture:paper});
    tear=e.settings(inks[0]);
  }else if(item.mode==='pair'){
    frame=e.renderPair(picture,item.state,view,hex,paper);
    const [a,b]=item.state.map(q=>e.settings(q));tear=b.torn>a.torn?b:a;
  }else{
    const pressed=e.impressTexture(paper,picture,item.state);
    const byte=(q,i)=>parseInt(q.slice(i,i+2),16);
    const ink=!pressed&&hex!=='#FFFFFF'?'#'+[1,3,5].map(i=>Math.round(byte(item.state.ink,i)*byte(hex,i)/255).toString(16).padStart(2,'0')).join(''):item.state.ink;
    frame=e.renderPreview(picture,{...item.state,ink,paper:hex},view,pressed);
    tear=e.settings(item.state);
  }
  if(tear.torn>0||tear.pins>0||tear.punch>0||tear.dogEar>0)
    e.tearFrame(frame,picture,view,{torn:tear.torn,pins:tear.pins,punch:tear.punch,dogEar:tear.dogEar,inkSeed:tear.inkSeed,sheetSeed:tear.sheetSeed,wearSize:tear.wearSize,paper:hex});
  const n=src.width*src.height,out=new Uint8ClampedArray(n*4),d=frame.data;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){out[k]=d[j];out[k+1]=d[j+1];out[k+2]=d[j+2];out[k+3]=255;}
  return out;
}
onmessage=async({data:job})=>{
  if(job.paper){const done=waiting;waiting=null;if(done)done(job.bytes);return;}
  if(job.rgba){
    const {width,height,rgba}=job,n=width*height,luma=new Uint8Array(n),data=new Uint8Array(n*3);
    for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=4){
      const r=data[j]=rgba[k],g=data[j+1]=rgba[k+1],b=data[j+2]=rgba[k+2];
      luma[i]=Math.round(.2126*r+.7152*g+.0722*b);
    }
    src={mode:'layer',width,height,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width,height,data}};
    stats=styles.pictureStats(src);
    return;
  }
  try{
    const rgba=await print(job.style,job.tune);
    postMessage({job:job.id,width:src.width,height:src.height,rgba},[rgba.buffer]);
  }catch(error){postMessage({job:job.id,error:String(error&&error.message||error)});}
};
})();
