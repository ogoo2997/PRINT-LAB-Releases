'use strict';
// v0.6.171 smooth tuning. Effects are drawn one at a time, start again at the
// one that changed, and a zoomed view draws the last one only where it is
// looked at. None of it may change a byte.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),make=require('../engine/effects');
const {fixture,load,wait}=require('./fixtures/panel');
const W=150,H=110;
// Soft shapes, hard rims, colour and texture; the second one is a cutout.
function picture(cut){
  const n=W*H,data=new Uint8Array(3*n),luma=new Uint8Array(n),alpha=new Uint8Array(n).fill(255);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const d=Math.hypot(x-62,y-50),v=d<30?215-2*d:60+70*Math.sin(x/9)*Math.cos(y/13)+(x*7+y*13)%23;
    data[3*i]=Math.max(0,Math.min(255,v+(x>100?60:0)));data[3*i+1]=Math.max(0,Math.min(255,v*.8+(y>70?40:0)));data[3*i+2]=Math.max(0,Math.min(255,240-v));
    luma[i]=Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]);
    if(cut)alpha[i]=Math.max(0,Math.min(255,(1-Math.hypot((x-75)/66,(y-55)/50))*900));
  }
  return {mode:'layer',width:W,height:H,luma,alpha,color:{left:0,top:0,width:W,height:H,data}};
}
const whole=picture(false),holes=picture(true),stage=make();
const drawn=(st,src,p,options)=>{const names=[],run=st.steps(src,p,options);for(;;){const r=run.next();if(r.done)return {out:r.value,names};names.push(r.value);}};
const bytes=o=>Buffer.concat([o.luma,o.alpha,o.color.data].map(x=>Buffer.from(x)));
const inside=(o,a)=>{const out=[];for(let y=a.top;y<a.top+a.height;y++)for(let x=a.left;x<a.left+a.width;x++){const i=y*W+x;out.push(o.luma[i],o.alpha[i],o.color.data[3*i],o.color.data[3*i+1],o.color.data[3*i+2]);}return Buffer.from(out);};
// Every style, and every control turned up on its own.
const cases=[];
for(const r of roll.recipeList()){const it=roll.recipeItem(r.recipe),fx=roll.fxOf(it.mode,it.state);if(fx&&Object.keys(fx).length)cases.push([r.recipe,fx]);}
const kinds={cut:'cut',paint:'art',tones:'map',lite:'lite',frame:'frame',text:'glyph'};
for(const [group,key] of Object.entries(kinds))for(const [kind] of stage.controls.find(c=>c.key===key).choices)if(kind!=='none')cases.push([group+' '+kind,{[key]:kind,size:80}]);
for(const c of stage.controls)if(!c.choices&&!c.text&&!c.shapes&&c.group!=='base')cases.push([c.key,{[c.key]:Math.round(c.lo+(c.hi-c.lo)*.7),fxContrast:10}]);

