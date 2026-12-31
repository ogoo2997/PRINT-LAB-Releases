import {$,t} from './ui.js';
import {paint,printer} from './files.js';

const sheet=$('sheet'),stage=$('stage'),before=$('before'),divider=$('divider');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let doc,worker,waiting=false,queued=null,timer,revision=0,native=false;
let zoom=null,scale=1,x=0,y=0,mode='result',split=.5;
let errorTimer;
export function notify(text,sticky=false){
  clearTimeout(errorTimer);
  $('alert').textContent=text;$('alert').hidden=false;
  if(!sticky)errorTimer=setTimeout(()=>$('alert').hidden=true,4500);
}
function layout(){
  if(!doc)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  const pad=w>520?66:38;
  scale=zoom??Math.min((w-pad)/doc.width,(h-pad)/doc.height,2);
  const sw=Math.max(1,doc.width*scale),sh=Math.max(1,doc.height*scale);
  const boundX=Math.max(0,(sw-w)/2+20),boundY=Math.max(0,(sh-h)/2+20);
  x=clamp(x,-boundX,boundX);y=clamp(y,-boundY,boundY);
  Object.assign(sheet.style,{width:sw+'px',height:sh+'px',left:((w-sw)/2+x)+'px',top:((h-sh)/2+y)+'px'});
  sheet.classList.toggle('pixel',scale>1.25);
  $('zoom').textContent=Math.round(100*scale)+'%';
  $('fit').classList.toggle('fitted',zoom===null);
}
function fit(){zoom=null;x=y=0;layout()}
function magnify(by,px=0,py=0){
  if(!doc)return;
  const min=Math.min(.1,(stage.clientWidth-40)/doc.width,(stage.clientHeight-40)/doc.height);
  zoom=clamp(scale*by,min,Math.max(8,min*2));
  x=px+(x-px)*zoom/scale;y=py+(y-py)*zoom/scale;layout();
}
function compare(next){
  mode=next;
  $('result').style.clipPath=next==='compare'?'inset(0 0 0 '+100*split+'%)':'none';
  $('result').hidden=next==='original';
  before.hidden=next==='result'; divider.hidden=next!=='compare';
  before.style.clipPath=next==='compare'?'inset(0 '+100*(1-split)+'% 0 0)':'none';
  divider.style.left=100*split+'%';
  for(const id of ['compare','original'])$(id).setAttribute('aria-pressed',next===id);
}
function stop(){
  worker?.terminate();worker=null;waiting=false;queued=null;clearTimeout(timer);revision++;
}
function run(){
  if(waiting || !queued)return;
  const {item,clear,seq}=queued;queued=null;
  waiting=true;
  const first=!worker;
  if(!worker)worker=printer();
  const w=worker;
  function done(error,pixels){
    if(w!==worker)return;
    waiting=false;
    if(seq===revision){
      $('busy').hidden=true;
      if(error){
        stop();
        notify(t('試印失敗，請重試或改用較小的圖片。'),true);
        $('export').disabled=true;
        console.error(error);
      }else{
        paint($('result'),native?doc.width:doc.image.width,native?doc.height:doc.image.height,pixels);
        $('sheet').hidden=false;$('export').disabled=false;
      }
    }
    if(queued)run();
  }
  w.onmessage=({data})=>done(data.error,data.pixels);
  w.onerror=ev=>done(ev.message||'worker');
  try{
    const full=native ? doc.readFull() : null;
    w.postMessage({item,output:clear?'clear':'paper',ratio:native?1:doc.ratio,
      preview:first&&!native?doc.proof:null,full},full?[full.data.buffer]:[]);
  }catch(err){done(err.message)}
}
export function refresh(item,clear,fast){
  if(!doc)return;
  compare(mode==='original'?'result':mode);
  $('alert').hidden=true;$('busy').hidden=false;$('message').textContent=t('試印中…');
  $('export').disabled=true;
  queued={item,clear,seq:++revision};
  clearTimeout(timer);timer=setTimeout(run,fast?80:0);
}
export function setSource(next){
  stop();doc=next;native=false;split=.5;
  $('sheet').hidden=true;$('quality').hidden=doc.ratio===1;
  $('quality').setAttribute('aria-pressed','false');
  $('filename').textContent=doc.name;$('filename').title=doc.name;
  $('dimensions').textContent=doc.width+' × '+doc.height;
  before.width=doc.image.width;before.height=doc.image.height;
  before.getContext('2d').putImageData(doc.image,0,0);
  fit();compare('result');
}
export function setupPreview(redraw){
  new ResizeObserver(layout).observe(stage);
  $('fit').onclick=fit;
  $('zoom').onclick=()=>zoom===1?fit():magnify(1/scale);
  $('minus').onclick=()=>magnify(1/1.25);$('plus').onclick=()=>magnify(1.25);
  $('quality').onclick=()=>{
    native=!native;stop();$('quality').setAttribute('aria-pressed',native);
    before.width=native?doc.width:doc.image.width;before.height=native?doc.height:doc.image.height;
    before.getContext('2d').drawImage(doc.bitmap,0,0,before.width,before.height);redraw();
  };
  $('original').onclick=()=>compare(mode==='original'?'result':'original');
  $('compare').onclick=()=>compare(mode==='compare'?'result':'compare');
  $('large').onclick=()=>$('large').setAttribute('aria-pressed',document.body.classList.toggle('focus'));
  stage.ondblclick=()=>$('zoom').click();
  stage.addEventListener('wheel',ev=>{
    if(!doc)return;
    ev.preventDefault();
    const r=stage.getBoundingClientRect();
    magnify(Math.exp(-clamp(ev.deltaY,-140,140)*.0025),ev.clientX-r.left-r.width/2,ev.clientY-r.top-r.height/2);
  },{passive:false});
  const pointers=new Map();
  const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  stage.onpointerdown=ev=>{
    if(!doc||ev.button!==0)return;
    stage.setPointerCapture(ev.pointerId);
    pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,slide:divider.contains(ev.target)});
  };
  stage.onpointermove=ev=>{
    const p=pointers.get(ev.pointerId);if(!p)return;
    const d=pointers.size===2?distance():0,dx=ev.clientX-p.x,dy=ev.clientY-p.y;
    p.x=ev.clientX;p.y=ev.clientY;
    if(d>0)magnify(distance()/d);
    else if(p.slide){
      const r=sheet.getBoundingClientRect();split=clamp((p.x-r.left)/r.width,.02,.98);compare('compare');
    }else{x+=dx;y+=dy;layout()}
  };
  stage.onlostpointercapture=ev=>pointers.delete(ev.pointerId);
}
