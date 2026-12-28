'use strict';
const assert=require('assert'),vm=require('vm'),fs=require('fs'),path=require('path');
const main=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(w=180,h=160){const els={},sizes=[];let modals=0,encoded=0,assignments=0;let failDisplay=false,failEncode=false;
  for(const [,id] of html.matchAll(/id="([^"]+)"/g))els[id]={style:{},textContent:'',value:'',handlers:{},addEventListener(e,fn){(this.handlers[e]??=[]).push(fn);},removeEventListener(e,fn){this.handlers[e]=(this.handlers[e]||[]).filter(f=>f!==fn);}};
  els.previewBox.clientWidth=100;els.previewBox.clientHeight=80;
  const ps={core:{async executeAsModal(fn){modals++;await fn({isCancelled:false});}},action:{async batchPlay(ds){if(ds[0]._target[0]._property==='targetLayersIDs')return [{targetLayersIDs:[{_id:2}]}];
    if(ds[0]._target[0]._ref==='layer')return [{layerID:2,layerKind:1,name:'Source'}];
    if(ds[0]._target[0]._ref==='historyState')return [{ID:5}];return [{documentID:1,title:'Mock',width:{_unit:'pixelsUnit',_value:w},height:{_unit:'pixelsUnit',_value:h},mode:{_value:'RGBColor'},depth:8}];}},imaging:{async getPixels(o){assert.equal(o.layerID,2);assert.equal(o.applyAlpha,false);return {level:0,imageData:{width:w,height:h,components:3,async getData(){return Uint8Array.from({length:w*h*3},(_,i)=>i%256);},dispose(){}}};},async createImageDataFromBuffer(data,opts){sizes.push([opts.width,opts.height]);return {dispose(){}}},async encodeImageData(){encoded++;return 'TEST'+encoded;}}};
  Object.defineProperty(ps,'app',{get(){throw Error('must not use app');}});
  for(const id of ['image','imageBack','detailImage','detailBack']){let url='';Object.defineProperty(els[id],'src',{get(){return url;},set(v){assert.match(v,/^data:image\/jpeg;base64,/);url=v;assignments++;if(failDisplay){setTimeout(()=>{for(const fn of els[id].handlers.error||[])fn();},5);}}});}
  const encode=ps.imaging.encodeImageData;ps.imaging.encodeImageData=async()=>{if(failEncode)throw Error('JPEG encoder failed');return encode();};
  const context={require:()=>ps,document:{getElementById:id=>els[id],addEventListener(){}},console:{log(){},error(){}},setTimeout,clearTimeout};
  Object.defineProperty(context,'ImageBlob',{get(){throw Error('ImageBlob must not be accessed');}});
  Object.defineProperty(context,'URL',{get(){throw Error('Object URL must not be accessed');}});
  vm.runInNewContext(main,context);
  return {els,sizes,counts:()=>({modals,encoded,assignments}),failDisplay:()=>{failDisplay=true;},failEncode:()=>{failEncode=true;}};}
// Double-click the preview (v0.6.64): overview → 100 % on the spot clicked,
// zoomed → overview; a pointer and mouse event pair from one click is one
// click; a picture already at 100 % in the overview goes to 200 %.
(async()=>{
  const f=fixture(1500,300),e=f.els;e.previewBox.getBoundingClientRect=()=>({left:0,top:0,width:100,height:80});
  await e.load.handlers.click[0]();await sleep(600);
  const label=()=>e.zoomLabel.textContent,down=(x,y,id=1)=>{e.previewBox.handlers.pointerdown[0]({pointerId:id,button:0,clientX:x,clientY:y});e.previewBox.handlers.pointerup[0]({pointerId:id});};
  assert.equal(label(),'7%');
  // One click, sent as pointerdown then mousedown at once, changes nothing.
  e.previewBox.handlers.pointerdown[0]({pointerId:1,button:0,clientX:75,clientY:40});e.previewBox.handlers.mousedown[0]({button:0,clientX:75,clientY:40});
  e.previewBox.handlers.pointerup[0]({pointerId:1});e.previewBox.handlers.mouseup[0]({});
  assert.equal(label(),'7%');
  await sleep(450);down(75,40);await sleep(80);down(76,41);
  assert.equal(label(),'100%');
  // The view is centred on the second click: source x 1140, y 165.
  const left=parseFloat(e.image.style.left),top=parseFloat(e.image.style.top),width=parseFloat(e.image.style.width);
  assert.equal(width,1500);assert.equal(left,-1090);assert.equal(top,-125);
  await sleep(450);down(20,20);await sleep(80);down(20,20);
  assert.equal(label(),'7%');
  // Slow clicks or clicks far apart are not a double-click.
  await sleep(450);down(50,40);await sleep(450);down(50,40);assert.equal(label(),'7%');
  await sleep(450);down(10,40);await sleep(80);down(60,40);assert.equal(label(),'7%');
  console.log('PASS double-click zooms the overview to 100 % on the clicked spot and back; one click sent twice or two slow clicks do nothing');
  const s=fixture(80,60),u=s.els;u.previewBox.getBoundingClientRect=()=>({left:0,top:0,width:100,height:80});
  await u.load.handlers.click[0]();await sleep(600);
  assert.equal(u.zoomLabel.textContent,'100%');
  const tap=(x,y)=>{u.previewBox.handlers.pointerdown[0]({pointerId:2,button:0,clientX:x,clientY:y});u.previewBox.handlers.pointerup[0]({pointerId:2});};
  tap(50,40);await sleep(80);tap(50,40);assert.equal(u.zoomLabel.textContent,'200%');
  await sleep(450);tap(50,40);await sleep(80);tap(50,40);assert.equal(u.zoomLabel.textContent,'100%');
  console.log('PASS double-click on a picture already shown at 100 % goes to 200 % and back');
})().catch(err=>{console.error(err);process.exitCode=1;});
