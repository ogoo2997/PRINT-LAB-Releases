'use strict';
// v0.6.134 Fast proof: the fitted overview of a large picture is worked out
// on a whole-number reduction when dots and textures are large enough.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,wait}=require('./fixtures/panel');
const W=2400,H=1600,n=W*H,rgb=new Uint8Array(3*n),luma=new Uint8Array(n);
for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const inside=Math.hypot(x-1300,y-800)<560,v=inside?60+60*x/W:150+80*y/H;
  rgb[3*i]=Math.min(255,v+40);rgb[3*i+1]=v;rgb[3*i+2]=v*.7;luma[i]=Math.round(.2126*rgb[3*i]+.7152*v+.0722*rgb[3*i+2]);
}
const src={mode:'layer',width:W,height:H,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:W,height:H,data:rgb}};
const view={left:0,top:0,width:W,height:H,outWidth:600,outHeight:400};
// FP1: when a reduction is allowed.
{
  const scale=(q,v=view,s=src)=>e.proofScale(s,[].concat(q),v);
  assert.equal(scale({spacing:20}),3);assert.equal(scale({spacing:8}),2);assert.equal(scale({spacing:5}),1);
  assert.equal(scale([{spacing:20},{spacing:8}]),2,'every plate has to fit');
  assert.equal(scale({spacing:20,mottle:30}),1,'small textures need every pixel');
  assert.equal(scale({spacing:20,mottle:30,wearSize:300}),3);assert.equal(scale({spacing:20,simplify:40,wearSize:250}),2);
  for(const q of [{screen:'dither'},{screen:'xerox'},{screen:'print'},{screen:'solid'},{spacing:20,sharpen:30},{spacing:20,fabric:40,impress:30,wearSize:600},{spacing:20,stretch:5},{screen:'threshold',toner:20}])assert.equal(scale(q),1,JSON.stringify(q));
  assert.equal(scale({spacing:20},{...view,left:10,width:W-10}),1,'a zoomed view');
  assert.equal(scale({spacing:20},view,{...src,paperRect:{left:0,top:0,width:9,height:9}}),1);
  assert.equal(scale({spacing:20},{...view,outWidth:1280,outHeight:853}),1,'too little to gain');
  console.log('PASS a reduced proof is used only for the fitted overview, with dots and textures large enough on every plate');
}
// FP2: the reduction keeps means, colour and transparency.
{
  const small=e.proofSource(src,3);
  assert.deepEqual([small.width,small.height,small.color.data.length],[800,534,800*534*3]);
  assert.equal(e.proofSource(src,3),small,'kept per picture');
  assert(Math.abs(small.luma[100*800+100]-luma[301*W+301])<=1);
  const holed={width:5,height:4,luma:Uint8Array.from({length:20},()=>90),alpha:Uint8Array.from({length:20},(_,i)=>i%5<2?0:i%5===2?1:255)};
  const cut=e.proofSource(holed,2);assert.deepEqual([...cut.alpha],[0,128,255,0,128,255]);assert.deepEqual([...cut.luma],[0,90,90,0,90,90]);assert.equal(cut.color,undefined);
  const q=e.settings(e.proofPlate({spacing:19.6,grainSize:7.3,wearSize:310,offsetX:7,ghostShift:3},3));
  assert(Math.abs(q.spacing-19.6/3)<1e-9&&Math.abs(q.grainSize-7.3/3)<1e-9&&Math.abs(q.wearSize-310/3)<1e-9);
  console.log('PASS the reduced picture keeps its means, colour and transparent pixels, and sizes keep their fractions');
}
// FP3: the look matches the exact proof for one, two and four inks.
{
  const mean=(a,b)=>{
    let sum=0,m=0;const w=view.outWidth;
    for(let y=0;y+8<=view.outHeight;y+=8)for(let x=0;x+8<=w;x+=8)for(let c=0;c<3;c++){let d=0;for(let v=0;v<8;v++)for(let u=0;u<8;u++){const k=3*((y+v)*w+x+u)+c;d+=a[k]-b[k];}sum+=Math.abs(d/64);m++;}
    return sum/m;
  };
  const stats=roll.pictureStats(src),blank=mean(new Uint8Array(3*600*400).fill(255),e.renderPreview(src,{spacing:20},view).data);
  assert(blank>20);
  for(const id of ['postcard','comic','riso','misprint','overprint','letterpress','bwfilm','woodcut','screenprint','contour','etching','popart']){
    const item=roll.fitItem(roll.recipeItem(id),stats),plates=item.mode==='cmyk'?item.state.inks.map(q=>({...q,...item.state.fold})):item.mode==='pair'?item.state:[item.state];
    const k=e.proofScale(src,plates,view);assert(k>1,id);
    const small=e.proofSource(src,k),part={...view,width:small.width,height:small.height},down=plates.map(q=>e.proofPlate(q,k));
    const draw=(s,q,v)=>item.mode==='cmyk'?e.renderCmyk(s,q,item.state.black,v):item.mode==='pair'?e.renderPair(s,q,v):e.renderPreview(s,q[0],v);
    const d=mean(draw(src,plates,view).data,draw(small,down,part).data);
    assert(d<6,id+' '+d.toFixed(2));
  }
  console.log('PASS twelve styles look the same from the reduction as from every pixel');
}
// FP4: the panel draws one frame, and Apply still works on document pixels.
(async()=>{
  const w=3000,h=2000,data=new Uint8Array(w*h*3);for(let i=0;i<data.length;i++)data[i]=(i/3%w)/w*200+(i%3)*20;
  const f=fixture({selection:true,width:w,height:h,pixels:{w,h,n:3,data}}),u=f.els;
  await u.load.fire();
  const settle=async()=>{for(let i=0;i<4000&&(!/Preview ready/.test(u.status.textContent)||u.previewState.textContent);i++)await wait(5);};
  await settle();
  // v0.6.179: a live view, a hundredth of the pixels or so, comes first.
  assert.deepEqual(f.stats.sizes,[375,1280]);assert.equal(f.stats.preview.length,1280*853*3);
  u.mottleN.value='30';u.mottleN.fire('change');await wait(200);await settle();
  assert.deepEqual(f.stats.sizes,[375,1280,375,1280]);
  console.log('PASS a large picture shows a live view and then its full overview in one frame, with textures');
})().catch(err=>{console.error(err);process.exitCode=1;});

// v0.6.145: Fabric joins the fast proof. On solid ink every reduced pixel is
// the mean of the document pixels it stands for, at whole and odd ratios.
{
  const w=240,h=180,n=w*h,solid={mode:'layer',width:w,height:h,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
  for(const [wearSize,k] of [[600,4],[200,2],[350,3]]){
    const p={screen:'tone',contrast:0,density:100,fabric:80,wearSize,paper:'#FFFFFF',ink:'#000000'},full=e.renderMask(solid,p).data,small=e.proofSource(solid,k),fast=e.renderMask(small,e.proofPlate(e.settings(p),k)).data;
    let worst=0,sum=0,count=0;
    for(let y=2;y<h/k-2;y++)for(let x=2;x<w/k-2;x++){
      let t=0;for(let j=0;j<k;j++)for(let i=0;i<k;i++)t+=full[(y*k+j)*w+x*k+i];
      const d=Math.abs(t/k/k-fast[y*(w/k)+x]);worst=Math.max(worst,d);sum+=d;count++;
    }
    assert(worst<=1.01&&sum/count<.6,wearSize+'/'+k+' '+worst+' '+sum/count);
  }
  console.log('PASS a reduced proof of Fabric is the exact mean of the woven ink, so the overview keeps its depth');
}
