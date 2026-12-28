'use strict';
function connect(label,fn){try{return fn();}catch(e){throw Error(label+' / '+(e.message||String(e)));}}
function createHost(){
// Use only public action/core/imaging APIs. Never access the Photoshop DOM.
function photoshop(){return connect('require photoshop',()=>require('photoshop'));}
let tail=Promise.resolve();
function serial(fn){const job=tail.then(fn,fn);tail=job.catch(()=>{});return job;}
async function modal(name,fn){
  const ps=photoshop();
  const core=connect('photoshop.core',()=>ps.core);
  return await core.executeAsModal(async ctx=>await fn(ctx,ps),{commandName:name});
}
const MAX_PIXELS=24000000,PROFILE='sRGB IEC61966-2.1';
const targetDoc={_ref:'document',_enum:'ordinal',_value:'targetEnum'};
const targetLayer={_ref:'layer',_enum:'ordinal',_value:'targetEnum'};
async function command(action,descriptor,label){
  let res;
  try{res=await action.batchPlay([Object.assign({_options:{dialogOptions:'dontDisplay'}},descriptor)],{});}
  catch(e){throw Error(label+' / '+(e.message||String(e)));}
  const r=res&&res[0];
  if(!r||r._obj==='error'||(typeof r.result==='number'&&r.result<0))throw Error(label+' / '+(r&&(r.message||r.result)||'empty response'));
  return r;
}
function get(action,ref,property){return command(action,{_obj:'get',_target:property?[{_property:property},ref]:[ref]},'get '+(property||ref._ref));}
function value(v){return typeof v==='number'?v:v&&v._value;}
function pixels(v,res){const n=value(v);if(typeof n!=='number'||!Number.isFinite(n))throw Error('Invalid document dimension: '+JSON.stringify(v));
  if(v&&v._unit==='distanceUnit'){if(!(res>0))throw Error('Invalid resolution');return Math.round(n*res/72);}
  if(typeof v==='number'||v._unit==='pixelsUnit'||v._unit==='pixelUnit')return Math.round(n);
  throw Error('Unsupported dimension unit: '+v._unit);
}
async function documentInfo(action){
  // Full descriptor in this diagnostic release: capture field variations across host versions.
  const d=await get(action,targetDoc);
  const id=d.documentID, resolution=value(d.resolution),width=pixels(d.width,resolution),height=pixels(d.height,resolution);
  const mode=d.mode&&d.mode._value||d.mode,depth=value(d.depth);
  if(!Number.isInteger(id)||id<0)throw Error('Invalid documentID: '+JSON.stringify(id));
  if(mode!=='RGBColor'&&mode!=='RGB'){
    const kind=/cmyk/i.test(mode)?'CMYK':/index/i.test(mode)?'索引色':/gr[ae]y/i.test(mode)?'灰階':/lab/i.test(mode)?'Lab':/bitmap/i.test(mode)?'點陣圖':'其他模式';
    throw Error('只能讀取 RGB 文件，這份是'+kind+'。請先另存副本，再到「影像 > 模式」改成「RGB 色彩」/ Alpha 僅支援 RGB / mode='+mode);
  }
  if(depth!==8)throw Error('Alpha 僅支援 8 位元 / depth='+JSON.stringify(d.depth));
  if(d.artboardEnabled===true||(Array.isArray(d.artboards)&&d.artboards.length)||(d.artboards&&Array.isArray(d.artboards.list)&&d.artboards.list.length))throw Error('Alpha 暫不支援工作區域文件');
  if(width<1||height<1||width*height>MAX_PIXELS)throw Error('Alpha 上限 2400 萬像素 / '+width+'×'+height);
  // Resolution only labels the screen ruling; pixel work never uses it.
  return {id,width,height,name:d.title||d.name||'Document '+id,resolution:typeof resolution==='number'&&resolution>0?resolution:null};
}
async function history(action){try{const h=await command(action,{_obj:'get',_target:[{_ref:'historyState',_property:'currentHistoryState'}]},'get history');const id=h.ID===undefined?h.historyStateID:h.ID;return Number.isInteger(id)?id:null;}catch(e){return null;}}
function sameDoc(a,b){return a.id===b.id&&a.width===b.width&&a.height===b.height;}
// Active-layer changes need not create a history state. Check both the count and ID.
// Photoshop layerKind values read as their own rendered pixels: text,
// vector shape and smart object.
const rendered=[3,4,5];
async function selectedLayer(action){
  let ids;
  try{ids=(await get(action,targetDoc,'targetLayersIDs')).targetLayersIDs;}
  catch(_){/* Some hosts only expose the list of target layer indices. */}
  const targets=Array.isArray(ids)?ids:(await get(action,targetDoc,'targetLayers')).targetLayers;
  if(!Array.isArray(targets)||!targets.length)throw Error('請選取要製版的圖層，再重新讀取。');
  if(targets.length>1)return selectedLayers(action,targets,Array.isArray(ids));
  const layer=await get(action,targetLayer);
  const id=layer.layerID,ref=targets[0];
  const targetID=typeof ref==='number'?ref:ref && ref._id;
  if(!Number.isInteger(id)||id<0||(Array.isArray(ids)&&targetID!==id)){
    throw Error('無法確認選取圖層 ID，請重新讀取。');
  }
  // v0.6.100: a single text, shape or smart object layer is read as its own
  // rendered pixels, like a pixel copy of it.
  const drawn=rendered.includes(layer.layerKind);
  const name=layer.name||'Layer '+id;
  if(layer.layerKind!==1&&!drawn&&outputLayer(name))throw Error(outputMessage);
  // v0.6.104 Group Source: a group, or a single layer whose look depends on
  // its mask or layer effects, is read from a temporary merged copy, the way
  // Merge Layers to a new layer (Ctrl+Alt+E) would draw it.
  if(section(layer)==='layerSectionStart')return {mode:'layer',layerID:id,layerName:name,layerIDs:[id],composite:true};
  if(section(layer)&&section(layer)!=='layerSectionContent')throw Error('無法確認選取圖層，請重新讀取。');
  if(layer.group===true){
    throw Error('剪裁圖層要和它的底圖一起看。請同時選取底圖與剪裁圖層，或選取它們所在的群組。');
  }
  const plain=layer.layerKind===1||drawn||(layer.layerKind===12&&layer.background===true);
  const styled=layer.hasUserMask||layer.hasVectorMask||!!layer.layerEffects;
  if(styled&&(plain||layer.layerKind===11))return {mode:'layer',layerID:id,layerName:name,layerIDs:[id],composite:true};
  if(!plain){
    throw Error('填色或調整圖層要和下方的圖層一起看。請一起選取，或選取它們所在的群組。');
  }
  return {mode:'layer',layerID:id,layerName:name,...(drawn?{layerKind:layer.layerKind}:{})};
}
// Several selected layers merge into one source. The topmost selected layer
// anchors the output, like a merged copy made above it.
// PRINT LAB's own groups, fills and plates are outputs, not sources.
const outputMessage='這是 PRINT LAB 輸出的圖層，請選取原始的一般像素圖層或群組。';
function outputLayer(name){
  return generatedLayer(name)||/^(PRINT LAB|Ink|Paper|Paper Texture|Colors · 三色|Shadows · 暗部|Midtones · 中間調|Highlights · 亮部|[CMYK] · (Cyan|Magenta|Yellow|Black))$/.test(unmarked(name||''));
}
async function selectedLayers(action,targets,byID){
  const list=[];
  for(const ref of targets){
    const row=byID?await get(action,layerRef(typeof ref==='number'?ref:ref&&ref._id)):
      await get(action,{_ref:'layer',_index:typeof ref==='number'?ref:ref&&ref._index});
    if(!Number.isInteger(row.layerID)||row.layerID<0||list.some(r=>r.layerID===row.layerID)){
      throw Error('無法確認選取圖層 ID，請重新讀取。');
    }
    if(outputLayer(row.name))throw Error(outputMessage);
    const {itemIndex}=await get(action,layerRef(row.layerID),'itemIndex');
    if(!Number.isInteger(itemIndex))throw Error('無法確認選取圖層的位置，請重新讀取。');
    list.push({layerID:row.layerID,name:row.name,itemIndex});
  }
  list.sort((a,b)=>b.itemIndex-a.itemIndex);
  const top=list[0];
  return {mode:'layer',layerID:top.layerID,layerName:(top.name||'Layer '+top.layerID)+' 等 '+list.length+' 層',
    layerIDs:list.map(r=>r.layerID).sort((a,b)=>a-b),composite:true};
}
function sameLayers(a,b){
  const x=a.layerIDs||[a.layerID],y=b.layerIDs||[b.layerID];
  return x.length===y.length&&x.every((id,i)=>id===y[i])&&!!a.composite===!!b.composite;
}
async function verifyLayer(action,src,originalOnly=false){
  const current=await selectedLayer(action);
  checkSource(current,originalOnly);
  if(current.layerID!==src.layerID||!sameLayers(current,src)){
    throw Error('選取圖層已變更，請重新讀取。');
  }
}
// v0.6.104: read a group, several layers or a masked or styled layer from a
// temporary merged copy. It is made inside a suspended history and
// rolled back, so the document, its layers and its history stay as they were.
async function readComposite(action,imaging,doc,ctx,progress,src){
  checkCancelled(ctx);
  progress('03 / Merged copy · 建立暫時合併副本');
  const before=await topLayer(action);
  // Photoshop has no Merge Layers for one layer alone (v0.6.174, GS3). Such
  // a layer goes into a temporary group first and is then read like GS1.
  const chosen=await get(action,targetLayer),alone=(src.layerIDs||[]).length===1&&section(chosen)!=='layerSectionStart';
  const sid=await ctx.hostControl.suspendHistory({documentID:doc.id,name:'PRINT LAB — Read merged copy'});
  let planes,failure;
  try{
    checkCancelled(ctx);
    let base=before.index;
    if(alone){
      await command(action,{_obj:'make',_target:[{_ref:'layerSection'}],from:targetLayer,
        using:{_obj:'layerSection',name:'PRINT LAB — Read'}},'group the selected layer to merge');
      checkCancelled(ctx);
      base=(await topLayer(action)).index;
      if(base!==before.index+2||section(await get(action,targetLayer))!=='layerSectionStart')throw Error('無法確認暫時群組');
    }
    await command(action,{_obj:'mergeLayersNew',duplicate:true},'merge selected layers to a copy');
    const copy=await get(action,targetLayer),after=await topLayer(action);
    if(!Number.isInteger(copy.layerID)||after.index!==base+1||copy.layerKind!==1||
       (src.layerIDs||[]).includes(copy.layerID))throw Error('無法確認暫時合併副本');
    planes=await readSource(imaging,doc,ctx,progress,copy.layerID);
  }catch(e){failure=e;}
  try{await ctx.hostControl.resumeHistory(sid,false);}
  catch(e){
    const uncertain=Error((failure?(failure.message||failure)+' / ':'')+'移除暫時合併副本失敗，請檢查文件 / '+(e.message||e));
    uncertain.staleSource=true;
    throw uncertain;
  }
  if(failure){
    if(/merge selected layers|selected layer to merge/.test(failure.message||''))throw Error('Photoshop 無法合併這些圖層，請先另製合併副本 / '+failure.message);
    throw failure;
  }
  // Rolling back restores the layers and the selection; the caller checks
  // the selection again before using the pixels.
  if((await topLayer(action)).index!==before.index)throw Error('無法確認暫時合併副本已移除，請檢查文件');
  return planes;
}
async function selectSource(action,src){
  const ids=src.layerIDs||[src.layerID];
  await selectLayer(action,src.layerID);
  for(const id of ids)if(id!==src.layerID)await selectLayer(action,id,true);
}
function readFrom(action,imaging,doc,ctx,progress,src){
  return src.composite?readComposite(action,imaging,doc,ctx,progress,src):readSource(imaging,doc,ctx,progress,src.layerID,src.layerKind);
}
async function readSource(imaging,doc,ctx,progress,layerID,layerKind=1){
  const {id,width,height}=doc;
  if(!Number.isInteger(layerID)||layerID<0)throw Error('無法確認來源圖層 ID，請重新讀取。');
  progress('03 / Imaging.getPixels · 正在讀取像素 '+width+' × '+height);
  const options={documentID:id,sourceBounds:{left:0,top:0,right:width,bottom:height},
    componentSize:8,colorSpace:'RGB',colorProfile:PROFILE,layerID,applyAlpha:false};
  let result;
  try{result=await imaging.getPixels(options);}
  catch(e){
    if(rendered.includes(layerKind))throw Error('這個文字、形狀或智慧型物件無法直接讀取，請先另製像素副本 / '+(e.message||String(e)));
    throw Error('imaging.getPixels / '+(e.message||String(e)));
  }
  const im=result && result.imageData;
  if(!im)throw Error('來源沒有可讀取的像素。');
  try{
    progress('04 / Decoding pixels · 轉換像素資料');
    const data=await im.getData({chunky:true}),n=im.components,iw=im.width,ih=im.height,b=result.sourceBounds;
    if(result.level!==undefined&&result.level!==0)throw Error('未取得原始解析度像素。');
    if(n!==3&&n!==4)throw Error('不支援的像素格式：'+n);
    if(data.length!==iw*ih*n)throw Error('Unexpected image buffer length');
    if(!Number.isInteger(iw)||!Number.isInteger(ih)||iw<1||ih<1)throw Error('來源沒有可讀取的像素。');
    const x0=b?b.left:0,y0=b?b.top:0;
    if(!Number.isInteger(x0)||!Number.isInteger(y0)||
       (!b && (iw!==width||ih!==height)) ||
       (b && ((b.right!==undefined && b.right!==x0+iw)||(b.bottom!==undefined && b.bottom!==y0+ih)))){
      throw Error('Invalid sourceBounds');
    }
    const luma=new Uint8Array(width*height);
    // getPixels may trim empty margins. Map back to the canvas before screening.
    const alpha=new Uint8Array(width*height);
    // Keep true color only when a visible sample is chromatic. Black and
    // white artwork still uses just the original luma and opacity planes.
    let any=false,chromatic=false,left=width,top=height,right=0,bottom=0;
    for(let y=0;y<ih;y++){
      if(ctx.isCancelled)throw Error('已取消讀取');
      const yy=y+y0;
      if(yy<0||yy>=height)continue;
      for(let x=0;x<iw;x++){
        const xx=x+x0;
        if(xx<0||xx>=width)continue;
        const k=(y*iw+x)*n,i=yy*width+xx,a=n===4?data[k+3]:255;
        const light=.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];
        alpha[i]=a;
        if(a){
          luma[i]=Math.round(light);any=true;
          if(data[k]!==data[k+1]||data[k+1]!==data[k+2]){
            chromatic=true;
            if(xx<left)left=xx;if(xx>=right)right=xx+1;
            if(yy<top)top=yy;if(yy>=bottom)bottom=yy+1;
          }
        }
      }
    }
    if(!any)throw Error('選取圖層在畫布內沒有可見像素。');
    if(!chromatic)return {luma,alpha};
    // Store only the chromatic bounding box. All channels outside it equal
    // luma. Transparent garbage from hidden pixels cannot affect validation.
    const color={left,top,width:right-left,height:bottom-top,
      data:new Uint8Array((right-left)*(bottom-top)*3)};
    for(let y=top,j=0;y<bottom;y++){
      checkCancelled(ctx);
      let k=((y-y0)*iw+left-x0)*n,i=y*width+left;
      for(let x=left;x<right;x++,k+=n,i++,j+=3){
        if(!alpha[i])continue;
        color.data[j]=data[k];color.data[j+1]=data[k+1];color.data[j+2]=data[k+2];
      }
    }
    return {luma,alpha,color};
  }finally{im.dispose();}
}
// v0.6.174: a plate's name ends with its dot shape, gradient (G50/0) and
// organic share (Or60). The panel hands them over with the plate; names are
// recognised without them, and an unknown mark is left out.
const plateMarks=/((?: (?:Square|Diamond|Ellipse|Cross|Euclid|Ring|Hex|Star|Triangle|Woven|G[0-9]{1,3}\/[0-9]{1,3}|Or[0-9]{1,3}))+)$/;
function unmarked(name){return typeof name==='string'?name.replace(plateMarks,''):name;}
function markOf(result){
  const found=plateMarks.exec(result&&result.mark||'');
  return found&&found[0]===result.mark?found[0]:'';
}
// Also recognize standalone pixel plates from Alpha 5 in older PSDs.
function generatedLayer(name){
  return /^Paper Texture$|^PRINT LAB — (?:Classic |Line |Grain |Threshold |Dither |Thermal |Screen Print |Xerox |Crosshatch |Concentric |Spiral |Sunburst |Stipple |Two Color Riso|Gradient Map|CMYK (?:Classic|Vintage|Graphic|Newsprint|Vivid|Custom)|Solid Ink)|^Pixel Ink — |^Ink [0-9]{2,} — #[0-9a-f]{6}$/i.test(unmarked(name));
}
function checkSource(src,originalOnly){
  if(src.mode!=='layer'||!Number.isInteger(src.layerID)||src.layerID<0)throw Error('請選取一個來源像素圖層。');
  if(originalOnly&&generatedLayer(src.layerName)){
    throw Error('請選取原始像素圖層，避免再次製版。');
  }
}
function capture(progress=()=>{},mode='layer',originalOnly=false){return serial(async()=>{
  // Reject obsolete source requests before contacting Photoshop.
  if(mode!=='layer')throw Error('僅支援選取單一像素圖層。');
  progress('02a / Waiting for Photoshop · 等待 Modal');let captured;
  await modal('PRINT LAB — Read document',async(ctx,ps)=>{
    if(ctx.isCancelled)throw Error('已取消讀取');
    progress('02b / Connecting action · 連接 BatchPlay');const action=connect('photoshop.action',()=>ps.action);
    progress('02c / BatchPlay get document · 取得文件資訊');const doc=await documentInfo(action);const state=await history(action);
    progress('02d / Connecting imaging · 連接 Imaging API');const imaging=connect('photoshop.imaging',()=>ps.imaging);
    progress('02e / Selected layer · 核對選取圖層');
    Object.assign(doc,await selectedLayer(action));
    checkSource(doc,originalOnly);
    const planes=await readFrom(action,imaging,doc,ctx,progress,doc);
    const end=await documentInfo(action),endState=await history(action);
    if(!sameDoc(doc,end)||(state!==null&&endState!==state)||ctx.isCancelled)throw Error('讀取時文件已變更或取消，請重新讀取。');
    await verifyLayer(action,doc,originalOnly);
    checkCancelled(ctx);
    captured=Object.assign(doc,{state},planes);
    if(generatedLayer(doc.layerName))captured.generated=true;
  });if(!captured)throw Error('未取得來源像素');return captured;
});}
async function makeImage(result,imaging,components=3){return imaging.createImageDataFromBuffer(result.data,{width:result.width,height:result.height,components,colorSpace:'RGB',colorProfile:PROFILE,chunky:true});}
function preview(result){return serial(async()=>{
  let url;await modal('PRINT LAB — Preview',async(ctx,ps)=>{
    if(ctx.isCancelled)throw Error('已取消預覽');const imaging=connect('photoshop.imaging (preview)',()=>ps.imaging);
    const im=await makeImage(result,imaging);try{url='data:image/jpeg;base64,'+await imaging.encodeImageData({imageData:im,base64:true});}finally{im.dispose();}
  });if(!url)throw Error('未取得預覽影像');return url;
});}
async function topLayer(action){const n=await get(action,targetDoc,'numberOfLayers');if(!Number.isInteger(n.numberOfLayers)||n.numberOfLayers<0)throw Error('Invalid layer count');return {index:n.numberOfLayers,id:(await get(action,{_ref:'layer',_index:n.numberOfLayers},'layerID')).layerID};}
function sameColor(a,b){
  if(!a||!b)return a===b;
  if(a.left!==b.left||a.top!==b.top||a.width!==b.width||a.height!==b.height)return false;
  for(let i=0;i<a.data.length;i++)if(a.data[i]!==b.data[i])return false;
  return true;
}
async function verifySource(action,imaging,ctx,src,originalOnly){
  checkSource(src,originalOnly);
  const doc=await documentInfo(action),state=await history(action);
  if(!sameDoc(src,doc)||(src.state!==null&&state!==src.state&&!(src.states||[]).includes(state)))throw Error('來源文件已變更，請重新讀取');
  await verifyLayer(action,src,originalOnly);
  // Without reliable history, equal-luminance recoloring is also a change.
  if(src.state===null){
    const now=await readFrom(action,imaging,doc,ctx,()=>{},src);
    if(!sameColor(now.color,src.color)||now.luma.some((v,i)=>v!==src.luma[i]) || now.alpha.some((v,i)=>v!==src.alpha[i])){
      throw Error('來源文件已變更，請重新讀取');
    }
    await verifyLayer(action,src,originalOnly);
  }
  return doc;
}
async function validateOutput(action,imaging,ctx,src,result,{originalOnly=false,cropped=false,paperOnly=false}={}){
  let doc;
  try{doc=await verifySource(action,imaging,ctx,src,originalOnly||['solid','pair','gradient','cmyk'].includes(result?.screen));}
  catch(e){
    const failure=Error(e.message||String(e));
    failure.staleSource=true;
    throw failure;
  }
  checkCancelled(ctx);
  if(paperOnly)return doc; // A paper-only action has no rendered image.
  validateFrame(doc,result,cropped);
  return doc;
}
function validateFrame(doc,result,cropped){
  if(!result)throw Error('缺少墨版資料');
  if(cropped){
    const {left,top,width,height,data}=result;
    if(![left,top,width,height].every(Number.isInteger)||left<0||top<0||width<1||height<1||
       left+width>doc.width||top+height>doc.height||!(data instanceof Uint8Array)||data.length!==width*height*4){
      throw Error('透明墨版尺寸或像素資料不符');
    }
  }else if(result.width!==doc.width||result.height!==doc.height)throw Error('輸出尺寸不符');
}
async function restoreSource(action,ctx,src,originalOnly){
  checkCancelled(ctx);
  await selectSource(action,src);
  await verifyLayer(action,src,originalOnly);
  checkCancelled(ctx);
}
async function finishHistory(ctx,sid,ok,failure){
  try{await ctx.hostControl.resumeHistory(sid,ok);}
  catch(e){
    const reason=failure?(failure.message||failure)+' / ':'';
    const uncertain=Error(reason+(ok?'提交':'回復')+'歷史紀錄失敗，請檢查文件 / '+(e.message||e));
    uncertain.staleSource=true;
    throw uncertain;
  }
}
// Sample the committed history inside the same modal, reusing both layer planes.
// Missing or unchanged history IDs require a pixel check on the next write.
async function continuedLayer(action,src){
  const state=src.state===null?null:await history(action);
  // Every state this source was read or continued at holds the same pixels,
  // so an Undo of our own output may go on from there (v0.6.174).
  return {...src,state:state===src.state?null:state,
    states:state===null||state===src.state?[]:[...(src.states||[src.state]),state].slice(-60)};
}
async function restoreSelection(imaging,doc,saved){
  const b=saved.sourceBounds||{left:0,top:0};
  await imaging.putSelection({documentID:doc.id,imageData:saved.imageData,replace:true,targetBounds:{left:b.left,top:b.top}});
}
async function layerIDAt(action,index){
  return (await get(action,{_ref:'layer',_index:index},'layerID')).layerID;
}
async function quickSourceIndex(action,id,top){
  if(id===top.id)return top.index;
  // itemIndex counts a Background as 1, while Action Manager addresses it
  // at 0. Resolve the offset by ID, including group boundary rows.
  const {itemIndex}=await get(action,layerRef(id),'itemIndex');
  if(Number.isInteger(itemIndex)){
    for(const index of [itemIndex,itemIndex-1]){
      if(index>=0&&index<top.index&&await layerIDAt(action,index)===id)return index;
    }
  }
  throw Error('無法確認來源圖層的位置，請重新讀取。');
}
async function createPixelLayer(action,ctx,src,name,{stack=null,position=null,aboveSource=false}={}){
  const oldTop=await topLayer(action);
  if(!Number.isInteger(oldTop.id))throw Error('Invalid top layer ID');
  const sourceIndex=aboveSource?await quickSourceIndex(action,src.layerID,oldTop):null;
  const anchor=aboveSource?src.layerID:(position?.anchor??(stack?topMember(stack):oldTop.id));
  const belowTop=aboveSource&&sourceIndex<oldTop.index;
  const upperID=belowTop?await layerIDAt(action,sourceIndex+1):null;
  if(belowTop&&!Number.isInteger(upperID))throw Error('無法確認來源上方的圖層');
  // Selecting an expanded folder can put the first pixel plate inside it,
  // where moving to the top index can still leave it under the group header.
  // Clear only the layer target, inside the suspended history. Quick Apply and
  // insertions into an existing stack must keep their explicit anchors.
  if(!aboveSource&&!stack&&section(await get(action,layerRef(anchor),'layerSection'))==='layerSectionStart'){
    checkCancelled(ctx);
    try{await command(action,{_obj:'selectNoLayers',_target:[targetLayer]},'clear layer target');}
    catch(e){
      // Hosts without this command can still take the verified move path.
      checkCancelled(ctx);
      await selectLayer(action,anchor);
    }
  }else await selectLayer(action,anchor);
  checkCancelled(ctx);
  const made=await command(action,{_obj:'make',_target:[{_ref:'layer'}],using:{_obj:'layer',name}},'make pixel layer');
  const layerID=(await get(action,targetLayer,'layerID')).layerID;
  const returned=Array.isArray(made.layerID)?made.layerID[0]:made.layerID;
  if(!Number.isInteger(layerID)||layerID<0||layerID===oldTop.id||layerID===src.layerID||
     (Number.isInteger(returned)&&returned!==layerID))throw Error('Could not verify new layer ID');
  let top=await topLayer(action);
  if(top.index!==oldTop.index+1)throw Error('無法確認新增的像素圖層數量');
  if(stack){
    await verifyInsertion(action,oldTop,stack,layerID,anchor,position?.index??(stack.index-1));
    return layerID;
  }
  if(belowTop){
    // v0.6.104: with a source group selected, the new layer is made inside it,
    // under its header. Bring it forward once, out of the group, to sit
    // directly above the group like any other source.
    if(src.composite&&await layerIDAt(action,sourceIndex)===layerID&&await layerIDAt(action,sourceIndex+1)===src.layerID){
      checkCancelled(ctx);
      if((await get(action,targetLayer,'layerID')).layerID!==layerID)await selectLayer(action,layerID);
      await command(action,{_obj:'move',_target:[targetLayer],to:{_ref:'layer',_enum:'ordinal',_value:'next'}},'bring output above source group');
    }
    // A boundary between these two IDs would put the output in a different group.
    if(top.id!==oldTop.id||layerID===upperID||await layerIDAt(action,sourceIndex)!==src.layerID||
       await layerIDAt(action,sourceIndex+1)!==layerID||await layerIDAt(action,sourceIndex+2)!==upperID){
      throw Error('無法確認新圖層位於來源正上方，已停止以保護原圖。');
    }
    checkCancelled(ctx);
    return layerID;
  }
  if(top.id!==layerID)top=await escapeGroup(action,ctx,layerID,oldTop,'output layer','無法確認新圖層的位置');
  const belowID=await layerIDAt(action,oldTop.index);
  if(top.id!==layerID||top.index!==oldTop.index+1||belowID!==oldTop.id){
    throw Error('無法確認輸出圖層位置，已停止以保護原圖。新層 '+layerID+'、原頂層 '+oldTop.id+
      '，讀回 '+top.id+' / '+belowID+'。');
  }
  checkCancelled(ctx);
  return layerID;
}
function apply(src,result,name,progress=()=>{}){return serial(async()=>{
  let continuedSource;
  await modal('PRINT LAB — Apply',async(ctx,ps)=>{
    const action=connect('photoshop.action (apply)',()=>ps.action),imaging=connect('photoshop.imaging (apply)',()=>ps.imaging);
    const rgba=result?.components===4;
    const doc=await validateOutput(action,imaging,ctx,src,result,{cropped:rgba});
    const title=result.screen==='cmyk'?name:
      result.screen==='gradient'?'PRINT LAB — Gradient Map':
      result.screen==='pair'?'PRINT LAB — Two Color Riso':
      result.screen==='solid'?'PRINT LAB — Solid Ink':
      result.screen==='grain'?'PRINT LAB — Grain Screen':
      result.screen==='threshold'?'PRINT LAB — Threshold':
      result.screen==='dither'?'PRINT LAB — Dither':
      result.screen==='thermal'?'PRINT LAB — Thermal Print':
      result.screen==='print'?'PRINT LAB — Screen Print':
      result.screen==='xerox'?'PRINT LAB — Xerox Copy':
      result.screen==='hatch'?'PRINT LAB — Crosshatch':
      result.screen==='circle'?'PRINT LAB — Concentric':
      result.screen==='ray'?'PRINT LAB — Sunburst':
      result.screen==='stipple'?'PRINT LAB — Stipple':
      result.screen==='line'?'PRINT LAB — Line Screen':'PRINT LAB — Classic Screen';
    const saved=rgba?await saveSelection(action,imaging,doc,ctx):null;
    let sid,im,ok=false,failure;
    try{
      checkCancelled(ctx);
      sid=await ctx.hostControl.suspendHistory({documentID:doc.id,name:title});
      if(sid==null)throw Error('無法取得歷史紀錄 ID');
      checkCancelled(ctx);
      progress('07a / Creating output layer · 建立效果圖層');
      if(saved)await deselect(action);
      if(!rgba)im=await makeImage(result,imaging);
      const layerID=await createPixelLayer(action,ctx,src,name,{aboveSource:true});
      progress('07b / Imaging.putPixels · 寫入效果像素');
      if(rgba)await writePixelInk(action,imaging,ctx,doc,layerID,result);
      else await imaging.putPixels({documentID:doc.id,layerID,imageData:im,replace:true,targetBounds:{left:0,top:0},commandName:'PRINT LAB pixels'});
      await restoreSource(action,ctx,src,['solid','pair','gradient','cmyk'].includes(result.screen));
      if(saved)await restoreSelection(imaging,doc,saved);
      checkCancelled(ctx);
      ok=true;
    }catch(e){
      failure=e;
      throw e;
    }finally{
      try{if(sid!=null)await finishHistory(ctx,sid,ok,failure);}
      finally{if(im)im.dispose();if(saved)saved.imageData.dispose();}
    }
    continuedSource=await continuedLayer(action,src);
  });
  return continuedSource;
});}
async function writePixelInk(action,imaging,ctx,doc,layerID,result){
  const im=await makeImage(result,imaging,4);
  try{
    checkCancelled(ctx);
    if(im.hasAlpha===false||im.components!==4)throw Error('無法建立 RGBA 像素資料。');
    const targetBounds={left:result.left,top:result.top};
    await imaging.putPixels({documentID:doc.id,layerID,imageData:im,replace:true,targetBounds,commandName:'PRINT LAB pixels'});
    checkCancelled(ctx);
    const layer=await get(action,layerRef(layerID)),b=layer.boundsNoEffects||layer.bounds;
    if(layer.layerID!==layerID||layer.layerKind!==1||layer.hasUserMask||layer.hasVectorMask||
       !b||value(b.left)!==result.left||value(b.top)!==result.top||
       value(b.right)!==result.left+result.width||value(b.bottom)!==result.top+result.height){
      throw Error('無法確認透明墨版的圖層或像素範圍。');
    }
  }finally{im.dispose();}
}
// Editable output uses the same native queue and source check as Quick Apply.
function checkCancelled(ctx){
  if(ctx.isCancelled)throw Error('已取消');
}
function fillColor(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Invalid fill color');
  // Photoshop actionJSON calls the RGB green component "grain".
  return {_obj:'RGBColor',red:parseInt(hex.slice(1,3),16),grain:parseInt(hex.slice(3,5),16),blue:parseInt(hex.slice(5,7),16)};
}
function layerRef(id){return {_ref:'layer',_id:id};}
function section(layer){return layer.layerSection && layer.layerSection._value || layer.layerSection;}
function requireFill(layer,name,allowHidden=false){
  const type=layer.adjustment && layer.adjustment[0];
  if(layer.name!==name || !(layer.layerKind===11 || (type && type._obj==='solidColorLayer')) ||
     layer.group===true || layer.hasVectorMask===true || (!allowHidden && layer.visible===false)){
    throw Error('無法確認完整的純色填滿圖層 '+name);
  }
}
// A new layer made while an open group is targeted lands as that group's
// first child, under its header. v0.6.101: hosts differ on whether an index
// move to the top takes it out of the group (04B / 09c / 10c), so try the
// index move first, then Bring Forward, and verify the stack after each.
// Each step starts only from the verified first slot under the old top.
async function escapeGroup(action,ctx,id,oldTop,label,misplaced){
  const slot=async()=>{
    const top=await topLayer(action);
    if(top.index!==oldTop.index+1)throw Error('無法確認新增的圖層數量 · '+label);
    return {top,under:top.id===oldTop.id&&await layerIDAt(action,oldTop.index)===id};
  };
  let {top,under}=await slot();
  if(top.id===id)return top;
  if(!under)throw Error(misplaced);
  const moves=[
    ()=>command(action,{_obj:'move',_target:[layerRef(id)],to:{_ref:'layer',_index:top.index},
      adjustment:false,version:5},'move '+label+' to top'),
    async()=>{
      // Bring Forward acts on the target; address only the verified new layer.
      if((await get(action,targetLayer,'layerID')).layerID!==id)await selectLayer(action,id);
      return command(action,{_obj:'move',_target:[targetLayer],to:{_ref:'layer',_enum:'ordinal',_value:'next'}},
        'bring '+label+' forward');
    }
  ];
  let failure=null;
  for(const move of moves){
    checkCancelled(ctx);
    try{await move();failure=null;}
    catch(e){checkCancelled(ctx);failure=e;}
    ({top,under}=await slot());
    if(top.id===id||!under)return top;
  }
  // Report the host's own refusal rather than the generic order check.
  if(failure)throw failure;
  return top;
}
async function selectLayer(action,id,add=false){
  const d={_obj:'select',_target:[layerRef(id)],makeVisible:false};
  if(add)d.selectionModifier={_enum:'selectionModifierType',_value:'addToSelection'};
  await command(action,d,'select layer '+id);
}
async function createFill(action,ctx,previousID,name,color){
  checkCancelled(ctx);
  const made=await command(action,{
    _obj:'make',_target:[{_ref:'contentLayer'}],
    using:{_obj:'contentLayer',name,type:{_obj:'solidColorLayer',color}}
  },'make '+name);
  checkCancelled(ctx);
  const layer=await get(action,targetLayer),id=layer.layerID;
  const returned=Array.isArray(made.layerID)?made.layerID[0]:made.layerID;
  if(!Number.isInteger(id)||id===previousID||(Number.isInteger(returned)&&returned!==id)){
    throw Error('無法確認新圖層 ID · '+name);
  }
  requireFill(layer,name);
  return id;
}
async function makeFill(action,ctx,previous,name,color){
  const id=await createFill(action,ctx,previous.id,name,color);
  let top=await topLayer(action);
  if(top.index!==previous.index+1)throw Error('Unexpected layer count · '+name);
  // With an expanded group selected, the fill may initially be inside that group.
  if(top.id!==id){
    if(top.id!==previous.id)throw Error('Unexpected top layer · '+name);
    top=await escapeGroup(action,ctx,id,previous,name,'無法確認新增圖層的位置 · '+name);
  }
  const below=await get(action,{_ref:'layer',_index:previous.index},'layerID');
  if(top.index!==previous.index+1 || top.id!==id || below.layerID!==previous.id)throw Error('無法確認圖層順序 · '+name);
  return top;
}
function deselect(action){
  return command(action,{_obj:'set',_target:[{_ref:'channel',_property:'selection'}],
    to:{_enum:'ordinal',_value:'none'}},'deselect');
}
async function saveSelection(action,imaging,doc,ctx){
  // Photoshop returns a missing-property error for a document without a marquee.
  const result=await action.batchPlay([{_obj:'get',_target:[{_property:'selection'},targetDoc],
    _options:{dialogOptions:'dontDisplay'}}],{});
  checkCancelled(ctx);
  const r=result && result[0];
  if(!r)throw Error('無法檢查選取範圍');
  if(r._obj==='error'||r.result<0){
    if(r.result===-25920)return null;
    throw Error('get selection / '+(r.message||r.result));
  }
  if(!r.selection)return null;
  if(typeof imaging.getSelection!=='function'||typeof imaging.putSelection!=='function'){
    throw Error('無法保留選取範圍，請先取消選取');
  }
  const saved=await imaging.getSelection({documentID:doc.id,sourceBounds:{left:0,top:0,right:doc.width,bottom:doc.height}});
  if(!saved || !saved.imageData)throw Error('無法備份選取範圍');
  return saved;
}
async function writeMask(imaging,ctx,doc,inkID,mask){
  const im=await imaging.createImageDataFromBuffer(mask.data,{
    width:doc.width,height:doc.height,components:1,chunky:false,colorSpace:'Grayscale',colorProfile:'Gray Gamma 2.2'
  });
  try{
    checkCancelled(ctx);
    await imaging.putLayerMask({documentID:doc.id,layerID:inkID,kind:'user',replace:true,
      targetBounds:{left:0,top:0},imageData:im,commandName:'PRINT LAB — Ink mask'});
  }finally{im.dispose();}
}
async function verifyMask(imaging,ctx,doc,inkID,mask){
  // Bound the readback buffer, including for a 24 MP document.
  const rows=Math.max(1,Math.floor(1048576/doc.width));
  for(let top=0;top<doc.height;top+=rows){
    checkCancelled(ctx);
    const bottom=Math.min(top+rows,doc.height);
    const result=await imaging.getLayerMask({documentID:doc.id,layerID:inkID,kind:'user',
      sourceBounds:{left:0,top,right:doc.width,bottom}});
    const im=result.imageData,b=result.sourceBounds;
    try{
      if(im.components!==1||im.width!==doc.width||im.height!==bottom-top||(b&&(b.left!==0||b.top!==top))){
        throw Error('墨版遮色片範圍不符');
      }
      const pixels=await im.getData({chunky:false});
      if(pixels.length!==doc.width*im.height)throw Error('墨版遮色片長度不符');
      const start=top*doc.width;
      for(let i=0;i<pixels.length;i++){
        if(pixels[i]!==mask.data[start+i])throw Error('墨版遮色片讀回不符 · pixel '+(start+i));
      }
    }finally{im.dispose();}
  }
}
function requireStop(child,label){
  requireFill(child,label);
  if(blend(child)!=='normal'||!child.hasUserMask||child.userMaskEnabled===false||child.userMaskLinked===false){
    throw Error('色標遮色片或混合模式不符');
  }
}
async function groupLayers(action,ctx,oldTop,name,ids,labels=null,{gradient=false,multiply=false,torn=false,inner=null}={}){
  // Shared stacks start with a single layer. Verify editable children after grouping.
  for(let i=0;i<ids.length;i++)await selectLayer(action,ids[i],i>0);
  checkCancelled(ctx);
  await command(action,{_obj:'make',_target:[{_ref:'layerSection'}],from:targetLayer,
    using:{_obj:'layerSection',name}},'group new layers');
  checkCancelled(ctx);
  // A selected gradient subgroup occupies one row plus its stops and end.
  const top=await topLayer(action),count=ids.length+(inner?inner.ids.length+1:0);
  if(top.index!==oldTop.index+count+2||!Number.isInteger(top.id)||[oldTop.id,...ids].includes(top.id)){
    throw Error('無法確認頂層群組 ID');
  }
  const at=(offset,property)=>get(action,{_ref:'layer',_index:top.index-offset},property);
  const group=await at(0),end=await at(count+1,'layerSection'),original=await at(count+2,'layerID');
  if(group.layerID!==top.id||section(group)!=='layerSectionStart'||section(end)!=='layerSectionEnd'||
     original.layerID!==oldTop.id||group.visible===false||group.hasUserMask||group.hasVectorMask){
    throw Error('群組、圖層順序或遮色片驗證失敗');
  }
  for(let i=0;i<ids.length;i++){
    if(inner&&i===ids.length-1){
      const colors=await at(1);
      if(colors.layerID!==inner.id||colors.name!==inner.name||section(colors)!=='layerSectionStart'||
         colors.visible===false||colors.hasUserMask||colors.hasVectorMask||colors.group===true||
         blend(colors)!=='multiply'||section(await at(inner.ids.length+2,'layerSection'))!=='layerSectionEnd'){
        throw Error('無法確認三色群組與紙張的疊印順序。');
      }
      for(let j=0;j<inner.ids.length;j++){
        const stop=await at(inner.ids.length+1-j);
        if(stop.layerID!==inner.ids[j])throw Error('色標順序不符。');
        requireStop(stop,inner.labels[j]);
      }
      continue;
    }
    const child=await at(count-i);
    if(child.layerID!==ids[i])throw Error('群組、圖層順序或遮色片驗證失敗');
    if(labels){
      const label=labels[i];
      if(label==='Paper Texture'){
        if(labels[i-1]!=='Paper'||child.name!==label||child.layerKind!==1||child.group!==true||
           blend(child)!=='linearLight'||child.visible===false||child.hasUserMask||child.hasVectorMask){
          throw Error('群組內紙紋未正確剪裁至 Paper。');
        }
        continue;
      }
      if(gradient){requireStop(child,label);continue;}
      requireFill(child,label);
      const ink=label!=='Paper';
      if(multiply&&ink&&(blend(child)!=='multiply'||child.userMaskLinked===false))throw Error('墨版混合或連結狀態不符');
      const masked=ink||torn;
      if(masked?(!child.hasUserMask||child.userMaskEnabled===false):child.hasUserMask)throw Error('群組、圖層順序或遮色片驗證失敗');
    }
  }
  if(group.name!==name){
    checkCancelled(ctx);
    await command(action,{_obj:'set',_target:[layerRef(top.id)],to:{_obj:'layer',name}},'name output group');
    if((await at(0,'name')).name!==name)throw Error('無法確認群組名稱');
  }
  return top;
}
async function makePaper(action,ctx,oldTop,color,tear=null,imaging=null,doc=null){
  await selectLayer(action,oldTop.id);
  const paper=await makeFill(action,ctx,oldTop,'Paper',color);
  // A torn sheet keeps the fill's mask and takes the tear; otherwise the
  // Paper is a plain, unmasked fill.
  if(tear){
    await writeMask(imaging,ctx,doc,paper.id,{data:tear});
    await verifyMask(imaging,ctx,doc,paper.id,{data:tear});
  }else await removePaperMask(action,ctx,paper.id);
  return paper;
}
async function removePaperMask(action,ctx,id){
  // Only a new fill or a sheet whose previous mask was verified byte for byte.
  const active=await get(action,targetLayer);
  if(active.layerID!==id)throw Error('未選取新 Paper 圖層');
  if(active.hasUserMask){
    checkCancelled(ctx);
    await command(action,{_obj:'delete',_target:[{_ref:'channel',_enum:'channel',_value:'mask'}],apply:false},'remove Paper mask');
  }
}
function blend(layer){return layer.mode && layer.mode._value || layer.mode;}
function stackConflict(reason){
  throw Error('PRINT LAB 群組 · '+reason);
}
// Protect user styles on an existing texture. A Photoshop FX descriptor
// can contain only bookkeeping, empty lists or explicitly absent defaults.
// Turning a style off does not remove it, so enabled:false alone still counts.
function protectTextureEffects(layer){
  const fx=layer.layerEffects;
  if(fx==null||fx===false)return;
  const present=effect=>effect?.present!==false;
  const key=typeof fx!=='object'?'layerEffects':Object.keys(fx).find(k=>{
    const entry=fx[k];
    if(k==='_obj')return entry!=='layerEffects';
    if(k==='scale'||k==='masterFXSwitch'||k==='layerFXVisible')return false;
    return Array.isArray(entry)?entry.some(present):present(entry);
  });
  if(key!==undefined)stackConflict('Paper Texture 含有效果或未辨識的欄位（'+key+'），已停止以保留紙紋。');
}
function requireTexture(layer,id){
  if(layer.layerID!==id||layer.name!=='Paper Texture'||section(layer)!=='layerSectionContent'){
    stackConflict('Paper Texture 的 ID、名稱或圖層位置不符。');
  }
  if(layer.layerKind!==1)stackConflict('Paper Texture 須為像素圖層，讀回類型 '+layer.layerKind+'。');
  if(layer.hasUserMask||layer.hasVectorMask)stackConflict('Paper Texture 含有遮色片。');
  if(layer.group!==true)stackConflict('Paper Texture 未確認剪裁至 Paper，group='+layer.group+'。');
  if(blend(layer)!=='linearLight')stackConflict('Paper Texture 須為線性光源，讀回 '+blend(layer)+'。');
}
// Reconstruct the group from the current PSD every time. Never trust a cached
// layer ID or a group name alone. Ink writes never edit existing paper.
async function readStack(action,ctx,index,{preflight=true}={}){
  const at=i=>get(action,{_ref:'layer',_index:i});
  const group=await at(index);
  if(group.name!=='PRINT LAB'||section(group)!=='layerSectionStart'||!Number.isInteger(group.layerID)){
    stackConflict('無法確認群組名稱或 ID。');
  }
  if(group.hasUserMask||group.hasVectorMask||group.group===true)stackConflict('群組含遮色片或剪裁，無法續加。');
  if(group.visible===false||group.layerLocking && group.layerLocking.protectAll){
    throw Error('請先顯示並解除鎖定 PRINT LAB 群組。');
  }
  const inks=[],sourceIDs=[],numbers=new Set(),ids=new Set([group.layerID]);
  let next=1,paperID=null,textureID=null;
  for(let i=index-1;i>=1;i--){
    checkCancelled(ctx);
    // Keep the boundary-only query for the usual case directly below Paper.
    if(paperID!==null && section(await get(action,{_ref:'layer',_index:i},'layerSection'))==='layerSectionEnd'){
      return {index,id:group.layerID,inks,paperID,textureID,next,sourceIDs};
    }
    const layer=await at(i),id=layer.layerID;
    if(section(layer)==='layerSectionEnd'){
      if(textureID!==null)stackConflict('Paper Texture 下方缺少 Paper。');
      if(!inks.length)stackConflict('群組內沒有可辨識的墨版或紙張。');
      return {index,id:group.layerID,inks,paperID,textureID,next,sourceIDs};
    }
    if(section(layer)!=='layerSectionContent')stackConflict('請將子群組「'+layer.name+'」移到群組外。');
    if(!Number.isInteger(id)||id<0||ids.has(id))stackConflict('圖層「'+layer.name+'」的 ID 無效或重複。');
    ids.add(id);
    if(paperID!==null){
      // A pasted source can land under Paper. Track it for verification only.
      if(layer.name==='Paper')stackConflict('有多個 Paper，請只保留一張紙。');
      if(layer.layerKind!==1||layer.group===true||layer.hasUserMask||layer.hasVectorMask||layer.layerEffects||
         typeof layer.name!=='string'||generatedLayer(layer.name)||/^Ink(?: |$)/i.test(layer.name)){
        stackConflict('Paper 下方僅支援一般像素素材。請將「'+layer.name+'」移到群組外。');
      }
      sourceIDs.push(id);
      continue;
    }
    if(textureID!==null&&layer.name!=='Paper')stackConflict('只允許一個 Paper Texture，請放在 Paper 正上方。');
    if(layer.name==='Paper Texture'){
      // The index establishes order, the same ID used by putPixels supplies
      // the full clipping and blend properties, including on later additions.
      const texture=await get(action,layerRef(id));
      requireTexture(texture,id);
      if(preflight)protectTextureEffects(texture);
      textureID=id;
      continue;
    }
    if(layer.name==='Paper'){
      requireFill(layer,'Paper',true);
      // A torn sheet's Paper carries the tear as its mask (v0.6.31).
      if(blend(layer)!=='normal')stackConflict('Paper 須使用正常模式。');
      paperID=id;
      continue;
    }
    const match=/^Ink ([0-9]{2,}) — #[0-9A-F]{6}$/.exec(unmarked(layer.name));
    const num=match && Number(match[1]);
    if(!num||!Number.isSafeInteger(num+1))stackConflict('「'+layer.name+'」不符合墨版命名。請還原版名，或將素材移到群組外。');
    if(numbers.has(num))stackConflict('墨版編號重複，請檢查「'+layer.name+'」。');
    const pixel=layer.layerKind===1;
    if(pixel){
      if(layer.group===true||layer.hasVectorMask||layer.hasUserMask)stackConflict('「'+layer.name+'」須為無遮色片的像素墨版。');
    }else{
      if(!layer.hasUserMask)stackConflict('「'+layer.name+'」缺少遮色片。');
      requireFill(layer,layer.name,true);
    }
    if(blend(layer)!=='multiply')stackConflict('請將「'+layer.name+'」設為 Multiply（色彩增值）。');
    numbers.add(num);
    next=Math.max(next,num+1);
    inks.push({layerID:id,pixel,name:layer.name,visible:layer.visible,
      userMaskEnabled:layer.userMaskEnabled,userMaskLinked:layer.userMaskLinked});
  }
  stackConflict('無法確認群組底端。');
}
async function findStack(action,ctx,top){
  // Index 0, when present, is a background. Fetch only two small properties
  // per layer in bounded batches, even for text and smart object documents.
  let depth=0,found=0;
  for(let hi=top;hi>0;hi-=32){
    checkCancelled(ctx);
    const queries=[];
    for(let i=hi;i>Math.max(0,hi-32);i--){
      for(const prop of ['layerSection','name']){
        queries.push({_obj:'get',_target:[{_property:prop},{_ref:'layer',_index:i}],_options:{dialogOptions:'dontDisplay'}});
      }
    }
    const rows=await action.batchPlay(queries,{});
    if(!rows||rows.length!==queries.length)throw Error('無法取得圖層清單');
    for(let j=0;j<rows.length;j+=2){
      const kind=rows[j] && section(rows[j]),name=rows[j+1] && rows[j+1].name;
      if(kind==='layerSectionEnd'){
        if(--depth<0)stackConflict('無法確認群組起點。');
        continue;
      }
      if(!['layerSectionStart','layerSectionContent'].includes(kind)||typeof name!=='string')throw Error('無法確認圖層結構');
      if(name==='PRINT LAB'){
        if(kind!=='layerSectionStart')stackConflict('請將同名圖層「PRINT LAB」改名。');
        if(depth)stackConflict('請將 PRINT LAB 群組移至文件最外層。');
        if(found)stackConflict('有多個同名群組，請將其他 PRINT LAB 群組改名。');
        found=hi-j/2;
      }
      if(kind==='layerSectionStart')depth++;
    }
  }
  if(depth)stackConflict('無法確認群組底端。');
  return found?readStack(action,ctx,found):null;
}