{
  // What a pass reads is what its list says, or a held step would go stale.
  const st=make(),wrong=new Set();
  for(const k of st.passes){const run=k.run,may=new Set([...k.reads,'size','seed']);k.run=(s,p,...rest)=>run(s,new Proxy(p,{get(t,key){if(typeof key==='string'&&key in st.defaults&&!may.has(key))wrong.add(k.name+' reads '+key);return t[key];}}),...rest);}
  for(const [,p] of cases)drawn(st,{...whole},p);
  assert.deepEqual([...wrong],[]);
  assert.deepEqual(st.controls.filter(c=>!['size','seed'].includes(c.key)&&!st.passes.some(k=>k.reads.includes(c.key))).map(c=>c.key),[]);
  console.log('PASS every pass reads only the controls it lists, in '+cases.length+' effects');
}
{
  // Turning one control after another gives what a fresh picture gives, and
  // only draws from the effect that changed.
  const st=make(),src={...whole},fresh=p=>bytes(make().apply({...whole},p));
  const at=p=>{const r=drawn(st,src,p);assert(bytes(r.out).equals(fresh(p)),JSON.stringify(p));return r.names.join();};
  const p={fxContrast:15,lite:'led',liteSize:120,glow:50,scan:40,scanPitch:8};
  assert.equal(at(p),'base,lite,glow,crt');
  assert.equal(at({...p,glow:60}),'base,lite,glow,crt');
  assert.equal(at({...p,glow:70}),'glow,crt');
  assert.equal(at({...p,glow:60}),'','the last two results are kept');
  assert.equal(at({...p,glow:70,scan:50}),'glow,crt');
  assert.equal(at({...p,glow:70,scan:55}),'crt');
  assert.equal(at({...p,glow:70,scan:55,seed:9}),'base,lite,glow,crt');
  assert.equal(at({...p,glow:70,scan:55,seed:9,liteSize:90}),'base,lite,glow,crt');
  assert.equal(at({...p,glow:70,scan:55,seed:9,liteSize:80}),'lite,glow,crt');
  assert.equal(at({...p,glow:70,seed:9,liteSize:80,scan:0,frame:'stamp'}),'lite,glow,frame');
  // Given up half way, asked again, asked for something else.
  const half=st.steps(src,{...p,glow:20});half.next();half.next();
  at({...p,glow:21});at({...p,glow:22});const other=st.steps(src,{...p,fxContrast:30});other.next();at({...p,glow:22,fxContrast:31});
  let seed=5;const next=n=>(seed=seed*1103515245+12345&0x7fffffff)%n;
  let q={...p};
  for(let k=0;k<60;k++){
    const c=stage.controls[next(stage.controls.length)];if(c.text||c.key==='size')continue;
    q={...q,[c.key]:c.choices?c.choices[next(c.choices.length)][0]:c.lo+next(c.hi-c.lo+1)};
    if(k%7===3){const run=st.steps(src,{...q,seed:1+next(99)});run.next();}
    at(q);
  }
  console.log('PASS turning controls one by one draws only from the one that changed, byte for byte the same as from scratch');
}
{
  // A part of the picture is the same as that part of the whole.
  let n=0,less=0;
  cases.forEach(([id,p],i)=>{
    for(const pic of i%3?[whole]:[whole,holes]){
      const full=drawn(make(),{...pic},p).out,a=[{left:4,top:6,width:36,height:26},{left:56,top:40,width:36,height:26},{left:108,top:80,width:38,height:26}][i%3];
      const st=make(),src={...pic},part=drawn(st,src,p,{near:a});
      assert(inside(part.out,a).equals(inside(full,a)),id+(pic===holes?' cutout':''));n++;
      if(!bytes(part.out).equals(bytes(full)))less++;
      // The whole one afterwards is whole, and a small pan needs nothing.
      if(i%5===0){assert.equal(drawn(st,src,p,{near:{...a,left:a.left+3}}).names.length,0,id);assert(bytes(drawn(st,src,p).out).equals(bytes(full)),id+' whole');}
    }
  });
  assert(less>n*.8,less+' of '+n);
  assert.equal(drawn(make(),{...whole},{glow:40},{near:{left:0,top:0,width:140,height:100}}).names.length,1);
  console.log('PASS a part drawn alone matches the whole picture in '+n+' cases, and panning a little reuses it');
}
{
  // Glow turned on over the neon: the tubes are drawn as far as it reaches,
  // held for the next change, and drawn again when more is needed (v0.6.176).
  const k=6,w=W*k,h=H*k,N=w*h,up=P=>{const o=new P.constructor(N*(P.length/(W*H)));const c=P.length/(W*H);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)for(let q=0;q<c;q++)o[c*i+q]=P[c*((y/k|0)*W+(x/k|0))+q];return o;};
  for(const pic of [whole,holes]){
    const src={mode:'layer',width:w,height:h,luma:up(pic.luma),alpha:up(pic.alpha),color:{left:0,top:0,width:w,height:h,data:up(pic.color.data)}},st=make();
    const p={neon:90,size:100},a={left:420,top:280,width:90,height:70};
    const part=(o,r)=>{const out=[];for(let y=r.top;y<r.top+r.height;y++)for(let x=r.left;x<r.left+r.width;x++){const i=y*w+x;out.push(o.luma[i],o.alpha[i],...o.color.data.subarray(3*i,3*i+3));}return Buffer.from(out);};
    const at=(q,near)=>{const r=drawn(st,src,q,{near}),full=make().apply({...src},q);assert(part(r.out,near).equals(part(full,near)),JSON.stringify([q,near]));return r.names.join();};
    at(p,a);
    assert.equal(at({...p,glow:43,glowRadius:28},a),'neon,glow');
    assert.equal(at({...p,glow:57,glowRadius:28},a),'glow','the tubes are held');
    assert.equal(at({...p,glow:57,glowRadius:30},a),'glow','a little wider still fits');
    assert.equal(at({...p,glow:57,glowRadius:80},a),'neon,glow','too wide: drawn again');
    assert.equal(at({...p,glow:57,glowRadius:80},{...a,left:40,top:30}),'neon,glow','another corner');
    assert.equal(at({...p,glow:57,glowRadius:80,scan:40},{...a,left:40,top:30}),'glow,crt');
    const all=drawn(st,src,{...p,glow:57,glowRadius:80});assert(bytes(all.out).equals(bytes(make().apply({...src},{...p,glow:57,glowRadius:80}))),'Quick Apply takes it all');
  }
  console.log('PASS glow over neon draws the tubes only as far as it reaches, the same bytes at every turn');
}
{
  // reach covers all a plate looks at: noise beyond it never shows.
  const view={left:60,top:40,width:24,height:20,outWidth:24,outHeight:20},big={...picture(false)};
  const k=5,w=W*k,h=H*k,n=w*h,far=(q,bad)=>{
    const s={mode:'layer',width:w,height:h,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)},v={left:360,top:260,width:24,height:20,outWidth:24,outHeight:20},room=e.reach(s,q);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)s.luma[i]=bad&&(x<v.left-room||y<v.top-room||x>=v.left+v.width+room||y>=v.top+v.height+room)?(i*7919)%256:big.luma[(y/k|0)*W+(x/k|0)];
    return Buffer.from(e.renderPreview(s,q,v).data);
  };
  assert(view);let tried=0;
  for(const screen of ['dot','line','grain','threshold','dither','thermal','print','xerox','hatch','circle','ray','stipple','tone'])for(const extra of [{},{bleed:80,ghost:70,ghostShift:8,slur:80,hickey:60,wearSize:400},{offsetX:30,offsetY:-20,stretch:4,simplify:70,sharpen:60},{localContrast:80,localRadius:50,contour:70,engrave:70,relief:60,thread:60,mottle:70,dropout:60}]){
    const q=e.settings({screen,spacing:9,...extra});assert(Number.isFinite(e.reach({width:w,height:h},q)));
    assert(far(q,false).equals(far(q,true)),screen+' '+JSON.stringify(extra));tried++;
  }
  for(const screen of ['dither','thermal'])for(const ditherPattern of ['atkinson','floyd','stucki'])assert.equal(e.reach({width:w,height:h},{screen,ditherPattern}),Infinity);
  console.log('PASS '+tried+' plates never read past their reach, and error diffusion asks for the whole picture');
}
(async()=>{
  // The panel: the zoomed view of an effect is the view of a picture that
  // already has it, and changes that come while it works are not queued up.
  const settle=async f=>{let n=-1,calm=0;while(calm<45){await wait(10);const m=f.stats.encodes;if(m===n&&!f.els.previewState.textContent)calm++;else{n=m;calm=0;}}};
  const open=async src=>{const f=fixture({selection:true,width:src.width,height:src.height,pixels:{w:src.width,h:src.height,n:3,data:src.color.data}});await load(f);if(f.els.styleFit.attributes['aria-pressed']==='true')f.els.styleFit.fire();await settle(f);return f;};
  const k=6,w=W*k,h=H*k,data=new Uint8Array(3*w*h),luma=new Uint8Array(w*h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const j=(y/k|0)*W+(x/k|0);for(let c=0;c<3;c++)data[3*i+c]=whole.color.data[3*j+c];luma[i]=Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]);}
  const src={mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}};
  const fx={fxContrast:20,glow:55,glass:40},a=await open(src),b=await open({...src,color:{...src.color,data:stage.apply(src,fx).color.data}});
  const set=(u,key,v)=>{u['fx_'+key+'N'].value=String(v);u['fx_'+key+'N'].fire('change');};
  for(const [key,v] of Object.entries(fx))set(a.els,key,v);
  for(const f of [a,b]){f.els.zoomSlider.value=95;f.els.zoomSlider.fire('input');f.els.zoomSlider.fire('change');await settle(f);}
  assert.equal(a.els.zoomLabel.textContent,b.els.zoomLabel.textContent);
  assert.deepEqual([...a.stats.preview],[...b.stats.preview]);
  for(let q=0;q<6;q++){set(a.els,'glow',20+q);await wait(15);}
  const count=a.stats.encodes;set(a.els,'glow',55);await settle(a);
  assert(a.stats.encodes-count<=3,'only the last change is shown');
  assert.deepEqual([...a.stats.preview],[...b.stats.preview]);
  await a.els.apply.fire();assert.match(a.els.status.textContent,/^Applied/);await b.els.apply.fire();
  assert.deepEqual([...a.stats.preview],[...b.stats.preview],'Quick Apply still takes the whole picture');
  console.log('PASS the zoomed view and Quick Apply are byte for byte the finished picture, and only the last of quick changes is drawn');
})().catch(x=>{console.error(x);process.exitCode=1;});
