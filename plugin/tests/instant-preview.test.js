'use strict';
// v0.6.179 instant preview. A live view answers at once, Quick Apply is drawn
// ahead in bands, and the engine's shortcuts all give the picture they replace.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),make=require('../engine/effects');
const {fixture,wait}=require('./fixtures/panel');
const stage=make(),byte=v=>v<0?0:v>255?255:v|0;
function picture(W,H){
  const n=W*H,data=new Uint8Array(3*n),luma=new Uint8Array(n);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const u=x/W,v=y/H,d=Math.hypot(u-.45,(v-.5)*.7),l=d<.2?225-300*d:80+60*Math.sin(x/17)*Math.cos(y/23)+(x*7+y*13)%19;
    data[3*i]=byte(l+(u>.7?50:0));data[3*i+1]=byte(l*.82+60*v);data[3*i+2]=byte(235-l*.8);
    luma[i]=Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]);
  }
  return {mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data}};
}
const same=(a,b,message)=>assert(Buffer.from(a.buffer,a.byteOffset,a.length).equals(Buffer.from(b.buffer,b.byteOffset,b.length)),message);
const list=roll.recipeList();
// One style's art, and a render of any part of it.
function printer(q,src){
  const it=roll.recipeItem(q.recipe),fx=roll.fxOf(it.mode,it.state),art=fx?stage.apply(src,fx,{tinted:it.mode==='cmyk'}):src,hex=it.paper.hex;
  if(it.mode==='cmyk'){const inks=it.state.inks.map(ink=>({...ink,...it.state.fold}));return {art,plates:inks,part:view=>e.renderCmyk(art,inks,it.state.black,view,{hex,clear:false,texture:null})};}
  if(it.mode==='pair')return {art,plates:it.state,part:view=>e.renderPair(art,it.state,view,hex,null)};
  return {art,plates:[it.state],part:view=>e.renderPreview(art,{...it.state,paper:hex},view,null)};
}
{
  // Bands of the picture put together are the picture.
  const W=230,H=170,src=picture(W,H);let banded=0;
  for(const q of list){
    const {art,plates,part}=printer(q,src);if(plates.some(p=>!Number.isFinite(e.reach(art,p))))continue;
    const all=part({}),data=new Uint8Array(3*W*H);
    for(let top=0;top<H;top+=37)data.set(part({left:0,top,width:W,height:Math.min(37,H-top)}).data,3*W*top);
    same(all.data,data,q.recipe);banded++;
  }
  assert(banded>60,'banded '+banded);
  console.log('PASS '+banded+' styles drawn a band at a time are the same picture as drawn at once');
}
{
  // Effects that pause inside a pass give what they give without a pause.
  const src=picture(150,110);let paused=0,styles=0;
  for(const q of list){
    const it=roll.recipeItem(q.recipe),fx=roll.fxOf(it.mode,it.state);if(!fx)continue;styles++;
    const plain=make().apply(src,fx,{tinted:true}),run=make().steps(src,fx,{tinted:true,slices:true});let r;
    for(;;){r=run.next();if(r.done)break;if(r.value===undefined)paused++;}
    same(plain.color.data,r.value.color.data,q.recipe);same(plain.luma,r.value.luma,q.recipe+' lightness');
  }
  assert(styles>60&&paused>styles,'pauses '+paused);
  console.log('PASS effects drawn in slices are the same in '+styles+' styles');
}
{
  // Four even plates are one table; a picture that cannot take it goes
  // through every plate. One clear pixel is all that differs.
  const W=160,H=120,src=picture(W,H),hole={...src,alpha:src.alpha.slice()};hole.alpha[W*H-1]=0;
  const plate=(q,i)=>({...e.settings({screen:'tone'}),ink:['#00AEEF','#EC008C','#FFF200','#231F20'][i],...q}),view={left:0,top:0,width:W,height:H-1};
  for(const q of [{},{contrast:30},{gamma:60},{contrast:-20,gamma:140}])for(const black of [0,60,100]){
    const inks=[0,1,2,3].map(i=>plate(q,i));
    same(e.renderCmyk(src,inks,black,view).data,e.renderCmyk(hole,inks,black,view).data,JSON.stringify(q)+black);
  }
  console.log('PASS even colour plates give the same picture through the table as plate by plate');
}
const W=1800,H=1200,doc=picture(W,H),pixels={w:W,h:H,n:3,data:doc.color.data};
const fs=require('node:fs'),path=require('node:path'),entry=file=>({getEntry:async name=>entry(path.join(file,name)),read:async()=>fs.readFileSync(file)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
const open=async(options={})=>{const f=fixture({storage,width:W,height:H,pixels,...options});await f.els.load.fire();await calm(f);return f;};
async function calm(f){for(let i=0,n=0;i<4000&&n<4;i++){await wait(4);n=f.els.previewState.textContent===''&&/Preview ready|Applied/.test(f.els.status.textContent)?n+1:0;}assert.equal(f.els.previewState.textContent,'');}
const index=recipe=>list.findIndex(q=>q.recipe===recipe);
async function apply(f){const t=Date.now();await f.els.apply.fire();assert.match(f.els.status.textContent,/Applied/);return Date.now()-t;}
(async()=>{
  {
    // The first picture after a change is a live one, the last is exact.
    const f=await open(),u=f.els;
    for(const recipe of ['neon','comic','oil']){
      f.stats.sizes.length=0;u['recipe'+index(recipe)].fire();await calm(f);
      assert(f.stats.sizes.length>=2&&f.stats.sizes[0]<700,recipe+' '+f.stats.sizes);assert.equal(f.stats.sizes.at(-1),1280);
    }
    // A slider on the move shows live views and settles on one exact frame.
    f.stats.sizes.length=0;
    for(let i=0;i<8;i++){u.fx_fxSat.value=String(60+5*i);u.fx_fxSat.fire('input');await wait(30);}
    u.fx_fxSat.fire('change');await calm(f);
    const exact=f.stats.sizes.filter(w=>w===1280).length;
    assert(f.stats.sizes.length-exact>=2,'live views '+f.stats.sizes);assert(exact<=2,'exact views '+f.stats.sizes);assert.equal(f.stats.sizes.at(-1),1280);
    const moved=f.stats.preview;
    const g=await open(),v=g.els;v['recipe'+index('oil')].fire();await calm(g);v.fx_fxSat.value='95';v.fx_fxSat.fire('input');v.fx_fxSat.fire('change');await calm(g);
    same(moved,g.stats.preview,'the settled view does not depend on the live ones');
    console.log('PASS a change shows a live view first and settles on the exact one');
  }
  // Drawn ahead, pressed at once, or changed in between: the same pixels, as
  // one flat layer and as the four plates of the editable CMYK group.
  for(const quick of [true,false]){
    const i=index('oil'),fresh=async change=>{
      const f=await open(),u=f.els;if(quick){u.processOutput.selectedIndex=1;u.processOutput.fire('change');}
      f.sent=[];f.first=[];const put=name=>{const own=f.ps.imaging[name];f.ps.imaging[name]=async o=>{f.sent.push(Buffer.from(o.imageData.data));f.first.push(o.imageData.data);return own.call(f.ps.imaging,o);};};put('putPixels');put('putLayerMask');
      u['recipe'+i].fire();await calm(f);if(change){change(u);await calm(f);}return f;
    };
    const pixels=f=>{assert(f.sent.length>=(quick?1:4),'written '+f.sent.length);return Buffer.concat(f.sent);};
    const once=await fresh(),slow=await apply(once),wanted=pixels(once);
    const idle=await fresh();await wait(2500);
    const fast=await apply(idle);assert(pixels(idle).equals(wanted),'drawn ahead');
    // Pressed again, it hands over the very arrays it already held; drawn on
    // the spot there is nothing to hand over.
    const again=async f=>{const before=new Set(f.first),count=f.first.length;await apply(f);return f.first.slice(count).filter(d=>before.has(d)).length;};
    if(quick){assert(await again(idle)>0,'what was drawn ahead is kept');assert.equal(await again(once),0);}
    const change=u=>{u.fx_fxSat.value='40';u.fx_fxSat.fire('input');u.fx_fxSat.fire('change');};
    const other=await fresh(change);await apply(other);
    const late=await fresh();await wait(1500);change(late.els);await apply(late);
    assert(pixels(late).equals(pixels(other)),'a change throws away what was drawn ahead');assert(!pixels(late).equals(wanted));
    console.log('PASS '+(quick?'Quick Apply':'the editable CMYK group')+' gets the same pixels drawn ahead ('+fast+' ms) or on the spot ('+slow+' ms), and never those of older settings');
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