async function verifyInsertion(action,oldTop,stack,id,anchor,index){
  const top=await topLayer(action);
  const at=async i=>(await get(action,{_ref:'layer',_index:i},'layerID')).layerID;
  if(top.index!==oldTop.index+1||top.id!==oldTop.id||id===stack.paperID||id===stack.textureID||stack.sourceIDs.includes(id)||
     stack.inks.some(l=>l.layerID===id)||await at(stack.index+1)!==stack.id||
     await at(index+1)!==id||await at(index)!==anchor){
    throw Error('無法確認新圖層位於共用群組內');
  }
}
// The panel supplies a small reproducible mask recipe per document. An
// ID alone never grants write access, even after Read or a manual edit.
const paperMasks=new Map();
async function writePaper(action,ctx,oldTop,stack,color,tear,imaging,doc,rect){
  if(!stack)return (await makePaper(action,ctx,oldTop,color,tear,imaging,doc)).id;
  if(stack.paperID!==null){
    const id=stack.paperID;
    await selectLayer(action,id);
    const paper=await get(action,targetLayer);
    requireFill(paper,'Paper',true);
    if(paper.layerID!==id||paper.layerLocking?.protectAll||paper.visible===false||
       (paper.adjustment?.[0]&&paper.adjustment[0]._obj!=='solidColorLayer')){
      throw Error('請先顯示並解除鎖定 Paper，再套用紙色。');
    }
    checkCancelled(ctx);
    const known=paperMasks.get(doc.id);
    const prior=known?.id===id&&known.width===doc.width&&known.height===doc.height?known:null;
    const restoreCanvas=paper.hasUserMask&&prior?.bounded&&!rect&&!tear;
    if(paper.hasUserMask&&(rect||prior?.bounded)){
      if(paper.userMaskEnabled===false||paper.userMaskLinked===false)throw Error('請先啟用並連結 Paper 的遮色片。');
      // A reopened PSD with the same sheet can still change stock. A
      // different or hand-painted mask must not be silently replaced.
      try{await verifyMask(imaging,ctx,doc,id,{data:prior?prior.draw():tear});}
      catch(e){
        checkCancelled(ctx);
        throw Error('無法確認原有 Paper 遮色片，已保留原圖。請檢查遮色片。 / '+e.message);
      }
    }
    // Address only the verified fill. Preserve the layer ID, effects and opacity.
    await command(action,{_obj:'set',_target:[{_ref:'contentLayer',_enum:'ordinal',_value:'targetEnum'}],
      to:{_obj:'solidColorLayer',color}},'set Paper color');
    const updated=await get(action,layerRef(id));
    const rgb=updated.adjustment?.[0]?.color;
    if(updated.layerID!==id||(rgb?._obj==='RGBColor'&&['red','grain','blue'].some(k=>{
      const v=k==='grain'?rgb.grain??rgb.green:rgb[k];
      return !Number.isFinite(v)||Math.abs(v-color[k])>1;
    })))throw Error('無法確認更新後的紙張顏色。');
    if(restoreCanvas){
      await removePaperMask(action,ctx,id);
      if((await get(action,layerRef(id))).hasUserMask)throw Error('無法確認 Paper 已恢復整張畫布。');
    }else await tearPaper(action,imaging,ctx,doc,id,tear);
    return id;
  }
  // Insert above the lowest plate, then move only the new fill down one slot.
  const anchor=stack.inks[stack.inks.length-1].layerID,index=stack.index-stack.inks.length;
  await selectLayer(action,anchor);
  const id=await createFill(action,ctx,anchor,'Paper',color);
  await verifyInsertion(action,oldTop,stack,id,anchor,index);
  if(tear)await tearPaper(action,imaging,ctx,doc,id,tear);
  else await removePaperMask(action,ctx,id);
  checkCancelled(ctx);
  await command(action,{_obj:'move',_target:[layerRef(id)],to:{_ref:'layer',_index:index},
    adjustment:false,version:5},'move Paper below inks');
  return id;
}
// Put the tear on a verified Paper. Without a tear an existing mask stays:
// it may be an earlier tear or the user's own, and is never deleted here.
async function tearPaper(action,imaging,ctx,doc,id,tear){
  if(!tear)return;
  checkCancelled(ctx);
  await writeMask(imaging,ctx,doc,id,{data:tear});
  await verifyMask(imaging,ctx,doc,id,{data:tear});
}
// A new editable sheet starts at the document top. Shared sheets use their
// verified group position and can reuse an existing texture.
// Select by verified ID and check placement before putting any pixels.
async function writeTexture(action,imaging,ctx,doc,src,stack,texture,stage,rect){
  const area=rect||{left:0,top:0,width:doc.width,height:doc.height};
  let id=stack?.textureID??null;
  const fresh=id===null;
  if(fresh){
    const position=stack?{anchor:stack.paperID,index:stack.index-stack.inks.length-1}:null;
    id=await createPixelLayer(action,ctx,src,'Paper Texture',{stack,position});
  }else{
    await selectLayer(action,id);
  }
  const active=await get(action,targetLayer);
  const locks=active.layerLocking;
  if(active.layerID!==id||active.layerKind!==1||active.name!=='Paper Texture'||active.visible===false||
     locks?.protectAll||locks?.protectComposite||locks?.protectPosition||locks?.protectTransparency||
     active.hasUserMask||active.hasVectorMask){
    throw Error('請確認 Paper Texture 可見、未鎖定，且沒有遮色片。');
  }
  if(!fresh)protectTextureEffects(active);
  checkCancelled(ctx);
  // Keep the editable group's creation sequence. In the shared stack finish
  // the blend, opacity and clip after the last replace/append, on this ID only.
  const strength=texture?texture.strength:0;
  if(!stack)await setTextureStyle(action,ctx,id,strength,active);
  if(texture){
    stage('e / Imaging.putPixels · 寫入紙紋');
    await writeTextureBands(imaging,ctx,doc,id,texture,area);
    checkCancelled(ctx);
    const written=await get(action,layerRef(id)),b=written.boundsNoEffects||written.bounds;
    if(written.layerID!==id||!b||value(b.left)!==area.left||value(b.top)!==area.top||
       value(b.right)!==area.left+area.width||value(b.bottom)!==area.top+area.height){
      throw Error(rect?'無法確認紙紋符合來源圖層邊界。':'無法確認紙紋涵蓋整張畫布。');
    }
  }
  if(stack){
    stage('d / Paper Texture · 核對剪裁與線性光源');
    const index=stack.index-stack.inks.length-(fresh?0:1);
    if(await layerIDAt(action,index)!==id||await layerIDAt(action,index-1)!==stack.paperID){
      stackConflict('Paper Texture 未緊接在 Paper 上方。');
    }
    await selectLayer(action,id);
    await setTextureStyle(action,ctx,id,strength,await get(action,targetLayer));
  }
  return id;
}
async function setTextureStyle(action,ctx,id,strength,active){
  if(active.layerID!==id||active.name!=='Paper Texture'||active.layerKind!==1){
    stackConflict('未選取已核對的 Paper Texture。');
  }
  checkCancelled(ctx);
  // A plain sheet mutes the previous texture without deleting its pixels.
  await command(action,{_obj:'set',_target:[layerRef(id)],to:{_obj:'layer',
    mode:{_enum:'blendMode',_value:'linearLight'},opacity:{_unit:'percentUnit',_value:strength}}},'set Paper Texture');
  if(!active.group){
    checkCancelled(ctx);
    await command(action,{_obj:'groupEvent',_target:[targetLayer]},'clip Paper Texture to Paper');
  }
  const layer=await get(action,layerRef(id));
  requireTexture(layer,id);
  // Action Manager normally reports 0–255, but can also return a unit object.
  const opacity=value(layer.opacity),target=layer.opacity?._unit==='percentUnit'?strength:strength*255/100;
  if(!Number.isFinite(opacity)||Math.abs(opacity-target)>1){
    throw Error('無法確認紙紋的不透明度。');
  }
}
async function writeTextureBands(imaging,ctx,doc,id,texture,area){
  // No whole-document texture buffer. Replace on the first band, then
  // append non-overlapping opaque bands in the same suspended history.
  const {left,width}=area,rows=Math.max(1,Math.floor(1048576/width));
  for(let top=area.top;top<area.top+area.height;top+=rows){
    checkCancelled(ctx);
    const height=Math.min(rows,area.top+area.height-top);
    const frame=texture.render({left,top,width,height});
    if(frame.width!==width||frame.height!==height||!(frame.data instanceof Uint8Array)||
       frame.data.length!==width*height*3)throw Error('紙紋像素尺寸不符。');
    const im=await makeImage(frame,imaging);
    try{
      checkCancelled(ctx);
      await imaging.putPixels({documentID:doc.id,layerID:id,imageData:im,replace:top===area.top,
        targetBounds:{left,top},commandName:'PRINT LAB Paper Texture'});
    }finally{im.dispose();}
  }
}
function topMember(stack){
  return stack.inks[0]?.layerID??stack.textureID??stack.paperID;
}
async function verifyStack(action,ctx,group,stack,paperID,added,textureID=stack?.textureID??null){
  // Inside this modal the existing sheet was checked before any changes.
  // Check the output structure, not incidental FX fields added by styling.
  const after=await readStack(action,ctx,group.index,{preflight:false});
  const old=stack?stack.inks:[],sources=stack?stack.sourceIDs:[],offset=added?1:0;
  if(after.id!==group.id||after.paperID!==paperID||after.textureID!==textureID||after.inks.length!==old.length+offset||
     sources.length!==after.sourceIDs.length||sources.some((id,i)=>id!==after.sourceIDs[i])||
     old.some((l,i)=>l.layerID!==after.inks[i+offset].layerID)){
    throw Error('共用群組、圖層順序或遮色片驗證失敗');
  }
  if(added){
    const fresh=after.inks[0];
    if(fresh.layerID!==added.id||fresh.name!==added.name||fresh.visible===false||fresh.pixel!==added.pixel||
       (!fresh.pixel&&(fresh.userMaskEnabled===false||fresh.userMaskLinked===false))){
      throw Error('共用群組的新墨版或遮色片驗證失敗');
    }
  }
  return after;
}
async function setMultiply(action,id){
  await command(action,{_obj:'set',_target:[layerRef(id)],
    to:{_obj:'layer',mode:{_enum:'blendMode',_value:'multiply'}}},'set Multiply');
}
async function addPlate(action,imaging,ctx,doc,src,oldTop,stack,result,hex,color,pixel,stage){
  const number=String(stack?stack.next:1).padStart(2,'0');
  const name='Ink '+number+' — '+hex.toUpperCase()+markOf(result);
  stage('c / Ink · 建立'+(pixel?'透明像素':'遮色片')+'墨版');
  let id;
  if(pixel){
    id=await createPixelLayer(action,ctx,src,name,{stack});
  }else if(stack){
    const anchor=topMember(stack);
    await selectLayer(action,anchor);
    id=await createFill(action,ctx,anchor,name,color);
    await verifyInsertion(action,oldTop,stack,id,anchor,stack.index-1);
  }else{
    await selectLayer(action,oldTop.id);
    id=(await makeFill(action,ctx,oldTop,name,color)).id;
  }
  if(id===src.layerID)throw Error('無法確認新墨版的 ID。');
  checkCancelled(ctx);
  await setMultiply(action,id);
  if(pixel){
    stage('d / Imaging.putPixels · 寫入透明墨版');
    await writePixelInk(action,imaging,ctx,doc,id,result);
  }else await paintMask(imaging,ctx,doc,id,result,stage);
  return {id,name,pixel};
}
async function paintMask(imaging,ctx,doc,id,mask,stage){
  stage('d / Imaging.putLayerMask · 寫入'+(mask.screen==='cmyk'?'四色':mask.screen==='gradient'?'色標':mask.screen==='solid'?'實色':mask.screen==='threshold'?'二階調':mask.screen==='dither'?'抖色':mask.screen==='thermal'?'感熱':mask.screen==='print'?'絲網':mask.screen==='xerox'?'影印':mask.screen==='hatch'?'交叉線':mask.screen==='circle'?'同心圓':mask.screen==='ray'?'放射線':mask.screen==='stipple'?'點描':mask.screen==='grain'?'顆粒':mask.screen==='line'?'線條':'網點')+'遮色片');
  await writeMask(imaging,ctx,doc,id,mask);
  stage('e / Checking Ink mask · 核對墨版');
  await verifyMask(imaging,ctx,doc,id,mask);
}
function applyEditable(src,mask,colors,name,progress=()=>{},sheet=null){
  return applyLayers(src,mask,colors,name,progress,'editable',null,null,sheet);
}
function applyInk(src,frame,colors,progress=()=>{}){
  return applyLayers(src,frame,colors,'PRINT LAB',progress,'pixel');
}
function applyMaskedInk(src,mask,colors,progress=()=>{}){
  return applyLayers(src,mask,colors,'PRINT LAB',progress,'masked');
}
function validateTexture(texture){
  if(texture&&(!Number.isInteger(texture.strength)||texture.strength<0||texture.strength>100||
     typeof texture.render!=='function'))throw Error('紙紋參數不符。');
}
function applyPaper(src,hex,progress=()=>{},texture=null,tear=null,paperRect=null){
  validateTexture(texture);
  const draw=typeof tear==='function'?tear:null;
  return applyLayers(src,texture,{paper:hex},'PRINT LAB',progress,'paper',null,null,{tear:draw?draw():tear,paperRect,draw});
}
function applyPair(src,plates,output,progress=()=>{},sheet=null){
  if(!Array.isArray(plates)||plates.length!==2||!plates[0]?.result||!plates[1]?.result||
     !['ink','masked','editable'].includes(output))throw Error('雙色墨版資料不符。');
  const shared=output!=='editable';
  return applyLayers(src,plates[0].result,{ink:plates[0].ink,paper:'#FFFFFF'},
    shared?'PRINT LAB':'PRINT LAB — Two Color Riso',progress,output==='ink'?'pixel':output,plates[1],null,shared?null:sheet);
}
function applyCmyk(src,plates,progress=()=>{},style='Classic',sheet=null){
  if(!['Classic','Vintage','Graphic','Newsprint','Vivid','Custom'].includes(style))throw Error('未知的四色預設。');
  if(!Array.isArray(plates)||plates.length!==4||plates.some(s=>s?.result?.screen!=='cmyk'))throw Error('需要四色遮色片。');
  return applyLayers(src,plates[0].result,{paper:'#FFFFFF'},'PRINT LAB — CMYK '+style,progress,'cmyk',null,plates,sheet);
}
function applyGradient(src,stops,progress=()=>{},sheet=null){
  if(!Array.isArray(stops)||stops.length!==3||stops.some(s=>s?.result?.screen!=='gradient'))throw Error('需要三個色標。');
  return applyLayers(src,stops[0].result,null,'PRINT LAB — Gradient Map',progress,'gradient',null,stops,sheet);
}
async function placeGradient(action,imaging,ctx,doc,oldTop,name,stops,stage){
  const labels=['Shadows · 暗部','Midtones · 中間調','Highlights · 亮部'];
  const ids=[];
  await selectLayer(action,oldTop.id);
  let previous=oldTop;
  for(const [i,stop] of stops.entries()){
    stage('c / Color stop · '+labels[i]);
    previous=await makeFill(action,ctx,previous,labels[i],stop.color);
    ids.push(previous.id);
    await paintMask(imaging,ctx,doc,previous.id,stop.result,stage);
    checkCancelled(ctx);
  }
  stage('f / Group · 核對漸層對應群組');
  const group=await groupLayers(action,ctx,oldTop,name,ids,labels,{gradient:true});
  return {id:group.id,ids,labels,name};
}
function applyLayers(src,result,colors,name,progress,mode,second=null,stops=null,sheet=null){return serial(async()=>{
  validateTexture(sheet?.texture);
  const paper=mode==='paper',shared=mode!=='editable'&&!stops,pixel=mode==='pixel',masked=!paper&&!pixel;
  const solid=result?.screen==='solid';
  const title=stops?name:second?'PRINT LAB — Two Color Riso':paper?'PRINT LAB — Paper':shared?'PRINT LAB — Independent Ink':
    solid?'PRINT LAB — Editable Solid Ink':
    result?.screen==='grain'?'PRINT LAB — Editable Grain Screen':
    result?.screen==='threshold'?'PRINT LAB — Editable Threshold':
    result?.screen==='dither'?'PRINT LAB — Editable Dither':
    result?.screen==='thermal'?'PRINT LAB — Editable Thermal Print':
    result?.screen==='print'?'PRINT LAB — Editable Screen Print':
    result?.screen==='xerox'?'PRINT LAB — Editable Xerox Copy':
    result?.screen==='hatch'?'PRINT LAB — Editable Crosshatch':
    result?.screen==='circle'?'PRINT LAB — Editable Concentric':
    result?.screen==='ray'?'PRINT LAB — Editable Sunburst':
    result?.screen==='stipple'?'PRINT LAB — Editable Stipple':
    result?.screen==='line'?'PRINT LAB — Editable Line Screen':'PRINT LAB — Editable Classic Screen';
  const stage=message=>progress((paper?'10':shared?'09':'08')+message);
  let continuedSource;
  await modal(title,async(ctx,ps)=>{
    stage('a / Checking source · 檢查來源');
    const action=connect('photoshop.action (editable)',()=>ps.action);
    const imaging=connect('photoshop.imaging (editable)',()=>ps.imaging);
    checkCancelled(ctx);
    const doc=await validateOutput(action,imaging,ctx,src,result,{originalOnly:shared||!!second,cropped:pixel,paperOnly:paper});
    if(stops)stops=stops.map(stop=>{
      validateFrame(doc,stop.result,false);
      return {...stop,color:fillColor(stop.ink)};
    });
    if(second)validateFrame(doc,second.result,pixel);
    const secondColor=second?fillColor(second.ink):null;
    if(masked){
      for(const frame of stops?stops.map(s=>s.result):second?[result,second.result]:[result]){
        if(!(frame.data instanceof Uint8Array)||frame.data.length!==doc.width*doc.height)throw Error('遮色片格式不符');
      }
      if(typeof imaging.putLayerMask!=='function'||typeof imaging.getLayerMask!=='function'){
        throw Error('此版本缺少遮色片 API，請改用 Quick Apply');
      }
    }
    const inkColor=paper||stops?null:fillColor(colors.ink);
    const clear=sheet?.clear??(mode==='gradient'&&!sheet);
    const paperColor=(paper||!shared)&&!clear?fillColor(sheet?.hex??colors?.paper):null;
    // A layer-sized sheet and a torn edge share one full-document mask.
    const rect=paperColor&&sheet?.paperRect;
    const tear=paperColor&&(!shared||paper)&&sheet?.tear instanceof Uint8Array?sheet.tear:null;
    if(rect&&(!tear||![rect.left,rect.top,rect.width,rect.height].every(Number.isInteger)||
       rect.left<0||rect.top<0||rect.width<1||rect.height<1||
       rect.left+rect.width>doc.width||rect.top+rect.height>doc.height))throw Error('來源圖層紙張範圍不符。');
    if(tear&&tear.length!==doc.width*doc.height)throw Error('撕邊紙張遮色片格式不符');
    if(tear&&(typeof imaging.putLayerMask!=='function'||typeof imaging.getLayerMask!=='function')){
      throw Error(rect?'此版本缺少遮色片 API，請改用整張畫布。':'此版本缺少遮色片 API，請把撕邊設為 0');
    }
    const oldTop=await topLayer(action);
    if(!Number.isInteger(oldTop.id))throw Error('Invalid top layer ID');
    let stack=null;
    if(shared){
      stage('b / Checking PRINT LAB · 檢查共用群組');
      stack=await findStack(action,ctx,oldTop.index);
    }
    const saved=await saveSelection(action,imaging,doc,ctx);
    let sid,ok=false,failure,writtenPaperID;
    try{
      checkCancelled(ctx);
      sid=await ctx.hostControl.suspendHistory({documentID:doc.id,name:title});
      if(sid==null)throw Error('無法取得歷史紀錄 ID');
      checkCancelled(ctx);
      if(saved)await deselect(action);
      if(shared){
        let added=null,paperID=stack?stack.paperID:null;
        if(paper){
          stage('c / Paper · '+(paperID===null?'新增紙張':'更新紙色'));
          paperID=await writePaper(action,ctx,oldTop,stack,paperColor,tear,imaging,doc,rect);
          writtenPaperID=paperID;
        }else{
          added=await addPlate(action,imaging,ctx,doc,src,oldTop,stack,result,colors.ink,inkColor,pixel,stage);
        }
        checkCancelled(ctx);
        stage('f / Group · 核對輸出群組');
        const delta=paper&&stack?.paperID!=null?0:1;
        const group=stack?{index:stack.index+delta,id:stack.id}:
          await groupLayers(action,ctx,oldTop,name,[paper?paperID:added.id]);
        const placed=await verifyStack(action,ctx,group,stack,paperID,added);
        if(second){
          checkCancelled(ctx);
          // Use the reread stack, including its new ordinal and group boundary.
          // Both insertions belong to one history state, even on a fresh stack.
          const top=await topLayer(action);
          const next=await addPlate(action,imaging,ctx,doc,src,top,placed,second.result,
            second.ink,secondColor,pixel,stage);
          checkCancelled(ctx);
          stage('f / Group · 核對雙色墨版');
          await verifyStack(action,ctx,{id:placed.id,index:placed.index+1},placed,paperID,next);
        }
        if(paper&&(result||placed.textureID!==null)){
          stage('d / Paper Texture · 核對紙紋圖層');
          const textureID=await writeTexture(action,imaging,ctx,doc,src,placed,result,stage,rect);
          checkCancelled(ctx);
          stage('f / Group · 核對紙張與紙紋順序');
          const index=placed.index+(placed.textureID===null?1:0);
          await verifyStack(action,ctx,{id:placed.id,index},placed,paperID,null,textureID);
        }
      }else{
        const ids=[],labels=[];
        let previous=oldTop;
        if(paperColor){
          stage('b / Paper · 建立紙張底色');
          previous=await makePaper(action,ctx,oldTop,paperColor,tear,imaging,doc);
          ids.push(previous.id);labels.push('Paper');
          if(sheet?.texture){
            stage('b / Paper Texture · 建立紙紋');
            const id=await writeTexture(action,imaging,ctx,doc,src,null,sheet.texture,stage,rect);
            previous={id,index:previous.index+1};
            ids.push(id);labels.push('Paper Texture');
          }
        }
        if(mode==='gradient'){
          // Isolate Normal stops so the artwork multiplies the paper once.
          // A fully opaque illustration must still show the selected fibres.
          const inner=await placeGradient(action,imaging,ctx,doc,previous,paperColor?'Colors · 三色':name,stops,stage);
          if(paperColor){
            checkCancelled(ctx);
            await setMultiply(action,inner.id);
            stage('f / Group · 核對三色與紙張');
            await groupLayers(action,ctx,oldTop,name,[...ids,inner.id],labels,{inner,torn:!!tear});
          }
        }else{
          if(!paperColor)await selectLayer(action,oldTop.id);
          const plates=stops||[{result,ink:colors.ink,color:inkColor}];
          if(second)plates.push({...second,color:secondColor});
          const multiply=!!second||mode==='cmyk'||!!sheet?.texture||!!(paperColor&&sheet?.hex&&sheet.hex!=='#FFFFFF');
          for(const [i,plate] of plates.entries()){
            stage('c / Ink · 建立油墨圖層');
            const label=mode==='cmyk'?['C · Cyan','M · Magenta','Y · Yellow','K · Black'][i]+markOf(plate.result):second?'Ink 0'+(i+1)+' — '+plate.ink.toUpperCase()+markOf(plate.result):'Ink';
            previous=await makeFill(action,ctx,previous,label,plate.color);
            const id=previous.id;
            ids.push(id);labels.push(label);
            if(multiply)await setMultiply(action,id);
            await paintMask(imaging,ctx,doc,id,plate.result,stage);
            checkCancelled(ctx);
          }
          stage('f / Group · 核對輸出群組');
          await groupLayers(action,ctx,oldTop,name,ids,labels,{multiply,torn:!!tear});
        }
      }
      await restoreSource(action,ctx,src,shared||solid||!!second||!!stops);
      if(saved){
        stage('g / Selection · 還原選取範圍');
        await restoreSelection(imaging,doc,saved);
      }
      checkCancelled(ctx);
      ok=true;
    }catch(e){
      failure=e;
      throw e;
    }finally{
      try{if(sid!=null)await finishHistory(ctx,sid,ok,failure);}
      finally{if(saved)saved.imageData.dispose();}
    }
    if(paper){
      paperMasks.delete(doc.id);
      if(tear&&sheet.draw){
        paperMasks.set(doc.id,{id:writtenPaperID,width:doc.width,height:doc.height,bounded:!!rect,draw:sheet.draw});
        if(paperMasks.size>32)paperMasks.delete(paperMasks.keys().next().value);
      }
    }
    continuedSource=await continuedLayer(action,src);
  });
  return continuedSource;
});}
return {capture,preview,apply,applyEditable,applyInk,applyMaskedInk,applyPaper,applyPair,applyGradient,applyCmyk};
}
module.exports=createHost();
