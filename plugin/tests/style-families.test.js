'use strict';
// v0.6.161 on: the hand-made, pieced, lens, tone, echo and frame effects.
// effects.test.js already checks that each is repeatable, sized with the
// picture and blind to hidden pixels; here is what each one promises.
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),stage=require('../engine/effects')(),roll=require('../engine/random')(e);
const has=key=>stage.controls.some(c=>c.key===key);
function picture(w,h,paint){
  const n=w*h,data=new Uint8Array(3*n),luma=new Uint8Array(n);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const c=paint(x,y);for(let q=0;q<3;q++)data[3*i+q]=c[q];luma[i]=Math.round(.2126*c[0]+.7152*c[1]+.0722*c[2]);}
  return {mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(n).fill(255),color:{left:0,top:0,width:w,height:h,data}};
}
const grey=(w,h,f)=>picture(w,h,(x,y)=>{const v=f(x,y);return [v,v,v];}),W=240,H=180;
const disc=picture(W,H,(x,y)=>Math.hypot(x-120,y-90)<52?[210,60,50]:[225,215,190]),draw=(src,q)=>stage.apply({...src},q),at=(s,x,y)=>[...s.color.data.subarray(3*(y*s.width+x),3*(y*s.width+x)+3)];
const mean=(s,x0,y0,x1,y1)=>{const o=[0,0,0];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const c=at(s,x,y);for(let q=0;q<3;q++)o[q]+=c[q];}return o.map(v=>v/((x1-x0)*(y1-y0)));};
{
  // The four plain screens of v0.6.161.
  const ids=['vinyl','sunray','dotwork','receipt'];
  assert.deepEqual(ids.map(id=>{const q=roll.recipeItem(id);return (q.mode==='pair'?q.state[0]:q.state).screen;}),['circle','ray','stipple','thermal']);
  for(const id of ids){const item=roll.recipeItem(id),big=roll.fitItem(item,{short:1920,low:12,mid:120,high:240,level:s=>Math.round(s*255),plateLevel:(k,s)=>Math.round(s*255)});const a=item.mode==='pair'?item.state[0]:item.state,b=big.mode==='pair'?big.state[0]:big.state;if(id==='receipt')assert.equal(b.ditherCell,8);else if(id!=='sunray')assert.equal(b.spacing,Math.round(a.spacing*30)/10);}
  console.log('PASS the rings, rays, stipple and till receipt styles name their own screens and grow with the picture');
}
if(has('art')){
  for(const art of ['oil','water','wash','crayon','pencil']){
    const d=draw(disc,{art}),inside=mean(d,100,70,140,110),out=mean(d,30,60,60,120);
    assert(inside.reduce((a,b)=>a+b)<out.reduce((a,b)=>a+b)-60,art+' keeps the subject darker than its ground');
  }
  const oil=mean(draw(disc,{art:'oil'}),100,70,140,110);[210,60,50].forEach((v,q)=>assert(Math.abs(oil[q]-v)<26,'oil keeps its colour '+oil));
  for(const q of [{art:'wash'},{art:'pencil'}]){const c=draw(disc,q).color.data;let most=0;for(let i=0;i<c.length;i+=3)most=Math.max(most,Math.max(c[i],c[i+1],c[i+2])-Math.min(c[i],c[i+1],c[i+2]));assert(most<20,'ink and lead carry no colour '+most);}
  // Bare Rim leaves the border of the sheet unpainted, and 0 paints it all.
  const dark=grey(W,H,()=>60),rim=mean(draw(dark,{art:'water',artEdge:50}),0,0,W,3)[1],full=mean(draw(dark,{art:'water',artEdge:0}),0,0,W,3)[1];assert(rim>225&&full<150,rim+' '+full);
  console.log('PASS oil, water colour, ink wash, crayon and pencil keep the subject apart from its ground, ink stays grey, and Bare Rim leaves the border of the sheet');
}
if(has('cut')){
  // Tiles: one flat colour over most of a tile, pale mortar between.
  const tile=draw(disc,{cut:'tile',cutSize:50,cutThick:0,cutMove:0}),a=at(tile,117,81),b=at(tile,120,84);a.forEach((v,q)=>assert(Math.abs(v-b[q])<=1));assert(at(tile,126,90)[1]>170,'mortar');
  // Lead lines are the darkest thing in a pale window.
  const stain=draw(grey(W,H,()=>200),{cut:'stain'});let lead=0;for(const v of stain.luma)if(v<90)lead++;assert(lead>W*H*.05&&lead<W*H*.5,'lead '+lead/(W*H));
  // Strips take turns: colour, then one red ink.
  const plain=picture(W,H,()=>[60,150,60]),strips=draw(plain,{cut:'strips',cutSize:42,cutMove:0,cutThick:0,cutGap:0}),wide=W/Math.round(W/(42*.95));
  for(let k=0;k<4;k++){const c=at(strips,Math.round((k+.5)*wide),90);assert(k&1?c[0]>c[1]+20:c[1]>c[0]+40,'strip '+k+' '+c);}
  // Paper sheets: few colours. Move 0 leaves torn and woven prints in place.
  const sheets=draw(disc,{cut:'sheets',cutThick:0});assert(Math.abs(mean(sheets,110,80,130,100)[0]-mean(sheets,100,70,120,90)[0])<4);
  assert.notDeepEqual(draw(disc,{cut:'shard',seed:1}).luma,draw(disc,{cut:'shard',seed:2}).luma);
  console.log('PASS tiles are flat between pale mortar, panes sit in dark lead, strips alternate two prints, and another seed breaks the glass elsewhere');
}
if(stage.controls.find(c=>c.key==='cut').choices.some(([k])=>k==='bead')){
  // Beads, cross stitch and knitting (v0.6.177). Size 100, piece 50: a cell
  // is 18 px, a knitted stitch 20 px wide and 17 high.
  const grass=picture(W,H,()=>[70,150,80]),cell=18,l=(s,x,y)=>s.luma[y*W+x],mid=k=>k*cell+9;
  const bead=draw(grass,{cut:'bead',cutSize:50});
  for(const [i,j] of [[2,2],[7,5]]){const ring=l(bead,mid(i)-6,mid(j));assert(ring>l(bead,mid(i),mid(j))+25,'a hole in the middle');assert(ring>l(bead,i*cell,j*cell)+25,'dark between round beads');assert(l(bead,mid(i)-5,mid(j)-5)>l(bead,mid(i)+5,mid(j)+5)+5,'lit from the upper left');}
  // Two threads: the upper one runs whole from corner to corner, the lower
  // one is broken where it passes under; cloth shows at the sides.
  const cross=draw(grass,{cut:'cross',cutSize:50}),c=at(cross,mid(4),4*cell);assert(c[0]>120&&Math.abs(c[0]-c[1])<60,'cloth between the arms '+c);
  assert(l(cross,mid(4)-3,mid(4)-3)>l(cross,mid(4)+3,mid(4)-3)+8,'one thread lies on the other');
  // Every cell repeats the same drawing, up to a small lift of its own.
  for(const cut of ['bead','cross'])for(let y=0;y<cell;y+=5)for(let x=0;x<cell;x+=5)assert(Math.abs(l(draw(grass,{cut,cutSize:50}),36+x,36+y)-l(draw(grass,{cut,cutSize:50}),126+x,90+y))<16);
  // A stitch of one colour reaches into the row below, as knitting does.
  const rows=draw(picture(W,H,(x,y)=>y<17*5?[220,40,40]:[40,60,200]),{cut:'knit',cutSize:50}),reds=[...Array(20).keys()].map(x=>{let n=0;for(let y=80;y<110;y++){const q=at(rows,60+x,y);if(q[0]>q[2])n++;}return n;});
  assert(Math.max(...reds)>Math.min(...reds)+4,'zigzag between two colours '+reds);
  // Few colours, even from a picture with thousands.
  const rainbow=picture(W,H,(x,y)=>[x,y,(x*y)&255]);
  for(const cut of ['bead','cross','tile']){const s=draw(rainbow,{cut,cutSize:50,cutThick:0,cutGap:0}),seen=new Set();for(let j=0;j<10;j++)for(let i=0;i<13;i++){const q=at(s,mid(i)-(cut==='bead'?5:0),mid(j)),t=q[0]+q[1]+q[2];seen.add(q.map(v=>Math.round(v/t*40)).join());}assert(cut==='tile'?seen.size>90:seen.size<40,cut+' '+seen.size);}
  // A proof worked out at a fraction of the size places the same cells.
  const big=picture(W*2,H*2,(x,y)=>Math.hypot(x-240,y-180)<104?[210,60,50]:[225,215,190]);
  for(const cut of ['bead','cross','knit']){const full=stage.apply(big,{cut,size:200,cutSize:50}).color.data,part=stage.apply({...disc},{cut,size:200,cutSize:50},{shrink:2}).color.data;let gap=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let q=0;q<3;q++){const j=3*(2*y*W*2+2*x)+q;gap+=Math.abs((full[j]+full[j+3]+full[j+6*W]+full[j+6*W+3])/4-part[3*(y*W+x)+q]);}assert(gap/part.length<5,cut+' '+gap/part.length);}
  console.log('PASS beads are lit rings with a hole, cross stitch lays one thread over the other on cloth, knitted rows interlock, colours are few, and a reduced proof finds the same cells');
}
if(has('zoom')){
  const lines=grey(W,H,x=>x%12<6?40:210),z=draw(lines,{zoom:100}).luma;
  for(let x=116;x<124;x++)assert(Math.abs(z[90*W+x]-lines.luma[90*W+x])<=2,'the centre of a zoom stays sharp');
  const spread=(d,x0)=>{let lo=255,hi=0;for(let x=x0;x<x0+24;x++){lo=Math.min(lo,d[90*W+x]);hi=Math.max(hi,d[90*W+x]);}return hi-lo;};assert(spread(z,210)<spread(z,112)-60);
  const f=draw(grey(W,H,()=>220),{focus:90}).luma;assert(f[90*W+120]===220);let ink=0;for(let x=0;x<W;x++)if(f[x]<60)ink++;assert(ink>8,'wedges reach the edge '+ink);
  const s=draw(lines,{fade:100,fadeAngle:0}).luma;assert(spread(s,2)>150&&spread(s,214)<spread(s,2)*.45,'clear on one side, soft on the other');
  const l=draw(disc,{leak:80}).color.data;let less=0;for(let i=0;i<l.length;i++)if(l[i]<disc.color.data[i]-26)less++;assert(!less,'a leak adds light');
  let more=0,most=0;for(const d of [40,100]){const c=draw(disc,{dust:d}).luma;let n=0;c.forEach((v,i)=>{if(Math.abs(v-disc.luma[i])>8)n++;});if(d===40)more=n;else most=n;}assert(most>more&&more>0);
  const rain=draw(lines,{drops:80}).luma;assert(rain.some((v,i)=>v>lines.luma[i]+60));
  console.log('PASS Zoom Burst and Focus Lines leave the centre alone, Progressive Blur is clear on one side, a leak only adds light, and dust grows with its amount');
}
if(has('map')){
  const ramp=grey(256,64,x=>x),heat=draw(ramp,{map:'heat'});let last=-1;for(let x=16;x<240;x+=32){const c=mean(heat,x,20,x+8,40),v=c[0]+c[1]*1.4;assert(v>last,'warmer where lighter '+x);last=v;}
  const pocket=draw(grey(W,H,(x,y)=>(x+y)/420*255),{map:'pocket',size:200}).color.data,seen=new Set();for(let y=4;y<H;y+=8)for(let x=4;x<W;x+=8){const j=3*(y*W+x);seen.add([pocket[j],pocket[j+1],pocket[j+2]].join());}
  assert(seen.size<=4&&seen.size>=3,'four greens '+[...seen]);
  const cloth=draw(grey(W,H,x=>x<120?30:225),{map:'batik'}),l=mean(cloth,20,40,90,140),r=mean(cloth,150,40,220,140);assert(l[2]>l[0]+20&&r[0]>l[0]+90,'blue dye, cream cloth');
  assert.equal(JSON.stringify([...draw(disc,{map:'heat',mapMix:100}).luma])===JSON.stringify([...draw(disc,{map:'heat',mapMix:30}).luma]),false);
  console.log('PASS heat rises with light, the pocket console shows four greens and no more, and wax keeps the light parts of the cloth pale');
}
if(has('frame')){
  const page=draw(grey(W,H,()=>250),{echo:60});assert(mean(page,60,40,180,140).every(v=>v>225),'white prints no ink');
  const bar=draw(grey(W,H,x=>x>112&&x<128?10:250),{echo:80,echoAngle:0}).color.data,row=c=>{let best=255,where=0;for(let x=20;x<W-20;x++){const v=bar[3*(90*W+x)+c];if(v<best){best=v;where=x;}}return where;};assert(row(0)<row(1)&&row(1)<row(2),'three inks in three places '+[row(0),row(1),row(2)]);
  for(const frame of ['instant','stamp','film']){
    const cut={...disc,alpha:Uint8Array.from({length:W*H},(_,i)=>Math.hypot(i%W-120,(i/W|0)-90)<60?255:0)},d=draw(cut,{frame});
    assert(d.alpha.every(v=>v===255),frame+' gives a cutout an opaque sheet');const c=mean(draw(disc,{frame}),112,82,128,92);assert(c[0]>150&&c[1]<110,frame+' shows the middle of the picture '+c);
  }
  const wide=draw(grey(W,H,()=>120),{frame:'instant'}).luma,top=wide[6*W+120],low=wide[(H-10)*W+120],mid=wide[80*W+120];assert(top>225&&low>225&&Math.abs(mid-120)<3);
  console.log('PASS the echo lays three inks in three places and nothing on white, and every frame shows the middle of the picture on an opaque sheet');
}
if(has('lite')){
  const kinds=stage.controls.find(c=>c.key==='lite').choices.map(([id])=>id).filter(id=>id!=='none'),glowing=kinds.filter(id=>!['sort','dusk','ripple'].includes(id));
  const lamp=picture(W,H,(x,y)=>Math.hypot(x-120,y-90)<52?[235,225,205]:[40,38,46]);
  // Lit marks on a dark ground: the light stays light, the dark goes dark,
  // whatever the picture's own range was.
  for(const lite of kinds){const d=draw(lamp,{lite}),sum=q=>q[0]+q[1]+q[2],inside=sum(mean(d,95,65,145,115)),out=sum(mean(d,4,4,50,176));assert(inside>out+110,lite+' '+inside+' '+out);}
  const pale=picture(W,H,(x,y)=>Math.hypot(x-120,y-90)<52?[232,232,232]:[196,196,196]);
  for(const lite of glowing){const d=draw(pale,{lite});const sum=q=>q[0]+q[1]+q[2],a=sum(mean(d,95,65,145,115)),b=sum(mean(d,4,4,50,176));assert(a>b+75,lite+' on a pale picture '+a+' '+b);}
  // Slanted Weave and Mono Ripple print two tones; the rest carry light.
  const two=draw(lamp,{lite:'slant'}).color.data,seen=new Set();for(let i=0;i<two.length;i+=3)seen.add([two[i],two[i+1],two[i+2]].join());assert.equal(seen.size,2);
  // Light Colour: green lamps carry no red, Picture keeps a red subject red.
  const g=mean(draw(lamp,{lite:'led',liteInk:'green'}),95,65,145,115);assert(g[1]>g[0]+20&&g[1]>g[2]+20,'green '+g);
  const red=mean(draw(picture(W,H,(x,y)=>Math.hypot(x-120,y-90)<52?[230,40,30]:[20,20,24]),{lite:'led',liteInk:'source'}),95,65,145,115);assert(red[0]>red[1]+50,'red '+red);
  // Melt only moves colours along their column: each column keeps its sum.
  const m=draw(disc,{lite:'sort',liteSize:50,litePower:80}),column=(s,x)=>{let t=0;for(let y=0;y<H;y++)t+=at(s,x,y)[0];return t/H;};for(const x of [40,120,200])assert(Math.abs(column(m,x)-column(disc,x))<4,'column '+x);
  // Dusk: a red subject stays red, a blue one turns grey.
  const dusk=c=>mean(draw(picture(W,H,(x,y)=>Math.hypot(x-120,y-90)<52?c:[70,70,72]),{lite:'dusk'}),100,70,140,110),r=dusk([200,30,34]),b=dusk([40,70,200]);assert(r[0]>r[1]*2&&Math.max(...b)-Math.min(...b)<14,r+' / '+b);
  assert(stage.reducible({lite:'scope',size:200},2)&&!stage.reducible({lite:'slant',liteSize:50,size:200},2));
  console.log('PASS thirteen kinds of light dots keep light on a dark ground even from pale pictures, take a colour of light, melt only within columns and leave reds lit at dusk');
}
