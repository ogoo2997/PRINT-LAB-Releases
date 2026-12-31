'use strict';
(function(){
const $=id=>document.getElementById(id);
function connect(label,fn){try{return fn();}catch(e){throw Error(label+' / '+(e.message||String(e)));}}
const engine=(function(){
'use strict';
// Original dot, line, crosshatch, concentric, sunburst and stochastic grain screens, ordered bitmap dither, plus photocopy thresholding. All coordinates are in source document pixels.
const DEFAULTS = Object.freeze({screen: 'dot', spacing: 5, angle: 45, grainSize: 2.5, seed: 1, threshold: 128, toner: 0, tonerSeed: 1, localContrast: 0, localRadius: 12, ditherCell: 1, fade: 0, streaks: 0, thermalSeed: 1, printLevels: 2, printSpread: 0, printRough: 30, printSeed: 1, printMesh: 0, copyGen: 2, copyDark: 50, copySpeck: 20, copySeed: 1, hatchLayers: 3, hatchAngle: 90, dash: 0, relief: 0, lineEdge: 0, engrave: 0, thread: 0, contour: 0, wave: 0, waveLength: 40, gradient: 0, gradientAngle: 0, organic: 0, centerX: 50, centerY: 50, rays: 120, arms: 0, stippleSeed: 1, stippleSize: 100, ditherPattern: 'bayer', invert: false, grainStretch: 1, dotShape: 'round', ellipseStretch: 125, ringSize: 22, crossThin: 3, starPoint: 3, squareRound: 0, diamondRound: 0, hexRound: 0, triangleFlip: false, jitter: 0, hybrid: 0, twist: 0, dropout: 0, mottle: 0, bleed: 0, ghost: 0, ghostShift: 3, slur: 0, hickey: 0, scratch: 0, scum: 0, hollow: 0, edgeLoss: 0, fabric: 0, impress: 0, fold: 0, foldLayout: 'cross', foldShift: 0, torn: 0, pins: 0, punch: 0, dogEar: 0, tape: 0, marks: 0, thumb: 0, sun: 0, stain: 0, sheetSeed: 0, pressDown: false, wearSize: 100, inkSeed: 1, blackPoint: 0, whitePoint: 255, sharpen: 0, film: 0, simplify: 0, contrast: 20, density: 100, gamma: 100, dotGain: 0, minDot: 0, posterize: 0, maxInk: 100, ink: '#171717', paper: '#FFFFFF'});
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const dotShapes=['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle','woven'];
const foldLayouts=['cross','vertical','horizontal','thirds','crumple'];
const ditherPatterns=Object.freeze(['bayer','blue','cluster','atkinson','floyd','random','stucki','riemersma','knoll']);
function settings(p = {}) {
  const q = Object.assign({}, DEFAULTS, p);
  for (const [k, lo, hi] of [['spacing',2,40],['angle',0,180],['grainSize',1,12],['seed',1,999],['blackPoint',0,250],['whitePoint',5,255],['sharpen',-50,100],['film',0,100],['simplify',0,100],['contrast',-50,80],['density',0,150],['gamma',40,200],['dotGain',0,25],['minDot',0,20],['posterize',0,16],['maxInk',50,100],['jitter',0,100],['hybrid',0,30],['twist',0,100],['ellipseStretch',105,200],['ringSize',8,40],['crossThin',2,8],['starPoint',2,6],['squareRound',0,100],['diamondRound',0,100],['hexRound',0,100],['stippleSeed',1,999],['stippleSize',100,200],['dash',0,100],['relief',0,100],['lineEdge',0,100],['engrave',0,100],['thread',0,100],['contour',0,100],['hatchAngle',20,90],
    ['threshold',1,255],['toner',0,100],['tonerSeed',1,999],['localContrast',0,100],['localRadius',2,60],['ditherCell',1,8],['fade',0,100],['streaks',0,100],['thermalSeed',1,999],['printLevels',2,5],['printSpread',0,4],['printRough',0,100],['printSeed',1,999],['printMesh',0,100],['copyGen',1,4],['copyDark',0,100],['copySpeck',0,100],['copySeed',1,999],['hatchLayers',2,3],['wave',0,100],['waveLength',8,200],['gradient',0,100],['gradientAngle',0,359],['organic',0,100],['centerX',0,100],['centerY',0,100],['rays',8,720],['arms',0,8],['grainStretch',1,12],
    ['dropout',0,100],['mottle',0,100],['bleed',0,100],['ghost',0,100],['ghostShift',1,8],['slur',0,100],['hickey',0,100],['scratch',0,100],['scum',0,100],['hollow',0,100],['edgeLoss',0,100],['fabric',0,100],['impress',0,100],['fold',0,100],['foldShift',-25,25],['torn',0,100],['pins',0,100],['punch',0,100],['dogEar',0,100],['tape',0,100],['marks',0,100],['thumb',0,100],['sun',0,100],['stain',0,100],['sheetSeed',0,999],['wearSize',100,600],['inkSeed',1,999]]) {
    const n = Number(q[k]); q[k] = Number.isFinite(n) ? clamp(n,lo,hi) : DEFAULTS[k];
  }
  if(!dotShapes.includes(q.dotShape))q.dotShape=DEFAULTS.dotShape;
  if(!foldLayouts.includes(q.foldLayout))q.foldLayout=DEFAULTS.foldLayout;
  if(!ditherPatterns.includes(q.ditherPattern))q.ditherPattern=DEFAULTS.ditherPattern;
  q.invert=q.invert===true;
  q.pressDown=q.pressDown===true;
  q.triangleFlip=q.triangleFlip===true;
  if(q.screen!=='solid'&&q.screen!=='line'&&q.screen!=='grain'&&q.screen!=='threshold'&&q.screen!=='dither'&&q.screen!=='thermal'&&q.screen!=='print'&&q.screen!=='xerox'&&q.screen!=='hatch'&&q.screen!=='circle'&&q.screen!=='ray'&&q.screen!=='stipple'&&q.screen!=='tone')q.screen=DEFAULTS.screen;
  // A reduced proof (proofPlate) divides sizes by a whole number. Keep their
  // fractions there, or its pattern would drift across a large sheet.
  if(!q.reduced)q.grainSize=Math.round(q.grainSize*10)/10;
  for(const key of ['thumb','marks','tape','dogEar','punch','pins','sheetSeed','stain','sun','torn','fold','foldShift','hollow','edgeLoss','fabric','impress','scum','scratch','hickey','maxInk','stippleSize','hatchAngle','relief','lineEdge','engrave','thread','contour','stippleSeed','minDot','dash','jitter','hybrid','twist','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound','blackPoint','whitePoint','sharpen','film','simplify','posterize','dotGain','grainStretch','arms','rays','centerX','centerY','wave','waveLength','hatchLayers','copyGen','copyDark','copySpeck','copySeed','printLevels','printSpread','printRough','printSeed','printMesh','fade','streaks','thermalSeed','ditherCell','threshold','toner','tonerSeed','localContrast','localRadius','seed','inkSeed','dropout','mottle','bleed','ghost','ghostShift','slur','gradient','gradientAngle','organic'])q[key]=Math.round(q[key]);
  if(!q.reduced)q.wearSize=Math.round(q.wearSize);
  if(q.posterize<2)q.posterize=0;
  if(q.whitePoint<q.blackPoint+5)q.whitePoint=q.blackPoint+5;
  if(!q.reduced)q.spacing=Math.round(q.spacing*10)/10;
  for (const k of ['ink','paper']) if (!/^#[0-9a-f]{6}$/i.test(q[k])) q[k] = DEFAULTS[k];
  return q;
}
function rgb(hex) { return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)); }
// Area of a centered circle inside a unit square, including overlapping shadow dots.
function area(r) {
  if (r <= 0.5) return Math.PI*r*r;
  if (r >= Math.SQRT1_2) return 1;
  return Math.PI*r*r - 4*(r*r*Math.acos(0.5/r)-0.5*Math.sqrt(r*r-0.25));
}
const radii = new Float32Array(4097);
for(let i=0;i<radii.length;i++) {
  let a=0,b=Math.SQRT1_2;
  for(let j=0;j<20;j++){const m=(a+b)/2;if(area(m)<i/4096)a=m;else b=m;}
  radii[i]=(a+b)/2;
}
radii[0]=0;radii[4096]=Math.SQRT1_2;
// Negative prints the light areas: white becomes full ink before the
// contrast, density and gamma controls apply.
function tone(l,p){
  // Levels: stretch the source so blackPoint reads as black and whitePoint
  // as white, before every other tone step.
  const black=p.blackPoint||0,white=p.whitePoint??255;
  if(black||white<255)l=clamp((l*255-black)/(white-black),0,1);
  if(p.invert)l=1-l;
  const c=p.contrast/100;
  const gain=c>=0?1/(1-c):1+c;
  const v=clamp((l-.5)*gain+.5,0,1);
  const t=clamp((1-Math.pow(v,1/(p.gamma/100)))*p.density/100,0,1);
  // Dot gain: ink spreads on the stock, so midtones gain the most. The
  // parabola adds dotGain % at 50 %, keeps 0 and 1 fixed and stays monotonic
  // up to 25 %.
  let gained=p.dotGain?clamp(t+p.dotGain/25*t*(1-t),0,1):t;
  // Minimum dot: a plate cannot hold dots smaller than minDot %, so the
  // lightest dots drop to paper and the smallest holes fill in.
  if(p.minDot){
    const m=p.minDot/100;
    if(gained<m)gained=0;else if(gained>1-m)gained=1;
  }
  // Posterize: snap coverage to evenly spaced steps, paper and solid included.
  if(p.posterize>=2){const steps=p.posterize-1;gained=Math.round(gained*steps)/steps;}
  // Max ink: a worn press or thin ink never prints a full solid, so the
  // darkest tones stop at maxInk % and keep open paper; lighter tones stay.
  return p.maxInk<100?Math.min(gained,p.maxInk/100):gained;
}
function sample(src,x,y){
  // Bilinear luminance sampling, with edge extension.
  x=clamp(x-.5,0,src.width-1); y=clamp(y-.5,0,src.height-1);
  const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(x0+1,src.width-1),y1=Math.min(y0+1,src.height-1),tx=x-x0,ty=y-y0;
  const a=src.luma[y0*src.width+x0]*(1-tx)+src.luma[y0*src.width+x1]*tx;
  const b=src.luma[y1*src.width+x0]*(1-tx)+src.luma[y1*src.width+x1]*tx;
  return (a*(1-ty)+b*ty)/255;
}
// Accumulate light and weight together. Hidden RGB must never tint a dot at a cutout edge.
function addLayerSample(src,x,y,sum){
  x=clamp(x-.5,0,src.width-1);y=clamp(y-.5,0,src.height-1);
  const x0=Math.floor(x),y0=Math.floor(y),dx=x-x0,dy=y-y0;
  const i=y0*src.width+x0,j=i+(x0+1<src.width?1:0),next=y0+1<src.height?src.width:0;
  const a=src.alpha[i]*(1-dx)*(1-dy),b=src.alpha[j]*dx*(1-dy);
  const c=src.alpha[i+next]*(1-dx)*dy,d=src.alpha[j+next]*dx*dy;
  sum.weight+=a+b+c+d;
  sum.light+=a*src.luma[i]+b*src.luma[j]+c*src.luma[i+next]+d*src.luma[j+next];
}
// The same for a colour plate that is separated only where a dot looks
// (v0.6.179): pick(i) gives the lightness of one pixel of the plate.
function addPlateSample(src,x,y,sum){
  x=clamp(x-.5,0,src.width-1);y=clamp(y-.5,0,src.height-1);
  const x0=Math.floor(x),y0=Math.floor(y),dx=x-x0,dy=y-y0;
  const i=y0*src.width+x0,j=i+(x0+1<src.width?1:0),next=y0+1<src.height?src.width:0;
  const a=src.alpha[i]*(1-dx)*(1-dy),b=src.alpha[j]*dx*(1-dy);
  const c=src.alpha[i+next]*(1-dx)*dy,d=src.alpha[j+next]*dx*dy;
  sum.weight+=a+b+c+d;
  sum.light+=a*src.pick(i)+b*src.pick(j)+c*src.pick(i+next)+d*src.pick(j+next);
}
// Is every pixel of an opacity plane solid? Asked once a plane (v0.6.179).
const solidPlanes=new WeakMap();
function allSolid(alpha){
  let v=solidPlanes.get(alpha);
  if(v===undefined){
    v=true;
    const n=alpha.length,whole=alpha.byteOffset&3?null:new Int32Array(alpha.buffer,alpha.byteOffset,n>>2);
    if(whole)for(let i=0;i<whole.length;i++)if(whole[i]!==-1){v=false;break;}
    for(let i=whole?n&~3:0;v&&i<n;i++)if(alpha[i]!==255)v=false;
    solidPlanes.set(alpha,v);
  }
  return v;
}
// Tabulate a periodic, Gaussian filtered dot at subpixel phases. All samples in
// one cell use its tone. Rank the subcells by radius so even clipped shadow
// circles have the requested mean coverage. Reflections reduce work to 1/4.
let lastFine;
function fineScreen(pitch){
  if(lastFine && lastFine.pitch===pitch)return lastFine;
  const n=pitch<=3?32:16, side=n+1, levels=256, perLevel=n*n/levels;
  const weights=new Float64Array(side*n);
  const sigma=.48;
  const gaussian=x=>Math.exp(-.5*(x*pitch/sigma)**2);
  const periodic=x=>gaussian(x)+gaussian(x-1)+gaussian(x+1);
  // Integrate a 64x64 or 32x32 subcell grid. Precompute separable weights
  // across the wrap at each cell boundary, including the mirrored half.
  for(let p=0;p<=n;p++){
    const center=p/(2*n);
    let total=0;
    for(let i=0;i<n;i++){
      const x=(i+.5)/(2*n);
      const w=periodic(center-x)+periodic(center+x);
      weights[p*n+i]=w;
      total+=w;
    }
    for(let i=0;i<n;i++)weights[p*n+i]/=total;
  }
  const samples=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)samples.push({x,y,r2:(x+.5)**2+(y+.5)**2});
  samples.sort((a,b)=>a.r2-b.r2);
  const table=new Float32Array(side*side*(levels+1));
  for(let v=0;v<=n;v++)for(let u=0;u<=n;u++){
    const offset=(v*side+u)*(levels+1);
    let level=1,total=0,start=0;
    while(start<samples.length){
      const radius=samples[start].r2;
      let end=start,ring=0;
      // Split equal-radius samples together to keep rotations unbiased.
      do{
        const point=samples[end++];
        ring+=weights[u*n+point.x]*weights[v*n+point.y];
      }while(end<samples.length && samples[end].r2===radius);
      while(level*perLevel<=end){
        table[offset+level]=total+ring*(level*perLevel-start)/(end-start);
        level++;
      }
      total+=ring;
      start=end;
    }
  }
  function lookup(du,dv,t){
    const x=Math.abs(du)*2*n,y=Math.abs(dv)*2*n,z=t*levels;
    const i=Math.min(n-1,Math.floor(x)),j=Math.min(n-1,Math.floor(y)),k=Math.floor(z);
    const dx=x-i,dy=y-j,dz=z-k;
    const a=(j*side+i)*(levels+1)+k,b=a+levels+1,c=a+side*(levels+1),d=c+levels+1;
    const h0=table[a]+dz*(table[a+1]-table[a]),h1=table[b]+dz*(table[b+1]-table[b]);
    const h2=table[c]+dz*(table[c+1]-table[c]),h3=table[d]+dz*(table[d+1]-table[d]);
    return (h0+(h1-h0)*dx)*(1-dy)+(h2+(h3-h2)*dx)*dy;
  }
  lastFine={pitch,lookup};
  return lastFine;
}
function render(src,opts={},view={},texture=null){
  if(!texture)return renderScreen(src,opts,view,false);
  const p=settings(opts);
  const frame=renderScreen(src,{...p,paper:'#FFFFFF'},view,false);
  return tintProof(src,p,view,texture,frame);
}
// Output the final pixel coverage in document coordinates. No preview crop or RGB frame.
function renderMask(src, opts={}){
  return renderScreen(src,opts,{},true);
}
// A solid plate follows the source silhouette, including antialiased alpha.
// No luma, dot sampling or tone controls participate in this path.
function renderSolid(src,p,view,mask){
  const {alpha,width,height}=src;
  if(!alpha||src.mode==='composite')throw Error('Solid Ink 需要讀取選取圖層的透明度。');
  if(mask)return {width,height,screen:'solid',data:new Uint8Array(alpha)};
  const {left=0,top=0,width:sw=width,height:sh=height}=view;
  const w=Math.max(1,Math.round(view.outWidth||sw)),h=Math.max(1,Math.round(view.outHeight||sh));
  const ink=rgb(p.ink),paper=rgb(p.paper),data=new Uint8Array(w*h*3);
  const palette=new Uint8Array(256*3);
  for(let a=0;a<256;a++)for(let ch=0;ch<3;ch++){
    palette[a*3+ch]=Math.round(paper[ch]+(ink[ch]-paper[ch])*(a/255));
  }
  // Average the covered source area for a reduced overview, so thin strokes
  // and holes contribute even if they fall between destination pixel centres.
  const sx=sw/w,sy=sh/h;
  const native=sx===1&&sy===1&&Number.isInteger(left)&&Number.isInteger(top)&&left>=0&&top>=0&&left+w<=width&&top+h<=height;
  function areaAlpha(x,y){
    const x0=left+x*sx,x1=left+(x+1)*sx,y0=top+y*sy,y1=top+(y+1)*sy;
    let total=0;
    for(let j=Math.max(0,Math.floor(y0));j<y1&&j<height;j++){
      const dy=Math.min(j+1,y1)-Math.max(j,y0);
      let row=0;
      for(let i=Math.max(0,Math.floor(x0));i<x1&&i<width;i++){
        row+=alpha[j*width+i]*(Math.min(i+1,x1)-Math.max(i,x0));
      }
      total+=row*dy;
    }
    return Math.round(total/(sx*sy));
  }
  // Reduced views of a small layer: an output pixel whose footprint misses
  // every opaque pixel averages to zero, bare paper (v0.6.89).
  let bx0=0,bx1=w,by0=0,by1=h;
  if(!native){
    const rx=clamp(Math.floor(left)-1,0,width),ry=clamp(Math.floor(top)-1,0,height);
    const rw=clamp(Math.ceil(left+sw)+1,0,width)-rx,rh=clamp(Math.ceil(top+sh)+1,0,height)-ry;
    const box=rw>0&&rh>0?opaqueBox(src,rx,ry,rw,rh):null;
    if(!box)bx1=by1=0;
    else{
      while(bx0<w&&left+(bx0+1)*sx<rx+box.x0-1)bx0++;
      while(bx1>bx0&&left+(bx1-1)*sx>rx+box.x1+1)bx1--;
      while(by0<h&&top+(by0+1)*sy<ry+box.y0-1)by0++;
      while(by1>by0&&top+(by1-1)*sy>ry+box.y1+1)by1--;
    }
  }
  for(let y=0,k=0;y<h;y++){
    const offset=(top+y)*width+left,rowIn=y>=by0&&y<by1;
    for(let x=0;x<w;x++,k+=3){
      const i=3*(native?alpha[offset+x]:rowIn&&x>=bx0&&x<bx1?areaAlpha(x,y):0);
      data[k]=palette[i];data[k+1]=palette[i+1];data[k+2]=palette[i+2];
    }
  }
  return {width:w,height:h,screen:'solid',data};
}
// A stochastic screen anchored to the document. Blend a smooth, correlated
// normal field with independent pigment at each pixel. Its normal CDF gives
// uniform thresholds, so changing the grain size does not shift the tone.
let grainTables,lastGrain;
function makeGrainTables(){
  const normal=new Float32Array(65536),rank=new Float32Array(8193);
  let probability=0,j=0;
  // Integrate the standard normal over [-4,4] once. The two tails saturate.
  for(let i=0;i<8192;i++){
    const x=(i+.5)/1024-4;
    probability+=Math.exp(-x*x/2)/(1024*Math.sqrt(2*Math.PI));
    rank[i+1]=probability;
  }
  for(let i=0;i<rank.length;i++){
    rank[i]/=probability;
    while(j<normal.length && (j+.5)/normal.length<=rank[i])normal[j++]=i/1024-4;
  }
  return {normal,rank};
}
function grainField(left,top,width,height,p){
  const ranks=new Uint8Array(width*height);
  if(!grainTables)grainTables=makeGrainTables();
  const {normal,rank}=grainTables,bytes=grainTables.bytes||(grainTables.bytes=Uint8Array.from(rank,v=>Math.min(255,v*256)));
  const {floor,imul,min,max,sqrt}=Math;
  const seed=imul(p.seed,0x9e3779b1);
  // Coarse clusters and single-pixel flecks each hash their coordinates:
  // h = imul(x,0x1f123bb5) ^ imul(y,0x5f356495) ^ key, mixed twice, then
  // normal[h>>>16]. The loops below inline it with the row term hoisted.
  // Axis weights for a cubic B-spline, normalized by energy rather than
  // their sum to keep the threshold distribution constant between nodes.
  function weights(t,a){
    const u=1-t,b=u*u*u,c=4-6*t*t+3*t*t*t,d=4-6*u*u+3*u*u*u,e=t*t*t;
    const k=1/sqrt(b*b+c*c+d*d+e*e);
    a[0]=b*k;a[1]=c*k;a[2]=d*k;a[3]=e*k;
  }
  // grainStretch widens the lattice horizontally into streaks, like the
  // burr of a mezzotint rocker. At 1 the arithmetic is unchanged.
  const pitch=p.grainSize/2,across=pitch*(p.grainStretch||1),fleck=.28,coarse=sqrt(1-fleck*fleck);
  // Cache four horizontally filtered rows per strip, independent of canvas
  // width. Absolute lattice addresses also work for tightly cropped ink.
  const strip=min(2048,width),rows=Array.from({length:4},()=>new Float32Array(strip));
  const lattice=new Float32Array(Math.ceil(strip/across)+5),a=new Float64Array(4);
  const indices=new Uint16Array(strip),wx=new Float32Array(strip*4);
  for(let start=0;start<width;start+=strip){
    const count=min(strip,width-start),origin=left+start,x0=floor(origin/across);
    for(let x=0;x<count;x++){
      const u=(origin+x)/across,ix=floor(u);
      weights(u-ix,a);
      indices[x]=ix-x0;
      wx.set(a,4*x);
    }
    const needed=indices[count-1]+4;
    let last=-Infinity;
    for(let y=0;y<height;y++){
      const py=top+y,v=py/pitch,iy=floor(v);
      for(let j=max(iy-1,last+1);j<=iy+2;j++){
        const row=rows[j&3];
        const nodeKey=imul(j,0x5f356495)^seed;
        for(let k=0;k<needed;k++){
          let h=imul(x0+k-1,0x1f123bb5)^nodeKey;
          h=imul(h^(h>>>16),0x7feb352d);
          h=imul(h^(h>>>15),0x846ca68b);
          lattice[k]=normal[h>>>16];
        }
        for(let x=0,q=0;x<count;x++,q+=4){
          const i=indices[x];
          row[x]=wx[q]*lattice[i]+wx[q+1]*lattice[i+1]+wx[q+2]*lattice[i+2]+wx[q+3]*lattice[i+3];
        }
      }
      last=iy+2;
      weights(v-iy,a);
      const r0=rows[(iy-1)&3],r1=rows[iy&3],r2=rows[(iy+1)&3],r3=rows[(iy+2)&3];
      // The fleck hash inlined, with its row term and the spline weights
      // taken out of the pixel loop (v0.6.77; the same bytes).
      const a0=a[0],a1=a[1],a2=a[2],a3=a[3],rowKey=imul(py,0x5f356495)^seed^0x63d83595;
      for(let x=0,k=y*width+start;x<count;x++,k++){
        const g=a0*r0[x]+a1*r1[x]+a2*r2[x]+a3*r3[x];
        let h=imul(origin+x,0x1f123bb5)^rowKey;
        h=imul(h^(h>>>16),0x7feb352d);
        h=imul(h^(h>>>15),0x846ca68b);
        const z=coarse*g+fleck*normal[h>>>16];
        const at=4096.5+1024*z|0;
        ranks[k]=bytes[at<0?0:at>8192?8192:at];
      }
    }
  }
  return ranks;
}
// Retain one byte per pixel for the last overview. Only seed, size and
// dimensions matter. Never retain the source or its alpha.
function screenRanks(src,p,view){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const {seed,grainSize}=p,grainStretch=p.grainStretch||1;
  const cached=lastGrain&&lastGrain.width===src.width&&lastGrain.height===src.height&&
    lastGrain.seed===seed&&lastGrain.grainSize===grainSize&&lastGrain.grainStretch===grainStretch;
  let ranks;
  if(cached)ranks=lastGrain.ranks;
  else{
    const overview=!left&&!top&&width===src.width&&height===src.height&&
      view.outWidth&&view.outHeight&&width*height<=24000000;
    if(overview)lastGrain=null;
    ranks=grainField(left,top,width,height,p);
    if(overview)lastGrain={width,height,seed,grainSize,grainStretch,ranks};
  }
  return {ranks,cached};
}
function coverageFrame(alpha,width,height,p,view,mask){
  if(mask)return {width,height,data:alpha,screen:p.screen};
  // Average actual printed pixels for reduced views, including tiny holes.
  const frame=renderSolid({width,height,alpha},p,{outWidth:view.outWidth,outHeight:view.outHeight},false);
  frame.screen=p.screen;
  return frame;
}
function renderThreshold(src,p,view,mask){return boxedCoverage(src,p,view,mask,0,thresholdAlpha);}
function thresholdAlpha(src,p,view){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const alpha=new Uint8Array(width*height);
  // Move the cutoff locally, preserving pure black and white. A fixed
  // pattern makes the set of marked pixels grow monotonically with cutoff.
  let field,cutoffs;
  if(p.toner){
    field=screenRanks(src,{grainSize:1.8*zoomOf(p),seed:p.tonerSeed+3203},view);
    cutoffs=new Uint8Array(256);
    for(let r=0;r<256;r++){
      const offset=(r-127.5)*p.toner*(96/(127.5*100));
      cutoffs[r]=clamp(p.threshold+Math.round(offset),1,255);
    }
  }else lastGrain=null;
  // Local contrast: push each pixel away from the mean of its
  // (2 localRadius + 1)² neighbourhood before the cutoff, like an unsharp
  // mask. Flat areas keep their value, so only edges and fine detail
  // change; at 100 % the difference counts twice.
  const amount=p.localContrast/50,means=amount?boxMeans(src,{left,top,width,height},p.localRadius):null;
  for(let y=0,k=0;y<height;y++){
    let i=(top+y)*src.width+left;
    for(let x=0;x<width;x++,i++,k++){
      const cutoff=field?cutoffs[field.ranks[field.cached?i:k]]:p.threshold,l=src.luma[i];
      const v=means?l+amount*(l-means[k]):l;
      if((v<cutoff)!==p.invert)alpha[k]=src.alpha?src.alpha[i]:255;
    }
  }
  return alpha;
}
// Mean source lightness of the (2r + 1)² box around every pixel of rect,
// clipped at the document edge, by running sums along rows then columns.
function boxMeans(src,rect,r){
  const W=src.width,H=src.height,luma=src.luma,{left,top,width,height}=rect;
  const y0=Math.max(0,top-r),y1=Math.min(H-1,top+height-1+r),rows=y1-y0+1,across=new Uint32Array(rows*width);
  for(let yy=0;yy<rows;yy++){
    const base=(y0+yy)*W,out=yy*width;
    let s=0;
    for(let x=Math.max(0,left-r),end=Math.min(W-1,left+r);x<=end;x++)s+=luma[base+x];
    for(let x=0;x<width;x++){
      across[out+x]=s;
      const gx=left+x;
      if(gx-r>=0)s-=luma[base+gx-r];
      if(gx+r+1<W)s+=luma[base+gx+r+1];
    }
  }
  const means=new Float32Array(width*height),sums=new Float64Array(width);
  for(let yy=Math.max(0,top-r)-y0,end=Math.min(H-1,top+r)-y0;yy<=end;yy++)for(let x=0;x<width;x++)sums[x]+=across[yy*width+x];
  for(let y=0;y<height;y++){
    const gy=top+y,ny=Math.min(H-1,gy+r)-Math.max(0,gy-r)+1;
    for(let x=0;x<width;x++){
      const gx=left+x,nx=Math.min(W-1,gx+r)-Math.max(0,gx-r)+1;
      means[y*width+x]=sums[x]/(nx*ny);
    }
    const drop=gy-r-y0,add=gy+r+1-y0;
    if(gy-r>=0)for(let x=0;x<width;x++)sums[x]-=across[drop*width+x];
    if(gy+r+1<H)for(let x=0;x<width;x++)sums[x]+=across[add*width+x];
  }
  return means;
}
// Recursive 8x8 Bayer ranks, 0-63. Every 2x2, 4x4 and 8x8 tile holds an
// evenly spread subset, so flat tones show the classic crosshatch pattern.
function bayerRanks(){
  const m=new Uint8Array(64);
  // Each level n puts quadrant offsets 0, 2, 3, 1 at the low bits.
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    let v=0;
    for(let bit=0;bit<3;bit++){
      const xb=(x>>bit)&1,yb=(y>>bit)&1;
      v=v*4+[[0,2],[3,1]][yb][xb];
    }
    m[y*8+x]=v;
  }
  return m;
}
const bayer=bayerRanks();
// Clustered 8x8 at 45°, like a laser printer's halftone cell. Two ink
// centres and two paper centres sit on the pixel corners of a 4 px square
// lattice, so each owns a 4x4 square. Ink grows round around both ink
// centres until they fill their squares at 50%, a checkerboard, then the
// paper around both paper centres shrinks. Dots fall on a 45° lattice.
function clusterRanks(){
  const centres=[[0,0],[4,4],[4,0],[0,4]],cells=[[],[],[],[]];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    let best=null;
    centres.forEach(([cx,cy],c)=>{
      for(const ox of [-8,0,8])for(const oy of [-8,0,8]){
        const dx=x+.5-cx-ox,dy=y+.5-cy-oy,d=Math.hypot(dx,dy);
        if(!best||d<best.d)best={c,d,a:Math.atan2(dy,dx)};
      }
    });
    cells[best.c].push({k:y*8+x,d:best.d,a:best.a});
  }
  const m=new Uint8Array(64);
  cells.forEach((cell,c)=>cell.sort((p,q)=>(c<2?p.d-q.d:q.d-p.d)||p.a-q.a)
    .forEach((p,r)=>{m[p.k]=(c<2?0:32)+2*r+(c&1);}));
  return m;
}
const cluster=clusterRanks();
// Error diffusion: Atkinson spreads 6/8 of each cell's error to six
// neighbours, dropping the rest for its crisp Macintosh look; Floyd-
// Steinberg spreads all of it to four, scanning rows in alternate
// directions. Stucki spreads all of it over twelve cells two rows deep,
// 8 4 / 2 4 8 4 2 / 1 2 4 2 1 in 42nds, for smoother tones with less
// worming, also serpentine. Errors run across the whole document, so render every cell
// once and keep the bits for later crops of the same source. A WeakMap
// never keeps the source alive. Fully transparent cells take no ink and
// pass no error.
// Riemersma: visit neighbours along a Hilbert curve. Feed back the last
// 16 quantisation errors, newest to oldest weighted 16:1 and normalised
// to preserve mean ink. Update their geometric sum in constant time.
function riemersmaBits(src,cell,cw,ch,toneOf,bits,shift){
  const {luma,alpha,width,height}=src,half=cell>>1;
  const queue=new Float64Array(16),decay=16**(-1/15),tail=decay**16,gain=(1-decay)/(1-tail);
  let sum=0,head=0;
  function plot(u,v){
    // Mirror the traversal for each separation, without moving the image.
    const x=shift&1?cw-1-u:u,y=shift&2?ch-1-v:v;
    const i=Math.min(height-1,y*cell+half)*width+Math.min(width-1,x*cell+half);
    if(alpha&&!alpha[i]){
      if(head){queue.fill(0);head=0;sum=0;}
      return;
    }
    const t=toneOf[luma[i]],value=t+sum*gain,bit=value>=.5?1:0;
    bits[y*cw+x]=bit;
    const error=value-bit,slot=head++&15;
    sum=error+decay*sum-tail*queue[slot];
    queue[slot]=error;
  }
  // Start cell plus two perpendicular unit vectors. Prune whole squares
  // beyond rectangular images, so a 1 x N strip still takes O(N) work.
  function walk(x,y,ux,uy,vx,vy,n){
    if(x>=cw&&(ux+vx>0||x-n+1>=cw))return;
    if(y>=ch&&(uy+vy>0||y-n+1>=ch))return;
    if(n===1){plot(x,y);return;}
    const h=n/2;
    walk(x,y,vx,vy,ux,uy,h);
    walk(x+h*vx,y+h*vy,ux,uy,vx,vy,h);
    walk(x+h*(ux+vx),y+h*(uy+vy),ux,uy,vx,vy,h);
    walk(x+(n-1)*ux+(h-1)*vx,y+(n-1)*uy+(h-1)*vy,-vx,-vy,-ux,-uy,h);
  }
  let side=1;
  while(side<cw||side<ch)side*=2;
  walk(0,0,1,0,0,1,side);
}
const diffused=['atkinson','floyd','stucki','riemersma'];
const diffusionCache=new WeakMap();
function diffusionBits(src,p){
  const cell=p.ditherCell,cw=Math.ceil(src.width/cell),ch=Math.ceil(src.height/cell);
  const key=[p.ditherPattern,p.ditherShift||0,cell,p.blackPoint,p.whitePoint,p.contrast,p.density,p.gamma,p.dotGain,p.minDot,p.posterize,p.maxInk,p.invert].join();
  const cached=diffusionCache.get(src);
  if(cached&&cached.key===key)return cached;
  const toneOf=new Float32Array(256);
  for(let l=0;l<256;l++)toneOf[l]=tone(l/255,p);
  const atkinson=p.ditherPattern==='atkinson',stucki=p.ditherPattern==='stucki',bits=new Uint8Array(cw*ch);
  const result={key,bits,cw};
  if(p.ditherPattern==='riemersma'){
    riemersmaBits(src,cell,cw,ch,toneOf,bits,p.ditherShift||0);
    diffusionCache.set(src,result);
    return result;
  }
  const rows=[0,1,2].map(()=>new Float32Array(cw+4)),half=Math.floor(cell/2);
  for(let cy=0;cy<ch;cy++){
    const [now,next,after]=rows,y=Math.min(src.height-1,cy*cell+half);
    const back=!atkinson&&(cy&1),step=back?-1:1;
    for(let n=0;n<cw;n++){
      const cx=back?cw-1-n:n,x=Math.min(src.width-1,cx*cell+half),i=y*src.width+x,e=cx+2;
      if(src.alpha&&!src.alpha[i])continue;
      const v=toneOf[src.luma[i]]+now[e],bit=v>=.5?1:0,err=v-bit;
      bits[cy*cw+cx]=bit;
      if(atkinson){
        const q=err/8;
        now[e+1]+=q;now[e+2]+=q;next[e-1]+=q;next[e]+=q;next[e+1]+=q;after[e]+=q;
      }else if(stucki){
        const q=err/42,s2=2*step;
        now[e+step]+=8*q;now[e+s2]+=4*q;
        next[e-s2]+=2*q;next[e-step]+=4*q;next[e]+=8*q;next[e+step]+=4*q;next[e+s2]+=2*q;
        after[e-s2]+=q;after[e-step]+=2*q;after[e]+=4*q;after[e+step]+=2*q;after[e+s2]+=q;
      }else{
        now[e+step]+=err*7/16;next[e-step]+=err*3/16;next[e]+=err*5/16;next[e+step]+=err/16;
      }
    }
    now.fill(0);rows.push(rows.shift());
  }
  diffusionCache.set(src,result);
  return result;
}
// 64x64 blue noise ranks by void and cluster: a Gaussian energy on the
// torus finds the tightest cluster and the largest void. Start from 10%
// hashed points, relax them, then rank removals downward and insertions
// upward. Built once on first use; fixed, so every render repeats it.
let blueNoise;
function blueRanks(){
  if(blueNoise)return blueNoise;
  const n=64,size=n*n,kernel=new Float64Array(size),energy=new Float64Array(size);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=Math.min(x,n-x),dy=Math.min(y,n-y);
    kernel[y*n+x]=Math.exp(-(dx*dx+dy*dy)/(2*1.5*1.5));
  }
  const on=new Uint8Array(size);
  const splat=(k,sign)=>{
    const kx=k%n,ky=(k/n)|0;
    for(let y=0;y<n;y++){
      const row=((y-ky+n)%n)*n;
      for(let x=0;x<n;x++)energy[y*n+x]+=sign*kernel[row+(x-kx+n)%n];
    }
  };
  const extreme=(want,max)=>{
    let best=-1,value=max?-Infinity:Infinity;
    for(let k=0;k<size;k++)if(on[k]===want&&(max?energy[k]>value:energy[k]<value)){value=energy[k];best=k;}
    return best;
  };
  let count=0;
  for(let k=0;k<size;k++)if(thermalHash(k,4099)<.1){on[k]=1;splat(k,1);count++;}
  for(let i=0;i<size;i++){
    const cluster=extreme(1,true);
    on[cluster]=0;splat(cluster,-1);
    const gap=extreme(0,false);
    if(gap===cluster){on[cluster]=1;splat(cluster,1);break;}
    on[gap]=1;splat(gap,1);
  }
  const ranks=new Uint16Array(size),start=on.slice(),base=energy.slice();
  for(let r=count-1;r>=0;r--){const k=extreme(1,true);on[k]=0;splat(k,-1);ranks[k]=r;}
  on.set(start);energy.set(base);
  for(let r=count;r<size;r++){const k=extreme(0,false);on[k]=1;splat(k,1);ranks[k]=r;}
  return blueNoise=ranks;
}
// Knoll pattern dithering with two colours. Build 64 nearest-colour
// candidates with 9% accumulated error feedback for each input level.
// Sorting from darkest to lightest reduces to counting ink candidates:
// the first count ranks in the ordered tile get ink, the rest get paper.
function knollInkCount(t){
  let error=0,count=0;
  for(let k=0;k<64;k++){
    const ink=t+.09*error>=.5?1:0;
    count+=ink;
    error+=t-ink;
  }
  return count;
}
// Ordered dither in document pixels. Each matrix entry covers a square of
// ditherCell pixels, so crops and full renders share one fixed pattern.
function renderDither(src,p,view,mask){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const cell=p.ditherCell,alpha=new Uint8Array(width*height);
  if(diffused.includes(p.ditherPattern)){
    const {bits,cw}=diffusionBits(src,p);
    for(let y=0,k=0;y<height;y++){
      const row=Math.floor((top+y)/cell)*cw;
      let i=(top+y)*src.width+left;
      for(let x=0;x<width;x++,i++,k++){
        if(bits[row+Math.floor((left+x)/cell)])alpha[k]=src.alpha?src.alpha[i]:255;
      }
    }
    if(p.screen==='thermal')thermalWear(alpha,left,top,width,height,p);
    return coverageFrame(alpha,width,height,p,view,mask);
  }
  // Plates offset the tile by whole cells: 21, 37 per plate for the 64-cell
  // blue noise and 3, 5 for the 8-cell matrices.
  const shift=p.ditherShift||0;
  if(p.ditherPattern==='blue'){
    const ranks=blueRanks(),cut=new Float64Array(256),sx=shift*21,sy=shift*37;
    for(let l=0;l<256;l++)cut[l]=tone(l/255,p)*4096-.5;
    for(let y=0,k=0;y<height;y++){
      const row=((Math.floor((top+y)/cell)+sy)&63)*64;
      let i=(top+y)*src.width+left;
      for(let x=0;x<width;x++,i++,k++){
        if(ranks[row+((Math.floor((left+x)/cell)+sx)&63)]<cut[src.luma[i]])alpha[k]=src.alpha?src.alpha[i]:255;
      }
    }
    if(p.screen==='thermal')thermalWear(alpha,left,top,width,height,p);
    return coverageFrame(alpha,width,height,p,view,mask);
  }
  // Random: every cell compares its tone with its own hashed threshold, the
  // white-noise dither of early laser printers. It keys on document cells, so
  // windows and full output agree; plates salt the hash instead of shifting.
  if(p.ditherPattern==='random'){
    const cut=new Float64Array(256),key=0x2f6b1d3+Math.imul(shift,0x61c88647);
    for(let l=0;l<256;l++)cut[l]=tone(l/255,p);
    for(let y=0,k=0;y<height;y++){
      const row=Math.imul(Math.floor((top+y)/cell),0x5bd1e995);
      let i=(top+y)*src.width+left;
      for(let x=0;x<width;x++,i++,k++){
        if(thermalHash(Math.floor((left+x)/cell)^row,key)<cut[src.luma[i]])alpha[k]=src.alpha?src.alpha[i]:255;
      }
    }
    if(p.screen==='thermal')thermalWear(alpha,left,top,width,height,p);
    return coverageFrame(alpha,width,height,p,view,mask);
  }
  const lut=new Uint8Array(256*64);
  for(let l=0;l<256;l++){
    const t=tone(l/255,p);
    if(p.ditherPattern==='knoll')lut.fill(1,l*64,l*64+knollInkCount(t));
    else for(let r=0;r<64;r++)lut[l*64+r]=t>(r+.5)/64?1:0;
  }
  const matrix=p.ditherPattern==='cluster'?cluster:bayer,sx=shift*3,sy=shift*5;
  for(let y=0,k=0;y<height;y++){
    const row=((Math.floor((top+y)/cell)+sy)&7)*8;
    let i=(top+y)*src.width+left;
    for(let x=0;x<width;x++,i++,k++){
      if(lut[src.luma[i]*64+matrix[row+((Math.floor((left+x)/cell)+sx)&7)]])alpha[k]=src.alpha?src.alpha[i]:255;
    }
  }
  if(p.screen==='thermal')thermalWear(alpha,left,top,width,height,p);
  return coverageFrame(alpha,width,height,p,view,mask);
}
// Thermal paper: a print head with ditherCell dots across fades in soft
// horizontal bands as it cools, and dead heating elements leave white
// columns. Both depend only on document coordinates and the seed.
function thermalHash(n,key){
  let h=Math.imul(n,0x27d4eb2d)^Math.imul(key,0x165667b1);
  h=Math.imul(h^(h>>>15),0x85ebca6b);
  h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function thermalWear(alpha,left,top,width,height,p){
  if(!p.fade&&!p.streaks)return;
  const cell=p.ditherCell,seed=p.thermalSeed,band=24*cell;
  const dead=new Uint8Array(width),rows=new Float32Array(height);
  for(let x=0;x<width;x++)dead[x]=thermalHash(Math.floor((left+x)/cell),seed*2+1)<p.streaks*.0006?1:0;
  for(let y=0;y<height;y++){
    // Smoothstep value noise between band nodes, in [0, 1].
    const v=(top+y)/band,i=Math.floor(v),f=v-i,s=f*f*(3-2*f);
    const a=thermalHash(i,seed*2),b=thermalHash(i+1,seed*2);
    rows[y]=1-p.fade/100*.75*(a+(b-a)*s);
  }
  for(let y=0,k=0;y<height;y++){
    const r=rows[y];
    for(let x=0;x<width;x++,k++)if(alpha[k])alpha[k]=dead[x]?0:Math.round(alpha[k]*r);
  }
}
// Screen print: posterize the tone into flat ink levels, break the level
// boundaries with seeded fine grain, then let the ink spread outwards by a
// disc of printSpread pixels. Compute on a padded window so crops agree.
function renderPrint(src,p,view,mask){return boxedCoverage(src,p,view,mask,p.printSpread,printAlpha);}
function printAlpha(src,p,view){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const pad=p.printSpread,rect=expandRect({left,top,width,height},src,pad);
  const steps=p.printLevels-1,rough=p.printRough/100*.9;
  const toneOf=new Float32Array(256);
  for(let l=0;l<256;l++)toneOf[l]=tone(l/255,p);
  const noise=rough?grainField(rect.left,rect.top,rect.width,rect.height,{grainSize:1.6*zoomOf(p),seed:p.printSeed+4111}):null;
  // Mesh: the screen fabric is a woven grid, 6 px a thread pair in document
  // pixels. It nudges each level boundary up and down along the weave, so
  // tone edges turn into stair steps and soft ramps print a waffle grid.
  // Flat areas well inside a level stay untouched.
  // Texture Size widens the pair in whole pixels (v0.6.134).
  const pair=6*Math.max(1,Math.round(zoomOf(p)));
  const mesh=p.printMesh/100*.45,weave=new Float32Array(pair);
  for(let k=0;k<pair;k++)weave[k]=Math.sin(2*Math.PI*(k+.5)/pair);
  const flat=new Uint8Array(rect.width*rect.height);
  for(let y=0,k=0;y<rect.height;y++){
    let i=(rect.top+y)*src.width+rect.left;
    const row=mesh*weave[(rect.top+y)%pair];
    for(let x=0;x<rect.width;x++,i++,k++){
      const t=toneOf[src.luma[i]];
      if(t<=0)continue;
      const jitter=(noise?(noise[k]/255-.5)*rough:0)+(mesh?row*weave[(rect.left+x)%pair]:0);
      const level=t>=1?steps:clamp(Math.floor(t*steps+.5+jitter),0,steps);
      if(level)flat[k]=Math.round(255*level/steps*(src.alpha?src.alpha[i]/255:1));
    }
  }
  const alpha=new Uint8Array(width*height),dx=left-rect.left,dy=top-rect.top,rw=rect.width;
  if(!pad){
    for(let y=0;y<height;y++)alpha.set(flat.subarray((y+dy)*rw+dx,(y+dy)*rw+dx+width),y*width);
    return alpha;
  }
  // The disc |ox|² + |oy|² <= pad² + pad splits into one horizontal half
  // width per row offset. Keep a ring of horizontally maxed rows for each
  // distinct half width, so every source row is scanned once per width.
  const span=2*pad+1,half=new Int32Array(span);
  for(let oy=-pad;oy<=pad;oy++)half[oy+pad]=Math.floor(Math.sqrt(pad*pad+pad-oy*oy));
  const rings=new Map();
  for(const hw of half)if(!rings.has(hw))rings.set(hw,{rows:Array.from({length:span},()=>new Uint8Array(width)),tags:new Int32Array(span).fill(-1)});
  function row(hw,ry){
    const ring=rings.get(hw),slot=ry%span,out=ring.rows[slot];
    if(ring.tags[slot]===ry)return out;
    ring.tags[slot]=ry;
    const base=ry*rw;
    for(let x=0;x<width;x++){
      const cx=x+dx,from=Math.max(0,cx-hw),to=Math.min(rw-1,cx+hw);
      let m=0;
      for(let sx=from;sx<=to;sx++){const b=flat[base+sx];if(b>m)m=b;}
      out[x]=m;
    }
    return out;
  }
  for(let y=0;y<height;y++){
    const cy=y+dy,o=y*width;
    for(let oy=-pad;oy<=pad;oy++){
      const ry=cy+oy;
      if(ry<0||ry>=rect.height)continue;
      const r=row(half[oy+pad],ry);
      for(let x=0;x<width;x++)if(r[x]>alpha[o+x])alpha[o+x]=r[x];
    }
  }
  return alpha;
}
// Photocopy: threshold the toned image with toner grain, then copy the copy.
// Each later generation blurs the previous binary page by one pixel and
// thresholds it again, so strokes thicken or break and soft tones vanish.
// Stray toner specks are hashed in document pixels. Pad by one pixel per
// generation so crops match full renders.
function renderXerox(src,p,view,mask){return boxedCoverage(src,p,view,mask,0,xeroxAlpha);}
function xeroxAlpha(src,p,view){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const passes=p.copyGen-1,rect=expandRect({left,top,width,height},src,passes);
  const rw=rect.width,rh=rect.height,n=rw*rh;
  const toneOf=new Float32Array(256);
  for(let l=0;l<256;l++)toneOf[l]=tone(l/255,p)*255;
  const noise=grainField(rect.left,rect.top,rw,rh,{grainSize:1.4*zoomOf(p),seed:p.copySeed+5101});
  // Darkness 0-100 moves the cutoff from 75% to 25% ink.
  const cutoff=255*(.75-p.copyDark/200);
  let page=new Uint8Array(n);
  for(let y=0,k=0;y<rh;y++){
    let i=(rect.top+y)*src.width+rect.left;
    for(let x=0;x<rw;x++,i++,k++){
      const a=src.alpha?src.alpha[i]:255;
      if(a&&toneOf[src.luma[i]]*a/255+(noise[k]-127.5)*.22>cutoff)page[k]=1;
    }
  }
  const sum=new Uint16Array(n);
  for(let g=1;g<=passes;g++){
    // 3x3 box sum, clamped at the document edge, then threshold again.
    for(let y=0,k=0;y<rh;y++)for(let x=0;x<rw;x++,k++){
      const l=x?k-1:k,r=x<rw-1?k+1:k;
      sum[k]=page[l]+page[k]+page[r];
    }
    const next=new Uint8Array(n),need=9*cutoff/255;
    for(let y=0,k=0;y<rh;y++){
      const up=y?-rw:0,down=y<rh-1?rw:0;
      for(let x=0;x<rw;x++,k++){
        const s=sum[k+up]+sum[k]+sum[k+down]+(noise[k]-127.5)*.004;
        if(s>need)next[k]=1;
      }
    }
    page=next;
  }
  const alpha=new Uint8Array(width*height),dx=left-rect.left,dy=top-rect.top;
  const single=p.copySpeck/100*.004,cluster=p.copySpeck/100*.004,key=p.copySeed*7919,dot=Math.max(1,Math.round(zoomOf(p)));
  for(let y=0,k=0;y<height;y++){
    const docY=top+y;
    let i=docY*src.width+left;
    for(let x=0;x<width;x++,i++,k++){
      const a=src.alpha?src.alpha[i]:255;
      if(!a)continue;
      const docX=left+x;
      let ink=page[(y+dy)*rw+x+dx];
      if(!ink&&single){
        // Stray toner grows with Texture Size: one speck is a dot x dot block.
        const sx=dot>1?Math.floor(docX/dot):docX,sy=dot>1?Math.floor(docY/dot):docY;
        ink=thermalHash(sy*65536+sx,key)<single||
          thermalHash((sy>>1)*65536+(sx>>1),key+1)<cluster*.25?1:0;
      }
      if(ink)alpha[k]=a;
    }
  }
  return alpha;
}
// Threshold, Screen Print and Photocopy ink only opaque pixels; Screen
// Print spreads them by up to pad pixels. On a small layer render just the
// part of the view that ink can reach, at the same document coordinates,
// and leave the rest bare. A crop reads exactly the pixels a full view does.
function boxedCoverage(src,p,view,mask,pad,inner){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  let alpha;
  if(!src.alpha||![left,top,width,height].every(Number.isInteger))alpha=inner(src,p,view);
  else{
    const r=expandRect({left,top,width,height},src,pad),box=opaqueBox(src,r.left,r.top,r.width,r.height);
    if(!box)alpha=new Uint8Array(width*height);
    else{
      const x0=Math.max(left,r.left+box.x0-pad),x1=Math.min(left+width,r.left+box.x1+pad);
      const y0=Math.max(top,r.top+box.y0-pad),y1=Math.min(top+height,r.top+box.y1+pad);
      if(x1<=x0||y1<=y0)alpha=new Uint8Array(width*height);
      else if(x0===left&&y0===top&&x1===left+width&&y1===top+height)alpha=inner(src,p,view);
      else{
        const bw=x1-x0,part=inner(src,p,{left:x0,top:y0,width:bw,height:y1-y0});
        alpha=new Uint8Array(width*height);
        for(let y=y0;y<y1;y++)alpha.set(part.subarray((y-y0)*bw,(y-y0+1)*bw),(y-top)*width+x0-left);
      }
    }
  }
  return coverageFrame(alpha,width,height,p,view,mask);
}
// The box of a view that holds opaque pixels, or the whole view without
// alpha. Null when nothing in the view is opaque.
function opaqueBox(src,left,top,width,height){
  if(!src.alpha)return {x0:0,x1:width,y0:0,y1:height};
  let x0=width,x1=0,y0=height,y1=0;
  for(let y=0;y<height;y++){
    const row=(y+top)*src.width+left;let a=-1;
    for(let x=0;x<width;x++)if(src.alpha[row+x]){a=x;break;}
    if(a<0)continue;
    let b=a;for(let x=width-1;x>a;x--)if(src.alpha[row+x]){b=x;break;}
    if(a<x0)x0=a;if(b+1>x1)x1=b+1;if(y<y0)y0=y;if(y+1>y1)y1=y+1;
  }
  return x1>x0?{x0,x1,y0,y1}:null;
}
// Is the overview's grain field for these settings already kept?
function grainCached(src,p){
  return !!(lastGrain&&lastGrain.width===src.width&&lastGrain.height===src.height&&
    lastGrain.seed===p.seed&&lastGrain.grainSize===p.grainSize&&lastGrain.grainStretch===(p.grainStretch||1));
}
function renderGrain(src,p,view,mask){
  const {left=0,top=0,width=src.width,height=src.height}=view;
  // A small layer on a large canvas: transparent pixels print nothing, so
  // unless the overview's field is kept, build it over the opaque box only
  // (v0.6.88; the field is anchored to the document, the same bytes).
  const box=opaqueBox(src,left,top,width,height);
  if(!box)return coverageFrame(new Uint8Array(width*height),width,height,p,view,mask);
  const whole=!box.x0&&!box.y0&&box.x1===width&&box.y1===height;
  if(!whole&&!grainCached(src,p))return renderGrainBox(src,p,view,mask,box);
  const {ranks,cached}=screenRanks(src,p,view),grainSize=p.grainSize;
  // Soft threshold centered on the target ink area. Shorten the ramp
  // equally on both sides near black and white to preserve mean coverage.
  const lut=new Float32Array(256*256),edge=.5/Math.sqrt(grainSize);
  for(let i=0;i<256;i++){
    const t=tone(i/255,p),softness=Math.min(edge,2*t,2*(1-t));
    for(let j=0;j<256;j++){
      lut[i*256+j]=softness?clamp(.5+(t-(j+.5)/256)/softness,0,1):t;
    }
  }
  const alpha=new Uint8Array(width*height),round=Math.round;
  for(let y=0,k=0;y<height;y++){
    let i=(top+y)*src.width+left;
    for(let x=0;x<width;x++,i++,k++){
      const value=lut[src.luma[i]*256+ranks[cached?i:k]];
      alpha[k]=round(value*(src.alpha?src.alpha[i]:255));
    }
  }
  return coverageFrame(alpha,width,height,p,view,mask);
}
function renderGrainBox(src,p,view,mask,box){
  const {left=0,top=0,width=src.width,height=src.height}=view,{x0,x1,y0,y1}=box,bw=x1-x0;
  const ranks=grainField(left+x0,top+y0,bw,y1-y0,p),grainSize=p.grainSize;
  const lut=new Float32Array(256*256),edge=.5/Math.sqrt(grainSize);
  for(let i=0;i<256;i++){
    const t=tone(i/255,p),softness=Math.min(edge,2*t,2*(1-t));
    for(let j=0;j<256;j++){
      lut[i*256+j]=softness?clamp(.5+(t-(j+.5)/256)/softness,0,1):t;
    }
  }
  const alpha=new Uint8Array(width*height),round=Math.round;
  for(let y=y0,r=0;y<y1;y++){
    let i=(top+y)*src.width+left+x0,k=y*width+x0;
    for(let x=x0;x<x1;x++,i++,k++,r++){
      const value=lut[src.luma[i]*256+ranks[r]];
      alpha[k]=round(value*(src.alpha?src.alpha[i]:255));
    }
  }
  return coverageFrame(alpha,width,height,p,view,mask);
}
// A continuous stripe runs along the chosen angle. Project a rectangular
// sample onto its normal. The CDF of that trapezoid gives the exact covered
// fraction for a constant tone, even for a thin line between pixel centres.
// Contour (v0.6.128): the picture, smoothed at half size, falls into
// 2-8 tone bands (and the layer's own shape); a chamfer transform gives
// every pixel its distance to the nearest band edge. Line stripes laid on
// that distance run parallel to every edge, like contour-line engraving.
// One field per picture and band count, shared by every window and plate.
const contourCache=new WeakMap();
function contourLevels(p){return 2+Math.round(p.contour/100*6);}
// Smoothing follows the stripe spacing, so contours keep the same detail
// against their own lines at any spacing: radius 2 (half-size px) at 4-6 px.
function contourRadius(p){return Math.max(1,Math.min(16,Math.round(p.spacing/2.5)));}
// A reduced proof reads its own full size instead of half, so the lines
// stay where Apply puts them.
function contourField(src,levels,radius=2,f=2){
  if(src.contours)src=src.contours;
  let byLevel=contourCache.get(src);
  if(!byLevel){byLevel=new Map();contourCache.set(src,byLevel);}
  const key=levels+':'+radius+':'+f;
  let field=byLevel.get(key);
  if(field)return field;
  const {width:W,height:H,luma,alpha}=src,w=Math.ceil(W/f),h=Math.ceil(H/f),n=w*h;
  let small=new Float32Array(n);const shape=new Uint8Array(n);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let sum=0,count=0,opaque=0;
    for(let v=y*f;v<Math.min(H,y*f+f);v++)for(let u=x*f;u<Math.min(W,x*f+f);u++){const i=v*W+u;sum+=luma[i];count++;if(!alpha||alpha[i]>=128)opaque++;}
    small[y*w+x]=sum/count;shape[y*w+x]=2*opaque>=count?1:0;
  }
  // Two box blurs of the given radius, across then down, as running sums
  // over the part of each window inside the picture.
  const r=radius,blur=a=>{
    const t=new Float32Array(n),o=new Float32Array(n);
    for(let y=0;y<h;y++){
      const row=y*w;let sum=0;
      for(let u=0;u<Math.min(w,r);u++)sum+=a[row+u];
      for(let x=0;x<w;x++){
        if(x+r<w)sum+=a[row+x+r];
        if(x-r-1>=0)sum-=a[row+x-r-1];
        t[row+x]=sum/(Math.min(w-1,x+r)-Math.max(0,x-r)+1);
      }
    }
    for(let x=0;x<w;x++){
      let sum=0;
      for(let v=0;v<Math.min(h,r);v++)sum+=t[v*w+x];
      for(let y=0;y<h;y++){
        if(y+r<h)sum+=t[(y+r)*w+x];
        if(y-r-1>=0)sum-=t[(y-r-1)*w+x];
        o[y*w+x]=sum/(Math.min(h-1,y+r)-Math.max(0,y-r)+1);
      }
    }
    return o;
  };
  small=blur(blur(small));
  const band=new Uint8Array(n);
  for(let i=0;i<n;i++)band[i]=shape[i]?1+Math.min(levels-1,Math.floor(small[i]*levels/256)):0;
  const d=new Float32Array(n).fill(1e9);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,q=band[i];
    if((x&&band[i-1]!==q)||(y&&band[i-w]!==q)||(x<w-1&&band[i+1]!==q)||(y<h-1&&band[i+w]!==q))d[i]=.5;}
  const R=Math.SQRT2,pass=(y0,y1,sy,x0,x1,sx)=>{
    for(let y=y0;y!==y1;y+=sy)for(let x=x0;x!==x1;x+=sx){
      const i=y*w+x;let v=d[i];
      const px=x-sx,py=y-sy;
      if(px>=0&&px<w&&d[i-sx]+1<v)v=d[i-sx]+1;
      if(py>=0&&py<h){
        const j=i-sy*w;
        if(d[j]+1<v)v=d[j]+1;
        if(px>=0&&px<w&&d[j-sx]+R<v)v=d[j-sx]+R;
        const qx=x+sx;if(qx>=0&&qx<w&&d[j+sx]+R<v)v=d[j+sx]+R;
      }
      d[i]=v;
    }
  };
  pass(0,h,1,0,w,1);pass(h-1,-1,-1,w-1,-1,-1);
  // A picture with one band has no edge: fall back to rows across it.
  for(let i=0;i<n;i++){if(d[i]>=1e9)d[i]=Math.floor(i/w)+.5;d[i]*=f;}
  field={w,h,f,d};
  byLevel.set(key,field);
  return field;
}
// Bilinear distance at document point (x, y), pixel centres at +0.5.
function contourAt(field,x,y){
  const {w,h,f,d}=field;
  const fx=Math.min(w-1,Math.max(0,x/f-.5)),fy=Math.min(h-1,Math.max(0,y/f-.5));
  const x0=Math.floor(fx),y0=Math.floor(fy),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),tx=fx-x0,ty=fy-y0;
  return (d[y0*w+x0]*(1-tx)+d[y0*w+x1]*tx)*(1-ty)+(d[y1*w+x0]*(1-tx)+d[y1*w+x1]*tx)*ty;
}
// Position along the contour for Dash: the point projected on the local
// edge direction, a right angle to the distance gradient.
function contourAlong(field,x,y){
  const gx=contourAt(field,x+1,y)-contourAt(field,x-1,y),gy=contourAt(field,x,y+1)-contourAt(field,x,y-1);
  const len=Math.hypot(gx,gy);
  if(!len)return x;
  return (y*gx-x*gy)/len;
}
function lineScreen(p,dx,dy,degrees=p.angle,cover=null,field=null){
  const pitch=p.spacing,angle=degrees*Math.PI/180;
  const c=degrees===90?0:Math.cos(angle),s=degrees===180?0:Math.sin(angle);
  // Contour stripes (v0.6.128) run along a distance field whose direction
  // changes from pixel to pixel: take the 45-degree footprint everywhere.
  const ac=field?Math.SQRT1_2:Math.abs(c),as=field?Math.SQRT1_2:Math.abs(s);
  const a=ac*dy,b=as*dx;
  const wide=Math.max(a,b),narrow=Math.min(a,b);
  const edge=(wide+narrow)/2,flat=(wide-narrow)/2;
  const widths=new Float64Array(256);
  // Dash splits the ink of coverage t between width and length: a stripe
  // of width t^(1-k/2) is inked for t^(k/2) of each two-pitch period, so the
  // product keeps t. Neighbouring stripes stagger by half a period.
  // Crosshatch passes its own covers and stays solid: dashed families
  // would no longer overlap by the product of their inks. Thread stretches
  // the period into satin stitches, up to six pitches long (v0.6.134).
  const dash=cover?0:(p.dash||0)/100,strand=cover?0:(p.thread||0)/100,period=2*pitch*(1+2*strand),duty=dash?new Float64Array(256):null;
  for(let i=0;i<256;i++){
    const t=cover?cover[i]:tone(i/255,p);
    widths[i]=(dash?Math.pow(t,1-dash/2):t)*pitch/2;
    if(dash)duty[i]=Math.pow(t,dash/2)*period/2;
  }
  // The pixel footprint projected on an axis is a trapezoid; its CDF gives
  // the exact covered fraction of a band. Along the stripe the axes swap.
  function trapezoid(a,b){
    const wide=Math.max(a,b),narrow=Math.min(a,b),edge=(wide+narrow)/2,flat=(wide-narrow)/2;
    return z=>{
      if(z<=-edge)return 0;
      if(z>=edge)return 1;
      if(Math.abs(z)<=flat)return .5+z/wide;
      const u=edge-Math.abs(z),tail=u*u/(2*wide*narrow);
      return z<0?tail:1-tail;
    };
  }
  function areaTo(z){
    if(z<=-edge)return 0;
    if(z>=edge)return 1;
    if(Math.abs(z)<=flat)return .5+z/wide;
    const u=edge-Math.abs(z),tail=u*u/(2*wide*narrow);
    return z<0?tail:1-tail;
  }
  const alongTo=dash?trapezoid(ac*dx,as*dy):null;
  // Relief pushes each stripe sideways by up to two pitches in proportion
  // to its ink, so the lines bulge over dark shapes like an engraved relief.
  const relief=cover?0:(p.relief||0)/25;
  // Line Edge slides each stripe towards one side of its pitch as it thins,
  // so at 100% every stripe grows from a fixed edge, like a ruled engraving.
  const lineEdge=cover?0:(p.lineEdge||0)/100;
  // Wave bends each stripe sideways by up to wave% of one pitch along its
  // length. A sideways shift keeps the coverage of every cross-section.
  const amp=p.wave/100*pitch,k=2*Math.PI/p.waveLength;
  // Thread (v0.6.125) rounds each stripe like a strand of thread: the ink
  // thins towards its two edges and, with Dash, towards each stitch's ends,
  // so the paper shows through as a sheen. Crosshatch covers keep solid.
  const thread=strand;
  return (x,y,light)=>{
    const half=widths[Math.round(light*255)];
    if(half===0)return 0;
    if(half===pitch/2)return 1;
    // Pin a centre to the first document pixel, not the crop origin. This
    // also keeps axial 2 px screens alternating instead of flat grey.
    // With Contour, the stripe coordinate is the distance to the nearest
    // edge between tone bands, so stripes run parallel to every edge. The
    // angle, which contour stripes have no use for, shifts them outwards
    // instead: 180 degrees is one spacing, as on the concentric screen, so
    // plates at the CMYK angles lay their stripes side by side (v0.6.130).
    let offset=field?contourAt(field,x,y)+degrees/180*pitch:(y-.5)*c-(x-.5)*s;
    if(amp)offset+=amp*Math.sin(k*((x-.5)*c+(y-.5)*s));
    if(relief)offset+=relief*half;
    if(lineEdge)offset+=lineEdge*(pitch/2-half);
    const n=Math.round(offset/pitch),d=Math.abs(offset-pitch*n);
    // Near a valley a single pixel can intersect two neighbouring stripes.
    // Well inside or outside the stripe the three areas are 1 or 0.
    const lone=half+d<=pitch-edge;if(lone&&d-half>=edge)return 0;
    let across=lone&&half-d>=edge&&half+d>=edge?1:areaTo(half-d)-areaTo(-half-d)+areaTo(half+d-pitch);
    if(thread&&across&&half<pitch/2){const q=Math.min(1,d/half);across*=1-thread*.5*q*q;}
    if(!dash||!across)return across;
    const length=duty[Math.round(light*255)];
    if(length===period/2)return across;
    const along=(field?contourAlong(field,x,y):(x-.5)*c+(y-.5)*s)+(thread?(n*.618034-Math.floor(n*.618034))*period:(n&1)*pitch),e=Math.abs(along-period*Math.round(along/period));
    const shade=thread&&length>0?1-thread*.4*Math.min(1,e/length)**2:1;
    return across*shade*(alongTo(length-e)-alongTo(-length-e)+alongTo(length+e-period));
  };
}
// Crosshatch: line families at the screen angle, then 90° and 45° across.
// Light tones use the first family alone. The second joins above 30% ink
// (40% with two layers) and the third above 60%. One parameter u moves all
// widths; pick u per tone so the union 1-(1-a)(1-b)(1-c) is the target ink.
// Perpendicular stripes overlap exactly a*b over a period; the 45° family
// is close to independent of the others.
function hatchCover(p){
  const starts=p.hatchLayers===2?[0,.4]:[0,.3,.6],m=starts.length;
  const covers=starts.map(()=>new Float64Array(256));
  const widths=(u,k)=>clamp((u-starts[k])/(1-starts[k]),0,1);
  for(let i=0;i<256;i++){
    const t=tone(i/255,p);
    let lo=0,hi=t;
    for(let j=0;j<40;j++){
      const u=(lo+hi)/2;
      let gap=1;
      for(let k=0;k<m;k++)gap*=1-widths(u,k);
      if(1-gap<t)lo=u;else hi=u;
    }
    const u=t>=1?1:(lo+hi)/2;
    for(let k=0;k<m;k++)covers[k][i]=widths(u,k);
  }
  return covers;
}
function hatchScreen(p,dx,dy){
  // hatchAngle turns the second family away from the first and puts the
  // third on their bisector. Any two non-parallel stripe sets overlap by
  // the product of their inks on average, so hatchCover still holds.
  const turns=[0,p.hatchAngle||90,(p.hatchAngle||90)/2],families=hatchCover(p).map((cover,k)=>{
    const degrees=(p.angle+turns[k])%180;
    return lineScreen(p,dx,dy,degrees,cover);
  });
  return (x,y,light)=>{
    let gap=1;
    for(const family of families){
      gap*=1-family(x,y,light);
      if(gap===0)return 1;
    }
    return 1-gap;
  };
}
// Concentric rings around centerX/centerY percent of the document. Each
// sample is a box of the sample size across the ring, which keeps the mean
// coverage of the straight screen. The centre is a dot of the same tone.
// With arms > 0 the rings become an Archimedean spiral: each turn moves
// arms pitches outward, so the seam at the -x axis lands on another arm.
function circleScreen(p,src,dx,dy){
  const arms=p.arms/(2*Math.PI),amp=p.wave/100*p.spacing,phase=(p.ringPhase||0)*p.spacing;
  // Wave ripples the rings with a whole number of bumps per turn, sized
  // to waveLength at the radius of the shorter half side. Seamless.
  const bumps=Math.max(1,Math.round(Math.PI*Math.min(src.width,src.height)/p.waveLength));
  const pitch=p.spacing,box=Math.max(dx,dy),half=box/2;
  const cx=src.width*p.centerX/100,cy=src.height*p.centerY/100;
  const widths=new Float64Array(256);
  for(let i=0;i<256;i++)widths[i]=tone(i/255,p)*pitch/2;
  const areaTo=z=>z<=-half?0:z>=half?1:.5+z/box;
  // Line Edge: each ring grows outwards from a fixed inner edge.
  const edge=(p.lineEdge||0)/100;
  return (x,y,light)=>{
    const w=widths[Math.round(light*255)];
    if(w===0)return 0;
    if(w===pitch/2)return 1;
    let r=Math.hypot(x-cx,y-cy)-phase;
    if(edge)r+=edge*(pitch/2-w);
    if(arms||amp){
      const theta=Math.atan2(y-cy,x-cx);
      if(arms)r+=pitch*arms*theta;
      if(amp)r+=amp*Math.sin(bumps*theta);
    }
    const d=Math.abs(r-pitch*Math.round(r/pitch));
    return areaTo(w-d)-areaTo(-w-d)+areaTo(w+d-pitch);
  };
}
// Sunburst: wedge-shaped rays from the same centre, rotated by the angle.
// Work in ray units around the circle. A sample box of the sample size
// spans box / (2 pi r / rays) units. Where rays are narrower than about
// 1.5 samples near the centre, use the tone itself to avoid moire.
function rayScreen(p,src,dx,dy){
  const rays=p.rays,box=Math.max(dx,dy),turn=p.angle/360;
  // Wave swings each ray sideways by wave% of a ray along its length.
  const swing=p.wave/100,k=2*Math.PI/p.waveLength;
  const cx=src.width*p.centerX/100,cy=src.height*p.centerY/100;
  const widths=new Float64Array(256);
  for(let i=0;i<256;i++)widths[i]=tone(i/255,p)/2;
  // Line Edge: each ray grows from one fixed side, in ray units.
  const edge=(p.lineEdge||0)/100;
  return (x,y,light)=>{
    const i=Math.round(light*255),w=widths[i];
    if(w===0)return 0;
    if(w===.5)return 1;
    const X=x-cx,Y=y-cy,r=Math.hypot(X,Y),pitch=2*Math.PI*r/rays;
    if(pitch<1.5*box)return 2*w;
    let u=(Math.atan2(Y,X)/(2*Math.PI)+turn)*rays;
    if(swing)u+=swing*Math.sin(k*r);
    if(edge)u+=edge*(.5-w);
    const d=Math.abs(u-Math.round(u));
    const half=box/pitch/2;
    const areaTo=z=>z<=-half?0:z>=half?1:.5+z/(2*half);
    return areaTo(w-d)-areaTo(-w-d)+areaTo(w+d-1);
  };
}
// Square and diamond dots invert their exact clipped areas for the radius.
// Divide by the gradient of each distance to keep a one-pixel edge ramp.
// Diamonds meet at 50% and leave square holes in the shadows.
// Ellipses use axis scales 0.8 and 1.25, so chains join along the screen
// direction near 50% and across it near 90%. Their clipped area has no
// simple inverse, so sort the distances of a 256x256 quadrant once instead.
// Ellipse Stretch s% sets the axes to 100/s and s/100: the default 125
// gives the original .8 × 1.25 chain dot, 200 a long 4:1 lozenge.
const ellipseAxesFor=stretch=>[100/(stretch||125),(stretch||125)/100];
const ellipseRadiiCache=new Map();
function ellipseTable(stretch){
  let radii=ellipseRadiiCache.get(stretch);
  if(!radii){
    const n=256,d=new Float32Array(n*n),[a,b]=ellipseAxesFor(stretch);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=(i+.5)/(2*n),v=(j+.5)/(2*n);
      d[j*n+i]=Math.sqrt(a*a*u*u+b*b*v*v);
    }
    radii=d.sort();
    // Each table is 256 KB; keep the few stretches in use.
    if(ellipseRadiiCache.size>=4)ellipseRadiiCache.delete(ellipseRadiiCache.keys().next().value);
    ellipseRadiiCache.set(stretch,radii);
  }
  return radii;
}
function ellipseRadius(t,stretch=125,radii=ellipseTable(stretch)){
  const x=t*radii.length,k=Math.floor(x);
  if(k<=0)return t>0?radii[0]*x:0;
  if(k>=radii.length)return Infinity;
  return radii[k-1]+(radii[k]-radii[k-1])*(x-k);
}
// Crosses: a plus sign whose arms are a third of its span. The distance
// max(max(u,v), 3 min(u,v)) grows the arms until they meet at the cell
// edge, then widens them into a grid with square holes. Sort it like the
// ellipse to invert the clipped area.
// Cross Thin k sets the arms to 1/k of the span: the default 3 is the
// original cross, 8 a thin plus sign. Sorted tables are kept per k.
const crossRadiiCache=new Map();
const crossDistanceFor=thin=>{const k=thin||3;return (u,v)=>Math.max(u,v,k*Math.min(u,v));};
function crossTable(thin){
  let radii=crossRadiiCache.get(thin);
  if(!radii){
    const n=256,d=new Float32Array(n*n),distance=crossDistanceFor(thin);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=distance((i+.5)/(2*n),(j+.5)/(2*n));
    radii=d.sort();
    if(crossRadiiCache.size>=4)crossRadiiCache.delete(crossRadiiCache.keys().next().value);
    crossRadiiCache.set(thin,radii);
  }
  return radii;
}
function crossRadius(t,thin=3,radii=crossTable(thin)){
  const x=t*radii.length,k=Math.floor(x);
  if(k<=0)return t>0?radii[0]*x:0;
  if(k>=radii.length)return Infinity;
  return radii[k-1]+(radii[k]-radii[k-1])*(x-k);
}
// Euclidean dot, after the classic PostScript spot function: round dots
// grow until they touch the diamond around the cell centre at 50%, which
// prints a checkerboard, then the paper shrinks to round holes. With x and
// y as twice the cell offsets, distance is the radius inside the diamond
// and 2 minus the radius from the corner outside it. Every inside value is
// at most 1 and every outside value at least 1, which keeps the order of the
// spot function. It jumps on the diamond, so its edge is always sampled.
let euclidRadii;
const euclidDistance=(u,v)=>{
  const x=2*u,y=2*v;
  return x+y<=1?Math.sqrt(x*x+y*y):2-Math.sqrt((1-x)*(1-x)+(1-y)*(1-y));
};
function euclidRadius(t){
  if(!euclidRadii){
    const n=256,d=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=euclidDistance((i+.5)/(2*n),(j+.5)/(2*n));
    euclidRadii=d.sort();
  }
  const x=t*euclidRadii.length,k=Math.floor(x);
  if(k<=0)return t>0?euclidRadii[0]*x:0;
  if(k>=euclidRadii.length)return Infinity;
  return euclidRadii[k-1]+(euclidRadii[k]-euclidRadii[k-1])*(x-k);
}
// Ring dot: a hollow circle of radius ringRadius grows inwards and outwards
// at once, so light tones print rings and the centre closes near 60%. The
// distance is Lipschitz 1 like the round dot. Sort it like the ellipse.
// Ring Size s% puts the ring's centre line at s/100 of a cell; the
// default 22 is the original ring. Sorted tables are kept per size.
const ringRadiiCache=new Map();
const ringDistanceFor=size=>{const r0=(size||22)/100;return (u,v)=>Math.abs(Math.sqrt(u*u+v*v)-r0);};
function ringTable(size){
  let radii=ringRadiiCache.get(size);
  if(!radii){
    const n=256,d=new Float32Array(n*n),distance=ringDistanceFor(size);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=distance((i+.5)/(2*n),(j+.5)/(2*n));
    radii=d.sort();
    if(ringRadiiCache.size>=4)ringRadiiCache.delete(ringRadiiCache.keys().next().value);
    ringRadiiCache.set(size,radii);
  }
  return radii;
}
function ringRadius(t,size=22,radii=ringTable(size)){
  const x=t*radii.length,k=Math.floor(x);
  if(k<=0)return t>0?radii[0]*x:0;
  if(k>=radii.length)return Infinity;
  return radii[k-1]+(radii[k]-radii[k-1])*(x-k);
}
// Hexagon dot: a regular hexagon with flat top and bottom edges and
// pointed sides. The points meet first, near 64%, so dark tones print
// chains along the screen; the flat edges close near 81%. Both edge
// directions are unit vectors, so the distance is Lipschitz 1. Sort it
// like the ellipse.
let hexRadii;
const hexDistance=(u,v)=>Math.max(.8660254037844386*u+.5*v,v);
function hexRadius(t){
  if(!hexRadii){
    const n=256,d=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=hexDistance((i+.5)/(2*n),(j+.5)/(2*n));
    hexRadii=d.sort();
  }
  const x=t*hexRadii.length,k=Math.floor(x);
  if(k<=0)return t>0?hexRadii[0]*x:0;
  if(k>=hexRadii.length)return Infinity;
  return hexRadii[k-1]+(hexRadii[k]-hexRadii[k-1])*(x-k);
}
// Star dot: a four-pointed sparkle with concave sides, the union of two
// thin rhombi along the screen axes. The points touch the neighbouring
// stars first, so mid tones print a lattice of crossing threads; the
// waists fill last. Each edge has gradient (1,3), so a sample offset of
// at most h per axis moves the distance by 4h. Sort it like the ellipse.
// Star Points k sharpens the points: the sides slope 1:k, the default 3
// is the original star, 6 a thin sparkle, 2 a plump four-point star.
const starRadiiCache=new Map();
const starDistanceFor=point=>{const k=point||3;return (u,v)=>Math.min(u+k*v,k*u+v);};
function starTable(point){
  let radii=starRadiiCache.get(point);
  if(!radii){
    const n=256,d=new Float32Array(n*n),distance=starDistanceFor(point);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=distance((i+.5)/(2*n),(j+.5)/(2*n));
    radii=d.sort();
    if(starRadiiCache.size>=4)starRadiiCache.delete(starRadiiCache.keys().next().value);
    starRadiiCache.set(point,radii);
  }
  return radii;
}
function starRadius(t,point=3,radii=starTable(point)){
  const x=t*radii.length,k=Math.floor(x);
  if(k<=0)return t>0?radii[0]*x:0;
  if(k>=radii.length)return Infinity;
  return radii[k-1]+(radii[k]-radii[k-1])*(x-k);
}
// Triangle dot: an equilateral triangle pointing up the screen, its apex
// h above the cell centre and its base h below, so it fills the cell's
// height before the base corners meet its neighbours near 43%. It is not
// mirrored top to bottom, so it reads signed v. The base has gradient 1
// and the sides (sqrt3, 1), norm 2; one axis step moves it by at most
// sqrt3 + 1. It jumps where cells meet above and below, so those edges
// are always sampled. Sort it over the whole cell height like the ellipse.
let triangleRadii;
const triangleDistance=(u,v)=>Math.max(v,1.7320508075688772*u-v);
function triangleRadius(t){
  if(!triangleRadii){
    const n=256,d=new Float32Array(2*n*n);
    for(let j=0;j<2*n;j++)for(let i=0;i<n;i++)d[j*n+i]=triangleDistance((i+.5)/(2*n),(j+.5)/(2*n)-.5);
    triangleRadii=d.sort();
  }
  const x=t*triangleRadii.length,k=Math.floor(x);
  if(k<=0)return t>0?triangleRadii[0]*x:0;
  if(k>=triangleRadii.length)return Infinity;
  return triangleRadii[k-1]+(triangleRadii[k]-triangleRadii[k-1])*(x-k);
}
// Square Round r% softens the square's corners into a superellipse
// (u^n + v^n)^(1/n): 0 keeps the exact square, 100 reaches a circle.
const squareRadiiCache=new Map();
const squareExponent=round=>2+18*(1-round/100)**2;
// The p-norm of (u,v) is max(u,v) * g(min/max) with g(s)=(1+s^p)^(1/p),
// a smooth function on [0,1]. Interpolating g from a 4096-step table
// replaces three pow calls per test with one lookup.
const pnormCache=new Map(),pnormSteps=4096;
function pnormDistance(n){
  let g=pnormCache.get(n);
  if(!g){
    g=new Float64Array(pnormSteps+2);
    for(let k=0;k<=pnormSteps+1;k++){const x=Math.min(1,k/pnormSteps);g[k]=(1+x**n)**(1/n);}
    if(pnormCache.size>=8)pnormCache.delete(pnormCache.keys().next().value);
    pnormCache.set(n,g);
  }
  return (u,v)=>{
    const m=u>v?u:v;
    if(!m)return 0;
    const x=(u>v?v:u)/m*pnormSteps,k=x|0;
    return m*(g[k]+(g[k+1]-g[k])*(x-k));
  };
}
const squareDistanceFor=round=>round?pnormDistance(squareExponent(round)):(u,v)=>Math.max(u,v);
// Sorted folded distances over a quarter cell, so a radius for tone t
// covers t of the cell. Square and diamond share one cache.
function pnormTable(key,distance){
  let radii=squareRadiiCache.get(key);
  if(!radii){
    const n=256,d=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=distance((i+.5)/(2*n),(j+.5)/(2*n));
    radii=d.sort();
    if(squareRadiiCache.size>=4)squareRadiiCache.delete(squareRadiiCache.keys().next().value);
    squareRadiiCache.set(key,radii);
  }
  return radii;
}
const squareTable=round=>pnormTable('s'+round,squareDistanceFor(round));
// Diamond Round bends the diamond's 1-norm toward the round dot's 2-norm.
const diamondExponent=round=>1+round/100;
const diamondDistanceFor=round=>round?pnormDistance(diamondExponent(round)):(u,v)=>u+v;
const diamondTable=round=>pnormTable('d'+round,diamondDistanceFor(round));
// Hex Round takes the p-norm of the three hexagon side normals instead of
// their maximum; at p = 2 the hexagon becomes a circle. The distance is
// 1-homogeneous, so it is (u+v) * G(v/(u+v)) with G read from a table.
const hexExponent=round=>2+18*(1-round/100)**2;
const hexRoundCache=new Map();
function hexDistanceFor(round){
  if(!round)return hexDistance;
  let g=hexRoundCache.get(round);
  if(!g){
    const n=hexExponent(round),inv=1/n;
    g=new Float64Array(pnormSteps+2);
    for(let k=0;k<=pnormSteps+1;k++){
      const v=Math.min(1,k/pnormSteps),u=1-v,a=.8660254037844386*u+.5*v,c=Math.abs(.8660254037844386*u-.5*v),m=Math.max(a,v,c);
      g[k]=m*((a/m)**n+(v/m)**n+(c/m)**n)**inv;
    }
    if(hexRoundCache.size>=4)hexRoundCache.delete(hexRoundCache.keys().next().value);
    hexRoundCache.set(round,g);
  }
  return (u,v)=>{
    const sum=u+v;
    if(!sum)return 0;
    const x=v/sum*pnormSteps,k=x|0;
    return sum*(g[k]+(g[k+1]-g[k])*(x-k));
  };
}
const hexTable=round=>pnormTable('h'+round,hexDistanceFor(round));
// The farthest ink of a rounded hexagon lies at the largest ratio of
// Euclidean length to distance, measured once on a quarter circle.
const hexReach=new Map();
function hexReachScale(round){
  if(!hexReach.has(round)){
    const distance=hexDistanceFor(round);let best=0;
    for(let k=0;k<=256;k++){const a=k/256*Math.PI/2;best=Math.max(best,1/distance(Math.cos(a),Math.sin(a)));}
    hexReach.set(round,best*1.001);
  }
  return hexReach.get(round);
}
function squareRadius(t,round,radii=squareTable(round)){
  const x=t*radii.length,k=Math.floor(x);
  if(k<=0)return t>0?radii[0]*x:0;
  if(k>=radii.length)return Infinity;
  return radii[k-1]+(radii[k]-radii[k-1])*(x-k);
}
// Below 12 px a one-pixel ramp biases pixel-aligned edges, so average a
// 4x4 grid of hard tests over the pixel footprint in cell units instead.
// o holds the shape options: ellipseStretch, ringSize, crossThin,
// starPoint, squareRound, diamondRound and hexRound. The triangle is the
// one shape not mirrored top to bottom. With triangleFlip every other
// cell, in a checkerboard, points down instead; the shaped function then
// takes the cell's parity as a fourth argument.
// Woven (v0.6.110): each cell prints a bar wovenRatio times longer than
// wide, lying along the screen in one cell and across it in the next, as a
// checkerboard. Neighbouring bars meet end to end and side by side, so the
// mid tones read as threads passing over and under (plain weave). The bar
// grows to a full cell long at 1/wovenRatio coverage, then widens.
const wovenRatio=2.5;
function wovenRadius(t){return t<=1/wovenRatio?Math.sqrt(t*wovenRatio)/2:t*wovenRatio/2;}
function wovenDistance(u,v,odd){
  const iu=Math.round(u),iv=Math.round(v),x=Math.abs(u-iu),y=Math.abs(v-iv);
  return (odd^((iu+iv)&1))?Math.max(x*wovenRatio,y):Math.max(x,y*wovenRatio);
}
function shapeEdge(shape,pitch,aa,o={}){
  const stretch=o.ellipseStretch||125,ringSize=o.ringSize||22,thin=o.crossThin||3,point=o.starPoint||3,round=shape==='square'?o.squareRound||0:shape==='diamond'?o.diamondRound||0:shape==='hex'?o.hexRound||0:0;
  if(shape!=='square'&&shape!=='diamond'&&shape!=='ellipse'&&shape!=='cross'&&shape!=='euclid'&&shape!=='ring'&&shape!=='hex'&&shape!=='star'&&shape!=='triangle'&&shape!=='woven')return null;
  const woven=shape==='woven',triangle=shape==='triangle',square=shape==='square',ellipse=shape==='ellipse',cross=shape==='cross',euclid=shape==='euclid',ring=shape==='ring',hex=shape==='hex',star=shape==='star',[a,b]=ellipseAxesFor(stretch),table=ellipse?ellipseTable(stretch):ring?ringTable(ringSize):cross?crossTable(thin):star?starTable(point):round?(square?squareTable(round):hex?hexTable(round):diamondTable(round)):null,ringFolded=ring?ringDistanceFor(ringSize):null,crossFolded=cross?crossDistanceFor(thin):null,starFolded=star?starDistanceFor(point):null,squareFolded=round?(square?squareDistanceFor(round):hex?hexDistanceFor(round):diamondDistanceFor(round)):null;
  // Pick the shape's radius and folded distance once, so the per-pixel
  // calls run one monomorphic function instead of a chain of shape tests.
  const radius=woven?wovenRadius:triangle?triangleRadius:star?t=>starRadius(t,point,table):hex&&!round?hexRadius:ring?t=>ringRadius(t,ringSize,table):euclid?euclidRadius:cross?t=>crossRadius(t,thin,table):ellipse?t=>ellipseRadius(t,stretch,table):round?t=>squareRadius(t,round,table):square?t=>Math.sqrt(t)/2:t=>t<=.5?Math.sqrt(t/2):1-Math.sqrt((1-t)/2);
  const folded=star?starFolded:hex&&!round?hexDistance:ring?ringFolded:euclid?euclidDistance:cross?crossFolded:ellipse?(u,v)=>Math.sqrt(a*a*u*u+b*b*v*v):round?squareFolded:square?(u,v)=>Math.max(u,v):(u,v)=>u+v;
  const flip=triangle&&o.triangleFlip===true;
  // A sample past the cell edge reads the neighbour, which points the
  // other way when Flip is on.
  const distance=woven?wovenDistance:triangle?(flip?(u,v,odd)=>{const iu=Math.round(u),iv=Math.round(v),w=v-iv;return triangleDistance(Math.abs(u-iu),(odd^((iu+iv)&1))?-w:w);}:(u,v)=>triangleDistance(Math.abs(u-Math.round(u)),v-Math.round(v))):(u,v)=>folded(Math.abs(u-Math.round(u)),Math.abs(v-Math.round(v)));
  // Divide by the distance gradient so every edge ramps over one pixel.
  const slope=(du,dv,odd)=>{
    if(cross){
      const u=Math.abs(du-Math.round(du)),v=Math.abs(dv-Math.round(dv));
      return Math.max(u,v)>=thin*Math.min(u,v)?1:thin;
    }
    if(ring||hex)return 1;
    if(woven){
      const iu=Math.round(du),iv=Math.round(dv),x=Math.abs(du-iu),y=Math.abs(dv-iv);
      return (odd^((iu+iv)&1))?(x*wovenRatio>=y?wovenRatio:1):(x>=y*wovenRatio?1:wovenRatio);
    }
    if(triangle){const v=(flip&&odd?-1:1)*(dv-Math.round(dv));return v>=1.7320508075688772*Math.abs(du-Math.round(du))-v?1:2;}
    if(star)return Math.sqrt(1+point*point);
    if(!ellipse)return square?1:Math.SQRT2;
    const u=Math.abs(du-Math.round(du)),v=Math.abs(dv-Math.round(dv)),d=Math.sqrt(a*a*u*u+b*b*v*v);
    return d>1e-6?Math.sqrt(a**4*u*u+b**4*v*v)/d:1;
  };
  // Thin cross arms and sharp star points can be under a pixel wide even
  // on coarse screens, where the one-pixel ramp overshoots; sample them.
  // Rounded squares and diamonds are sampled too: their gradient varies.
  // A cell's pixels share one tone, so its radius is worked out once.
  if(pitch>=12&&!euclid&&!(cross&&thin>3)&&!(star&&point>3)&&!round){
    // Beyond half a pixel times the steepest gradient the ramp is over, so
    // the gradient is only worked out along the edge (v0.6.173).
    const steepest=woven?wovenRatio:cross?thin:star?Math.sqrt(1+point*point):ellipse?Math.max(a,b):triangle?2:Math.SQRT2,over=.5*aa*steepest/pitch+1e-9;
    let was=NaN,r=0;
    return (du,dv,t,odd)=>{
      if(t!==was){was=t;r=radius(t);}
      const d=distance(du,dv,odd);
      if(d<r-over)return 1;
      if(d>r+over)return 0;
      return clamp((r-d)*pitch/(aa*slope(du,dv,odd))+.5,0,1);
    };
  }
  // Every sample lies within 0.375 / pitch of the centre on each axis, and
  // each distance changes by at most lipschitz times that offset. Far from
  // the edge all 16 tests agree, so skip them and keep the exact result.
  // The Euclidean distance changes by at most 2 sqrt(2) per cell unit away
  // from the diamond, and samples that may cross the diamond are all tested.
  // A rounded square's p-norm moves by at most 2^(1/p) <= sqrt(2) per unit,
  // a rounded diamond's by at most 2, a rounded hexagon's by under 1.8.
  const step=1/(4*pitch),reach=(triangle?2.75:woven?wovenRatio:star?point+1:hex?(round?1.8:1.4):ring?Math.SQRT2:euclid?3:cross?thin:ellipse?a+b:square?(round?Math.SQRT2:1):2)*1.5*step+1e-9;
  // Pixels of one cell share t, so keep the last radius; the sixteen
  // tests fold their four columns and four rows once (v0.6.79; the same
  // bytes).
  let lastT=NaN,lastR=0;
  const fu=new Float64Array(4),fv=new Float64Array(4),cu=new Uint8Array(4),cv=new Uint8Array(4);
  return (du,dv,t,odd)=>{
    if(t!==lastT){lastT=t;lastR=radius(t);}
    const r=lastR,d=distance(du,dv,odd);
    if(euclid){
      const x=Math.abs(du-Math.round(du)),y=Math.abs(dv-Math.round(dv));
      if(Math.abs(2*(x+y)-1)>6*step+1e-9){
        if(d<r-reach)return 1;
        if(d>=r+reach)return 0;
      }
    }else if(woven){
      // A woven bar turns at every cell edge, so samples that may cross an
      // edge are all tested.
      if(Math.abs(Math.abs(du-Math.round(du))-.5)>1.5*step+1e-9&&Math.abs(Math.abs(dv-Math.round(dv))-.5)>1.5*step+1e-9){
        if(d<r-reach)return 1;
        if(d>=r+reach)return 0;
      }
    }else if(triangle){
      // The triangle jumps where a cell meets the one above or below it,
      // and with Flip also beside it, so samples that may cross that edge
      // are all tested.
      if(Math.abs(Math.abs(dv-Math.round(dv))-.5)>1.5*step+1e-9&&!(flip&&Math.abs(Math.abs(du-Math.round(du))-.5)<=1.5*step+1e-9)){
        if(d<r-reach)return 1;
        if(d>=r+reach)return 0;
      }
    }else{
      if(d<r-reach)return 1;
      if(d>=r+reach)return 0;
    }
    let hit=0;
    if(woven){
      // The four columns and four rows fold once: which cell each falls in,
      // and whether a bar lying along or across would reach it.
      for(let q=0;q<4;q++){
        const o=(q-1.5)*step,U=du+o,V=dv+o,iu=Math.round(U),iv=Math.round(V),x=Math.abs(U-iu),y=Math.abs(V-iv);
        cu[q]=(iu&1)|(x*wovenRatio<r?2:0)|(x<r?4:0);cv[q]=(iv&1)|(y<r?2:0)|(y*wovenRatio<r?4:0);
      }
      for(let j=0;j<4;j++){const b=cv[j]^odd;for(let i=0;i<4;i++){const a=cu[i];if((a&cv[j]&((a^b)&1?2:4)))hit++;}}
      return hit/16;
    }
    if(triangle){
      for(let j=0;j<4;j++)for(let i=0;i<4;i++)if(distance(du+(i-1.5)*step,dv+(j-1.5)*step,odd)<r)hit++;
      return hit/16;
    }
    for(let i=0;i<4;i++){const u=du+(i-1.5)*step,w=dv+(i-1.5)*step;fu[i]=Math.abs(u-Math.round(u));fv[i]=Math.abs(w-Math.round(w));}
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)if(folded(fu[i],fv[j])<r)hit++;
    return hit/16;
  };
}
// Farthest ink from the cell centre, in cell units, for a shaped dot of
// coverage t. Twist may turn a dot only while it fits inside the circle
// the cell can hold, so a turned dot never reaches a cell edge.
function shapeReach(shape,t,o={}){
  const stretch=o.ellipseStretch||125,ringSize=o.ringSize||22,thin=o.crossThin||3,point=o.starPoint||3;
  // A rounded square's corner (r 2^-1/n on both axes) is its farthest ink.
  if(shape==='square'&&o.squareRound)return squareRadius(t,o.squareRound)*Math.SQRT2*2**(-1/squareExponent(o.squareRound));
  if(shape==='square')return Math.SQRT1_2*Math.sqrt(t);
  if(shape==='diamond'&&o.diamondRound){const r=squareRadius(t,o.diamondRound,diamondTable(o.diamondRound));return r<=.5?r:Infinity;}
  if(shape==='diamond')return t<=.5?Math.sqrt(t/2):Infinity;
  if(shape==='ellipse')return ellipseRadius(t,stretch)/ellipseAxesFor(stretch)[0];
  // A woven bar reaches the cell ends once it is a cell long.
  if(shape==='woven')return t<=1/wovenRatio?wovenRadius(t):Infinity;
  // The arm tip (r, r/k) is the farthest ink.
  if(shape==='cross')return crossRadius(t,thin)*(thin===3?Math.sqrt(10)/3:Math.sqrt(1+1/(thin*thin)));
  if(shape==='euclid')return t<=.5?euclidRadius(t)/2:Infinity;
  if(shape==='ring')return ringSize/100+ringRadius(t,ringSize);
  if(shape==='hex'&&o.hexRound)return squareRadius(t,o.hexRound,hexTable(o.hexRound))*hexReachScale(o.hexRound);
  if(shape==='hex')return hexRadius(t)/.8660254037844386;
  if(shape==='star')return starRadius(t,point);
  // The base corners (h/sqrt3, h) are the farthest ink.
  if(shape==='triangle')return triangleRadius(t)*1.1547005383792515;
  return Infinity;
}
// Organic (v0.6.113): a smooth value-noise field in document pixels, seeded
// by Seed, bends each pixel's place in the screen. Dots become irregular
// blobs that still sit one per cell and keep their ink. The bend is
// strongest in the mid tones and eases towards paper and solid, so the
// image's own lightness shapes it.
function organicNoise(x,y,size,key){
  const fx=x/size,fy=y/size,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
  const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
  const at=(i,j)=>thermalHash(i^Math.imul(j,0x5bd1e995),key)*2-1;
  const a=at(ix,iy),b=at(ix+1,iy),c=at(ix,iy+1),d=at(ix+1,iy+1);
  return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;
}
function dotScreen(src,p,left,top,sw,sh,aa){
  const pitch=p.spacing, a=p.angle*Math.PI/180, c=Math.cos(a),s=Math.sin(a);
  // At 2 px axial dots would place every pixel centre at the same radius.
  // Shift the screen and its source samples together, tapering to zero at 3 px.
  const phase=Math.max(0,3-pitch)*.5;
  const fine=pitch<5?fineScreen(pitch):null,shaped=shapeEdge(p.dotShape,pitch,aa,p),edge=.5*aa/pitch+1e-9;
  const corners=[[left,top],[left+sw,top],[left,top+sh],[left+sw,top+sh]];
  // Wave bends each row of dots sideways by up to wave% of one pitch along
  // the screen angle; a cell samples the source where its dot really sits.
  const amp=(p.wave||0)/100*pitch,reach=amp/pitch,k=2*Math.PI/(p.waveLength||40);
  const us=corners.map(([x,y])=>(x*c+y*s+phase)/pitch),vs=corners.map(([x,y])=>(-x*s+y*c+phase)/pitch);
  const u0=Math.floor(Math.min(...us))-1,v0=Math.floor(Math.min(...vs)-reach)-1;
  const nu=Math.ceil(Math.max(...us))-u0+2,nv=Math.ceil(Math.max(...vs)+reach)-v0+2;
  // Bound memory even for a long, thin document rotated by 45 degrees.
  const count=nu*nv;
  const cache=new Float32Array(Math.min(count,1048576));cache.fill(-1);
  const tags=count>cache.length?new Float64Array(cache.length):null;
  const twist=(p.twist||0)/100,turned={i:NaN,j:0,t:-1,room:0,c:1,s:0},cell={weight:0,light:0},jitter=(p.jitter||0)/100,hybrid=(p.hybrid||0)/100,ranks=hybrid?blueRanks():null;
  // Gradient (v0.6.112): dots grow towards gradientAngle across the whole
  // document, to solid at that end and open at the other at 100%. Each cell
  // reads its centre's place along the direction, so a crop, a reduced
  // overview and every plate agree.
  const fade=(p.gradient||0)/100,ga=(p.gradientAngle||0)*Math.PI/180,gx=Math.cos(ga),gy=Math.sin(ga);
  const ends=[[0,0],[src.width,0],[0,src.height],[src.width,src.height]].map(([x,y])=>x*gx+y*gy);
  const g0=Math.min(...ends),gspan=Math.max(...ends)-g0||1;
  const missed=-2;
  function coverage(i,j){
    const key=(j-v0)*nu+i-u0,idx=tags?key%cache.length:key;
    if(cache[idx]!==-1 && (!tags || tags[idx]===key))return cache[idx];
    if(tags)tags[idx]=key;
    let sum=0;
    cell.weight=cell.light=0;
    for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++){
      const u=(i+.5+xx*.3)*pitch-phase,v=(j+.5+yy*.3)*pitch-phase-(amp?amp*Math.sin(k*u):0);
      if(src.pick)addPlateSample(src,u*c-v*s,u*s+v*c,cell);
      else if(src.alpha)addLayerSample(src,u*c-v*s,u*s+v*c,cell);
      else sum+=sample(src,u*c-v*s,u*s+v*c);
    }
    let value=src.alpha?(cell.weight?tone(cell.light/cell.weight/255,p):missed):tone(sum/9,p);
    if(fade&&value!==missed){
      const cu=(i+.5)*pitch-phase,cv=(j+.5)*pitch-phase,pos=clamp(((cu*c-cv*s)*gx+(cu*s+cv*c)*gy-g0)/gspan,0,1);
      value=1-(1-value*(1-fade*(1-pos)))*(1-fade*pos);
    }
    // Jitter: each cell prints a little more or less ink, like a worn or
    // hand-cut plate. Scaling by the distance to paper or solid keeps both
    // ends and needs no clamp, so a flat tone keeps its expected coverage.
    if(jitter&&value>0&&value<1)value+=jitter*Math.min(value,1-value)*(2*thermalHash(i^Math.imul(j,0x5bd1e995),0x3c6ef372)-1);
    // Hybrid: below hybrid % a cell prints a dot of hybrid % or none, and
    // above 1 - hybrid % a hole of that size or none, picked in blue-noise
    // order over the cells. Every printed dot stays at least that big, and
    // the mean over many cells keeps the tone.
    if(hybrid&&value>0&&value<1&&(value<hybrid||value>1-hybrid)){
      const r=(ranks[(((j%64)+64)%64)*64+((i%64)+64)%64]+.5)/4096;
      value=value<hybrid?(r<value/hybrid?hybrid:0):(r<(1-value)/hybrid?1-hybrid:1);
    }
    cache[idx]=value;return fine?cache[idx]:value;
  }
  // Neighbouring pixels mostly fall in the same cell. Keep the last cell's
  // value as a cache hit would return it (the Float32 copy), so repeated
  // lookups skip the call (v0.6.78; the same bytes).
  let lastI=NaN,lastJ=NaN,lastT=0;
  const organic=(p.organic||0)/100*.45*pitch,organicSize=pitch*1.6,organicKey=0x2f6b1d^Math.imul(p.seed||1,0x9e3779b1);
  const at=(x,y,localLight)=>{
    if(organic){
      const l=Number.isFinite(localLight)?localLight:.5,amp=organic*(.35+2.6*l*(1-l));
      const ox=organicNoise(x,y,organicSize,organicKey),oy=organicNoise(x,y,organicSize,organicKey^0x6a09e667);
      x+=amp*ox;y+=amp*oy;
    }
    const along=x*c+y*s,u=(along+phase)/pitch,v=(-x*s+y*c+phase+(amp?amp*Math.sin(k*along):0))/pitch,i=Math.floor(u),j=Math.floor(v);
    let t;
    if(i===lastI&&j===lastJ)t=lastT;
    else{t=coverage(i,j);lastI=i;lastJ=j;lastT=Math.fround(t);}
    // A thin stroke may fall between all nine sample locations.
    if(t===missed)t=tone(localLight,p);
    if(t<=0)return 0;if(t>=1)return 1;
    let du=u-i-.5,dv=v-j-.5;
    if(shaped){
      // Twist: each light shaped dot turns by up to ±45° x twist, picked
      // per cell, easing to straight as the dot grows towards the cell edge.
      // Neighbouring pixels mostly share a cell, so keep the last turn.
      if(twist){
        if(i!==turned.i||j!==turned.j||t!==turned.t){
          const room=clamp((.5-shapeReach(p.dotShape,t,p))/.05,0,1),turn=room>0?twist*room*Math.PI/4*(2*thermalHash(i^Math.imul(j,0x5bd1e995),0x6a09e667)-1):0;
          turned.i=i;turned.j=j;turned.t=t;turned.room=room;turned.c=Math.cos(turn);turned.s=Math.sin(turn);
        }
        if(turned.room>0){
          // Beyond the inscribed circle a turned point would fold into the
          // neighbouring dot; the dot never reaches there, so it is paper.
          if(du*du+dv*dv>=.25)return 0;
          const ru=du*turned.c-dv*turned.s;dv=du*turned.s+dv*turned.c;du=ru;
        }
      }
      return shaped(du,dv,t,(i+j)&1);
    }
    if(fine)return fine.lookup(du,dv,t);
    // A tone below half a radius step, e.g. white averaged with rounding
    // error, has no dot. Without this the edge ramp leaves a stray pixel.
    const level=Math.round(t*4096);
    if(!level)return 0;
    const r=radii[level],d2=du*du+dv*dv;
    // Skip the square root well inside or outside the one-pixel ramp.
    const inner=r-edge,outer=r+edge;
    if(inner>0&&d2<inner*inner)return 1;
    if(d2>outer*outer)return 0;
    return clamp((r-Math.sqrt(d2))*pitch/aa+.5,0,1);
  };
  // A whole row of a plate of plain round dots (v0.6.169): the same
  // arithmetic without a call per pixel. The cell keeps its two circles, and
  // a pixel inside the smaller or outside the larger one is settled at once.
  // One pixel to the next moves this far across the cells (v0.6.179): the
  // rest of a cell's row is an open, a ramped and a solid stretch, whose ends
  // follow from the circles. Only the ramp is worked out pixel by pixel.
  const cu=c/pitch,cv=-s/pitch,far=1e9,tiny=1e-6;
  const light=(luma,q)=>(src.pick?src.pick(q):luma[q])/255;
  if(!organic&&!shaped&&!fine)at.row=(x0,y,count,alpha,luma,from,out,to,need,raw=false)=>{
    const ys=y*s,yc=y*c,quick=!amp&&!need&&pitch>=6,solid=quick&&allSolid(alpha),full=raw?1:255;let t=0,r=0,low=0,high=0,exact=true;
    const set=v=>{t=v;const level=Math.round(v*4096);r=level?radii[level]:0;const inner=r-edge,outer=r+edge;low=v>=1?Infinity:level&&v>0&&inner>0?inner*inner:-1;high=v>=1?Infinity:level&&v>0?outer*outer:-1;};
    if(lastI===lastI)set(lastT);
    for(let n=0,q=from,o=to;n<count;n++,q++,o++){
      const a=alpha[q];if(!a||need&&!need[o])continue;
      const x=x0+(n+.5),along=x*c+ys,u=(along+phase)/pitch,v=(-x*s+yc+phase+(amp?amp*Math.sin(k*along):0))/pitch,i=Math.floor(u),j=Math.floor(v);
      if(i!==lastI||j!==lastJ){const w=coverage(i,j);lastI=i;lastJ=j;lastT=Math.fround(w);set(w);exact=w===lastT;}
      else if(!exact){set(lastT);exact=true;}
      if(t===missed){const z=a/255*at(x,y,light(luma,q));out[o]=raw?z:Math.round(255*z);continue;}
      const du=u-i-.5,dv=v-j-.5,d2=du*du+dv*dv;
      if(quick&&exact){
        // Pixels n to n+k-1 lie in this cell for certain.
        const ku=cu>tiny?(.5-du)/cu:cu<-tiny?(-.5-du)/cu:far,kv=cv>tiny?(.5-dv)/cv:cv<-tiny?(-.5-dv)/cv:far;
        const k=Math.min(count-n,Math.ceil(Math.min(ku,kv)-1e-5));
        if(k>2){
          if(high<0){n+=k-1;q+=k-1;o+=k-1;continue;}
          if(low===Infinity){
            if(solid)for(let e=o+k;o<e;o++)out[o]=full;else for(let e=o+k,z=q;o<e;o++,z++)out[o]=raw?alpha[z]/255:alpha[z];
            n+=k-1;q+=k-1;o--;continue;
          }
          const mid=-(du*cu+dv*cv)*pitch*pitch,least=d2-mid*mid/(pitch*pitch);
          if(least>high+1e-9){n+=k-1;q+=k-1;o+=k-1;continue;}
          const reach=Math.sqrt(Math.max(0,high-least))*pitch+1e-3,core=low>least?Math.sqrt(low-least)*pitch-1e-3:-1;
          const e0=Math.max(0,Math.ceil(mid-reach)),e3=Math.min(k,Math.floor(mid+reach)+1);
          let e1=e3,e2=e3;
          if(core>0){e1=Math.max(e0,Math.ceil(mid-core));e2=Math.min(e3,Math.floor(mid+core)+1);if(e2<=e1)e1=e2=e3;}
          for(let part=0;part<2;part++)for(let m=part?e2:e0,end=part?e3:e1;m<end;m++){
            const b=alpha[q+m];if(!b)continue;
            const X=x0+(n+m+.5),U=(X*c+ys+phase)/pitch-i-.5,V=(-X*s+yc+phase)/pitch-j-.5,D=U*U+V*V;
            if(D>high)continue;
            const z=b/255*(D<low?1:clamp((r-Math.sqrt(D))*pitch/aa+.5,0,1));out[o+m]=raw?z:Math.round(255*z);
          }
          if(solid)for(let m=o+e1,end=o+e2;m<end;m++)out[m]=full;
          else for(let m=e1;m<e2;m++)out[o+m]=raw?alpha[q+m]/255:alpha[q+m];
          n+=k-1;q+=k-1;o+=k-1;continue;
        }
      }
      if(d2>high)continue;
      const z=a/255*(d2<low?1:clamp((r-Math.sqrt(d2))*pitch/aa+.5,0,1));out[o]=raw?z:Math.round(255*z);
    }
  };
  // Shaped dots and dots too fine for a ramp (v0.6.173) go the same way:
  // the cell is looked up once and an empty or full one is settled at once.
  else if(!organic&&!twist)at.row=(x0,y,count,alpha,luma,from,out,to,need,raw=false)=>{
    const ys=y*s,yc=y*c;let t=lastT,exact=true;
    for(let n=0,q=from,o=to;n<count;n++,q++,o++){
      const a=alpha[q];if(!a||need&&!need[o])continue;
      const x=x0+(n+.5),along=x*c+ys,u=(along+phase)/pitch,v=(-x*s+yc+phase+(amp?amp*Math.sin(k*along):0))/pitch,i=Math.floor(u),j=Math.floor(v);
      if(i!==lastI||j!==lastJ){t=coverage(i,j);lastI=i;lastJ=j;lastT=Math.fround(t);exact=t===lastT;}
      else if(!exact){t=lastT;exact=true;}
      if(t===missed){const z=a/255*at(x,y,light(luma,q));out[o]=raw?z:Math.round(255*z);t=lastT;continue;}
      if(t<=0)continue;
      if(t>=1){out[o]=raw?a/255:a;continue;}
      const du=u-i-.5,dv=v-j-.5,z=shaped?shaped(du,dv,t,(i+j)&1):fine.lookup(du,dv,t);
      if(z===1)out[o]=raw?a/255:a;else if(z)out[o]=raw?a/255*z:Math.round(255*(a/255*z));
    }
  };
  return at;
}
// Stipple: round dots of one size on a jittered grid, spacing px apart.
// Cells switch on in blue-noise rank order, so dots spread evenly without
// rows, and every dot keeps its full size. Dots are 1.24 cells wide and
// merge into solid ink. A quantile table, measured once on the 64-cell
// blue-noise tile, maps the target ink to the rank cutoff.
const stippleRadius=.62,stippleShift=.25;
function stippleDot(i,j,seed,ranks,out){
  const k=((j+out.sy)&63)*64+((i+out.sx)&63),h=Math.imul(i,0x1f123bb5)^Math.imul(j,0x5f356495)^Math.imul(seed,0x2545f491);
  out.rank=(ranks[k]+.5)/4096;
  out.x=i+.5+(thermalHash(h,0x68e31da4)-.5)*2*stippleShift;
  out.y=j+.5+(thermalHash(h,0x1b56c4e9)-.5)*2*stippleShift;
}
// One quantile table per dot radius; the panel offers whole percents.
const stippleCut=new Map();
function stippleCutoffs(radius=stippleRadius){
  if(stippleCut.has(radius))return stippleCut.get(radius);
  const ranks=blueRanks(),n=64,s=8,dot={sx:0,sy:0},near=new Float64Array(n*n*s*s);
  const dots=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){stippleDot(i,j,1,ranks,dot);dots.push([dot.rank,dot.x,dot.y]);}
  for(let y=0,k=0;y<n*s;y++)for(let x=0;x<n*s;x++,k++){
    const u=(x+.5)/s,v=(y+.5)/s,i0=Math.floor(u),j0=Math.floor(v);
    let best=Infinity;
    for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){
      const [rank,cx,cy]=dots[((j+n)%n)*n+(i+n)%n];
      if(rank<best&&Math.hypot(u-(cx+i-(i+n)%n),v-(cy+j-(j+n)%n))<radius)best=rank;
    }
    near[k]=best;
  }
  near.sort();
  // cut[t] is the rank below which cells print for ink t/4096.
  const cut=new Float64Array(4097);
  for(let t=0;t<=4096;t++)cut[t]=t?near[Math.min(near.length-1,Math.ceil(t/4096*near.length)-1)]:-1;
  stippleCut.set(radius,cut);
  return cut;
}
// Dot Size scales the dot radius up to twice the default. Larger dots
// print fewer, bigger marks for the same ink. Dot centres stay within a
// quarter cell of their cell centre, so a radius below 1.25 cells never
// reaches past the 3 x 3 neighbourhood searched below.
function stippleScreen(src,p,left,top,sw,sh,aa){
  const radius=p.stippleSize>100?stippleRadius*p.stippleSize/100:stippleRadius;
  const pitch=p.spacing,ranks=blueRanks(),cut=stippleCutoffs(radius);
  const out={sx:Math.floor(thermalHash(p.stippleSeed,7919)*64),sy:Math.floor(thermalHash(p.stippleSeed,104729)*64),rank:0,x:0,y:0};
  const i0=Math.floor(left/pitch)-2,j0=Math.floor(top/pitch)-2;
  const ni=Math.ceil((left+sw)/pitch)-i0+3,nj=Math.ceil((top+sh)/pitch)-j0+3,count=ni*nj;
  const size=Math.min(count,1048576),tags=new Float64Array(size).fill(-1);
  const state=new Int8Array(size),cx=new Float32Array(size),cy=new Float32Array(size);
  const cell={weight:0,light:0},edge=pitch/aa;
  // Skip the square root outside the ramp and well inside the dot.
  const reach=radius+.5/edge,inner=Math.max(0,radius-.5/edge);
  const reach2=reach*reach,inner2=inner*inner;
  // State: 0 paper, 1 dot, 2 solid cell.
  function look(i,j){
    const key=(j-j0)*ni+i-i0,idx=key%size;
    if(tags[idx]===key)return idx;
    tags[idx]=key;
    let sum=0;cell.weight=cell.light=0;
    for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++){
      const x=(i+.5+xx*.3)*pitch,y=(j+.5+yy*.3)*pitch;
      if(src.alpha)addLayerSample(src,x,y,cell);else sum+=sample(src,x,y);
    }
    const t=src.alpha?(cell.weight?tone(cell.light/cell.weight/255,p):0):tone(sum/9,p);
    const level=Math.round(t*4096);
    if(level>=4096||cut[level]===Infinity)state[idx]=2;
    else{
      stippleDot(i,j,p.stippleSeed,ranks,out);
      state[idx]=out.rank<cut[level]?1:0;
      cx[idx]=out.x;cy[idx]=out.y;
    }
    return idx;
  }
  // When every cell fits the cache nothing is evicted, so a cell's state
  // never changes once looked up: keep the last cell's printing neighbours,
  // in the same order, and reuse them while the pixels stay in that cell
  // (v0.6.81; the same bytes).
  const stable=count<=size,dots=new Int32Array(9);
  let lastI=NaN,lastJ=NaN,solid=false,found=0;
  return (x,y)=>{
    const u=x/pitch,v=y/pitch,iu=Math.floor(u),jv=Math.floor(v);
    if(stable){
      if(iu!==lastI||jv!==lastJ){
        lastI=iu;lastJ=jv;found=0;
        solid=state[look(iu,jv)]===2;
        if(!solid)for(let j=jv-1;j<=jv+1;j++)for(let i=iu-1;i<=iu+1;i++){const idx=look(i,j);if(state[idx]===1)dots[found++]=idx;}
      }
      if(solid)return 1;
      let ink=0;
      for(let n=0;n<found;n++){
        const idx=dots[n],du=u-cx[idx],dv=v-cy[idx],d2=du*du+dv*dv;
        if(d2>=reach2)continue;
        if(inner2&&d2<=inner2)return 1;
        const c=(radius-Math.sqrt(d2))*edge+.5;
        if(c>=1)return 1;
        if(c>ink)ink=c;
      }
      return ink;
    }
    if(state[look(iu,jv)]===2)return 1;
    let ink=0;
    for(let j=jv-1;j<=jv+1;j++)for(let i=iu-1;i<=iu+1;i++){
      const idx=look(i,j);
      if(state[idx]!==1)continue;
      const du=u-cx[idx],dv=v-cy[idx],d2=du*du+dv*dv;
      if(d2>=reach2)continue;
      if(inner2&&d2<=inner2)return 1;
      const c=(radius-Math.sqrt(d2))*edge+.5;
      if(c>=1)return 1;
      if(c>ink)ink=c;
    }
    return ink;
  };
}
// Ink transfer happens once on the native plate, ahead of coloring, proof
// reduction and paper. All controls at zero keep the original render path.
function hasTransfer(p){return !!(p.dropout||p.mottle||p.bleed||p.ghost||p.slur||p.hickey||p.scratch||p.scum||p.hollow||p.edgeLoss||p.fabric||p.fold||p.torn||p.pins||p.punch||p.dogEar||p.tape||p.marks||p.thumb||p.sun||p.stain);}
// Pixels outside a window that bleed, doubling and hickeys can reach into it.
function transferPad(p){return Math.max(p.bleed?2*wetStep(p):0,p.ghost?p.ghostShift:0,slurLength(p),p.hickey?Math.ceil(hickeyReach*zoomOf(p)):0,p.hollow||p.edgeLoss?Math.round(hollowReach*zoomOf(p)):0,p.fabric?Math.ceil(weaveReach*weaveZoom(p)):0);}
// Texture Size (v0.6.133): blotches, specks, creases and rims were drawn for
// a picture about 800 px across. On a 3000 px document they shrink to dust,
// so wearSize (100-600 %) enlarges every ink and sheet texture together.
// 100 keeps each expression, and so each byte, as it was.
function zoomOf(p){return (p.wearSize||100)/100;}
function wetStep(p){return Math.max(1,Math.round(zoomOf(p)));}
// The weave follows the Canvas stock, whose size stops at 200 %.
function weaveZoom(p){return Math.min(2,zoomOf(p));}
// Hickeys: dust or dried ink on the blanket prints a dark speck ringed by
// paper. At most one per 40 px document cell, placed by a hash of the cell
// and the ink seed, and only where the plate already prints at its centre.
// The radius stays within hickeyReach, so a window needs no wider halo.
const hickeyCell=40,hickeyReach=6;
// Hollow solids: a large solid starves the roller, so its middle prints
// lighter while the rim keeps full ink. Eight neighbours 8 px away give the
// mean ink around a pixel: below 75 % it is rim, at 100 % fully interior,
// so the light middle fades in over the last few pixels of the rim.
// Fabric (v0.6.118): a plain weave of 7 px threads in document
// coordinates. Each thread has its own thickness, and the pattern repeats
// every 160 threads, so the Canvas paper stock (1120 px) is the same weave.
// weaveHeight is 0 in the holes between threads and 1 on a thread's crown.
const weavePitch=7,weaveRepeat=160,weaveReach=2;
const weaveCross=Float64Array.from({length:weavePitch},(_,k)=>Math.sin(Math.PI*(k+.5)/weavePitch));
const weaveGauge=Array.from({length:8},(_,g)=>Float64Array.from(weaveCross,v=>v**(.6+g*.12)));
function weaveLevel(n,key){
  let h=Math.imul(((n%weaveRepeat)+weaveRepeat)%weaveRepeat,0x27d4eb2d)^key;
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)&7;
}
// Each thread's gauge, tabulated once for the 160-thread repeat (v0.6.126).
const weaveWarp=Uint8Array.from({length:weaveRepeat},(_,i)=>weaveLevel(i,0x1b873593));
const weaveWeft=Uint8Array.from({length:weaveRepeat},(_,j)=>weaveLevel(j,0x4cf5ad43));
// Mean height under one row of a proof reduced k times (v0.6.145): what the
// eye keeps of threads too fine to draw. A row of the weave repeats, so one
// running sum gives the mean under every pixel.
function weaveMeans(out,left,y,k,thread){
  const period=weavePitch*weaveRepeat,step=k/thread,row=new Float64Array(period+1),v0=y*step,v1=v0+step;
  for(let Y=Math.floor(v0);Y<v1;Y++){
    const w=(Math.min(v1,Y+1)-Math.max(v0,Y))/step;
    for(let X=0;X<period;X++)row[X+1]+=w*weaveHeight(X,Y);
  }
  for(let X=0;X<period;X++)row[X+1]+=row[X];
  const upTo=u=>{const n=Math.floor(u/period),r=u-n*period,i=Math.min(period-1,Math.floor(r));return n*row[period]+row[i]+(row[i+1]-row[i])*(r-i);};
  let last=upTo(left*step);
  for(let x=0;x<out.length;x++){const next=upTo((left+x+1)*step);out[x]=(next-last)/step;last=next;}
}
function weaveHeight(X,Y){
  const i=Math.floor(X/weavePitch),j=Math.floor(Y/weavePitch),k=X-i*weavePitch,m=Y-j*weavePitch;
  // Warp threads run down the page, weft threads across; they take turns
  // on top, cell by cell, and each rises in the middle of its float.
  return (i+j)&1?weaveGauge[weaveWarp[((i%weaveRepeat)+weaveRepeat)%weaveRepeat]][k]*(.6+.4*weaveCross[m])
    :weaveGauge[weaveWeft[((j%weaveRepeat)+weaveRepeat)%weaveRepeat]][m]*(.6+.4*weaveCross[k]);
}
const hollowReach=8,hollowRing=[[8,0],[-8,0],[0,8],[0,-8],[6,6],[-6,6],[6,-6],[-6,-6]];
function hickeyAt(ci,cj,p,out){
  const zoom=zoomOf(p);
  const salt=Math.imul(p.inkSeed,7919)+31337,n=ci^Math.imul(cj,0x5bd1e995);
  if(thermalHash(n,salt)>=p.hickey/100*.6){out.r=0;return out;}
  const span=hickeyCell-2*hickeyReach;
  out.x=(ci*hickeyCell+hickeyReach+thermalHash(n,salt+1)*span)*zoom;
  out.y=(cj*hickeyCell+hickeyReach+thermalHash(n,salt+2)*span)*zoom;
  out.r=(2.5+3.5*thermalHash(n,salt+3))*zoom;
  return out;
}
// Scratches: a scratched plate holds ink in the groove and prints a fine
// line, even across paper. At most one per 96 px document cell, 40-160 px
// long at any angle, hashed from the cell and the ink seed. Each band draws
// the segments that reach it, so windows match the full plate. Lines stay
// inside the source silhouette, so transparent areas remain clean.
const scratchCell=96,scratchHalf=82;
function scratchLines(out,left,top,width,height,p){
  // Texture Size (v0.6.134) enlarges the cells, the lines and their width.
  const zoom=zoomOf(p),cellSize=scratchCell*zoom,halo=scratchHalf*zoom;
  const salt=Math.imul(p.inkSeed,104729)+7741,chance=p.scratch/100*.7;
  const ci0=Math.floor((left-halo)/cellSize),ci1=Math.floor((left+width+halo)/cellSize);
  const cj0=Math.floor((top-halo)/cellSize),cj1=Math.floor((top+height+halo)/cellSize);
  for(let cj=cj0;cj<=cj1;cj++)for(let ci=ci0;ci<=ci1;ci++){
    const n=ci^Math.imul(cj,0x5bd1e995);
    if(thermalHash(n,salt)>=chance)continue;
    const cx=(ci+thermalHash(n,salt+1))*cellSize,cy=(cj+thermalHash(n,salt+2))*cellSize;
    const turn=thermalHash(n,salt+3)*Math.PI,half=(20+60*thermalHash(n,salt+4))*zoom;
    const strength=.55+.45*thermalHash(n,salt+5),wide=(.6+.6*thermalHash(n,salt+6))*zoom;
    const ux=Math.cos(turn),uy=Math.sin(turn);
    const x0=Math.max(left,Math.floor(cx-Math.abs(ux)*half-2)),x1=Math.min(left+width,Math.ceil(cx+Math.abs(ux)*half+2));
    const y0=Math.max(top,Math.floor(cy-Math.abs(uy)*half-2)),y1=Math.min(top+height,Math.ceil(cy+Math.abs(uy)*half+2));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const dx=x+.5-cx,dy=y+.5-cy,along=dx*ux+dy*uy;
      if(along<-half||along>half)continue;
      // Taper both ends over the last fifth of the line.
      const across=Math.abs(dx*uy-dy*ux),fade=Math.min(1,(half-Math.abs(along))/(.2*half));
      const c=Math.min(1,Math.max(0,wide/2-across+.5))*strength*fade,k=(y-top)*width+x-left;
      if(c>out[k])out[k]=c;
    }
  }
  return out;
}
// Fold: a sheet folded in four cracks the ink along its two centre lines;
// the layout can also fold once either way, or in thirds like a leaflet.
// Each crease wanders up to 1.5 px, breaks into 9 px dashes of white crack
// and carries a faint worn band 8 px either side. Positions are hashed from
// document coordinates and the ink seed, so windows match the full plate.
const foldWave=48;
function foldWobble(t,key,zoom=1){
  if(zoom!==1)return zoom*foldWobble(t/zoom,key);
  const u=t/foldWave,i=Math.floor(u),f=u-i,s=f*f*(3-2*f);
  const h0=thermalHash(i,key),h1=thermalHash(i+1,key);
  return (h0+(h1-h0)*s-.5)*3;
}
// Sheet Seed (v0.6.43): the fold, torn edge and sun fade belong to the
// sheet. Two Color passes one sheet seed to both plates so the marks land in
// the same place; 0 (the default) keeps each plate's own ink seed.
function sheetSeed(p){return p.sheetSeed||p.inkSeed;}
// Crumple (v0.6.50): a sheet balled up and smoothed flat again. Seven to
// eleven short creases cross it at random angles, each a segment rather
// than a line through the sheet. Same crack and wear as a fold.
function crumpleLines(p,src){
  const W=src.width,H=src.height,salt=Math.imul(sheetSeed(p),92821)+7717,short=Math.min(W,H);
  const shift=(p.foldShift||0)/100,count=7+Math.floor(thermalHash(1,salt)*5),lines=[];
  for(let i=0;i<count;i++){
    const k=salt+i*131,a=Math.PI*thermalHash(2,k),len=short*(.35+.55*thermalHash(3,k));
    const cx=W*(.08+.84*thermalHash(4,k))+W*shift,cy=H*(.08+.84*thermalHash(5,k))+H*shift;
    lines.push({cx,cy,cos:Math.cos(a),sin:Math.sin(a),half:len/2,key:k});
  }
  return lines;
}
function crumpleCrease(out,left,top,width,height,src,p){
  const zoom=zoomOf(p),foldReach=8*zoom,foldStep=9*zoom;
  const amount=p.fold/100,crack=(.5+1.5*amount)*zoom,keep=.5+.45*amount,wear=.22*amount;
  for(const {cx,cy,cos,sin,half,key} of crumpleLines(p,src)){
    // Walk along the more horizontal or more vertical axis; the other
    // coordinate of the centre line follows the angle, plus the wobble.
    const flat=Math.abs(cos)>=Math.abs(sin),slope=flat?sin/cos:cos/sin,scale=1/Math.max(Math.abs(cos),Math.abs(sin));
    const span=half*(flat?Math.abs(cos):Math.abs(sin)),o=flat?cx:cy,oc=flat?cy:cx;
    const t0=Math.max(flat?left:top,Math.floor(o-span)),t1=Math.min(flat?left+width:top+height,Math.ceil(o+span));
    const lo=flat?top:left,hi=flat?top+height:left+width,reach=(foldReach+1)*scale;
    for(let t=t0;t<t1;t++){
      const c=oc+(t+.5-o)*slope+foldWobble(t,key,zoom)*.6,seg=Math.floor(t/foldStep);
      // The crease fades out over its last tenth at each end.
      const along=Math.abs(t+.5-o)/span,end=along>.9?Math.max(0,(1-along)*10):1;
      const core=thermalHash(seg,key+7)<keep?crack:0,deep=(.75+.25*thermalHash(seg,key+11))*end;
      const s0=Math.max(lo,Math.floor(c-reach)),s1=Math.min(hi,Math.ceil(c+reach));
      for(let s=s0;s<s1;s++){
        const d=Math.abs(s+.5-c)/scale;
        const v=Math.max(core?Math.min(1,Math.max(0,core/2-d+.5))*deep:0,d<foldReach?wear*end*(1-d/foldReach):0);
        const k=flat?(s-top)*width+t-left:(t-top)*width+s-left;
        if(v>out[k])out[k]=v;
      }
    }
  }
  return out;
}
function foldCrease(out,left,top,width,height,src,p){
  if(src.paperRect){
    const r=src.paperRect;
    return foldCrease(out,left-r.left,top-r.top,width,height,r,p);
  }
  if(p.foldLayout==='crumple')return crumpleCrease(out,left,top,width,height,src,p);
  const amount=p.fold/100,salt=Math.imul(sheetSeed(p),92821)+5113;
  const zoom=zoomOf(p),foldReach=8*zoom,foldStep=9*zoom;
  const crack=(.5+1.5*amount)*zoom,keep=.5+.45*amount,wear=.22*amount;
  const W=src.width,H=src.height,layout=p.foldLayout;
  // Fold Shift moves every crease off its mark by a share of the sheet, as
  // a hand fold rarely lands exactly on the middle or the thirds.
  const shift=(p.foldShift||0)/100,dx=W*shift,dy=H*shift;
  const creases=layout==='vertical'?[[0,W/2+dx,0]]:layout==='horizontal'?[[1,H/2+dy,0]]:
    layout==='thirds'?[[0,W/3+dx,0],[0,2*W/3+dx,1]]:[[0,W/2+dx,0],[1,H/2+dy,0]];
  for(const [axis,centre,index] of creases){
    const key=salt+axis*31+index*57;
    const t0=axis?left:top,t1=axis?left+width:top+height,lo=axis?top:left,hi=axis?top+height:left+width;
    for(let t=t0;t<t1;t++){
      const c=centre+foldWobble(t,key,zoom),seg=Math.floor(t/foldStep);
      const core=thermalHash(seg,key+7)<keep?crack:0,deep=.75+.25*thermalHash(seg,key+11);
      const s0=Math.max(lo,Math.floor(c-foldReach-1)),s1=Math.min(hi,Math.ceil(c+foldReach+1));
      for(let s=s0;s<s1;s++){
        const d=Math.abs(s+.5-c);
        const v=Math.max(core?Math.min(1,Math.max(0,core/2-d+.5))*deep:0,d<foldReach?wear*(1-d/foldReach):0);
        const k=axis?(s-top)*width+t-left:(t-top)*width+s-left;
        if(v>out[k])out[k]=v;
      }
    }
  }
  return out;
}
// Torn Edge: the sheet was torn from a pad or a wall, so ink is missing in
// a ragged band along every document edge, up to 6 % of the short side.
// Two scales of smooth noise shape the tear and loose fibres fringe it;
// all hashed from document coordinates and the ink seed.
function tornNoise(t,scale,key){
  const u=t/scale,i=Math.floor(u),f=u-i,s=f*f*(3-2*f);
  const h0=thermalHash(i,key),h1=thermalHash(i+1,key);
  return h0+(h1-h0)*s;
}
// Sun Fade (v0.6.38): a sheet left by a window or in a shop front fades
// from its edges inward, one side (the one facing the light) the most. The
// border wanders a little, like the torn edge, and the ink keeps at least
// 35 %. Returns a Float32 factor plane for the window, or null without it.
function sunFade(left,top,width,height,src,p){
  if(!p.sun||!src)return null;
  const amount=p.sun/100,W=src.width,H=src.height,{max,min,floor}=Math;
  const reach=max(4,(.05+.17*amount)*min(W,H)),depth=.65*amount;
  const salt=Math.imul(sheetSeed(p),48271)+7919;
  const sides=[0,1,2,3].map(s=>.35+.65*thermalHash(s,salt));
  sides[min(3,floor(thermalHash(9,salt)*4))]=1;
  // Each side's reach along that side: left/right vary with y, top/bottom with x.
  const across=[],along=[];
  for(const s of [0,2]){
    const r=new Float64Array(height);
    for(let y=0;y<height;y++)r[y]=reach*sides[s]*(.75+.5*tornNoise(top+y,reach*.9,salt+s*17));
    across[s]=r;
  }
  for(const s of [1,3]){
    const r=new Float64Array(width);
    for(let x=0;x<width;x++)r[x]=reach*sides[s]*(.75+.5*tornNoise(left+x,reach*.9,salt+s*17));
    along[s]=r;
  }
  const out=new Float32Array(width*height).fill(1);
  const near=(d,r,w)=>{if(d<0||d>=r)return 0;const u=1-d/r;return u*u*(3-2*u)*w;};
  const L=across[0],R=across[2],T=along[1],B=along[3];
  for(let y=0,k=0;y<height;y++){
    const Y=top+y+.5,rl=L[y],rr=R[y],top2=Y<reach*1.25,bottom2=H-Y<reach*1.25;
    for(let x=0;x<width;x++,k++){
      const X=left+x+.5;
      // Only a band about the edges fades; the middle keeps its ink.
      if(!top2&&!bottom2&&X>=rl&&W-X>=rr)continue;
      let fade=near(X,rl,sides[0]),v=near(W-X,rr,sides[2]);
      if(v>fade)fade=v;
      if(top2){v=near(Y,T[x],sides[1]);if(v>fade)fade=v;}
      if(bottom2){v=near(H-Y,B[x],sides[3]);if(v>fade)fade=v;}
      if(fade)out[k]=1-depth*fade;
    }
  }
  return out;
}
// Water Stain (v0.6.44): one to three drops dried on the sheet. Inside
// each wobbly ring the water lifted ink (up to 55 %). At the rim, where the
// drop dried last, the lifted ink gathered into a tide line up to 35 %
// darker (v0.6.53). Placed by the sheet seed.
function stainDrops(p,src){
  const amount=p.stain/100,W=src.width,H=src.height,salt=Math.imul(sheetSeed(p),40503)+3571;
  const count=1+Math.min(2,Math.floor(thermalHash(1,salt)*3)),drops=[];
  for(let i=0;i<count;i++){
    const k=salt+i*101,R=Math.min(W,H)*(.08+.17*amount)*(.6+.4*thermalHash(4,k));
    drops.push({x:W*(.15+.7*thermalHash(2,k)),y:H*(.15+.7*thermalHash(3,k)),R,rim:Math.max(2,R*.07),
      phase:[0,1,2].map(j=>2*Math.PI*thermalHash(5+j,k))});
  }
  return drops;
}
function sheetLight(left,top,width,height,src,p){
  if(src?.paperRect){
    const r=src.paperRect;
    return sheetLight(left-r.left,top-r.top,width,height,r,p);
  }
  const sun=sunFade(left,top,width,height,src,p);
  if(!p.stain||!src)return sun;
  const wet=new Float32Array(width*height).fill(1),lift=.55*p.stain/100,gain=.35*p.stain/100;
  for(const {x:cx,y:cy,R,rim,phase} of stainDrops(p,src)){
    const reach=R*1.26,core=.75*R-rim,full=1-lift;
    const x0=Math.max(left,Math.floor(cx-reach)),x1=Math.min(left+width,Math.ceil(cx+reach));
    const y0=Math.max(top,Math.floor(cy-reach)),y1=Math.min(top+height,Math.ceil(cy+reach));
    const reach2=reach*reach,core2=core>0?core*core:-1;
    for(let Y=y0;Y<y1;Y++){
      const dy=Y+.5-cy;
      for(let X=x0,k=(Y-top)*width+x0-left;X<x1;X++,k++){
        const dx=X+.5-cx,d2=dx*dx+dy*dy;
        if(d2>=reach2)continue;
        // Well inside the shortest radius (.75 R) the ink is lifted fully.
        if(d2<=core2){if(full<wet[k])wet[k]=full;continue;}
        const d=Math.sqrt(d2);
        const t=Math.atan2(dy,dx),r=R*(1+.12*Math.sin(3*t+phase[0])+.08*Math.sin(5*t+phase[1])+.05*Math.sin(9*t+phase[2]));
        if(d>=r)continue;
        const u=(r-d)/rim,f=(1-lift*Math.min(1,u))*(1+gain*Math.max(0,1-2*u));
        if(f<wet[k]||(u<.5&&f>1&&wet[k]===1))wet[k]=f;
      }
    }
  }
  if(sun)for(let k=0;k<wet.length;k++)wet[k]*=sun[k];
  return wet;
}
function tornReach(p,src){return Math.max(2,p.torn/100*.06*Math.min(src.width,src.height));}
// How much of the sheet the tear takes at one document pixel, 0 to 1.
function tornAt(x,y,W,H,base,salt,limit,zoom=1){
  const dy=Math.min(y+.5,H-y-.5),dx=Math.min(x+.5,W-x-.5);
  if(dx>limit&&dy>limit)return 0;
  let v=0;
  // Each edge has its own tear, measured along that edge.
  for(let e=0;e<4;e++){
    const d=e===0?x+.5:e===1?W-x-.5:e===2?y+.5:H-y-.5;
    if(d>limit)continue;
    const t=e<2?y:x,key=salt+e*101;
    const r=base*(.55+.45*tornNoise(t,41*zoom,key))+base*.25*tornNoise(t,9*zoom,key+13);
    let c=Math.min(1,Math.max(0,r-d+.5));
    // Loose fibres just inside the tear.
    if(c<1&&d<r+2.5&&thermalHash(Math.imul(t,7919)^Math.round(d*4),key+29)<.3)c=Math.max(c,.6);
    if(c>v)v=c;
  }
  return v;
}
function tornSetup(p,src){
  const base=tornReach(p,src);
  return {base,salt:Math.imul(sheetSeed(p),69031)+2203,limit:base*1.25+3,zoom:zoomOf(p)};
}
function tornEdge(out,left,top,width,height,src,p){
  const W=src.width,H=src.height,{base,salt,limit,zoom}=tornSetup(p,src);
  // Only a band along the edges can tear (tornAt is 0 farther in than
  // limit on both axes), so interior rows visit just their two ends
  // (v0.6.56; the same values, about twice as fast on a single screen).
  const reach=Math.ceil(limit);
  // A layer sheet can occupy a very small part of a document-sized
  // mask. Do not evaluate fibre noise across the transparent margins.
  const start=Math.max(0,left),end=Math.min(W,left+width);
  for(let y=top;y<top+height;y++){
    const row=(y-top)*width,edgeRow=y<reach||y>=H-reach;
    if(y<0||y>=H||start>=end){out.fill(1,row,row+width);continue;}
    if(start>left)out.fill(1,row,row+start-left);
    if(end<left+width)out.fill(1,row+end-left,row+width);
    const a1=edgeRow?end:Math.min(end,reach),b0=edgeRow?end:Math.max(start,W-reach);
    for(let x=start;x<a1;x++){
      const v=tornAt(x,y,W,H,base,salt,limit,zoom),k=row+x-left;
      if(v>out[k])out[k]=v;
    }
    for(let x=Math.max(a1,b0);x<end;x++){
      const v=tornAt(x,y,W,H,base,salt,limit,zoom),k=row+x-left;
      if(v>out[k])out[k]=v;
    }
  }
  return out;
}
// Pin Holes (v0.6.47): the sheet hung on a board by four pins. Each
// corner has a round hole with a few short tears running out of it; the
// hole goes through the paper too. Placed by the sheet seed.
function pinSetup(p,src){
  const amount=p.pins/100,W=src.width,H=src.height,short=Math.min(W,H),salt=Math.imul(sheetSeed(p),26017)+911;
  const pins=[];
  for(let i=0;i<4;i++){
    const k=salt+i*53,inset=short*(.03+.025*thermalHash(1,k));
    const r=Math.max(1.2,short*(.004+.01*amount)*(.8+.4*thermalHash(2,k)));
    const slits=[],count=1+Math.floor(thermalHash(3,k)*3*amount+.5);
    for(let s=0;s<count;s++)slits.push([2*Math.PI*thermalHash(4+s,k),r*(.8+2.4*amount*thermalHash(9+s,k))]);
    const cx=i&1?W-inset:inset,cy=i&2?H-inset:inset;
    pins.push({cx,cy,r,slits,reach:r*(1+3.2*amount)+2});
  }
  return pins;
}
function pinAt(x,y,pins){
  let v=0;
  for(const {cx,cy,r,slits,reach,rip} of pins){
    const dx=x+.5-cx,dy=y+.5-cy;
    if(Math.abs(dx)>reach||Math.abs(dy)>reach)continue;
    const d=Math.sqrt(dx*dx+dy*dy);
    let c=Math.min(1,Math.max(0,r-d+.5));
    for(const [a,len] of slits){
      const along=dx*Math.cos(a)+dy*Math.sin(a),across=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));
      if(along<0||along>r+len)continue;
      // A tear narrows from a third of the hole's radius to nothing.
      const half=Math.max(.6,r*.18)*(1-Math.max(0,along-r)/len);
      c=Math.max(c,Math.min(1,Math.max(0,half-across+.5)));
    }
    if(rip){
      // A punch hole ripped out: a ragged channel, narrowing toward the edge.
      const along=dx*rip.cos+dy*rip.sin;
      if(along>0&&along<=rip.len){
        const across=Math.abs(-dx*rip.sin+dy*rip.cos),half=r*(.92-.22*along/rip.len)*(.86+.14*thermalHash(Math.floor(along/rip.cell),rip.key));
        c=Math.max(c,Math.min(1,Math.max(0,half-across+.5)));
      }
    }
    if(c>v)v=c;
  }
  return v;
}
// Punch Holes (v0.6.73): the sheet was kept in a ring binder. Two or
// three round holes run along one long edge; past 50 % most are ripped out
// to the edge, the way a sheet pulled from the rings tears. The holes go
// through the paper too, like pin holes. Placed by the sheet seed.
function punchSetup(p,src){
  const amount=p.punch/100,W=src.width,H=src.height,short=Math.min(W,H),long=Math.max(W,H),salt=Math.imul(sheetSeed(p),15731)+6211;
  // Portrait sheets punch a side edge, landscape ones the top or bottom.
  const side=W<=H,far=thermalHash(1,salt)<.5,count=thermalHash(2,salt)<.5?2:3;
  const gap=long*(count===2?.27:.33)*(.95+.1*thermalHash(3,salt)),mid=long*(.5+.04*(thermalHash(4,salt)-.5));
  const r=Math.max(1.5,short*(.014+.01*amount)),inset=short*(.045+.015*thermalHash(5,salt));
  const holes=[];
  for(let i=0;i<count;i++){
    const k=salt+i*37,along=mid+gap*(i-(count-1)/2)+r*(thermalHash(6,k)-.5),depth=far?(side?W:H)-inset:inset;
    const cx=side?depth:along,cy=side?along:depth;
    const slits=[],n=Math.floor(thermalHash(7,k)*2*amount+.3);
    for(let s=0;s<n;s++)slits.push([2*Math.PI*thermalHash(8+s,k),r*(.5+1.5*amount*thermalHash(11+s,k))]);
    let reach=r*(1+2*amount)+2,rip=null;
    if(thermalHash(14,k)<(amount-.5)*1.8){
      // Torn out toward the edge, a little off square.
      const out=side?(far?0:Math.PI):(far?Math.PI/2:-Math.PI/2),a=out+(thermalHash(15,k)-.5)*.5;
      const len=inset/Math.cos(a-out)+r+3;
      rip={cos:Math.cos(a),sin:Math.sin(a),len,cell:Math.max(1,r*.4),key:k+17};
      reach=Math.max(reach,len+r+2);
    }
    holes.push({cx,cy,r,slits,reach,rip});
  }
  return holes;
}
// Every round hole through the sheet: pin holes and punch holes.
function holeSetup(p,src){return [...(p.pins?pinSetup(p,src):[]),...(p.punch?punchSetup(p,src):[])];}
// The document box a hole can mark: its round hole, its tears and a rip
// to the edge, never past its reach. Pixels outside are 0 in pinAt, so
// visiting only the box gives the same result (v0.6.74).
function holeBox(h){
  const {cx,cy,r,slits,reach,rip}=h;
  let x0=cx-r-1,x1=cx+r+1,y0=cy-r-1,y1=cy+r+1;
  const add=(cos,sin,len,half)=>{
    const ex=cx+cos*len,ey=cy+sin*len;
    if(ex-half<x0)x0=ex-half;if(ex+half>x1)x1=ex+half;if(ey-half<y0)y0=ey-half;if(ey+half>y1)y1=ey+half;
  };
  for(const [a,len] of slits)add(Math.cos(a),Math.sin(a),r+len,Math.max(.6,r*.18)+1);
  if(rip)add(rip.cos,rip.sin,rip.len,r+1);
  return {x0:Math.max(x0,cx-reach-1),x1:Math.min(x1,cx+reach+1),y0:Math.max(y0,cy-reach-1),y1:Math.min(y1,cy+reach+1)};
}
function pinHoles(out,left,top,width,height,src,p){
  for(const pin of holeSetup(p,src)){
    const b=holeBox(pin),one=[pin];
    const x0=Math.max(left,Math.floor(b.x0)),x1=Math.min(left+width,Math.ceil(b.x1));
    const y0=Math.max(top,Math.floor(b.y0)),y1=Math.min(top+height,Math.ceil(b.y1));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const v=pinAt(x,y,one),k=(y-top)*width+x-left;
      if(v>out[k])out[k]=v;
    }
  }
  return out;
}
// Dog Ear (v0.6.60): one corner folded over. The corner itself is gone
// (it lies folded on the front), so the paper is cut there like a tear;
// the flap shows the blank back of the sheet, so the ink under it is
// hidden. The corner comes from the sheet seed; past 70 % the opposite
// corner is turned too, a little smaller.
function earSetup(p,src){
  const amount=p.dogEar/100,W=src.width,H=src.height,salt=Math.imul(sheetSeed(p),61781)+4409;
  const a=Math.max(3,Math.min(W,H)*(.04+.18*amount)),first=Math.min(3,Math.floor(thermalHash(1,salt)*4));
  const corners=[first];
  if(amount>.7)corners.push(3-first);
  return corners.map((corner,i)=>({corner,a:a*(i?.6:1)}));
}
// cut: 1 where the corner is gone; flap: 1 under the folded-over flap.
function earAt(x,y,W,H,ears,out){
  out.cut=0;out.flap=0;
  for(const {corner,a} of ears){
    const u=(corner&1?W-1-x:x)+.5,w=(corner&2?H-1-y:y)+.5;
    if(u>a+1||w>a+1)continue;
    const s=u+w,cut=Math.min(1,Math.max(0,a-s+.5));
    const flap=Math.min(1,Math.max(0,s-a+.5))*Math.min(1,Math.max(0,a-u+.5))*Math.min(1,Math.max(0,a-w+.5));
    if(cut>out.cut)out.cut=cut;
    if(flap>out.flap)out.flap=flap;
  }
  return out;
}
function earBoxes(ears,W,H){
  return ears.map(({corner,a})=>{
    const r=Math.ceil(a+1);
    return {x0:corner&1?Math.max(0,W-r):0,x1:corner&1?W:Math.min(W,r),y0:corner&2?Math.max(0,H-r):0,y1:corner&2?H:Math.min(H,r)};
  });
}
function dogEar(out,left,top,width,height,src,p){
  const W=src.width,H=src.height,ears=earSetup(p,src),hit={cut:0,flap:0};
  for(const b of earBoxes(ears,W,H)){
    for(let y=Math.max(top,b.y0);y<Math.min(top+height,b.y1);y++)for(let x=Math.max(left,b.x0);x<Math.min(left+width,b.x1);x++){
      earAt(x,y,W,H,ears,hit);
      const v=Math.max(hit.cut,hit.flap),k=(y-top)*width+x-left;
      if(v>out[k])out[k]=v;
    }
  }
  return out;
}
// Tape Pull (v0.6.62): the sheet was taped up, and when the tape came off
// it lifted the ink under it in patches; the paper itself stays. Two
// strips across opposite corners, all four past 50 %, placed by the sheet
// seed. Each strip lifts a patchy share of the ink along its length.
function tapeSetup(p,src){
  const amount=p.tape/100,W=src.width,H=src.height,short=Math.min(W,H),salt=Math.imul(sheetSeed(p),40503)+7717;
  const first=Math.floor(thermalHash(1,salt)*2),corners=amount>.5?[0,1,2,3]:[first,3-first];
  return corners.map(corner=>{
    const k=salt+corner*71,inset=short*(.08+.04*thermalHash(2,k));
    const len=Math.max(4,short*(.18+.1*amount)*(.85+.3*thermalHash(3,k))),wide=Math.max(2,short*(.05+.025*amount));
    // Across the corner: the diagonal turned a quarter, give or take 18°.
    const a=(corner===0||corner===3?-Math.PI/4:Math.PI/4)+(thermalHash(4,k)-.5)*Math.PI/5;
    const cx=corner&1?W-inset:inset,cy=corner&2?H-inset:inset;
    return {cx,cy,len,wide,cos:Math.cos(a),sin:Math.sin(a),cell:Math.max(2,short*.012),salt:k,amount,reach:Math.hypot(len,wide)/2+1};
  });
}
function tapeNoise(x,y,cell,salt){
  const fx=x/cell,fy=y/cell,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
  const h=(i,j)=>thermalHash(5,salt+Math.imul(ix+i,73856093)^Math.imul(iy+j,19349663));
  const top=h(0,0)+(h(1,0)-h(0,0))*tx,bottom=h(0,1)+(h(1,1)-h(0,1))*tx;
  return top+(bottom-top)*ty;
}
function tapeAt(x,y,strip){
  const dx=x+.5-strip.cx,dy=y+.5-strip.cy;
  const u=Math.abs(dx*strip.cos+dy*strip.sin),v=Math.abs(-dx*strip.sin+dy*strip.cos);
  const edge=Math.min(1,Math.max(0,strip.len/2-u+.5))*Math.min(1,Math.max(0,strip.wide/2-v+.5));
  if(!edge)return 0;
  // Patches the tape pulled clean, on a film it only thinned.
  const n=tapeNoise(x,y,strip.cell,strip.salt),patch=Math.min(1,Math.max(0,(n-.38)/.24));
  return edge*Math.min(1,strip.amount*(.3+1.2*patch*patch*(3-2*patch)));
}
function tapePull(out,left,top,width,height,src,p){
  for(const strip of tapeSetup(p,src)){
    const x0=Math.max(left,Math.floor(strip.cx-strip.reach)),x1=Math.min(left+width,Math.ceil(strip.cx+strip.reach));
    const y0=Math.max(top,Math.floor(strip.cy-strip.reach)),y1=Math.min(top+height,Math.ceil(strip.cy+strip.reach));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const v=tapeAt(x,y,strip),k=(y-top)*width+x-left;
      if(v>out[k])out[k]=v;
    }
  }
  return out;
}
// Proof Marks (v0.6.66): the trim corners and four registration targets a
// press sheet carries, printed in the same ink as the picture, so a Two
// Color or CMYK plate that is off register shows doubled targets. They sit
// a little inside the edge since the picture has no bleed. 0 prints none;
// higher values draw larger, heavier marks.
function marksSetup(p,src){
  const amount=p.marks/100,W=src.width,H=src.height,short=Math.min(W,H);
  const size=Math.max(6,short*(.035+.035*amount)),line=Math.max(1.2,short*(.002+.003*amount)),inset=Math.max(3,short*.03);
  const r=size*.32,targets=[[W/2,inset+size/2],[W/2,H-inset-size/2],[inset+size/2,H/2],[W-inset-size/2,H/2]];
  const corners=[[inset,inset,1,1],[W-inset,inset,-1,1],[inset,H-inset,1,-1],[W-inset,H-inset,-1,-1]];
  const halo=line*1.2+1;
  // From 60 % a colour bar runs along the bottom edge, right of the
  // bottom target and clear of the corner marks.
  let bar=null;
  if(amount>=.6){
    const x0=W/2+size*.9,x1=W-inset-size*1.3,y0=H-inset-size*.8,y1=H-inset-size*.2;
    if(x1-x0>=14&&y1-y0>=2)bar={x0,x1,y0,y1};
  }
  return {size,line,r,halo,targets,corners,bar,reach:size/2+line+halo+1};
}
// Coverage of a segment from (x0,y0) running len along one axis.
function markBar(px,py,x0,y0,horizontal,len,half,pad=0){
  const u=horizontal?px-x0:py-y0,v=Math.abs(horizontal?py-y0:px-x0);
  const lo=Math.min(0,len)-pad,hi=Math.max(0,len)+pad;
  if(u<lo-1||u>hi+1)return 0;
  return Math.min(1,Math.max(0,half-v+.5))*Math.min(1,Math.max(0,u-lo+.5))*Math.min(1,Math.max(0,hi-u+.5));
}
// out takes the ink of the marks; clear takes a paper halo around them, so
// the marks read over a dark picture the way they read on a margin.
// Colour bar patches: single screens step the ink 100, 75, 50, 25 %; a
// CMYK plate prints in C, M, Y, K, then red (M+Y), green (C+Y), blue (C+M).
const barPlates=[[0],[1],[2],[3],[1,2],[0,2],[0,1]];
function proofMarks(out,clear,left,top,width,height,src,p,plate=-1){
  const m=marksSetup(p,src),half=m.line/2,halo=half+m.halo,boxes=[];
  for(const [cx,cy] of m.targets)boxes.push([cx-m.reach,cy-m.reach,cx+m.reach,cy+m.reach,'t',cx,cy]);
  const g=m.halo+2;
  for(const [x,y,sx,sy] of m.corners)boxes.push([Math.min(x,x+sx*m.size)-g,Math.min(y,y+sy*m.size)-g,Math.max(x,x+sx*m.size)+g,Math.max(y,y+sy*m.size)+g,'c',x,y,sx,sy]);
  if(m.bar&&plate>-2){
    const {x0,x1,y0,y1}=m.bar,count=plate<0?4:7,step=Math.min((x1-x0)/count,m.size*.9);
    const X0=Math.max(left,Math.ceil(x0)),X1=Math.min(left+width,Math.ceil(x0+step*count)),Y0=Math.max(top,Math.ceil(y0)),Y1=Math.min(top+height,Math.ceil(y1));
    for(let y=Y0;y<Y1;y++)for(let x=X0;x<X1;x++){
      const i=Math.min(count-1,Math.floor((x+.5-x0)/step)),k=(y-top)*width+x-left;
      out[k]=plate<0?1-i*.25:barPlates[i].includes(plate)?1:0;clear[k]=1;
    }
  }
  for(const [x0,y0,x1,y1,kind,ax,ay,sx,sy] of boxes){
    const X0=Math.max(left,Math.floor(x0)),X1=Math.min(left+width,Math.ceil(x1)),Y0=Math.max(top,Math.floor(y0)),Y1=Math.min(top+height,Math.ceil(y1));
    for(let y=Y0;y<Y1;y++)for(let x=X0;x<X1;x++){
      const px=x+.5,py=y+.5;let v,c;
      if(kind==='t'){
        // A ring with a cross through it, the cross reaching past the ring.
        const d=Math.abs(Math.hypot(px-ax,py-ay)-m.r);
        v=Math.max(Math.min(1,Math.max(0,half-d+.5)),markBar(px,py,ax-m.size/2,ay,true,m.size,half),markBar(px,py,ax,ay-m.size/2,false,m.size,half));
        c=Math.max(Math.min(1,Math.max(0,halo-d+.5)),markBar(px,py,ax-m.size/2,ay,true,m.size,halo,m.halo),markBar(px,py,ax,ay-m.size/2,false,m.size,halo,m.halo));
      }else{
        // A trim corner: two strokes meeting at the corner, pointing inward.
        v=Math.max(markBar(px,py,ax,ay,true,sx*m.size,half),markBar(px,py,ax,ay,false,sy*m.size,half));
        c=Math.max(markBar(px,py,ax,ay,true,sx*m.size,halo,m.halo),markBar(px,py,ax,ay,false,sy*m.size,halo,m.halo));
      }
      const k=(y-top)*width+x-left;
      if(v>out[k])out[k]=v;
      if(c>clear[k])clear[k]=c;
    }
  }
  return out;
}
// Thumbprint (v0.6.71): an inky thumb that held the sheet by its edge left
// a print of its ridges. One print, two past 60 %, placed by the sheet
// seed; the ink adds to the picture. CMYK prints it on the black plate.
function thumbSetup(p,src){
  const amount=p.thumb/100,W=src.width,H=src.height,short=Math.min(W,H),salt=Math.imul(sheetSeed(p),48271)+3301;
  const count=amount>.6?2:1,prints=[];
  for(let i=0;i<count;i++){
    const k=salt+i*97,edge=(Math.floor(thermalHash(1,salt)*4)+2*i)%4,along=.15+.7*thermalHash(2,k);
    const rx=Math.max(3,short*(.065+.025*thermalHash(3,k))),ry=rx*1.35,inset=rx*(.35+.3*thermalHash(4,k));
    const cx=edge===0?W*along:edge===1?W-inset:edge===2?W*along:inset,cy=edge===0?inset:edge===1?H*along:edge===2?H-inset:H*along;
    // The long axis points into the sheet, give or take 25°.
    const a=[Math.PI/2,0,Math.PI/2,0][edge]+(thermalHash(5,k)-.5)*Math.PI*.28;
    prints.push({cx,cy,rx,ry,cos:Math.cos(a),sin:Math.sin(a),ridges:Math.max(6,rx/2.6),twist:thermalHash(6,k)*Math.PI*2,salt:k,strength:.5+.45*amount,reach:ry+1});
  }
  return prints;
}
function thumbPrints(out,clear,left,top,width,height,src,p){
  for(const t of thumbSetup(p,src)){
    const x0=Math.max(left,Math.floor(t.cx-t.reach)),x1=Math.min(left+width,Math.ceil(t.cx+t.reach));
    const y0=Math.max(top,Math.floor(t.cy-t.reach)),y1=Math.min(top+height,Math.ceil(t.cy+t.reach));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const dx=x+.5-t.cx,dy=y+.5-t.cy,u=(dx*t.cos+dy*t.sin)/t.ry,w=(-dx*t.sin+dy*t.cos)/t.rx,r=Math.sqrt(u*u+w*w);
      if(r>=1)continue;
      // Ridges loop round a core a little off centre; a slow wobble keeps
      // them from reading as rings.
      const cu=u-.18,ang=Math.atan2(w,cu),phase=Math.sqrt(cu*cu+w*w)*t.ridges+.35*Math.sin(ang+t.twist)+.12*Math.sin(3*u+5*w);
      const ridge=Math.pow(.5+.5*Math.cos(2*Math.PI*phase),1.6);
      const press=tapeNoise(x,y,Math.max(2,t.rx*.35),t.salt),fall=Math.min(1,(1-r*r)*2.5);
      const v=t.strength*ridge*fall*(.45+.55*press),k=(y-top)*width+x-left;
      if(v>out[k])out[k]=v;
      if(v>clear[k])clear[k]=v;
    }
  }
  return out;
}
// Ink laid over the picture: proof marks and thumbprints. plate is -1 for
// single screens, -2 for Gradient Map and 0-3 for a CMYK plate.
function inkOver(out,clear,left,top,width,height,src,p,plate=-1){
  if(src.paperRect){
    const r=src.paperRect;
    return inkOver(out,clear,left-r.left,top-r.top,width,height,r,p,plate);
  }
  if(p.marks)proofMarks(out,clear,left,top,width,height,src,p,plate);
  if(p.thumb&&(plate<0||plate===3))thumbPrints(out,clear,left,top,width,height,src,p);
  return out;
}
// Proof marks on a CMYK plate, drawn before the plate's own offset so an
// off-register plate moves its targets with its dots.
function plateMarks(mask,window,src,p,plate){
  if(!p.marks&&!(p.thumb&&plate===3))return mask;
  // Work in bands so a large plate needs no full-size scratch planes.
  const w=window.width,band=Math.max(1,Math.min(window.height,Math.floor(65536/w))),marks=new Float32Array(w*band),clear=new Float32Array(w*band),data=Uint8Array.from(mask.data);
  for(let y0=0;y0<window.height;y0+=band){
    const rows=Math.min(band,window.height-y0);
    marks.fill(0);clear.fill(0);
    inkOver(marks,clear,window.left,window.top+y0,w,rows,src,p,plate);
    for(let r=0,k=0;r<rows;r++){
      const a=src.alpha?(window.top+y0+r)*src.width+window.left:0,j=(y0+r)*w;
      for(let x=0;x<w;x++,k++)if(clear[k]&&(!src.alpha||src.alpha[a+x]))data[j+x]=Math.round(data[j+x]*(1-clear[k])+255*marks[k]);
    }
  }
  return {...mask,data};
}
// Marks through the sheet: the torn edge, pin and punch holes, a dog ear and
// tape pulls (the last lifts ink only and leaves the paper).
function cutEdge(out,left,top,width,height,src,p){
  if(src.paperRect){
    const r=src.paperRect;
    return cutEdge(out,left-r.left,top-r.top,width,height,r,p);
  }
  if(p.torn)tornEdge(out,left,top,width,height,src,p);
  if(p.pins||p.punch)pinHoles(out,left,top,width,height,src,p);
  if(p.dogEar)dogEar(out,left,top,width,height,src,p);
  if(p.tape)tapePull(out,left,top,width,height,src,p);
  return out;
}
// Torn paper: the Paper layer's mask for a sheet torn like its ink, 255
// where the sheet stays and 0 past the tear. Null without a torn edge.
function paperTear(src,input){
  // Photoshop's grayscale mask spans the whole canvas, even for a small sheet.
  if(src.paperRect){
    const rect=src.paperRect,{left,top,width,height}=rect;
    const local=paperTear(rect,input),mask=new Uint8Array(src.width*src.height);
    for(let y=0;y<height;y++){
      const start=(top+y)*src.width+left;
      if(local)mask.set(local.subarray(y*width,(y+1)*width),start);
      else mask.fill(255,start,start+width);
    }
    return mask;
  }
  const p=settings(input);
  if(!p.torn&&!p.pins&&!p.punch&&!p.dogEar)return null;
  const W=src.width,H=src.height,{base,salt,limit,zoom}=tornSetup(p,src);
  const mask=new Uint8Array(W*H).fill(255),reach=Math.ceil(limit);
  if(p.dogEar){
    const ears=earSetup(p,src),hit={cut:0,flap:0};
    for(const b of earBoxes(ears,W,H))for(let y=b.y0;y<b.y1;y++)for(let x=b.x0;x<b.x1;x++){
      earAt(x,y,W,H,ears,hit);
      const k=y*W+x,m=Math.round(255*(1-hit.cut));
      if(hit.cut&&m<mask[k])mask[k]=m;
    }
  }
  // Pin holes only touch their small boxes, so write them there directly
  // rather than through a full-size plane (v0.6.59).
  if(p.pins||p.punch)for(const pin of holeSetup(p,src)){
    const b=holeBox(pin),one=[pin];
    const x0=Math.max(0,Math.floor(b.x0)),x1=Math.min(W,Math.ceil(b.x1));
    const y0=Math.max(0,Math.floor(b.y0)),y1=Math.min(H,Math.ceil(b.y1));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const v=pinAt(x,y,one),k=y*W+x,m=Math.round(255*(1-v));
      if(v&&m<mask[k])mask[k]=m;
    }
  }
  for(let y=0;y<H&&p.torn;y++){
    const edgeRow=y<reach||y>=H-reach;
    for(let x=0;x<W;x++){
      if(!edgeRow&&x===reach&&W-reach>x){x=W-reach-1;continue;}
      const v=tornAt(x,y,W,H,base,salt,limit,zoom),m=Math.round(255*(1-v));
      if(v&&m<mask[y*W+x])mask[y*W+x]=m;
    }
  }
  return mask;
}
// Torn paper in an RGB proof: past the tear the sheet is gone, shown as
// white. Ink multiplies the paper, so each pixel is rescaled from the paper
// colour to the paper faded toward white (no change on white paper). The
// frame covers view's document window at any scale.
function tearFrame(frame,src,view,input){
  if(src.paperRect){
    const r=src.paperRect;
    return tearFrame(frame,r,{left:(view.left||0)-r.left,top:(view.top||0)-r.top,
      width:view.width||src.width,height:view.height||src.height},input);
  }
  const p=settings(input);
  if((!p.torn&&!p.pins&&!p.punch&&!p.dogEar)||!frame||frame.data.length!==frame.width*frame.height*3)return frame;
  const {left=0,top=0,width=src.width,height=src.height}=view||{};
  const W=src.width,H=src.height,{base,salt,limit,zoom}=tornSetup(p,src),{floor,round,min}=Math;
  const paper=rgb(/^#[0-9a-f]{6}$/i.test(input?.paper)?input.paper:'#FFFFFF');
  const sx=width/frame.width,sy=height/frame.height,d=frame.data,pins=p.pins||p.punch?holeSetup(p,src):null,ears=p.dogEar?earSetup(p,src):null,hit={cut:0,flap:0};
  // Only pixels near an edge (the tear) or inside a pin's box can change,
  // so each row visits just those columns (v0.6.58; same result).
  const fw=frame.width,xs=new Int32Array(fw),reach=p.torn?Math.ceil(limit):0,edge=[];
  for(let i=0;i<fw;i++){
    const x=xs[i]=min(W-1,floor(left+(i+.5)*sx));
    if(reach&&(x<reach||x>=W-reach))edge.push(i);
  }
  const boxes=(pins||[]).map(pin=>{
    const b=holeBox(pin);let i0=fw,i1=-1;
    for(let i=0;i<fw;i++)if(xs[i]+.5>=b.x0-1&&xs[i]+.5<=b.x1+1){if(i<i0)i0=i;i1=i;}
    return {i0,i1,y0:b.y0-1,y1:b.y1+1};
  });
  for(const b of ears?earBoxes(ears,W,H):[]){
    let i0=fw,i1=-1;
    for(let i=0;i<fw;i++)if(xs[i]>=b.x0&&xs[i]<b.x1){if(i<i0)i0=i;i1=i;}
    boxes.push({i0,i1,y0:b.y0-.5,y1:b.y1+.5});
  }
  const mark=new Uint8Array(fw);
  for(let j=0;j<frame.height;j++){
    const y=min(H-1,floor(top+(j+.5)*sy)),row=j*fw;
    const visit=i=>{
      const x=xs[i],v=Math.max(p.torn?tornAt(x,y,W,H,base,salt,limit,zoom):0,pins?pinAt(x,y,pins):0,ears?earAt(x,y,W,H,ears,hit).cut:0);
      if(v)for(let c=0,k=3*(row+i);c<3;c++){
        const P=paper[c];
        d[k+c]=P?min(255,round(d[k+c]*(P+(255-P)*v)/P)):round(d[k+c]+(255-d[k+c])*v);
      }
    };
    if(reach&&(y<reach||y>=H-reach)){for(let i=0;i<fw;i++)visit(i);continue;}
    const open=boxes.filter(b=>b.i1>=0&&y+.5>=b.y0&&y+.5<=b.y1);
    if(!open.length){for(const i of edge)visit(i);continue;}
    mark.fill(0);for(const i of edge)mark[i]=1;
    for(const b of open)mark.fill(1,b.i0,b.i1+1);
    for(let i=0;i<fw;i++)if(mark[i])visit(i);
  }
  return frame;
}
// Slur drags wet ink up to 6 px to the right, fading along the smear.
function slurLength(p){return Math.ceil(p.slur/100*6*zoomOf(p));}
function expandRect(r,src,pad){
  const left=Math.max(0,r.left-pad),top=Math.max(0,r.top-pad);
  return {left,top,width:Math.min(src.width,r.left+r.width+pad)-left,
    height:Math.min(src.height,r.top+r.height+pad)-top};
}
// Sample intact neighbours only. One wet edge must never feed the next.
// The outer ring is intentionally fainter and limited to two document pixels.
function wetEdge(d,i,x,y,w,h,s=1){
  const l=x>=s?i-s:i,r=x+s<w?i+s:i,u=y>=s?-w*s:0,b=y+s<h?w*s:0;
  const near=Math.max(d[l],d[r],d[i+u],d[i+b]);
  const diagonal=Math.max(d[l+u],d[r+u],d[l+b],d[r+b]);
  const t=2*s,far=Math.max(x>=t?d[i-t]:0,x+t<w?d[i+t]:0,y>=t?d[i-w*t]:0,y+t<h?d[i+w*t]:0);
  return Math.max(near,.64*diagonal,.24*far);
}
// The output window's box that can hold ink after transfer: plate ink in
// base, grown by pad, plus opaque layer pixels. Null when it is empty.
function transferBox(base,stride,rows,dx,dy,width,height,src,left,top,pad){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(let y=0;y<rows;y++){
    const row=y*stride;let a=-1,b=-1;
    for(let x=0;x<stride;x++)if(base[row+x]){a=x;break;}
    if(a<0)continue;
    for(let x=stride-1;x>=a;x--)if(base[row+x]){b=x;break;}
    if(a<x0)x0=a;if(b>x1)x1=b;if(y<y0)y0=y;y1=y;
  }
  // Base coordinates to the output window, grown by the reach.
  if(x1>=x0){x0=x0-dx-pad;x1=x1-dx+pad+1;y0=y0-dy-pad;y1=y1-dy+pad+1;}
  if(!src.alpha){x0=0;x1=width;y0=0;y1=height;}
  else{
    const W=src.width;
    for(let y=0;y<height;y++){
      const row=(top+y)*W+left;let a=-1,b=-1;
      for(let x=0;x<width;x++)if(src.alpha[row+x]){a=x;break;}
      if(a<0)continue;
      for(let x=width-1;x>=a;x--)if(src.alpha[row+x]){b=x;break;}
      if(a<x0)x0=a;if(b+1>x1)x1=b+1;if(y<y0)y0=y;if(y+1>y1)y1=y+1;
    }
  }
  x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(width,x1);y1=Math.min(height,y1);
  return x1>x0&&y1>y0?{x0,x1,y0,y1}:null;
}
// Ink texture grain is anchored to the document, so a band's field depends
// only on its rectangle, grain size and seed. Keep recent bands: the four
// CMYK plates share them (v0.6.95), and the next preview after a tone or
// screen change reuses them (v0.6.98). Fields used by the current render
// are never evicted, so a cyclic sweep over a large sheet keeps its first
// bands instead of thrashing. Read-only; the same bytes.
const fieldBudget=48e6;
let fieldCache=new Map(),fieldBytes=0,fieldGen=0,fieldHold=false;
function sharedField(left,top,width,height,p){
  const key=[left,top,width,height,p.grainSize,p.seed].join(),hit=fieldCache.get(key);
  if(hit){hit.gen=fieldGen;return hit.data;}
  const data=grainField(left,top,width,height,p);
  if(fieldBytes+data.length>fieldBudget)for(const [k,v] of fieldCache){
    if(v.gen===fieldGen)continue;
    fieldCache.delete(k);fieldBytes-=v.data.length;
    if(fieldBytes+data.length<=fieldBudget)break;
  }
  if(fieldBytes+data.length<=fieldBudget){fieldCache.set(key,{data,gen:fieldGen});fieldBytes+=data.length;}
  return data;
}
function renderTransfer(src,p,view,mask){
  if(!fieldHold)fieldGen++;
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const rect=expandRect({left,top,width,height},src,transferPad(p));
  // Solid Ink is already a native coverage plane. Index it directly, even
  // for a tiny isolated plate near the bottom of a very large document.
  const solid=p.screen==='solid';
  if(solid&&(!src.alpha||src.mode==='composite'))throw Error('Solid Ink 需要讀取選取圖層的透明度。');
  const base=solid?src.alpha:renderBase(src,p,rect,true).data;
  const stride=solid?src.width:rect.width,rows=solid?src.height:rect.height;
  const dx=solid?left:left-rect.left,dy=solid?top:top-rect.top;
  const out=new Uint8Array(width*height),loss=p.dropout/100,spread=p.bleed/100;
  const variation=p.mottle/100,{min,max,round}=Math;
  // Doubling: a weaker second impression, shifted right along the press
  // direction, overprints the first. Zero keeps the original arithmetic.
  const double=p.ghost/100*.7,shift=p.ghostShift;
  const smear=slurLength(p),drag=new Float64Array(smear+1);
  // Press direction: doubling and slur follow the sheet, right by default
  // or down the page when the sheet runs vertically.
  const down=p.pressDown,step=down?stride:1,hollow=p.hollow/100*.4;
  // Edge loss (v0.6.117): a hand stamp starves at the rim. The same ring as
  // Hollow Solids measures how close a pixel is to the edge of the ink, and
  // dropout there rises with it; the middle of a solid keeps its ink.
  const edge=p.edgeLoss/100*150;
  // Fabric pushes the ink off the thread crowns by up to two pixels and
  // starves the hollows between threads of up to 55 % of it.
  const fabric=p.fabric/100;
  const zoom=zoomOf(p),wide=wetStep(p),speckCell=hickeyCell*zoom;
  // The rim ring as two flat lists, read without allocating per pixel (v0.6.92).
  // Enlarged, eight taps would show as steps across a wide rim, so three
  // turned rings share the same reach.
  const rimReach=round(hollowReach*zoom),taps=zoom===1?hollowRing:Array.from({length:24},(_,n)=>{
    const turn=(n%8+(n>>3)/3)*Math.PI/4,out=rimReach*[1,.75,.5][n>>3];return [out*Math.cos(turn),out*Math.sin(turn)];});
  const hollowX=Int32Array.from(taps,o=>round(o[0])),hollowY=Int32Array.from(taps,o=>round(o[1])),hollowAt=Int32Array.from(taps,(_,n)=>hollowY[n]*stride+hollowX[n]),share=8/taps.length;
  const times=p.reduced>1?p.reduced:0,thread=times?Math.min(2,zoomOf(p)*times):weaveZoom(p),push=Math.ceil(weaveReach*thread);
  const hickey=p.hickey>0,spot={ci:NaN,cj:NaN,x:0,y:0,r:0};
  for(let s=1;s<=smear;s++)drag[s]=p.slur/100*.85*(1-s/(smear+1));
  // Each factor depends on one byte of a grain field. Tabulate the same
  // expressions once, keeping the per-pixel arithmetic bit for bit.
  const wet=new Float64Array(256),mottled=new Float64Array(256),kept=new Float64Array(256),tint=new Float64Array(256);
  for(let f=0;f<256;f++){
    wet[f]=.30+.65*f/255;
    mottled[f]=1-.74*variation*(f/255)**1.65;
    kept[f]=1-min(1,max(0,(loss*95-f)/12));
    tint[f]=p.scum/100*.3*(.35+.65*f/255);
  }
  // Bound scratch space for the two independent spatial scales. The seed
  // belongs to ink transfer, so it does not rearrange the underlying screen.
  // Every texture is placed in document coordinates, so it can be built
  // for any window. Ink can only appear where the plate has ink within the
  // transfer reach, or where the layer is opaque (scum, scratches, proof
  // marks). Build and visit only that box; the rest stays paper. A small
  // layer on a large canvas then skips most of the sheet (v0.6.87; the
  // same bytes).
  const box=transferBox(base,stride,rows,dx,dy,width,height,src,left,top,transferPad(p)+2);
  if(!box)return coverageFrame(out,width,height,p,view,mask);
  const bw=box.x1-box.x0,band=max(1,Math.floor(524288/bw)),tap=Math.ceil(thread);
  const weaveSpan=bw+2*tap,weaveMean=fabric&&times?new Float64Array(bw):null,weaveRows=fabric&&!times?[0,1,2].map(()=>new Float64Array(weaveSpan)):null;
  for(let start=box.y0;start<box.y1;start+=band){
    const n=min(box.y1-start,band),bx=left+box.x0;
    const fine=loss||spread?sharedField(bx,top+start,bw,n,{grainSize:2.1*zoom,seed:p.inkSeed+1091}):null;
    // A coarser field for Edge Loss bites ragged chunks out of the rim.
    const bite=edge?sharedField(bx,top+start,bw,n,{grainSize:4*zoom,seed:p.inkSeed+4093}):null;
    const broad=variation?sharedField(bx,top+start,bw,n,{grainSize:38*zoom,seed:p.inkSeed+2089}):null;
    const lines=p.scratch?scratchLines(new Float32Array(bw*n),bx,top+start,bw,n,p):null;
    // Scumming: a plate short of fountain solution takes a thin film of ink
    // in its open areas, so paper prints a blotchy tint of up to 30 %.
    const film=p.scum?sharedField(bx,top+start,bw,n,{grainSize:9*zoom,seed:p.inkSeed+3079}):null;
    const crease=p.fold||p.torn||p.pins||p.punch||p.dogEar||p.tape?new Float32Array(bw*n):null;
    if(p.fold)foldCrease(crease,bx,top+start,bw,n,src,p);
    if(p.torn||p.pins||p.punch||p.dogEar||p.tape)cutEdge(crease,bx,top+start,bw,n,src,p);
    const sun=sheetLight(bx,top+start,bw,n,src,p);
    const proof=p.marks||p.thumb?new Float32Array(bw*n):null,clear=proof?new Float32Array(bw*n):null;
    if(proof)inkOver(proof,clear,bx,top+start,bw,n,src,p);
    // Wear that asks nothing of the pixels around it: one factor after the
    // other, over the inked pixels alone (v0.6.179; the same bytes).
    if(!(fabric||spread||double||smear||hollow||edge||proof||hickey||film||lines)){
      for(let y=start,k=0;y<start+n;y++)for(let i=(dy+y)*stride+dx+box.x0,j=y*width+box.x0,end=j+bw;j<end;i++,j++,k++){
        let a=base[i];if(!a)continue;
        if(broad)a*=mottled[broad[k]];
        if(fine)a*=kept[fine[k]];
        if(sun)a=min(255,a*sun[k]);
        if(crease)a*=1-crease[k];
        out[j]=a+.5;
      }
      continue;
    }
    for(let y=start,k=0;y<start+n;y++){
      let i=(dy+y)*stride+dx+box.x0,j=y*width+box.x0;
      // Fabric reads the weave on this row and the rows above and below;
      // tabulate the three once per row (v0.6.126; the same values).
      if(weaveMean)weaveMeans(weaveMean,left+box.x0,top+y,times,thread);
      if(weaveRows){
        const X0=left+box.x0-tap,Y=Math.floor((top+y)/thread);
        for(let r=0;r<3;r++)for(let q=0;q<weaveSpan;q++)weaveRows[r][q]=weaveHeight(Math.floor((X0+q)/thread),Y-1+r);
      }
      for(let x=box.x0;x<box.x1;x++,i++,j++,k++){
        let a=base[i];
        if(weaveRows){
          const q=x-box.x0+tap,[up,mid,low]=weaveRows;
          const ox=max(-push,min(push,round(4*thread*fabric*(mid[q+tap]-mid[q-tap])))),oy=max(-push,min(push,round(4*thread*fabric*(low[q]-up[q]))));
          const sx=x+dx+ox,sy=y+dy+oy;
          a=sx>=0&&sy>=0&&sx<stride&&sy<rows?base[sy*stride+sx]:0;
        }
        const along=down?y+dy:x+dx;
        if(spread&&a<255){
          const peak=wetEdge(base,i,x+dx,y+dy,stride,rows,wide);
          if(peak>a)a+=(peak-a)*spread*wet[fine[k]];
        }
        if(double&&along>=shift&&a<255)a+=(255-a)*double*base[i-shift*step]/255;
        for(let s=1;s<=smear&&a<255&&along>=s;s++){
          const t=base[i-s*step]*drag[s];
          if(t>a)a=t;
        }
        if((hollow||edge)&&a){
          const bx=x+dx,by=y+dy;let sum=0;
          // Away from the plate edges all eight ring pixels exist: read them
          // without bounds tests (v0.6.95; the same integer sum).
          if(bx>=rimReach&&by>=rimReach&&bx<stride-rimReach&&by<rows-rimReach){
            if(zoom===1){
              const s8=8*stride,s6=6*stride;
              sum=base[i+8]+base[i-8]+base[i+s8]+base[i-s8]+base[i+s6+6]+base[i+s6-6]+base[i-s6+6]+base[i-s6-6];
            }else for(let r=0;r<hollowAt.length;r++)sum+=base[i+hollowAt[r]];
          }else for(let r=0;r<hollowX.length;r++){
            const nx=bx+hollowX[r],ny=by+hollowY[r];
            if(nx>=0&&ny>=0&&nx<stride&&ny<rows)sum+=base[ny*stride+nx];
          }
          sum*=share;
          // sum / 2040 is the ring's mean ink; 1530 is 75 %.
          if(hollow&&sum>1530)a*=1-hollow*(sum-1530)/510;
          // Full ink round the ring: no loss. Half the ring or less: the
          // whole amount, so isolated dots and thin strokes starve most.
          if(edge&&sum<2040){
            const rim=min(1,(2040-sum)/1020),t=(edge*rim-bite[k])/12;
            if(t>0)a*=t>=1?0:1-t;
          }
        }
        if(proof&&clear[k]&&(!src.alpha||src.alpha[(top+y)*src.width+left+x]))a=a*(1-clear[k])+255*proof[k];
        if(a){
          if(fabric)a*=1-fabric*.55*(1-(weaveMean?weaveMean[x-box.x0]:weaveRows[1][x-box.x0+tap]));
          if(variation)a*=mottled[broad[k]];
          if(loss)a*=kept[fine[k]];
          if(sun)a=Math.min(255,a*sun[k]);
        }
        if(hickey){
          const X=left+x,Y=top+y,ci=Math.floor(X/speckCell),cj=Math.floor(Y/speckCell);
          if(ci!==spot.ci||cj!==spot.cj){
            hickeyAt(ci,cj,p,spot);spot.ci=ci;spot.cj=cj;
            // Base coordinates of the centre pixel; the halo always covers it.
            if(spot.r){
              const bx=Math.floor(spot.x)-left+dx,by=Math.floor(spot.y)-top+dy;
              if(bx<0||by<0||bx>=stride||by>=rows||base[by*stride+bx]<128)spot.r=0;
            }
          }
          if(spot.r){
            const d=Math.hypot(X+.5-spot.x,Y+.5-spot.y),core=.4*spot.r;
            if(d<spot.r+.5){
              a*=1-min(1,max(0,spot.r-d+.5))*min(1,max(0,d-core+.5));
              a+=(255-a)*min(1,max(0,core-d+.5));
            }
          }
        }
        if((lines||film)&&(!src.alpha||src.alpha[(top+y)*src.width+left+x])){
          if(film)a+=(255-a)*tint[film[k]];
          if(lines&&lines[k])a+=(255-a)*lines[k];
        }
        if(crease&&a)a*=1-crease[k];
        if(a)out[j]=round(a);
      }
    }
  }
  return coverageFrame(out,width,height,p,view,mask);
}
function renderScreen(src,opts,view,mask){
  if(!src||!src.width||!src.height||src.luma.length!==src.width*src.height)throw Error('Invalid source');
  if(src.alpha && src.alpha.length!==src.luma.length)throw Error('Invalid alpha');
  const p=settings(opts);
  if(p.simplify)src=simplified(src,p.simplify,zoomOf(p),false);
  if(p.sharpen)src=sharpened(src,p.sharpen);
  if(p.film)src=grained(src,p.film,zoomOf(p));
  if(hasTransfer(p))return renderTransfer(src,p,view,mask);
  return renderBase(src,p,view,mask);
}
// Sharpen: an unsharp mask on the source lightness before any screen,
// l + sharpen/50 (l - mean of the 5 x 5 box), over the whole document so
// every crop and plate reads the same pixels. Negative values soften
// instead, down to the plain box mean at -50, which quiets scan noise and
// JPEG blocks before a threshold or dither. Keep a few results per
// source; a WeakMap never keeps the source alive.
const sharpenCache=new WeakMap(),sharpenRadius=2;
function sharpened(src,amount){
  let byAmount=sharpenCache.get(src);
  if(!byAmount)sharpenCache.set(src,byAmount=new Map());
  let out=byAmount.get(amount);
  if(out)return out;
  const means=boxMeans(src,{left:0,top:0,width:src.width,height:src.height},sharpenRadius),k=amount/50;
  const luma=new Uint8Array(src.luma.length);
  for(let i=0;i<luma.length;i++){const l=src.luma[i];luma[i]=clamp(Math.round(l+k*(l-means[i])),0,255);}
  out={...src,luma};
  if(byAmount.size>=3)byAmount.delete(byAmount.keys().next().value);
  byAmount.set(amount,out);
  return out;
}
// Film Grain (v0.6.120): the grain of the film the picture was shot on,
// added to the source before any screen, so the dots pick it up the way a
// scanned print does. Strongest in the midtones and fading out to nothing
// at solid black and paper white, so solids stay clean. Clumps of about 1.6 px plus a
// little per-pixel noise, in document coordinates, cached per source.
const grainCache=new WeakMap();
function filmNoise(x,y){
  let h=Math.imul(x,0x27d4eb2d)^Math.imul(y,0x165667b1)^0x2c1b3c6d;
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296-.5;
}
function grained(src,amount,zoom=1){
  let byAmount=grainCache.get(src);
  if(!byAmount)grainCache.set(src,byAmount=new Map());
  const key=amount+'/'+zoom;
  let out=byAmount.get(key);
  if(out)return out;
  const {width,height}=src,luma=new Uint8Array(src.luma.length),c=src.color,data=c?new Uint8Array(c.data):null;
  const k=amount/100*90,cell=1.6*zoom,weight=Float64Array.from({length:256},(_,v)=>(4*v/255*(1-v/255))**.6);
  // The clumps' lattice is hashed a row at a time and its two rows are kept
  // between pixel rows (v0.6.169; the same bytes).
  const across=new Int32Array(width),part=new Float64Array(width),fleck=zoom===1?null:Int32Array.from({length:width},(_,x)=>Math.floor(x/zoom)+7919);
  for(let x=0;x<width;x++){const gx=x/cell;across[x]=Math.floor(gx);part[x]=gx-across[x];}
  const nodes=new Float64Array((width?across[width-1]:0)+2),rows=[new Float64Array(width),new Float64Array(width)],kept=[-1,-1];
  const clumps=j=>{
    const o=rows[j&1];if(kept[j&1]===j)return o;
    kept[j&1]=j;for(let i=0;i<nodes.length;i++)nodes[i]=filmNoise(i,j);
    for(let x=0;x<width;x++){const i=across[x],f=part[x];o[x]=nodes[i]*(1-f)+nodes[i+1]*f;}
    return o;
  };
  const from=src.luma,tint=c&&c.data;
  for(let y=0,i=0;y<height;y++){
    const gy=y/cell,iy=Math.floor(gy),fy=gy-iy,above=clumps(iy),below=clumps(iy+1),v=zoom===1?y+104729:Math.floor(y/zoom)+104729;
    const inside=data&&y>=c.top&&y<c.top+c.height,c0=inside?c.left:width,c1=inside?c.left+c.width:0;
    for(let x=0,j=inside?3*((y-c.top)*c.width-c.left):0;x<width;x++,i++,j+=3){
      const n=.75*(above[x]*(1-fy)+below[x]*fy)+.25*filmNoise(fleck?fleck[x]:x+7919,v),l=from[i],d=k*n*weight[l];
      luma[i]=clamp(Math.round(l+d),0,255);
      if(x>=c0&&x<c1){
        data[j]=clamp(Math.round(tint[j]+d),0,255);data[j+1]=clamp(Math.round(tint[j+1]+d),0,255);data[j+2]=clamp(Math.round(tint[j+2]+d),0,255);
      }
    }
  }
  out={...src,luma,...(c?{color:{...c,data}}:{})};
  if(byAmount.size>=3)byAmount.delete(byAmount.keys().next().value);
  byAmount.set(key,out);
  return out;
}
// Simplify (v0.6.133): melt fine texture into flat shapes before any screen,
// the way an illustrator redraws a photograph. A generalised Kuwahara
// filter: around every pixel four overlapping quadrants are averaged and
// the calmest ones win, so wood grain and fur flatten while outlines stay
// crisp. It runs on a reduced copy (about three cells to the radius, two
// million at most) and is enlarged smoothly, which also rounds off jagged
// edges before a Threshold. Lightness and colour take the same weights;
// one-ink screens read lightness alone and skip the colour.
const simplifyCache=new WeakMap();
function simplified(src,amount,zoom=1,tinted=!!src.color){
  let byAmount=simplifyCache.get(src);
  if(!byAmount)simplifyCache.set(src,byAmount=new Map());
  const key=[amount,zoom,tinted].join('/');
  let out=byAmount.get(key);
  if(out)return out;
  const {width:W,height:H,luma,alpha}=src,c=tinted?src.color:null,reach=(1.5+amount/100*8.5)*zoom;
  const f=Math.max(1,Math.floor(reach/3),Math.ceil(Math.sqrt(W*H/2e6))),R=Math.max(1,Math.round(reach/f));
  const w=Math.ceil(W/f),h=Math.ceil(H/f),n=w*h,planes=c?4:1;
  // Cell means of lightness and colour over the opaque pixels.
  const mean=Array.from({length:planes},()=>new Float32Array(n)),fill=new Float32Array(n);
  const cell=Int32Array.from({length:W},(_,x)=>Math.floor(x/f)),[m0,m1,m2,m3]=mean,tint=c&&c.data;
  // Whole numbers this small add up alike in any order: an opaque picture is
  // summed a cell's stretch at a time (v0.6.179).
  const plain=(!alpha||allSolid(alpha))&&(!c||!c.left&&!c.top&&c.width===W&&c.height===H);
  if(plain)for(let y=0,i=0;y<H;y++)for(let x=0,k=Math.floor(y/f)*w;x<W;k++){
    const from=x,end=Math.min(W,x+f);let a=0,r=0,g=0,b=0;
    if(c)for(let j=3*i;x<end;x++,i++,j+=3){a+=luma[i];r+=tint[j];g+=tint[j+1];b+=tint[j+2];}
    else for(;x<end;x++,i++)a+=luma[i];
    fill[k]+=end-from;m0[k]+=a;if(c){m1[k]+=r;m2[k]+=g;m3[k]+=b;}
  }
  else for(let y=0,i=0;y<H;y++){
    const row=Math.floor(y/f)*w,inside=c&&y>=c.top&&y<c.top+c.height;
    for(let x=0;x<W;x++,i++){
      if(alpha&&!alpha[i])continue;
      const k=row+cell[x],l=luma[i];
      fill[k]++;m0[k]+=l;
      if(c){
        if(inside&&x>=c.left&&x<c.left+c.width){const j=3*((y-c.top)*c.width+x-c.left);m1[k]+=tint[j];m2[k]+=tint[j+1];m3[k]+=tint[j+2];}
        else{m1[k]+=l;m2[k]+=l;m3[k]+=l;}
      }
    }
  }
  for(let k=0;k<n;k++)if(fill[k]){for(const m of mean)m[k]/=fill[k];fill[k]=1;}
  // Summed-area tables: weight, squared lightness, then each plane.
  const S=w+1,sums=Array.from({length:planes+2},()=>new Float64Array(S*(h+1)));
  sums.forEach((T,q)=>{
    const P=q?mean[Math.max(0,q-2)]:fill;
    for(let y=0,k=0,o=S+1;y<h;y++,o++){let run=0;for(let x=0;x<w;x++,k++,o++)T[o]=T[o-S]+(run+=q===1?P[k]*P[k]:P[k]);}
  });
  // The four quadrants of a cell are the first, second, third and fourth of
  // four other cells: each square is judged once and kept for R rows
  // (v0.6.179). What it holds: its weight, and its means by that weight.
  const flat=mean.map(m=>Float32Array.from(m)),[s0,s1,s2,s3,s4,s5]=sums,[f0,f1,f2,f3]=flat;
  const wide=w+R,each=planes+1,rows=Array.from({length:R+1},()=>new Float64Array(each*wide));
  for(let top=-R;top<h;top++){
    const o=rows[(top+R)%(R+1)],y0=Math.max(0,top)*S,y1=Math.min(h,top+R+1)*S;
    for(let left=-R,z=0;left<w;left++,z+=each){
      const x0=Math.max(0,left),x1=Math.min(w,left+R+1),a=y0+x0,b=y0+x1,g=y1+x0,d=y1+x1;
      const count=s0[d]-s0[b]-s0[g]+s0[a],light=s2[d]-s2[b]-s2[g]+s2[a],m=light/count,spread=Math.max(0,(s1[d]-s1[b]-s1[g]+s1[a])/count-m*m);
      const v=1/(1+spread/12)**4;
      o[z]=v;o[z+1]=v*light/count;
      if(planes>1){o[z+2]=v*(s3[d]-s3[b]-s3[g]+s3[a])/count;o[z+3]=v*(s4[d]-s4[b]-s4[g]+s4[a])/count;o[z+4]=v*(s5[d]-s5[b]-s5[g]+s5[a])/count;}
    }
    if(top<0)continue;
    const y=top,up=rows[y%(R+1)],turn=each*R;
    for(let x=0,k=y*w,p=0,q=turn;x<w;x++,k++,p+=each,q+=each){
      if(!fill[k])continue;
      const all=up[p]+up[q]+o[p]+o[q];
      f0[k]=(up[p+1]+up[q+1]+o[p+1]+o[q+1])/all;
      if(planes>1){f1[k]=(up[p+2]+up[q+2]+o[p+2]+o[q+2])/all;f2[k]=(up[p+3]+up[q+3]+o[p+3]+o[q+3])/all;f3[k]=(up[p+4]+up[q+4]+o[p+4]+o[q+4])/all;}
    }
  }
  // One light 3 x 3 pass rounds the square corners the quadrants leave.
  for(const m of flat){
    const from=Float32Array.from(m);
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
      if(!fill[k])continue;
      let sum=0,all=0;
      if(plain&&x&&y&&x<w-1&&y<h-1){
        const o=k-w,e=k+w;
        m[k]=(from[o-1]+2*from[o]+from[o+1]+2*from[k-1]+4*from[k]+2*from[k+1]+from[e-1]+2*from[e]+from[e+1])/16;
        continue;
      }
      if(x&&y&&x<w-1&&y<h-1){
        for(let v=-1,o=k-w;v<=1;v++,o+=w){
          const e=2-(v<0?-v:v),p=fill[o-1]*1*e,q=fill[o]*2*e,r=fill[o+1]*1*e;
          sum+=from[o-1]*p;all+=p;sum+=from[o]*q;all+=q;sum+=from[o+1]*r;all+=r;
        }
      }else for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        const X=x+u,Y=y+v;
        if(X<0||Y<0||X>=w||Y>=h)continue;
        const j=Y*w+X,t=fill[j]*(2-Math.abs(u))*(2-Math.abs(v));
        sum+=from[j]*t;all+=t;
      }
      m[k]=sum/all;
    }
  }
  // Enlarge with bilinear taps, skipping empty cells.
  if(plain){
    const widened=plane=>{
      const [m0,m1,m2]=plane,three=!!m1,o=new Uint8Array((three?3:1)*W*H),A=new Int32Array(W),B=new Int32Array(W),T=new Float32Array(W),row=plane.map(()=>new Float64Array(w)),[o0,o1,o2]=row;
      for(let x=0;x<W;x++){const u=clamp((x+.5)/f-.5,0,w-1);A[x]=Math.floor(u);B[x]=Math.min(w-1,A[x]+1);T[x]=u-A[x];}
      for(let y=0,j=0;y<H;y++){
        const v=clamp((y+.5)/f-.5,0,h-1),y0=Math.floor(v),r0=y0*w,r1=Math.min(h-1,y0+1)*w,t=v-y0;
        for(let q=0;q<plane.length;q++){const m=plane[q],z=row[q];for(let x=0;x<w;x++)z[x]=m[r0+x]*(1-t)+m[r1+x]*t;}
        if(three)for(let x=0;x<W;x++,j+=3){const a=A[x],b=B[x],s=T[x],z=1-s;o[j]=o0[a]*z+o0[b]*s+.5;o[j+1]=o1[a]*z+o1[b]*s+.5;o[j+2]=o2[a]*z+o2[b]*s+.5;}
        else for(let x=0;x<W;x++,j++){const s=T[x];o[j]=o0[A[x]]*(1-s)+o0[B[x]]*s+.5;}
      }
      return o;
    };
    if(c){
      // Colour plates never ask for the lightness of a full colour picture:
      // it is worked out for the first one that does.
      let l=null;const own=f0;out={...src,color:{...c,data:widened([f1,f2,f3])}};
      Object.defineProperty(out,'luma',{enumerable:true,configurable:true,get:()=>l||(l=widened([own]))});
    }else out={...src,luma:widened([f0])};
    if(byAmount.size>=2)byAmount.delete(byAmount.keys().next().value);
    byAmount.set(key,out);
    return out;
  }
  const l2=new Uint8Array(luma),data=c?new Uint8Array(c.data):null;
  const A=new Int32Array(W),B=new Int32Array(W),T=new Float32Array(W);
  for(let x=0;x<W;x++){const u=clamp((x+.5)/f-.5,0,w-1);A[x]=Math.floor(u);B[x]=Math.min(w-1,A[x]+1);T[x]=u-A[x];}
  const full=new Uint8Array(h).fill(1),mixed=flat.map(()=>new Float64Array(w));
  for(let k=0;k<n;k++)if(!fill[k])full[Math.floor(k/w)]=0;
  for(let y=0,i=0;y<H;y++){
    const v=clamp((y+.5)/f-.5,0,h-1),y0=Math.floor(v),r0=y0*w,r1=Math.min(h-1,y0+1)*w,t=v-y0;
    const inside=c&&y>=c.top&&y<c.top+c.height;
    // Rows with no empty cell: blend the two cell rows once, then only
    // across (v0.6.134).
    if(full[y0]&&full[Math.min(h-1,y0+1)]){
      for(let q=0;q<planes;q++){const m=flat[q],o=mixed[q];for(let x=0;x<w;x++)o[x]=m[r0+x]*(1-t)+m[r1+x]*t;}
      const [o0,o1,o2,o3]=mixed,c0=inside?c.left:W,c1=inside?c.left+c.width:0;
      let j=inside?3*(y-c.top)*c.width:0;
      for(let x=0;x<W;x++,i++){
        const a=A[x],b=B[x],s=T[x],keep=!alpha||alpha[i];
        if(keep)l2[i]=o0[a]*(1-s)+o0[b]*s+.5;
        if(x>=c0&&x<c1){
          if(keep){data[j]=o1[a]*(1-s)+o1[b]*s+.5;data[j+1]=o2[a]*(1-s)+o2[b]*s+.5;data[j+2]=o3[a]*(1-s)+o3[b]*s+.5;}
          j+=3;
        }
      }
      continue;
    }
    for(let x=0;x<W;x++,i++){
      if(alpha&&!alpha[i])continue;
      const a=r0+A[x],b=r0+B[x],g=r1+A[x],d=r1+B[x],s=T[x];
      const wa=fill[a]*(1-s)*(1-t),wb=fill[b]*s*(1-t),wg=fill[g]*(1-s)*t,wd=fill[d]*s*t,all=wa+wb+wg+wd;
      if(!all)continue;
      const at=m=>Math.round((m[a]*wa+m[b]*wb+m[g]*wg+m[d]*wd)/all);
      l2[i]=at(flat[0]);
      if(inside&&x>=c.left&&x<c.left+c.width){
        const j=3*((y-c.top)*c.width+x-c.left);
        data[j]=at(flat[1]);data[j+1]=at(flat[2]);data[j+2]=at(flat[3]);
      }
    }
  }
  out={...src,luma:l2,...(c?{color:{...c,data}}:{})};
  if(byAmount.size>=2)byAmount.delete(byAmount.keys().next().value);
  byAmount.set(key,out);
  return out;
}
// Engraving (v0.6.123): line screen stripes that turn with the form. The
// direction of the picture's contours comes from a structure tensor on
// 16 px blocks, smoothed over about 50 px; where the picture is flat the
// base angle stays. The direction is quantised to eight angles 22.5 deg
// apart, starting at the base angle, and each pixel takes the one or two
// nearest straight screens, so stripes stay straight inside a region and
// cross over briefly where the direction turns, like a woodcut.
const engraveCache=new WeakMap();
// In steps of a quarter, so a reduced proof keeps the blocks of the whole.
function engraveSize(zoom){return 4*Math.max(4,Math.round(4*zoom));}
function engraveField(src,zoom=1){
  if(src.contours)src=src.contours;
  let byBlock=engraveCache.get(src);
  if(!byBlock)engraveCache.set(src,byBlock=new Map());
  const engraveBlock=engraveSize(zoom);
  let field=byBlock.get(engraveBlock);
  if(field)return field;
  // The small picture grows with the blocks (v0.6.134): slopes read on fixed
  // 4 px steps faded out as pictures got larger, and lines stopped turning.
  const {width:W,height:H,luma}=src,f=engraveBlock/4,w4=Math.ceil(W/f),h4=Math.ceil(H/f);
  const small=new Float64Array(w4*h4);
  for(let y=0;y<h4;y++)for(let x=0;x<w4;x++){
    let sum=0,n=0;
    for(let v=y*f;v<Math.min(H,y*f+f);v++)for(let u=x*f;u<Math.min(W,x*f+f);u++){sum+=luma[v*W+u];n++;}
    small[y*w4+x]=sum/n;
  }
  const per=engraveBlock/f,bw=Math.ceil(w4/per),bh=Math.ceil(h4/per);
  let xx=new Float64Array(bw*bh),yy=new Float64Array(bw*bh),xy=new Float64Array(bw*bh);
  for(let y=0;y<h4;y++)for(let x=0;x<w4;x++){
    const at=(u,v)=>small[Math.min(h4-1,Math.max(0,v))*w4+Math.min(w4-1,Math.max(0,u))];
    const gx=at(x+1,y)-at(x-1,y),gy=at(x,y+1)-at(x,y-1),b=Math.floor(y/per)*bw+Math.floor(x/per);
    xx[b]+=gx*gx;yy[b]+=gy*gy;xy[b]+=gx*gy;
  }
  const blur=a=>{
    const o=new Float64Array(a.length);
    for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
      let sum=0;
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)sum+=a[Math.min(bh-1,Math.max(0,y+v))*bw+Math.min(bw-1,Math.max(0,x+u))];
      o[y*bw+x]=sum/9;
    }
    return o;
  };
  for(let k=0;k<2;k++){xx=blur(xx);yy=blur(yy);xy=blur(xy);}
  // A block counts fully once its mean squared gradient reaches 6 levels
  // per small pixel; flat paper and smooth skies keep the base angle.
  const cx=new Float64Array(bw*bh),cy=new Float64Array(bw*bh),full=36*per*per;
  for(let b=0;b<bw*bh;b++){
    const trace=xx[b]+yy[b];
    if(!trace)continue;
    const diff=xx[b]-yy[b],coherent=Math.hypot(diff,2*xy[b])/trace,weight=coherent*Math.min(1,trace/full);
    // Gradient orientation doubled: (diff, 2xy). The contour runs at a
    // right angle to it, which turns the doubled vector half round.
    const len=Math.hypot(diff,2*xy[b])||1;
    cx[b]=-diff/len*weight;cy[b]=-2*xy[b]/len*weight;
  }
  field={bw,bh,cx,cy};
  byBlock.set(engraveBlock,field);
  return field;
}
function renderEngrave(src,p,view,mask){
  const field=engraveField(src,zoomOf(p)),{bw,bh,cx,cy}=field,B=engraveSize(zoomOf(p));
  const left=view.left||0,top=view.top||0,sw=view.width||src.width,sh=view.height||src.height;
  const w=Math.max(1,Math.round(view.outWidth||sw)),h=Math.max(1,Math.round(view.outHeight||sh)),sx=sw/w,sy=sh/h;
  const strength=p.engrave/100,base=p.angle*Math.PI/90,bx=Math.cos(base),by=Math.sin(base);
  const first=new Uint8Array(w*h),mix=new Float32Array(w*h),eighth=8/(2*Math.PI);
  let usedBits=0;
  // Column taps of the block grid are the same on every row.
  const X0=new Int32Array(w),X1=new Int32Array(w),TX=new Float64Array(w);
  for(let i=0;i<w;i++){const fx=Math.min(bw-1,Math.max(0,(left+(i+.5)*sx)/B-.5));X0[i]=Math.floor(fx);X1[i]=Math.min(bw-1,X0[i]+1);TX[i]=fx-X0[i];}
  // The direction at one pixel, in eighths of a half turn from the base angle.
  // atan2 lies within one turn of base, so adding 16 keeps it positive.
  const turnAt=(i,j)=>{
    const fy=Math.min(bh-1,Math.max(0,(top+(j+.5)*sy)/B-.5)),y0=Math.floor(fy),y1=Math.min(bh-1,y0+1),ty=fy-y0,r0=y0*bw,r1=y1*bw;
    const x0=X0[i],x1=X1[i],tx=TX[i];
    const vx=(cx[r0+x0]*(1-tx)+cx[r0+x1]*tx)*(1-ty)+(cx[r1+x0]*(1-tx)+cx[r1+x1]*tx)*ty;
    const vy=(cy[r0+x0]*(1-tx)+cy[r0+x1]*tx)*(1-ty)+(cy[r1+x0]*(1-tx)+cy[r1+x1]*tx)*ty;
    const keep=1-strength*Math.min(1,Math.sqrt(vx*vx+vy*vy));
    const ax=strength*vx+keep*bx,ay=strength*vy+keep*by;
    return ((Math.atan2(ay,ax)-base)*eighth+16)%8;
  };
  // The direction changes slowly: look at the corners of small squares first
  // (v0.6.179). Where all four agree on one angle, and stay clear of the
  // blend to the next, so does the square.
  const step=Math.max(1,Math.min(16,Math.floor(B/12/Math.max(sx,sy)))),nx=Math.ceil(w/step)+1,ny=Math.ceil(h/step)+1,grid=new Float64Array(nx*ny);
  for(let j=0,g=0;j<ny;j++)for(let i=0;i<nx;i++,g++)grid[g]=turnAt(Math.min(w-1,i*step),Math.min(h-1,j*step));
  for(let gy=0;gy<ny-1;gy++)for(let gx=0;gx<nx-1;gx++){
    const g=gy*nx+gx,a=grid[g],n=Math.round(a),x0=gx*step,x1=Math.min(w,x0+step),y0=gy*step,y1=Math.min(h,y0+step);
    let plain=true;
    for(const q of [g,g+1,g+nx,g+nx+1]){const d=Math.abs(grid[q]-n);if(Math.min(d,8-d)>.2){plain=false;break;}}
    if(plain){const k=n&7;usedBits|=1<<k;for(let y=y0;y<y1;y++)first.fill(k,y*w+x0,y*w+x1);continue;}
    for(let y=y0;y<y1;y++)for(let x=x0,o=y*w+x0;x<x1;x++,o++){
      const t=turnAt(x,y),k=Math.floor(t),f=Math.min(1,Math.max(0,(t-k-.5)*3+.5));
      first[o]=k;mix[o]=f;
      if(f<1)usedBits|=1<<k;
      if(f>0)usedBits|=1<<((k+1)&7);
    }
  }
  const screen=k=>({...p,engrave:0,angle:(p.angle+k*22.5)%180});
  // At full size, work in 256 px tiles and draw only the angles each tile
  // uses: most tiles need one or two of the eight (v0.6.126; the same bytes,
  // as every crop of a line screen matches the whole).
  if(sx===1&&sy===1){
    const stride=mask?1:3,out=new Uint8Array(w*h*stride),T=256;
    let shape=null;
    for(let ty=0;ty<h;ty+=T)for(let tx=0;tx<w;tx+=T){
      const tw=Math.min(T,w-tx),th=Math.min(T,h-ty),need=new Set();let bits=0;
      for(let y=0;y<th;y++)for(let o=(ty+y)*w+tx,end=o+tw;o<end;o++){
        const m=mix[o],k=first[o];
        if(m<1)bits|=1<<k;
        if(m>0)bits|=1<<((k+1)&7);
      }
      for(let k=0;k<8;k++)if(bits&1<<k)need.add(k);
      const tiles=new Map();
      for(const k of need){
        const only=need.size>1?new Uint8Array(tw*th):null;
        if(only)for(let y=0,t=0;y<th;y++)for(let x=0,o=(ty+y)*w+tx;x<tw;x++,o++,t++)only[t]=first[o]===k?mix[o]<1:first[o]===((k+7)&7)?mix[o]>0:0;
        const r=renderBase(src,screen(k),{left:left+tx,top:top+ty,width:tw,height:th},mask,only);tiles.set(k,r.data);if(!shape)shape=r;}
      const pick=[];for(let k=0;k<8;k++)pick.push(tiles.get(k)||null);
      if(need.size===1){
        const a=tiles.values().next().value;
        for(let y=0;y<th;y++)out.set(a.subarray(y*tw*stride,(y+1)*tw*stride),((ty+y)*w+tx)*stride);
        continue;
      }
      for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
        const o=(ty+y)*w+tx+x,t=y*tw+x,k=first[o],f=mix[o];
        if(f===0){const a=pick[k];for(let c=0;c<stride;c++)out[o*stride+c]=a[t*stride+c];continue;}
        const b=pick[(k+1)&7];
        if(f===1){for(let c=0;c<stride;c++)out[o*stride+c]=b[t*stride+c];continue;}
        const a=pick[k];
        for(let c=0;c<stride;c++){const q=t*stride+c;out[o*stride+c]=Math.round(a[q]*(1-f)+b[q]*f);}
      }
    }
    return {...shape,data:out,width:w,height:h};
  }
  const frames=new Map();
  // Each direction only fills the pixels that take it (v0.6.134).
  for(let k=0;k<8;k++)if(usedBits&1<<k){
    const need=new Uint8Array(w*h);
    for(let o=0;o<w*h;o++)need[o]=first[o]===k?mix[o]<1:first[o]===((k+7)&7)?mix[o]>0:0;
    frames.set(k,renderBase(src,screen(k),view,mask,need));
  }
  const any=frames.values().next().value,stride=any.data.length/(w*h),out=new Uint8Array(any.data.length);
  for(let o=0;o<w*h;o++){
    const k=first[o],f=mix[o],a=f<1?frames.get(k).data:null,b=f>0?frames.get((k+1)%8).data:null;
    for(let c=0,q=o*stride;c<stride;c++,q++)out[q]=!b?a[q]:!a?b[q]:Math.round(a[q]*(1-f)+b[q]*f);
  }
  return {...any,data:out};
}
function renderBase(src,p,view,mask,need=null){
  // Contour replaces the straight stripes Engrave would turn.
  if(p.screen==='line'&&p.engrave&&!p.contour)return renderEngrave(src,p,view,mask);
  if(p.screen==='grain')return renderGrain(src,p,view,mask);
  if(p.screen==='threshold')return renderThreshold(src,p,view,mask);
  lastGrain=null;
  if(p.screen==='dither'||p.screen==='thermal')return renderDither(src,p,view,mask);
  if(p.screen==='print')return renderPrint(src,p,view,mask);
  if(p.screen==='xerox')return renderXerox(src,p,view,mask);
  if(p.screen==='solid')return renderSolid(src,p,view,mask);
  // Continuous Tone (v0.6.136): no marks at all, ink as deep as the tone.
  const flat=p.screen==='tone';
  const pitch=p.spacing;
  const left=view.left||0, top=view.top||0, sw=view.width||src.width, sh=view.height||src.height;
  const w=Math.max(1,Math.round(view.outWidth||sw)),h=Math.max(1,Math.round(view.outHeight||sh)),sx=sw/w,sy=sh/h;
  const ink=rgb(p.ink),paper=rgb(p.paper),stride=mask?1:3;
  const out=new Uint8Array(w*h*stride);
  // At tiny display scales use local tone instead of aliasing sub-pixel marks.
  const n=Math.max(sx,sy)>1.15?Math.min(4,Math.ceil(Math.max(sx,sy))):1;
  const aa=Math.max(.65,Math.max(sx,sy)/n);
  const tiny=flat||pitch/Math.max(sx,sy)<1.8;
  const lined=p.screen==='line'||p.screen==='hatch'||p.screen==='circle'||p.screen==='ray'||p.screen==='stipple';
  const sampleInk=tiny?null:p.screen==='line'?lineScreen(p,sx/n,sy/n,p.angle,null,!p.contour?null:p.reduced?contourField(src,contourLevels(p),Math.max(1,Math.round(p.spacing/1.25)),1):contourField(src,contourLevels(p),contourRadius(p))):p.screen==='hatch'?hatchScreen(p,sx/n,sy/n):p.screen==='circle'?circleScreen(p,src,sx/n,sy/n):p.screen==='ray'?rayScreen(p,src,sx/n,sy/n):p.screen==='stipple'?stippleScreen(src,p,left,top,sw,sh,aa):dotScreen(src,p,left,top,sw,sh,aa);
  const pixel={weight:0,light:0};
  const native=sx===1&&sy===1&&Number.isInteger(left)&&Number.isInteger(top);
  function layerInk(px,py){
    let opacity,light;
    if(native){
      const i=Math.floor(py)*src.width+Math.floor(px);
      opacity=src.alpha[i]/255;
      light=src.luma[i]/255;
    }else{
      pixel.weight=pixel.light=0;
      addLayerSample(src,px,py,pixel);
      if(!pixel.weight)return 0;
      opacity=pixel.weight/255;
      light=pixel.light/pixel.weight/255;
    }
    if(!opacity)return 0;
    return opacity*(tiny?tone(light,p):sampleInk(px,py,light));
  }
  if(flat&&native&&src.alpha&&n===1){
    const {alpha,luma}=src,W=src.width,lut=Float64Array.from({length:256},(_,v)=>tone(v/255,p));
    for(let y=0,k=0;y<h;y++)for(let x=0,i=(top+y)*W+left;x<w;x++,i++,k+=stride){
      if(need&&!need[y*w+x])continue;
      const t=alpha[i]/255*lut[luma[i]];
      if(mask)out[k]=Math.round(255*t);
      else for(let ch=0;ch<3;ch++)out[k+ch]=Math.round(paper[ch]+(ink[ch]-paper[ch])*t);
    }
    return {data:out,width:w,height:h};
  }
  // Native layer masks dominate full-resolution output. Same arithmetic as
  // layerInk with one sample per pixel, without the per-pixel closures.
  if(mask&&native&&src.alpha&&n===1&&!tiny){
    const {alpha,luma}=src,W=src.width;
    for(let y=0,k=0;y<h;y++){
      const py=top+(y+.5);
      if(sampleInk.row){sampleInk.row(left,py,w,alpha,luma,(top+y)*W+left,out,k,need);k+=w;continue;}
      for(let x=0,i=(top+y)*W+left;x<w;x++,k++,i++){
        const a=need&&!need[k]?0:alpha[i];
        if(a)out[k]=Math.round(255*(a/255*sampleInk(left+(x+.5),py,luma[i]/255)));
      }
    }
    return {data:out,width:w,height:h,...(lined?{screen:p.screen}:{})};
  }
  // The same for a coloured frame (v0.6.179): the row's coverage first, then
  // its colours. Most of it is bare or solid.
  if(!mask&&native&&src.alpha&&n===1&&!tiny&&sampleInk.row&&!need){
    const {alpha,luma}=src,W=src.width,cover=new Float64Array(w),dr=ink[0]-paper[0],dg=ink[1]-paper[1],db=ink[2]-paper[2];
    for(let y=0,k=0;y<h;y++){
      cover.fill(0);sampleInk.row(left,top+(y+.5),w,alpha,luma,(top+y)*W+left,cover,0,null,true);
      for(let x=0;x<w;x++,k+=3){
        const t=cover[x];
        if(t===0){out[k]=paper[0];out[k+1]=paper[1];out[k+2]=paper[2];}
        else if(t===1){out[k]=ink[0];out[k+1]=ink[1];out[k+2]=ink[2];}
        else{out[k]=Math.round(paper[0]+dr*t);out[k+1]=Math.round(paper[1]+dg*t);out[k+2]=Math.round(paper[2]+db*t);}
      }
    }
    return {data:out,width:w,height:h,...(lined?{screen:p.screen}:{})};
  }
  // A small layer on a large canvas: samples whose bilinear footprint misses
  // the opaque box read zero weight, so those pixels are bare paper.
  let bx0=0,bx1=w,by0=0,by1=h;
  if(src.alpha){
    // Only pixels within 2 of the view can be read; scan just those.
    const rx=clamp(Math.floor(left)-2,0,src.width),ry=clamp(Math.floor(top)-2,0,src.height);
    const rw=clamp(Math.ceil(left+sw)+2,0,src.width)-rx,rh=clamp(Math.ceil(top+sh)+2,0,src.height)-ry;
    const box=rw>0&&rh>0?opaqueBox(src,rx,ry,rw,rh):null;
    if(!box)bx1=by1=0;
    else{
      const x0=rx+box.x0,x1=rx+box.x1,y0=ry+box.y0,y1=ry+box.y1;
      const lx=x0<=1?-Infinity:x0-2,hx=x1>=src.width-1?Infinity:x1+2;
      const ly=y0<=1?-Infinity:y0-2,hy=y1>=src.height-1?Infinity:y1+2;
      while(bx0<w&&left+(bx0+1)*sx<lx)bx0++;
      while(bx1>bx0&&left+(bx1-1)*sx>hx)bx1--;
      while(by0<h&&top+(by0+1)*sy<ly)by0++;
      while(by1>by0&&top+(by1-1)*sy>hy)by1--;
    }
  }
  const A=src.alpha,Lu=src.luma,SW=src.width,SH=src.height;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=stride){
    if(need&&!need[y*w+x])continue;
    let t=0;
    if(src.alpha){
      if(y>=by0&&y<by1&&x>=bx0&&x<bx1){
        if(native)t+=layerInk(left+(x+.5)*sx,top+(y+.5)*sy);
        else for(let j=0;j<n;j++){
          // layerInk and addLayerSample inlined for reduced views, the
          // same arithmetic in the same order (v0.6.91).
          const py=top+(y+(j+.5)/n)*sy,yc=clamp(py-.5,0,SH-1),y0=Math.floor(yc),dy=yc-y0,next=y0+1<SH?SW:0,rowBase=y0*SW;
          for(let i=0;i<n;i++){
            const px=left+(x+(i+.5)/n)*sx,xc=clamp(px-.5,0,SW-1),x0=Math.floor(xc),dx=xc-x0;
            const q=rowBase+x0,r=q+(x0+1<SW?1:0);
            const a=A[q]*(1-dx)*(1-dy),b=A[r]*dx*(1-dy),c=A[q+next]*(1-dx)*dy,d=A[r+next]*dx*dy;
            const weight=0+(a+b+c+d);
            if(!weight)continue;
            const light=(0+(a*Lu[q]+b*Lu[r]+c*Lu[q+next]+d*Lu[r+next]))/weight/255,opacity=weight/255;
            if(!opacity)continue;
            t+=opacity*(tiny?tone(light,p):sampleInk(px,py,light));
          }
        }
        t/=n*n;
      }
    }else if(tiny) t=tone(sample(src,left+(x+.5)*sx,top+(y+.5)*sy),p);
    else {
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const px=left+(x+(i+.5)/n)*sx,py=top+(y+(j+.5)/n)*sy;
        t+=sampleInk(px,py,lined?sample(src,px,py):undefined);
      }
      t/=n*n;
    }
    if(mask)out[k]=Math.round(255*t);
    else for(let ch=0;ch<3;ch++)out[k+ch]=Math.round(paper[ch]+(ink[ch]-paper[ch])*t);
  }
  const result={data:out,width:w,height:h};
  if(lined)result.screen=p.screen;
  return result;
}
// Enlarge a settled detail crop *after* native rendering, before JPEG. Interpolate
// the final pixels instead of inventing a denser screen at the display resolution.
function axisWeights(length,outLength){
  const index=new Int32Array(outLength*6),weight=new Float32Array(outLength*6);
  const sinc=x=>x===0?1:Math.sin(Math.PI*x)/(Math.PI*x);
  for(let i=0;i<outLength;i++){
    const pos=(i+.5)*length/outLength-.5,first=Math.floor(pos)-2;
    let sum=0;
    for(let k=0;k<6;k++){
      const d=pos-first-k,w=sinc(d)*sinc(d/3);
      index[i*6+k]=clamp(first+k,0,length-1);
      weight[i*6+k]=w;sum+=w;
    }
    for(let k=0;k<6;k++)weight[i*6+k]/=sum;
  }
  return {index,weight};
}
// Neutral, periodic luminance tiles. Lazy mip levels keep fine fibres from
// aliasing at fit zoom. No coordinates are relative to the viewport or band.
const stocks=[
  {id:'offset',label:'非塗佈印刷紙',hex:'#E9E7E7',width:1408,height:896,hash:3181681290},
  {id:'news',label:'新聞紙',hex:'#D9D2CB',width:1408,height:896,hash:788252384},
  {id:'cold',label:'冷壓水彩紙',hex:'#EEECEA',width:1120,height:1120,hash:1037423534},
  {id:'woodfree',label:'霧面模造紙',hex:'#F0EEEF',width:1408,height:896,hash:2213103558},
  {id:'ivory',label:'象牙卡紙',hex:'#FAEED2',width:1120,height:1120,hash:149899230},
  {id:'handmade',label:'手工紙',hex:'#EFE7DD',width:1408,height:896,hash:4291061265},
  {id:'fine',label:'細紋素描紙',hex:'#F4F1F0',width:1408,height:896,hash:2290172677},
  {id:'school',label:'學用圖畫紙',hex:'#F2EFEE',width:1408,height:896,hash:2423365048},
  {id:'hot',label:'熱壓水彩紙',hex:'#F3F0ED',width:1408,height:896,hash:2505920098},
  {id:'rough',label:'粗紋水彩紙',hex:'#F0EEEC',width:1408,height:896,hash:431666448},
  {id:'honeycomb',label:'蜂巢紋粉彩紙',hex:'#F0ECEA',width:1408,height:896,hash:3549448640},
  {id:'flute',label:'裸露瓦楞紙',hex:'#A77E52',width:1184,height:1120,hash:581291932},
  {id:'kraft',label:'牛皮紙板',hex:'#BC9161',width:1120,height:1120,hash:467451098},
  {id:'worn',label:'磨舊紙箱',hex:'#B99167',width:1120,height:1120,hash:1204954094},
  // v0.6.118: a plain-weave canvas made from the engine's own weave.
  {id:'canvas',label:'帆布',hex:'#E6DDCB',width:1120,height:1120,hash:3358789333}
];
function paperTile(stock,bytes){
  const {width,height}=stock,data=new Uint8Array(bytes);
  const multiply=Math.imul;
  let hash=2166136261;
  for(let i=0;i<data.length;i++)hash=multiply(hash^data[i],16777619);
  if(data.length!==width*height||(hash>>>0)!==stock.hash)throw Error('紙材資料不完整，請重新解壓縮外掛。');
  return [{width,height,data}];
}
function paperLevel(levels,level){
  while(levels.length<=level){
    const last=levels[levels.length-1],w=last.width,d=last.data;
    const width=w/2,height=last.height/2,data=new Uint8Array(width*height);
    for(let y=0,k=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*w+x)*2;
      data[k++]=(d[i]+d[i+1]+d[i+w]+d[i+w+1]+2)>>2;
    }
    levels.push({width,height,data});
  }
  return levels[level];
}
function paperTexture(levels,scale,strength){
  if(!Number.isInteger(scale)||scale<50||scale>200||!Number.isInteger(strength)||strength<0||strength>100){
    throw Error('紙紋尺寸或強度超出範圍。');
  }
  function render({left=0,top=0,width,height,outWidth=width,outHeight=height,gray=false}){
    const sx=width/outWidth,sy=height/outHeight;
    const footprint=Math.max(sx,sy)*100/scale;
    const level=clamp(Math.floor(Math.log2(footprint)),0,5);
    // Beyond the last 32x32 average, damp residual fibres such as handmade
    // flecks. Never attenuate a native document pixel, even at 50% stock size.
    const gain=Math.min(1,32/footprint);
    const tile=paperLevel(levels,level),tw=tile.width,th=tile.height;
    const ratio=100/(scale*(1<<level));
    // Fixed pixel centres and wrapping of both neighbours also cover
    // negative half-pixel coordinates at the upper left of an enlarged sheet.
    function axis(start,step,count,period){
      const a=new Int32Array(count),b=new Int32Array(count),t=new Float32Array(count);
      for(let i=0;i<count;i++){
        const pos=(start+(i+.5)*step)*ratio-.5,base=Math.floor(pos);
        a[i]=(base+period)%period;b[i]=(a[i]+1)%period;t[i]=pos-base;
      }
      return {a,b,t};
    }
    const X=axis(left,sx,outWidth,tw),Y=axis(top,sy,outHeight,th),d=tile.data;
    const data=new Uint8Array(outWidth*outHeight*(gray?1:3)),line=gray?null:new Uint8Array(outWidth);
    // The stock repeats: a row is worked out for one repeat and copied, and
    // each row of the tile is widened once for the two rows that share it.
    const plain=sx===1&&Number.isInteger(left)&&Number.isInteger(tw*scale*(1<<level)/100)?Math.min(outWidth,tw*scale*(1<<level)/100):outWidth;
    const wide=[new Float64Array(plain),new Float64Array(plain)],kept=[-1,-1];
    const widened=(row,other)=>{
      let k=kept[0]===row?0:kept[1]===row?1:-1;
      if(k<0){
        k=kept[0]===other?1:0;kept[k]=row;const o=wide[k],at=row*tw;
        for(let x=0;x<plain;x++){const u=X.t[x];o[x]=d[at+X.a[x]]*(1-u)+d[at+X.b[x]]*u;}
      }
      return wide[k];
    };
    for(let y=0;y<outHeight;y++){
      const near=widened(Y.a[y],Y.b[y]),v=Y.t[y],far=v?widened(Y.b[y],Y.a[y]):near,o=gray?data:line,k=gray?y*outWidth:0;
      if(gain===1)for(let x=0;x<plain;x++)o[k+x]=128+(near[x]+(far[x]-near[x])*v-128)+.5;
      else for(let x=0;x<plain;x++)o[k+x]=128+(near[x]+(far[x]-near[x])*v-128)*gain+.5;
      for(let x=plain;x<outWidth;x+=plain)o.copyWithin(k+x,k,k+Math.min(plain,outWidth-x));
      if(!gray)for(let x=0,q=3*y*outWidth;x<outWidth;x++,q+=3)data[q]=data[q+1]=data[q+2]=line[x];
    }
    return {width:outWidth,height:outHeight,data};
  }
  return {strength,render};
}
// Linear Light over the fill, then Multiply the ink or ink pair.
// Composite before the fine-screen display interpolation and JPEG encoding.
function tintProof(src,opts,view,texture,frame){
  const base=rgb(opts.paper),opacity=texture.strength/100;
  const colors=new Uint8Array(256*3);
  for(let i=0;i<256;i++)for(let c=0;c<3;c++){
    const value=base[c],lit=clamp(value+2*(i-128),0,255);
    colors[3*i+c]=Math.round(value+(lit-value)*opacity);
  }
  // Bound scratch space for full-size Quick Apply. A reduced preview keeps
  // its exact sampling footprint, including the last fractional row.
  const {width=src.width,height=src.height,top=0,left=0}=view;
  const rows=frame.height===height?Math.max(1,Math.floor(1048576/frame.width)):frame.height;
  // Paper times ink, per byte pair (v0.6.179).
  const [tr,tg,tb]=[0,1,2].map(c=>{const o=new Uint8Array(65536);for(let g=0;g<256;g++){const m=colors[3*g+c];for(let v=0;v<256;v++)o[g<<8|v]=Math.round(v*m/255);}return o;}),out=frame.data;
  for(let y=0;y<frame.height;y+=rows){
    const outHeight=Math.min(rows,frame.height-y);
    const grain=texture.render({left,top:top+y,width,height:frame.height===height?outHeight:height,
      outWidth:frame.width,outHeight,gray:true}).data,n=frame.width*outHeight;
    for(let k=0,i=y*frame.width*3;k<n;k++,i+=3){
      const g=grain[k]<<8;
      out[i]=tr[g|out[i]];out[i+1]=tg[g|out[i+1]];out[i+2]=tb[g|out[i+2]];
    }
  }
  return frame;
}
function renderPreview(src,opts={},view={},texture=null){
  opts=settings(opts);
  const frame=render(src,opts,view,texture);
  if(!hasTransfer(opts)&&(opts.screen==='solid'||opts.screen==='tone'||(opts.screen!=='grain'&&opts.screen!=='threshold'&&opts.screen!=='dither'&&opts.screen!=='thermal'&&opts.screen!=='print'&&opts.screen!=='xerox'&&opts.spacing>=5)))return frame;
  const ink=rgb(opts.ink),paper=rgb(opts.paper);
  const low=texture?[0,0,0]:ink.map((v,i)=>Math.min(v,paper[i]));
  const high=texture?[255,255,255]:ink.map((v,i)=>Math.max(v,paper[i]));
  return enlargeFrame(frame,view,low,high);
}
function enlargeFrame(frame,view,low,high){
  if(!(view.displayW>frame.width && view.displayH>frame.height))return frame;
  const scale=Math.min(1,1280/Math.max(view.displayW,view.displayH));
  const w=Math.round(view.displayW*scale),h=Math.round(view.displayH*scale);
  if(w<=frame.width || h<=frame.height)return frame;
  const ax=axisWeights(frame.width,w),ay=axisWeights(frame.height,h);
  const tmp=new Float32Array(w*frame.height*3),data=new Uint8Array(w*h*3);
  for(let y=0;y<frame.height;y++)for(let x=0;x<w;x++)for(let ch=0;ch<3;ch++){
    let sum=0;
    for(let k=6*x;k<6*x+6;k++)sum+=ax.weight[k]*frame.data[3*(y*frame.width+ax.index[k])+ch];
    tmp[3*(y*w+x)+ch]=sum;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let ch=0;ch<3;ch++){
    let sum=0;
    for(let k=6*y;k<6*y+6;k++)sum+=ay.weight[k]*tmp[3*(ay.index[k]*w+x)+ch];
    data[3*(y*w+x)+ch]=clamp(Math.round(sum),low[ch],high[ch]);
  }
  return {width:w,height:h,data};
}
// Fast proof (v0.6.134). Textures, Simplify and process plates are worked
// out on every document pixel, so the overview of a 24 MP picture took 4-13
// seconds after every change. When dots and textures are large enough, the
// same look can be drawn on a whole-number reduction of the picture with
// every size divided alike: all patterns are placed by cell, so they land in
// the same places. Only the fitted overview uses it. Zoomed views and Apply
// still work on document pixels.
const proofScreens=['dot','line','hatch','circle','ray','stipple','grain','threshold','tone'];
function proofFits(input,k){
  const q=settings(input),large=(q.wearSize||100)>=100*k;
  if(!proofScreens.includes(q.screen)||q.sharpen||q.stretch)return false;
  if((q.film||q.simplify||q.impress||hasTransfer(q))&&!large)return false;
  // Threads are averaged, so they need no size of their own (v0.6.145), but
  // the paper must not print the weave a second time through Impression.
  if(q.fabric&&q.impress)return false;
  if(q.ghost&&q.ghostShift<k)return false;
  if(q.screen==='grain')return q.grainSize>=1.2*k;
  if(q.screen==='threshold')return !q.toner&&(!q.localContrast||q.localRadius>=4*k);
  if(q.wave&&q.waveLength<8*k)return false;
  return q.screen==='ray'||q.screen==='tone'||q.spacing>=4*k;
}
// How many times smaller the fitted overview may be worked out, 1 to 4.
// How far round a view a plate reads the picture, in document pixels, with
// room to spare; Infinity when every pixel depends on the ones before it, as
// where a dither hands its error on (v0.6.171).
function reach(src,input){
  const q=settings(input),size=key=>Math.abs(Number(input[key])||0);
  if((q.screen==='dither'||q.screen==='thermal')&&diffused.includes(q.ditherPattern))return Infinity;
  return Math.ceil(120+3*q.spacing+3*q.localRadius+Math.max(size('offsetX'),size('offsetY'))+size('stretch')/1000*Math.max(src.width,src.height));
}
function proofScale(src,plates,view){
  if(src.paperRect||view.left||view.top||view.width!==src.width||view.height!==src.height)return 1;
  const room=Math.max(src.width,src.height)/(1.15*Math.max(view.outWidth,view.outHeight));
  for(let k=Math.min(4,Math.floor(room));k>1;k--)if(plates.every(q=>proofFits(q,k)))return k;
  return 1;
}
function proofPlate(input,k){
  const q={...input,reduced:k};
  for(const key of ['spacing','grainSize','localRadius','wearSize','waveLength','ghostShift','offsetX','offsetY'])if(Number.isFinite(q[key]))q[key]/=k;
  if(Number.isFinite(q.ghostShift))q.ghostShift=Math.max(1,q.ghostShift);
  return q;
}
// Opacity-weighted means of k x k document pixels, kept for one reduction
// per picture. Colour outside its window equals the lightness.
const proofCache=new WeakMap();
function proofSource(src,k){
  let all=proofCache.get(src);
  if(!all)proofCache.set(src,all=new Map());
  const kept=all.get(k);
  if(kept)return kept;
  const {width:W,height:H,luma,alpha,color:c}=src,w=Math.ceil(W/k),h=Math.ceil(H/k),n=w*h;
  const l=new Uint8Array(n),a=new Uint8Array(n),data=c?new Uint8Array(3*n):null;
  // An opaque picture is a plain mean of whole numbers (v0.6.179).
  const plain=(!alpha||allSolid(alpha))&&(!c||!c.left&&!c.top&&c.width===W&&c.height===H);
  if(plain){
    a.fill(255);
    const sum=new Int32Array(4*w),d=c?c.data:null;
    for(let y=0,i=0;y<h;y++){
      sum.fill(0);const y0=y*k,y1=Math.min(H,y0+k);
      for(let v=y0;v<y1;v++)for(let x=0,u=v*W,j=3*u,o=0;x<w;x++,o+=4){
        const end=v*W+Math.min(W,x*k+k);let q=0,r=0,g=0,b=0;
        if(d)for(;u<end;u++,j+=3){q+=luma[u];r+=d[j];g+=d[j+1];b+=d[j+2];}else for(;u<end;u++)q+=luma[u];
        sum[o]+=q;sum[o+1]+=r;sum[o+2]+=g;sum[o+3]+=b;
      }
      for(let x=0,o=0;x<w;x++,i++,o+=4){
        const m=(y1-y0)*(Math.min(W,x*k+k)-x*k);l[i]=sum[o]/m+.5;
        if(d){data[3*i]=sum[o+1]/m+.5;data[3*i+1]=sum[o+2]/m+.5;data[3*i+2]=sum[o+3]/m+.5;}
      }
    }
  }
  const light=new Float64Array(w),weight=new Float64Array(w),tint=c?new Float64Array(3*w):null;
  for(let y=plain?h:0;y<h;y++){
    light.fill(0);weight.fill(0);if(tint)tint.fill(0);
    const y1=Math.min(H,y*k+k),rows=y1-y*k;
    for(let v=y*k;v<y1;v++){
      const row=v*W,inside=c&&v>=c.top&&v<c.top+c.height;
      for(let x=0,u=0;x<w;x++)for(const end=Math.min(W,x*k+k);u<end;u++){
        const i=row+u,o=alpha?alpha[i]:255;
        if(!o)continue;
        weight[x]+=o;light[x]+=o*luma[i];
        if(c){
          const j=inside&&u>=c.left&&u<c.left+c.width?3*((v-c.top)*c.width+u-c.left):-1;
          if(j<0){const g=o*luma[i];tint[3*x]+=g;tint[3*x+1]+=g;tint[3*x+2]+=g;}
          else{tint[3*x]+=o*c.data[j];tint[3*x+1]+=o*c.data[j+1];tint[3*x+2]+=o*c.data[j+2];}
        }
      }
    }
    for(let x=0,i=y*w;x<w;x++,i++){
      if(!weight[x])continue;
      l[i]=Math.round(light[x]/weight[x]);a[i]=Math.max(1,Math.round(weight[x]/(rows*(Math.min(W,x*k+k)-x*k))));
      if(c)for(let q=0;q<3;q++)data[3*i+q]=Math.round(tint[3*x+q]/weight[x]);
    }
  }
  const out={mode:src.mode,width:w,height:h,luma:l,alpha:alpha?a:src.alpha,...(c?{color:{left:0,top:0,width:w,height:h,data}}:{})};
  if(all.size>=4)all.delete(all.keys().next().value);
  all.set(k,out);
  return out;
}
// Enlarge a reduced picture k times into part of a full-size plane, smoothly
// (v0.6.179). of is the number of bytes a pixel has.
function enlargeInto(from,w,h,k,of,to,W,x0,y0,x1,y1){
  const n=x1-x0,A=new Int32Array(n),B=new Int32Array(n),T=new Int32Array(n);
  for(let x=0;x<n;x++){const u=clamp((x0+x+.5)/k-.5,0,w-1);A[x]=of*Math.floor(u);B[x]=of*Math.min(w-1,Math.floor(u)+1);T[x]=Math.round(256*(u-Math.floor(u)));}
  for(let y=y0;y<y1;y++){
    const v=clamp((y+.5)/k-.5,0,h-1),j=Math.floor(v),t=Math.round(256*(v-j)),a=of*w*j,b=of*w*Math.min(h-1,j+1);
    for(let x=0,o=of*(y*W+x0);x<n;x++)for(let c=0,q=A[x],r=B[x],s=T[x];c<of;c++,o++,q++,r++)
      to[o]=(from[a+q]*(256-s)+from[a+r]*s)*(256-t)+(from[b+q]*(256-s)+from[b+r]*s)*t+32768>>16;
  }
}
// The paper keeps its document size: read it at the matching place.
function proofTexture(texture,k){
  return texture&&{strength:texture.strength,render:({left=0,top=0,width,height,outWidth=width,outHeight=height,gray=false})=>
    texture.render({left:left*k,top:top*k,width:width*k,height:height*k,outWidth,outHeight,gray})};
}
// tinted (v0.6.134): the picture in its own colours, for Four Color.
function original(src,view,tinted=false){
  const {left=0,top=0,width=src.width,height=src.height,outWidth=width,outHeight=height}=view||{};
  const w=Math.round(outWidth),h=Math.round(outHeight),data=new Uint8Array(w*h*3),c=tinted?src.color:null;
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=3){
    const px=left+(x+.5)*width/w,py=top+(y+.5)*height/h,v=Math.round(sample(src,px,py)*255);
    data[k]=data[k+1]=data[k+2]=v;
    if(!c)continue;
    // The nearest pixel's colour, moved to the smoothly sampled lightness.
    const X=Math.floor(clamp(px,0,src.width-1)),Y=Math.floor(clamp(py,0,src.height-1)),i=Y*src.width+X;
    if(X<c.left||Y<c.top||X>=c.left+c.width||Y>=c.top+c.height||(src.alpha&&!src.alpha[i]))continue;
    const j=3*((Y-c.top)*c.width+X-c.left);
    for(let q=0;q<3;q++)data[k+q]=clamp(c.data[j+q]+v-src.luma[i],0,255);
  }
  return {data,width:w,height:h};
}
// Bounds are exclusive on the right and bottom. Ignore transparent padding,
// including rows where the selected layer has no pixels at all.
function inkBounds(alpha,width,height,second=null,third=null,fourth=null){
  function empty(i){return !alpha[i]&&!(second&&second[i])&&!(third&&third[i])&&!(fourth&&fourth[i]);}
  let left=width,top=height,right=0,bottom=0;
  for(let y=0;y<height;y++){
    const row=y*width;
    let x=0;
    while(x<width&&empty(row+x))x++;
    if(x===width)continue;
    left=Math.min(left,x);
    top=Math.min(top,y);
    bottom=y+1;
    x=width;
    while(empty(row+x-1))x--;
    right=Math.max(right,x);
  }
  if(right<=left)throw Error('沒有可輸出的油墨，請檢查素材、濃度或製版方式。');
  return {left,top,width:right-left,height:bottom-top};
}
// The sheet follows the original layer's occupied rectangle, including
// faint and white pixels. Its holes are paper, not holes in the sheet.
// Keep the rendering grid and all source planes in document coordinates.
function layerPaper(src){
  if(!src.alpha||src.alpha.length!==src.width*src.height)throw Error('無法確認來源圖層範圍。');
  const rect=inkBounds(src.alpha,src.width,src.height);
  if(rect.width===src.width&&rect.height===src.height)return src;
  return {...src,paperRect:rect};
}
// A merged sheet uses the same verified, offset RGBA write as clear ink.
// The crop was rendered directly at document resolution, with no resampling.
function paperPixels(frame,rect){
  const {width,height}=rect;
  if(frame.width!==width||frame.height!==height||frame.data.length!==width*height*3)throw Error('紙張輸出範圍不符。');
  const data=new Uint8Array(width*height*4);
  for(let i=0,k=0;i<frame.data.length;){
    data[k++]=frame.data[i++];data[k++]=frame.data[i++];data[k++]=frame.data[i++];data[k++]=255;
  }
  return {...rect,data,components:4,screen:frame.screen};
}
// JPEG has no alpha. Mark only the uncovered part of a proof, in the
// current navigator window. Never put the checks in the output pixels.
function paperProof(frame,rect,view,overflow=null){
  const sx=view.width/frame.width,sy=view.height/frame.height;
  const edge=(v,start,step,limit)=>clamp(Math.ceil((v-start)/step-.5),0,limit);
  const x0=edge(rect.left,view.left,sx,frame.width),x1=edge(rect.left+rect.width,view.left,sx,frame.width);
  const y0=edge(rect.top,view.top,sy,frame.height),y1=edge(rect.top+rect.height,view.top,sy,frame.height);
  for(let y=0;y<frame.height;y++){
    const inside=y>=y0&&y<y1;
    for(let x=0;x<frame.width;x++){
      if(inside&&x>=x0&&x<x1){x=x1-1;continue;}
      const i=3*(y*frame.width+x),v=((x>>3)^(y>>3))&1?184:210;
      // A shifted independent ink can still print past the shared sheet.
      if(overflow){
        for(let c=0;c<3;c++)frame.data[i+c]=Math.round(v*overflow.data[i+c]/255);
      }else frame.data[i]=frame.data[i+1]=frame.data[i+2]=v;
    }
  }
}
// An editable print is trimmed to the same edges as a merged print.
// Shared ink plates are independent of Apply Paper and never pass here.
function trimPlate(frame,rect){
  const {left,top,width,height}=rect,stride=frame.width;
  frame.data.fill(0,0,top*stride);
  for(let row=top*stride;row<(top+height)*stride;row+=stride){
    frame.data.fill(0,row,row+left);
    frame.data.fill(0,row+left+width,row+stride);
  }
  frame.data.fill(0,(top+height)*stride);
  return frame;
}
// Keep the document origin for screen sampling. Only allocate RGBA for the
// painted rectangle. The mask already includes source opacity exactly once.
function renderPixelInk(src,opts={}){
  return rasterPlate(src,opts,0,0);
}
function rasterPlate(src,opts,dx,dy){
  if(!src||src.mode!=='layer'||!src.alpha||src.alpha.length!==src.width*src.height){
    throw Error('透明墨版需要來源圖層的透明度。');
  }
  const p=settings(opts),[red,green,blue]=rgb(p.ink);
  if(stretch(p.stretch))return stretchedPlate(src,p,dx,dy,red,green,blue);
  const bounds=inkBounds(src.alpha,src.width,src.height);
  const footprint=hasTransfer(p)?expandRect(bounds,src,transferPad(p)):bounds;
  const input=dx||dy?intersection(footprint,{left:-dx,top:-dy,width:src.width,height:src.height}):footprint;
  if(!input)throw Error('偏移後整版超出畫布，請調整 X 或 Y。');
  const solid=p.screen==='solid'&&!hasTransfer(p);
  const alpha=solid?src.alpha:renderScreen(src,p,input,true).data;
  const rect=solid?input:inkBounds(alpha,input.width,input.height);
  const {width,height}=rect,stride=solid?src.width:input.width;
  const data=new Uint8Array(width*height*4);
  for(let y=0,k=0;y<height;y++){
    let i=(rect.top+y)*stride+rect.left;
    for(let x=0;x<width;x++,i++,k+=4){
      if(!alpha[i])continue;
      data[k]=red; data[k+1]=green; data[k+2]=blue; data[k+3]=alpha[i];
    }
  }
  return {width,height,left:dx+rect.left+(solid?0:input.left),top:dy+rect.top+(solid?0:input.top),
    screen:p.screen,data};
}
// A stretched transparent plate is resampled on the canvas, so build the
// registered mask first and crop it to the printed pixels.
function stretchedPlate(src,p,dx,dy,red,green,blue){
  const full={left:0,top:0,width:src.width,height:src.height};
  const mask=translateMask(src,{...p,offsetX:dx,offsetY:dy},full,rect=>renderScreen(src,p,rect,true)).data;
  const rect=inkBounds(mask,src.width,src.height),{width,height}=rect;
  const data=new Uint8Array(width*height*4);
  for(let y=0,k=0;y<height;y++){
    let i=(rect.top+y)*src.width+rect.left;
    for(let x=0;x<width;x++,i++,k+=4){
      if(!mask[i])continue;
      data[k]=red;data[k+1]=green;data[k+2]=blue;data[k+3]=mask[i];
    }
  }
  return {width,height,left:rect.left,top:rect.top,screen:p.screen,data};
}
function offset(value){
  const n=Number(value);
  return Number.isFinite(n)?clamp(Math.round(n),-64,64)||0:0;
}
// Paper stretch in tenths of a percent, -20 to 20. A plate printed on a
// sheet that grew or shrank between passes lands wider or narrower about the
// document's vertical centre line.
function stretch(value){
  const n=Number(value);
  return Number.isFinite(n)?clamp(Math.round(n),-20,20)||0:0;
}
function intersection(a,b){
  const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top);
  const width=Math.min(a.left+a.width,b.left+b.width)-left;
  const height=Math.min(a.top+a.height,b.top+b.height)-top;
  return width>0&&height>0?{left,top,width,height}:null;
}
// Shift finished coverage, not the screen origin or the paper. A zoom crop
// samples a translated source window, with the bleed halo supplied as usual.
// Each output column takes the nearest plate column, scaled about the centre
// and then offset. Columns depend only on document X, so crops agree.
function stretchColumns(src,p,left,width,dx){
  const f=1+stretch(p.stretch)/1000,cx=src.width/2,cols=new Int32Array(width);
  for(let x=0;x<width;x++)cols[x]=Math.round(cx+(left+x+.5-cx)/f-.5)-dx;
  return cols;
}
function stretchMask(src,p,view,renderRect,dx,dy){
  const {left,top,width,height}=view;
  const cols=stretchColumns(src,p,left,width,dx);
  const mask={width,height,data:new Uint8Array(width*height)};
  const lo=cols[0],hi=cols[width-1];
  const rect=intersection({left:lo,top:top-dy,width:hi-lo+1,height},{left:0,top:0,width:src.width,height:src.height});
  if(!rect)return mask;
  const plate=renderRect(rect).data,right=rect.left+rect.width;
  for(let y=0;y<height;y++){
    const sy=top-dy+y-rect.top;
    if(sy<0||sy>=rect.height)continue;
    for(let x=0,row=sy*rect.width-rect.left,k=y*width;x<width;x++,k++){
      const c=cols[x];
      if(c>=rect.left&&c<right)mask.data[k]=plate[row+c];
    }
  }
  return mask;
}
// Impression (v0.6.119): a letterpress forme pushes the paper down. The
// paper grain picks up a relief from the plate's own coverage, lit from the
// upper left: a shadow where the paper falls away to the upper left of the
// ink, a highlight to the lower right. It changes only the paper texture,
// so it shows on the Paper Texture layer, never on an ink plate, and needs
// a paper stock. Reduced views skip it, like the finest paper fibres.
function impressTexture(texture,src,opts){
  const p=settings(opts),amount=p.impress/100*70,near=wetStep(p),far=Math.round(2*zoomOf(p));
  if(!texture||!amount)return texture;
  function render(view){
    const frame=texture.render(view);
    const {left=0,top=0,width,height,outWidth=width,outHeight=height}=view;
    const sx=width/outWidth,sy=height/outHeight;
    // A larger Texture Size widens the bevel, so a reduced proof can show it.
    if(sx>near||sy>near)return frame;
    const wl=Math.max(0,Math.floor(left)-far),wt=Math.max(0,Math.floor(top)-far);
    const wr=Math.min(src.width,Math.ceil(left+width)+far),wb=Math.min(src.height,Math.ceil(top+height)+far);
    if(wr<=wl||wb<=wt)return frame;
    const ww=wr-wl,m=registeredMask(src,p,{left:wl,top:wt,width:ww,height:wb-wt}).data;
    const C=(X,Y)=>X>=wl&&Y>=wt&&X<wr&&Y<wb?m[(Y-wt)*ww+X-wl]:0,d=frame.data,k=amount/765;
    const wideStep=view.gray?1:3;
    for(let j=0,o=0;j<outHeight;j++){
      const Y=Math.floor(top+(j+.5)*sy);
      for(let i=0;i<outWidth;i++,o+=wideStep){
        const X=Math.floor(left+(i+.5)*sx);
        const relief=C(X-far,Y-far)+C(X-near,Y-far)+C(X-far,Y-near)-C(X+far,Y+far)-C(X+near,Y+far)-C(X+far,Y+near);
        if(!relief)continue;
        const v=clamp(Math.round(d[o]+relief*k),0,255);
        if(wideStep===1)d[o]=v;else d[o]=d[o+1]=d[o+2]=v;
      }
    }
    return frame;
  }
  return {strength:texture.strength,render};
}
function registeredMask(src,p,view){
  return translateMask(src,p,view,rect=>renderScreen(src,p,rect,true));
}
function translateMask(src,p,view,renderRect){
  const dx=offset(p.offsetX),dy=offset(p.offsetY);
  if(stretch(p.stretch))return stretchMask(src,p,view,renderRect,dx,dy);
  if(!dx&&!dy)return renderRect(view);
  const {left,top,width,height}=view;
  const window={left:left-dx,top:top-dy,width,height};
  const rect=intersection(window,{left:0,top:0,width:src.width,height:src.height});
  const rendered=rect&&renderRect(rect);
  if(rect&&rect.width===width&&rect.height===height)return rendered;
  const mask={width,height,data:new Uint8Array(width*height)};
  if(!rect)return mask;
  const start=(rect.top-window.top)*width+rect.left-window.left;
  for(let row=0;row<rect.height;row++){
    const first=row*rect.width;
    mask.data.set(rendered.data.subarray(first,first+rect.width),start+row*width);
  }
  return mask;
}
// Two tonal interpretations of one layer. A lays down warmer midtones,
// B concentrates in shadows. Do not quantize or flatten the source first.
function pairDefaults(){
  return [
    settings({offsetX:0,offsetY:0,stretch:0,ink:'#F47014',angle:15,gamma:68,density:92}),
    settings({offsetX:0,offsetY:0,stretch:0,ink:'#254E89',angle:75,gamma:160,density:96})
  ];
}
// Two-color styles from the stencil ink chips. Each call returns fresh,
// independent plates; Classic is the original orange and blue pair.
const pairStyles={
  Pop:[['#FF48B0',80,95,5,0],['#0078BF',140,95,5,1]],
  Sunset:[['#FFB511',60,100,6,0],['#F15060',150,92,6,0]],
  Mint:[['#00838A',75,90,5.5,0],['#765BA7',155,94,5.5,0]],
  // Misprint pulls the top plate off register down and to the right, so a
  // vermilion rim and a blue rim show along every edge like a cheap press.
  Misprint:[['#F15060',70,96,6,0,0],['#0078BF',150,92,6,4,3]]
};
function pairPreset(name='Classic'){
  const plates=pairDefaults();
  if(name==='Classic')return plates;
  const style=pairStyles[name];
  if(!style)throw Error('未知的雙色預設。');
  plates.forEach((p,i)=>{const [ink,gamma,density,spacing,offsetX,offsetY=0]=style[i];Object.assign(p,{ink,gamma,density,spacing,offsetX,offsetY});});
  return plates;
}
// Each plate is a dot screen unless it asks for lines or FM grain. Grain
// plates shift their seed by plate so two plates never share one pattern.
const plateScreens=['dot','line','grain','stipple','circle','ray','hatch','dither','threshold','tone'];
function plateSettings(p,index){
  const screen=plateScreens.includes(p.screen)?p.screen:'dot';
  const q=settings({...p,screen});
  if(screen==='grain')q.seed=(q.seed+index*37-1)%999+1;
  // Stipple plates shift their seed the same way, so equal seeds never
  // stack every plate's dots on the same cells.
  if(screen==='stipple')q.stippleSeed=(q.stippleSeed+index*37-1)%999+1;
  // Threshold plates (v0.6.127) cut each plate at its own level, so two
  // plates make three flat tones; toner speckle shifts by plate the same way.
  if(screen==='threshold')q.tonerSeed=(q.tonerSeed+index*37-1)%999+1;
  // Concentric plates have no screen angle, so the plate angle shifts the
  // rings outwards instead: 180 degrees is one full spacing. The default
  // CMYK angles then put every ink on its own ring.
  if(screen==='circle')q.ringPhase=q.angle/180;
  // Dither plates shift the threshold tile per plate, so equal tones do not
  // print every ink on the same pixels. Preserve the existing blue-noise
  // fallback for the three row-based diffusers. Riemersma gets a complete
  // separation and a different Hilbert traversal on each plate.
  if(screen==='dither'){
    q.ditherShift=index;
    if(q.ditherPattern==='atkinson'||q.ditherPattern==='floyd'||q.ditherPattern==='stucki')q.ditherPattern='blue';
  }
  return q;
}
function pairSettings(plates){
  if(!Array.isArray(plates)||plates.length!==2)throw Error('需要兩個墨版。');
  return plates.map((p,i)=>plateSettings({...p,offsetX:offset(p.offsetX),offsetY:offset(p.offsetY),stretch:stretch(p.stretch),paper:'#FFFFFF'},i));
}
function renderPairPlates(src,plates,pixel){
  return pairSettings(plates).map((p,i)=>{
    try{
      const result=pixel?rasterPlate(src,p,p.offsetX,p.offsetY):
        registeredMask(src,p,{left:0,top:0,width:src.width,height:src.height});
      if(!pixel&&(p.offsetX||p.offsetY||p.stretch)&&!result.data.some(Boolean)){
        throw Error('偏移後沒有可輸出的油墨，請調整 X、Y 或濃度。');
      }
      return {ink:p.ink,result};
    }catch(err){
      throw Error('Ink '+(i?'B':'A')+' / '+err.message+((p.offsetX||p.offsetY||p.stretch)?' 可先將偏移歸零。':''));
    }
  });
}
// One straight-alpha layer for paperless Quick Apply. Overlap contributes
// the product of both ink colors. Transparent margins stay outside the crop.
function renderClearPair(src,plates){
  const [a,b]=renderPairPlates(src,plates,false);
  const A=a.result.data,B=b.result.data,first=rgb(a.ink),second=rgb(b.ink);
  const rect=inkBounds(A,src.width,src.height,B);
  const data=new Uint8Array(rect.width*rect.height*4);
  for(let y=0,k=0;y<rect.height;y++){
    let i=(rect.top+y)*src.width+rect.left;
    for(let x=0;x<rect.width;x++,i++,k+=4){
      if(!A[i]&&!B[i])continue;
      const both=A[i]*B[i]/255,alpha=A[i]+B[i]-both;
      for(let c=0;c<3;c++){
        const mixed=(A[i]-both)*first[c]+(B[i]-both)*second[c]+both*first[c]*second[c]/255;
        data[k+c]=Math.round(mixed/alpha);
      }
      data[k+3]=Math.round(alpha);
    }
  }
  return {...rect,data,screen:'pair'};
}
// The box of pixels where any of several same-sized masks holds ink,
// or null when all are empty.
function maskBox(masks,width,height){
  let x0=width,x1=0,y0=height,y1=0;
  const any=i=>{for(const m of masks)if(m[i])return true;return false;};
  for(let y=0;y<height;y++){
    const row=y*width;let a=-1;
    for(let x=0;x<width;x++)if(any(row+x)){a=x;break;}
    if(a<0)continue;
    let b=a;for(let x=width-1;x>a;x--)if(any(row+x)){b=x;break;}
    if(a<x0)x0=a;if(b+1>x1)x1=b+1;if(y<y0)y0=y;if(y+1>y1)y1=y+1;
  }
  return x1>x0?{x0,x1,y0,y1}:null;
}
// Reduced proofs average each output pixel's footprint. Flag output rows or
// columns whose whole, unclipped footprint lies outside [lo, hi): with no
// ink there the average is exactly bare paper, whatever the other axis.
function bareFootprints(count,scale,size,lo,hi){
  const bare=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const a=i*scale,b=(i+1)*scale;
    if(b<=size&&(Math.ceil(b)<=lo||Math.floor(a)>=hi))bare[i]=1;
  }
  return bare;
}
// The average colour under every pixel of a reduced proof (v0.6.179). The
// footprint is a rectangle, so each row is reduced along itself once and the
// rows are then added up. fill(v,R,G,B) hands over the colours of one row.
function averaged(width,height,w,h,fill,data,[br,bg,bb]=[255,255,255]){
  const sx=width/w,sy=height/h,{min,max,floor,ceil,round}=Math;
  const from=new Int32Array(w+1),part=[];
  for(let col=0;col<w;col++){
    const x0=col*sx,x1=min(width,(col+1)*sx);from[col]=part.length;
    for(let u=floor(x0);u<ceil(x1);u++)part.push(min(x1,u+1)-max(x0,u));
  }
  from[w]=part.length;
  const share=Float64Array.from(part),R=new Float64Array(width),G=new Float64Array(width),B=new Float64Array(width),row=new Float64Array(3*w),sum=new Float64Array(3*w);
  let kept=-1;const area=sx*sy;
  for(let y=0,k=0;y<h;y++){
    const y0=y*sy,y1=min(height,(y+1)*sy);sum.fill(0);
    for(let v=floor(y0);v<ceil(y1);v++){
      if(kept!==v){
        kept=v;fill(v,R,G,B);
        for(let col=0,o=0;col<w;col++,o+=3){
          let r=0,g=0,b=0;
          for(let q=from[col],end=from[col+1],u=floor(col*sx);q<end;q++,u++){const f=share[q];r+=f*R[u];g+=f*G[u];b+=f*B[u];}
          row[o]=r;row[o+1]=g;row[o+2]=b;
        }
      }
      const dy=min(y1,v+1)-max(y0,v);
      for(let o=0;o<sum.length;o++)sum[o]+=dy*row[o];
    }
    for(let o=0;o<sum.length;o+=3){data[k++]=round(br*sum[o]/area);data[k++]=round(bg*sum[o+1]/area);data[k++]=round(bb*sum[o+2]/area);}
  }
  return data;
}
// Lay two or four plates over each other at full size (v0.6.179). Dots are
// open or solid nearly everywhere, so four pixels are looked at together: as
// long as they repeat the inks before them, their twelve bytes are written as
// three words. mix(c,m,y,k,out) gives the colour of one set of inks.
function overprinted(plates,data,mix){
  const four=plates.length===4,[C,M]=plates,Y=four?plates[2]:null,K=four?plates[3]:null,n=C.length,m=n>>2;
  const words=a=>a.byteOffset&3?new Int32Array(Uint8Array.from(a).buffer,0,m):new Int32Array(a.buffer,a.byteOffset,m);
  const c4=words(C),m4=words(M),y4=four?words(Y):null,k4=four?words(K):null,out=new Int32Array(data.buffer,data.byteOffset,Math.floor(data.length/4));
  const o=[0,0,0],spread=new Uint8Array(12),wide=new Int32Array(spread.buffer);
  let was=-1,first=true,wc=0,wm=0,wy=0,wk=0,whole=false,r=0,g=0,b=0,w0=0,w1=0,w2=0;
  const one=i=>{
    const y=four?Y[i]:0,k=four?K[i]:0,key=C[i]|M[i]<<8|y<<16|k<<24;
    if(first||key!==was){first=false;was=key;mix(C[i],M[i],y,k,o);r=o[0];g=o[1];b=o[2];whole=false;}
    const j=3*i;data[j]=r;data[j+1]=g;data[j+2]=b;
  };
  for(let q=0,j=0;q<m;q++,j+=3){
    const c=c4[q],a=m4[q],y=four?y4[q]:0,k=four?k4[q]:0;
    if(whole&&c===wc&&a===wm&&y===wy&&k===wk){out[j]=w0;out[j+1]=w1;out[j+2]=w2;continue;}
    const i=q<<2;one(i);
    // Four alike: keep their colour as words.
    const even=v=>v===Math.imul(v&255,0x01010101);
    if(even(c)&&even(a)&&even(y)&&even(k)){
      wc=c;wm=a;wy=y;wk=k;for(let z=0;z<12;z+=3){spread[z]=r;spread[z+1]=g;spread[z+2]=b;}
      w0=wide[0];w1=wide[1];w2=wide[2];whole=true;out[j]=w0;out[j+1]=w1;out[j+2]=w2;
    }else{one(i+1);one(i+2);one(i+3);}
  }
  for(let i=m<<2;i<n;i++)one(i);
}
function multiplyTable(color){
  const table=new Float64Array(768);
  for(let i=0;i<256;i++)for(let c=0;c<3;c++)table[i*3+c]=1+(color[c]/255-1)*(i/255);
  return table;
}
// Average the product over each footprint. Multiplying separately reduced
// plates loses dot overlap. Work from two single-byte masks, without a
// document-sized RGB intermediate for a reduced proof.
// Plates whose overview can be drawn straight at a small size.
const coarseScreens=['dot','line','hatch','circle','ray','stipple'];
function coarsePlate(q){return coarseScreens.includes(q.screen)&&!hasTransfer(q)&&!stretch(q.stretch);}
function renderPair(src,plates,view={},paper='#FFFFFF',texture=null){
  const [a,b]=pairSettings(plates);
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const w=view.outWidth||width,h=view.outHeight||height;
  const data=new Uint8Array(w*h*3),sx=width/w,sy=height/h;
  const first=rgb(a.ink),second=rgb(b.ink),base=rgb(texture?'#FFFFFF':paper);
  const factors=[first,second].map(multiplyTable);
  const [f,g]=factors,{min,max,round,ceil,floor}=Math;
  // A coarse overview renders both plates straight at the output size, where
  // dots fall to local tone, instead of reducing full-resolution plates.
  if(view.coarse&&w<width&&h<height&&[a,b].every(coarsePlate)){
    const [A,B]=[a,b].map(q=>renderScreen(src,q,{left:left-offset(q.offsetX),top:top-offset(q.offsetY),width,height,outWidth:w,outHeight:h},true).data);
    for(let i=0,k=0;i<w*h;i++){
      const j=3*A[i],l=3*B[i];
      for(let c=0;c<3;c++)data[k++]=round(base[c]*f[j+c]*g[l+c]);
    }
    const frame={screen:'pair',width:w,height:h,data};
    if(texture)tintProof(src,{paper},view,texture,frame);
    return frame;
  }
  const rect={left,top,width,height};
  const A=registeredMask(src,a,rect).data,B=registeredMask(src,b,rect).data;
  if(w===width&&h===height){
    overprinted([A,B],data,(j,l,_,__,o)=>{
      j*=3;l*=3;o[0]=round(base[0]*f[j]*g[l]);o[1]=round(base[1]*f[j+1]*g[l+1]);o[2]=round(base[2]*f[j+2]*g[l+2]);
    });
  }else averaged(width,height,w,h,(row,R,G,Q)=>{
    let was=0,r=1,v=1,z=1;
    for(let u=0,i=row*width;u<width;u++,i++){
      const key=A[i]|B[i]<<8;
      if(key!==was){was=key;const j=3*A[i],l=3*B[i];r=f[j]*g[l];v=f[j+1]*g[l+1];z=f[j+2]*g[l+2];}
      R[u]=r;G[u]=v;Q[u]=z;
    }
  },data,base);
  const frame={screen:'pair',width:w,height:h,data};
  if(texture)tintProof(src,{paper},view,texture,frame);
  return enlargeFrame(frame,view,[0,0,0],[255,255,255]);
}

// A three-stop RGB gradient. The same three masks drive both the proof and
// independent Normal fills. The midpoint is an input brightness, in percent.
function gradientDefaults(){
  return {colors:['#20394A','#D56745','#F3E9CC'],midpoint:50,levels:3,grain:0,seed:1,blackPoint:0,whitePoint:255,sharpen:0,fold:0,foldLayout:'cross',foldShift:0,torn:0,pins:0,punch:0,dogEar:0,tape:0,marks:0,thumb:0,sun:0,stain:0,mottle:0,dropout:0,sheetSeed:0};
}
function gradientSettings(input={}){
  const p=gradientDefaults();
  for(const [key,lo,hi] of [['midpoint',5,95],['grain',0,100],['seed',1,999],['blackPoint',0,250],['whitePoint',5,255],['sharpen',-50,100],['fold',0,100],['foldShift',-25,25],['torn',0,100],['pins',0,100],['punch',0,100],['dogEar',0,100],['tape',0,100],['marks',0,100],['thumb',0,100],['sun',0,100],['stain',0,100],['mottle',0,100],['dropout',0,100],['sheetSeed',0,999]]){
    const n=Number(input[key]);
    if(Number.isFinite(n))p[key]=clamp(Math.round(n),lo,hi);
  }
  if(p.whitePoint<p.blackPoint+5)p.whitePoint=p.blackPoint+5;
  if([3,5,9,256].includes(input.levels))p.levels=input.levels;
  if(foldLayouts.includes(input.foldLayout))p.foldLayout=input.foldLayout;
  p.colors=p.colors.map((v,i)=>/^#[0-9a-f]{6}$/i.test(input.colors?.[i])?input.colors[i].toUpperCase():v);
  return p;
}
function gradientMasks(src,input,view={}){
  if(!fieldHold)fieldGen++;
  const p=gradientSettings(input);
  if(!src||!src.luma||src.luma.length!==src.width*src.height||
    (src.alpha&&src.alpha.length!==src.luma.length))throw Error('漸層對應的來源尺寸不符。');
  // Sharpen or soften the source, then stretch it between the black and
  // white points, exactly as the screens do before their tone steps.
  if(p.sharpen)src=sharpened(src,p.sharpen);
  const black=p.blackPoint,white=p.whitePoint,stretched=black||white<255;
  const {left=0,top=0,width=src.width,height=src.height}=view;
  const results=p.colors.map(ink=>({ink,result:{screen:'gradient',width,height,data:new Uint8Array(width*height)}}));
  const planes=results.map(({result})=>result.data);
  const mid=Math.round(255*p.midpoint/100),positions=new Uint16Array(256);
  for(let l=0;l<256;l++){
    const v=stretched?clamp((l-black)*255/(white-black),0,255):l;
    const pos=v<=mid?v/mid:1+(v-mid)/(255-mid);
    const steps=p.levels-1;
    positions[l]=p.levels===256?Math.round(pos*128):Math.round(pos*steps/2)*(256/steps);
  }
  let field=null;
  // A fold, torn edge, mottle or dropout marks the whole sheet: it lowers
  // the source alpha before the stops split it, so the three fills still
  // add up to the marked alpha.
  // The marks are built a band of rows at a time (v0.6.36).
  const sheet={fold:p.fold,foldLayout:p.foldLayout,foldShift:p.foldShift,torn:p.torn,pins:p.pins,punch:p.punch,dogEar:p.dogEar,tape:p.tape,marks:p.marks,thumb:p.thumb,sun:p.sun,stain:p.stain,mottle:p.mottle,dropout:p.dropout,inkSeed:1,sheetSeed:p.sheetSeed};
  const marked=p.fold||p.torn||p.pins||p.punch||p.dogEar||p.tape||p.marks||p.thumb||p.sun||p.stain||p.mottle||p.dropout,band=Math.max(1,Math.floor(262144/width));
  let crease=null,wear=null,proof=null,clear=null,start=0;
  const round=Math.round,min=Math.min,max=Math.max;
  // Transparent pixels stay empty, so visit and mark only the box of the
  // window that holds opaque pixels (v0.6.87; the same bytes).
  let x0=0,x1=width,y0=0,y1=height;
  if(src.alpha){
    x0=width;x1=0;y0=height;y1=0;
    for(let y=0;y<height;y++){
      const row=(y+top)*src.width+left;let a=-1;
      for(let x=0;x<width;x++)if(src.alpha[row+x]){a=x;break;}
      if(a<0)continue;
      let b=a;for(let x=width-1;x>a;x--)if(src.alpha[row+x]){b=x;break;}
      if(a<x0)x0=a;if(b+1>x1)x1=b+1;if(y<y0)y0=y;if(y+1>y1)y1=y+1;
    }
  }
  const bw=Math.max(1,x1-x0),bandBox=Math.max(1,Math.floor(262144/bw));
  // Grain on a small layer: unless the overview's field is already cached,
  // build it over the opaque box only; it is anchored to the document, so
  // the values are the same (v0.6.88).
  if(p.grain&&x1>x0){
    const gp={grainSize:2.2,seed:p.seed+4507},whole=!x0&&!y0&&x1===width&&y1===height;
    if(whole||grainCached(src,gp))field=screenRanks(src,gp,view);
    else field={ranks:grainField(left+x0,top+y0,bw,y1-y0,gp),cached:false,box:true};
  }
  for(let y=y0;y<y1;y++){
    if(marked&&(y-y0)%bandBox===0){
      const rows=Math.min(bandBox,y1-y);start=y;
      crease=p.fold||p.torn||p.pins||p.punch||p.dogEar||p.tape?new Float32Array(bw*rows):null;
      if(p.fold)foldCrease(crease,left+x0,top+y,bw,rows,src,sheet);
      if(p.torn||p.pins||p.punch||p.dogEar||p.tape)cutEdge(crease,left+x0,top+y,bw,rows,src,sheet);
      wear=sheetWear(left+x0,top+y,bw,rows,sheet,src);
      if(p.marks||p.thumb){proof=new Float32Array(bw*rows);clear=new Float32Array(bw*rows);inkOver(proof,clear,left+x0,top+y,bw,rows,src,sheet,-2);}
    }
    let i=(y+top)*src.width+left+x0,k=y*width+x0;
    for(let x=x0;x<x1;x++,i++,k++){
      let a=src.alpha?src.alpha[i]:255;
      const m=(y-start)*bw+x-x0;
      if(wear)a=min(255,round(a*wear[m]*(crease?1-crease[m]:1)));
      else if(crease&&crease[m])a=round(a*(1-crease[m]));
      let ink=0;
      // Proof marks (v0.6.67): paper around them, the first stop on them.
      if(proof&&clear[m]&&a){ink=proof[m];a=round(a*(1-clear[m])+255*ink);}
      if(!a)continue;
      let v=positions[src.luma[i]];
      // Add grain after posterization. Ground the noise in document pixels.
      if(field)v=min(256,max(0,v+round((field.ranks[field.box?(y-y0)*bw+x-x0:field.cached?i:k]-127.5)*p.grain/200)));
      if(ink)v=round(v*(1-ink));
      const lo=v<128?0:1,upper=round(a*(v-lo*128)/128);
      planes[lo+1][k]=upper;
      // Source-over: upper + lower * (1 - upper) must equal source alpha.
      if(upper<a)planes[lo][k]=round(255*(a-upper)/(255-upper));
    }
  }
  return results;
}
// Color plates share a document-anchored sheet. Gradient stops first
// composite in Normal mode, then the whole illustration multiplies the paper.
function finishColor(src,view,frame,sheet){
  if(sheet&&!sheet.clear){
    if(sheet.texture)tintProof(src,{paper:sheet.hex},view,sheet.texture,frame);
    else if(sheet.hex!=='#FFFFFF'){
      const color=rgb(sheet.hex);
      for(let i=0;i<frame.data.length;i+=3){
        for(let c=0;c<3;c++)frame.data[i+c]=Math.round(frame.data[i+c]*color[c]/255);
      }
    }
  }
  return enlargeFrame(frame,view,[0,0,0],[255,255,255]);
}
function renderGradient(src,input,view={},sheet=null){
  const planes=gradientMasks(src,input,view);
  const {width,height}=planes[0].result;
  const w=view.outWidth||width,h=view.outHeight||height;
  const colors=planes.map(plane=>rgb(plane.ink)),masks=planes.map(plane=>plane.result.data);
  const data=new Uint8Array(w*h*3),sx=width/w,sy=height/h;
  const {min,max,floor,ceil,round}=Math;
  // Accumulate premultiplied RGB over white. Do not posterize averaged
  // luminance, which would erase small shapes before thresholding.
  const table=colors.map(rgb=>rgb.map(v=>v/255));
  const [dark,mid,light]=table;
  const reduced=w!==width||h!==height,box=reduced?maskBox(masks,width,height)||{x0:0,x1:0,y0:0,y1:0}:null;
  const bx=reduced?bareFootprints(w,sx,width,box.x0,box.x1):new Uint8Array(w),by=reduced?bareFootprints(h,sy,height,box.y0,box.y1):new Uint8Array(h);
  for(let y=0,k=0;y<h;y++){
    const y0=y*sy,y1=min(height,(y+1)*sy);
    for(let x=0;x<w;x++){
      if(by[y]||bx[x]){data[k++]=255;data[k++]=255;data[k++]=255;continue;}
      const x0=x*sx,x1=min(width,(x+1)*sx);
      let r=0,g=0,b=0;
      for(let j=floor(y0);j<ceil(y1);j++){
        const dy=min(j+1,y1)-max(j,y0);
        for(let col=floor(x0),i=j*width+col;col<ceil(x1);col++,i++){
          const weight=dy*(min(col+1,x1)-max(col,x0));
          const l=masks[2][i],m=masks[1][i]*(1-l/255),d=masks[0][i]*(1-(l+m)/255);
          const paper=255-l-m-d;
          r+=weight*(paper+d*dark[0]+m*mid[0]+l*light[0]);
          g+=weight*(paper+d*dark[1]+m*mid[1]+l*light[1]);
          b+=weight*(paper+d*dark[2]+m*mid[2]+l*light[2]);
        }
      }
      data[k++]=round(r/(sx*sy));data[k++]=round(g/(sx*sy));data[k++]=round(b/(sx*sy));
    }
  }
  return finishColor(src,view,{width:w,height:h,data,screen:'gradient'},sheet);
}

// Mathematical RGB separation and visual overprint. This is deliberately
// independent of Photoshop's working CMYK profile and never converts the PSD.
function cmykDefaults(){
  return ['#00A1E4','#E60C80','#FFED00','#2B2B2A'].map((ink,i)=>
    settings({ink,angle:[15,75,0,45][i],contrast:0,offsetX:0,offsetY:0,stretch:0}));
}
// Each preset owns its four settings objects. All use the same separation
// and screening paths, so changing a style never requires another Read.
function cmykPreset(name='Classic'){
  const inks=cmykDefaults();
  if(name==='Classic')return {inks,black:100};
  if(name==='Newsprint')return newsprintPreset(inks);
  if(name==='Vivid')return vividPreset(inks);
  if(name!=='Vintage'&&name!=='Graphic')throw Error('未知的四色預設。');
  const vintage=name==='Vintage';
  const colors=vintage?['#2C7581','#CA5053','#EFAC41','#3A302E']:['#007AC1','#FA3272','#FFE500','#181B22'];
  const toneSettings=vintage?{spacing:6.4,contrast:2,gamma:90}:{spacing:8.5,contrast:44,gamma:100};
  const densities=vintage?[86,88,90,92]:[115,115,115,110];
  inks.forEach((p,i)=>Object.assign(p,toneSettings,{ink:colors[i],density:densities[i]}));
  return {inks,black:vintage?82:100};
}
// Vivid: bright process inks on fine 4.5 px dots with a little extra
// density and contrast, and light black generation so colour stays clean.
function vividPreset(inks){
  const colors=['#00AEEF','#FF1F8E','#FFF200','#231F20'],densities=[108,110,106,96];
  inks.forEach((p,i)=>Object.assign(p,{spacing:4.5,contrast:18,gamma:96,ink:colors[i],density:densities[i]}));
  return {inks,black:70};
}
// Newsprint: coarse dots, dot gain on absorbent stock, weak dull inks and a
// pixel of misregistration on C and M. The sheet stays the user's choice.
function newsprintPreset(inks){
  const colors=['#1A8BC0','#D23A7E','#EED437','#34302D'];
  const densities=[82,84,80,88],shift=[[1,0],[-1,1],[0,0],[0,0]];
  inks.forEach((p,i)=>Object.assign(p,{spacing:7,contrast:0,gamma:78,ink:colors[i],
    density:densities[i],offsetX:shift[i][0],offsetY:shift[i][1]}));
  return {inks,black:100};
}
// Sheet wear: mottle and dropout laid over a finished plate as one factor
// plane in document coordinates. It uses the same grain fields, seeds and
// tables as renderTransfer, so every CMYK plate fades in the same places.
function sheetWear(left,top,width,height,p,src=null){
  const loss=p.dropout/100,variation=p.mottle/100,zoom=zoomOf(p),{min,max}=Math;
  const sun=sheetLight(left,top,width,height,src,p);
  if(!loss&&!variation)return sun;
  const mottled=new Float64Array(256),kept=new Float64Array(256);
  for(let f=0;f<256;f++){
    mottled[f]=1-.74*variation*(f/255)**1.65;
    kept[f]=1-min(1,max(0,(loss*95-f)/12));
  }
  const wear=new Float32Array(width*height);
  const band=max(1,Math.floor(524288/width));
  for(let start=0,k=0;start<height;start+=band){
    const n=min(height-start,band);
    // The same document-anchored fields as the single screen's, from the
    // shared cache (v0.6.99).
    const fine=loss?sharedField(left,top+start,width,n,{grainSize:2.1*zoom,seed:p.inkSeed+1091}):null;
    const broad=variation?sharedField(left,top+start,width,n,{grainSize:38*zoom,seed:p.inkSeed+2089}):null;
    for(let j=0;j<width*n;j++,k++){
      let f=1;
      if(variation)f*=mottled[broad[j]];
      if(loss)f*=kept[fine[j]];
      if(sun)f*=sun[k];
      wear[k]=f;
    }
  }
  return wear;
}
function processMasks(src,inks,black=100,view={},previewScale=1){
  if(!Array.isArray(inks)||inks.length!==4)throw Error('需要 C、M、Y、K 四個墨版。');
  // Film Grain is the picture's, not a plate's: grain the source once.
  const {film,simplify,wearSize}=settings(inks[0]);
  if(simplify&&src.luma&&src.alpha)src=simplified(src,simplify,wearSize/100);
  if(film&&src.luma&&src.alpha)src=grained(src,film,wearSize/100);
  const {width,height,alpha,color}=src,over=!!color&&!color.left&&!color.top&&color.width===width&&color.height===height;
  // A picture effect works its lightness out only when it is read.
  const luma=over?null:src.luma;
  if(luma&&luma.length!==width*height||!alpha||alpha.length!==width*height||
    (color&&color.data.length!==3*color.width*color.height))throw Error('彩色來源資料不符。');
  const rect={left:view.left||0,top:view.top||0,width:view.width||width,height:view.height||height};
  const fraction=Number.isFinite(black)?clamp(black,0,100)/100:1;
  // Engrave follows the picture's contours, not one separation's: every
  // plate takes its direction field from the composite (v0.6.123).
  let plane=null;const drawn=()=>plane||(plane=new Uint8Array(width*height));
  const {round}=Math;
  const {lightness,blackness}=separationTables(fraction);
  // Reuse one temporary separation plane. Dot samples may reach beyond a
  // detail window, so also populate the surrounding cells and bilinear taps.
  // The sheet marks are the same for every plate that shares them: build
  // each combination once per call, a band of rows at a time, so a 24 MP
  // sheet never holds full-size mark planes.
  const marks=new Map();
  fieldGen++;fieldHold=true;
  let plates;
  try{
  plates=inks.map((ink,index)=>{
    // A folded, torn or worn sheet marks every plate in the same place:
    // fold, torn edge, mottle and dropout are the ink textures CMYK takes,
    // laid over each finished plate in document coordinates after its
    // registration offset.
    const folded=settings(ink);
    // Bleed, Doubling and Slur (v0.6.93) follow each plate's own dots, so the
    // four plates spread, double and smear apart, as on a real press.
    // Hickeys, Scratches, Scumming and Hollow Solids (v0.6.94) are each
    // plate's own too: a hickey or a hollow solid only forms where that
    // plate prints, and a scratch or a scummed film tints that ink.
    const p=plateSettings({...ink,sharpen:0,film:0,simplify:0,dropout:0,mottle:0,fold:0,torn:0,pins:0,punch:0,dogEar:0,tape:0,marks:0,thumb:0,sun:0,stain:0},index);
    // Use the same unresolved-dot threshold as the single screen. Skip the
    // dot lattice only in reduced proofs, never when making a plate, and
    // never under a press texture, which needs the real dots.
    // A threshold plate has no dots to resolve, and its Local Contrast reads
    // a neighbourhood of Radius pixels, so separate that much more.
    const cut=p.screen==='threshold',pressed=hasTransfer(p),tiny=!pressed&&!cut&&(p.screen==='tone'||p.spacing/previewScale<1.8);
    // Separate only the untranslated source window and its sampling halo.
    // Apply the same translation to native dots and the tiny-dot fallback.
    const result=translateMask(src,p,rect,window=>{
      // A Hilbert path can enter a crop from anywhere on the plate.
      const whole=!tiny&&p.screen==='dither'&&p.ditherPattern==='riemersma';
      const region=whole?{left:0,top:0,width,height}:tiny?window:expandRect(window,src,Math.max(Math.ceil(2*p.spacing)+2,cut&&p.localContrast?p.localRadius+1:0)+(pressed?transferPad(p):0));
      const right=region.left+region.width,bottom=region.top+region.height;
      // Dots look at nine places a cell, so separate just those (v0.6.179).
      if(!tiny&&!pressed&&p.screen==='dot'&&!p.organic&&(!color||over)){
        const d=color?color.data:null,pick=!d?(index===3?i=>blackness[luma[i]]:i=>lightness[luma[i]*257]):
          index===3?i=>{const j=3*i,r=d[j],g=d[j+1],b=d[j+2],m=r>g?r:g;return blackness[m>b?m:b];}:
          i=>{const j=3*i,r=d[j],g=d[j+1],b=d[j+2],m=r>g?r:g;return lightness[(m>b?m:b)*256+d[j+index]];};
        return plateMarks(renderScreen({width,height,luma:alpha,alpha,mode:'layer',pick},p,window,true),window,src,folded,index);
      }
      const channel=drawn(),separation={width,height,luma:channel,alpha,mode:'layer',contours:src};
      // dotScreen takes lightness, i.e. one minus channel coverage. Each row
      // splits into the part outside the colour window (grey: peak and
      // component are the luma) and the part inside it, so the inner loops
      // carry no bounds tests (v0.6.76; the same bytes).
      const grey=index===3?blackness:lightness,step=index===3?1:257,d=color?color.data:null;
      for(let y=region.top;y<bottom;y++){
        const row=color&&y>=color.top&&y<color.top+color.height;
        const c0=row?Math.min(right,Math.max(region.left,color.left)):right,c1=row?Math.max(c0,Math.min(right,color.left+color.width)):right;
        const base=y*width;
        for(let i=base+region.left,end=base+c0;i<end;i++)channel[i]=alpha[i]?grey[luma[i]*step]:255;
        if(c1>c0){
          let j=((y-color.top)*color.width+c0-color.left)*3;
          if(index===3)for(let i=base+c0,end=base+c1;i<end;i++,j+=3){
            if(!alpha[i]){channel[i]=255;continue;}
            const r=d[j],g=d[j+1],b=d[j+2],peak=r>g?(r>b?r:b):(g>b?g:b);
            channel[i]=blackness[peak];
          }else for(let i=base+c0,end=base+c1;i<end;i++,j+=3){
            if(!alpha[i]){channel[i]=255;continue;}
            const r=d[j],g=d[j+1],b=d[j+2],peak=r>g?(r>b?r:b):(g>b?g:b);
            channel[i]=lightness[peak*256+d[j+index]];
          }
        }
        for(let i=base+c1,end=base+right;i<end;i++)channel[i]=alpha[i]?grey[luma[i]*step]:255;
      }
      if(tiny){
        const lut=new Float64Array(256),data=new Uint8Array(window.width*window.height);
        for(let v=0;v<256;v++)lut[v]=tone(v/255,p);
        for(let y=window.top,j=0;y<bottom;y++){
          let i=y*width+window.left;
          for(let x=0;x<window.width;x++,i++,j++)data[j]=round(alpha[i]*lut[channel[i]]);
        }
        return plateMarks({width:window.width,height:window.height,data},window,src,folded,index);
      }
      return plateMarks(renderScreen(separation,p,window,true),window,src,folded,index);
    });
    if(folded.fold||folded.torn||folded.pins||folded.punch||folded.dogEar||folded.tape||folded.sun||folded.stain||folded.mottle||folded.dropout){
      const key=[folded.fold,folded.foldLayout,folded.foldShift,folded.torn,folded.pins,folded.punch,folded.dogEar,folded.tape,folded.sun,folded.stain,folded.mottle,folded.dropout,folded.inkSeed,folded.sheetSeed,folded.wearSize].join();
      if(!marks.has(key))marks.set(key,{sheet:folded,results:[]});
      result.data=Uint8Array.from(result.data);
      marks.get(key).results.push(result);
    }
    result.screen='cmyk';
    return {ink:p.ink,result};
  });
  }finally{fieldHold=false;}
  const W=rect.width;
  for(const {sheet,results} of marks.values()){
    // Only inked pixels change, so build the sheet's marks over the box
    // that holds ink on any of its plates (v0.6.87; the same bytes).
    let x0=W,x1=0,y0=rect.height,y1=0;
    for(const {data} of results)for(let y=0;y<rect.height;y++){
      const row=y*W;let a=-1;
      for(let x=0;x<W;x++)if(data[row+x]){a=x;break;}
      if(a<0)continue;
      let b=a;for(let x=W-1;x>a;x--)if(data[row+x]){b=x;break;}
      if(a<x0)x0=a;if(b+1>x1)x1=b+1;if(y<y0)y0=y;if(y+1>y1)y1=y+1;
    }
    if(x1<=x0)continue;
    const bw=x1-x0,band=Math.max(1,Math.floor(262144/bw)),bx=rect.left+x0;
    for(let top=y0;top<y1;top+=band){
      const rows=Math.min(band,y1-top),y=rect.top+top;
      const crease=sheet.fold||sheet.torn||sheet.pins||sheet.punch||sheet.dogEar||sheet.tape?new Float32Array(bw*rows):null;
      if(sheet.fold)foldCrease(crease,bx,y,bw,rows,src,sheet);
      if(sheet.torn||sheet.pins||sheet.punch||sheet.dogEar||sheet.tape)cutEdge(crease,bx,y,bw,rows,src,sheet);
      const wear=sheetWear(bx,y,bw,rows,sheet,src);
      for(const {data} of results){
        for(let r=0,k=0;r<rows;r++){
          for(let x=x0,i=(top+r)*W+x0;x<x1;x++,i++,k++){
            if(!data[i])continue;
            let a=data[i];
            if(wear)a*=wear[k];
            if(crease&&crease[k])a*=1-crease[k];
            data[i]=round(Math.min(255,a));
          }
        }
      }
    }
  }
  return plates;
}
// How the lightness of a plate follows from a pixel's brightest channel and
// the plate's own one, per byte pair, and the black plate's from the first.
let lastSplit=null;
function separationTables(fraction){
  if(lastSplit&&lastSplit.fraction===fraction)return lastSplit;
  const {round}=Math,lightness=new Uint8Array(65536),blackness=new Uint8Array(256);
  for(let peak=0;peak<256;peak++){
    const k=(255-peak)*fraction;
    blackness[peak]=round(255-k);
    for(let component=0;component<256;component++)
      lightness[peak*256+component]=k===255?255:round(255*component/(255-k));
  }
  return lastSplit={fraction,lightness,blackness};
}
// Four continuous-tone plates without any wear give each pixel a colour that
// depends on its own colour alone (v0.6.179). With pure process inks each
// channel follows from two bytes, so the plates need not be drawn: a table
// stands in for separating, printing and overlaying them. False when the
// plates must be drawn.
let flatTables=null;
function flatCmyk(src,inks,black,view,data){
  if(!Array.isArray(inks)||inks.length!==4)return false;
  const sheet=settings(inks[0]);
  if(sheet.simplify||sheet.film||!src.alpha||!allSolid(src.alpha))return false;
  const {width:W,height:H,color:q}=src;
  if(!q||q.left||q.top||q.width!==W||q.height!==H||q.data.length!==3*W*H)return false;
  const p=inks.map((ink,i)=>{const s=settings(ink);
    return s.screen==='tone'&&!offset(ink.offsetX)&&!offset(ink.offsetY)&&!stretch(ink.stretch)&&!s.sharpen&&!s.film&&!s.simplify&&!hasTransfer(s)&&!s.marks&&!s.thumb?plateSettings({...ink},i):null;});
  if(p.includes(null))return false;
  const fraction=Number.isFinite(black)?clamp(black,0,100)/100:1,key=JSON.stringify([fraction,p]);
  if(!flatTables||flatTables.key!==key){
    const {round}=Math,{lightness,blackness}=separationTables(fraction),ink=p.map(s=>multiplyTable(rgb(s.ink)));
    // Pure inks: each of the first three takes light from one channel only.
    for(let i=0;i<3;i++)for(let c=0;c<3;c++)if(c!==i&&ink[i][765+c]!==1)return false;
    const plate=p.map(s=>Uint8Array.from({length:256},(_,v)=>round(255*tone(v/255,s))));
    const share=[0,1,2].map(c=>{const o=new Float64Array(65536);for(let peak=0;peak<256;peak++){const k=ink[3][3*plate[3][blackness[peak]]+c];for(let v=0;v<256;v++)o[peak<<8|v]=ink[c][3*plate[c][lightness[peak<<8|v]]+c]*k;}return o;});
    const bytes=[0,1,2].map(c=>{const o=new Uint8Array(65536);for(let peak=0;peak<256;peak++){const k=ink[3][3*plate[3][blackness[peak]]+c];for(let v=0;v<256;v++)o[peak<<8|v]=round(255*ink[c][3*plate[c][lightness[peak<<8|v]]+c]*k);}return o;});
    let same=true;for(let peak=0;same&&peak<256;peak++)for(let v=0;v<=peak;v++)if(bytes[0][peak<<8|v]!==v||bytes[1][peak<<8|v]!==v||bytes[2][peak<<8|v]!==v){same=false;break;}
    flatTables={key,share,bytes,same};
  }
  const {left=0,top=0,width=W,height=H}=view,w=view.outWidth||width,h=view.outHeight||height,d=q.data;
  if(w===width&&h===height){
    if(flatTables.same){
      if(width===W)data.set(d.subarray(3*top*W,3*(top+height)*W));
      else for(let y=0;y<height;y++){const j=3*((top+y)*W+left);data.set(d.subarray(j,j+3*width),3*y*width);}
      return true;
    }
    const [A,B,C]=flatTables.bytes;
    for(let y=0,k=0;y<height;y++)for(let j=3*((top+y)*W+left),end=j+3*width;j<end;j+=3,k+=3){
      const r=d[j],g=d[j+1],b=d[j+2],m=r>g?r:g,peak=(m>b?m:b)<<8;
      data[k]=A[peak|r];data[k+1]=B[peak|g];data[k+2]=C[peak|b];
    }
    return true;
  }
  const [A,B,C]=flatTables.share;
  averaged(width,height,w,h,(v,R,G,Q)=>{
    for(let u=0,j=3*((top+v)*W+left);u<width;u++,j+=3){
      const r=d[j],g=d[j+1],b=d[j+2],m=r>g?r:g,peak=(m>b?m:b)<<8;
      R[u]=A[peak|r];G[u]=B[peak|g];Q[u]=C[peak|b];
    }
  },data);
  return true;
}
function renderCmyk(src,inks,black=100,view={},sheet=null){
  const {width=src.width,height=src.height}=view;
  const w=view.outWidth||width,h=view.outHeight||height,sx=width/w,sy=height/h;
  const data=new Uint8Array(w*h*3);
  if(flatCmyk(src,inks,black,view,data))return finishColor(src,view,{width:w,height:h,data,screen:'cmyk'},sheet);
  const masks=processMasks(src,inks,black,view,Math.max(sx,sy));
  const [C,M,Y,K]=masks.map(m=>m.result.data);
  const [c,m,y,k]=masks.map(({ink})=>multiplyTable(rgb(ink)));
  const {round}=Math;
  // Dots are open or solid nearly everywhere: neighbours mostly carry the
  // same four inks and take the colour just worked out (v0.6.179).
  if(width===w&&height===h){
    overprinted([C,M,Y,K],data,(ci,mi,yi,ki,o)=>{
      ci*=3;mi*=3;yi*=3;ki*=3;
      o[0]=round(255*c[ci]*m[mi]*y[yi]*k[ki]);o[1]=round(255*c[ci+1]*m[mi+1]*y[yi+1]*k[ki+1]);o[2]=round(255*c[ci+2]*m[mi+2]*y[yi+2]*k[ki+2]);
    });
  }else{
    // Resolve dot intersections in document space before averaging them.
    averaged(width,height,w,h,(v,R,G,B)=>{
      let was=0,r=1,g=1,b=1;
      for(let u=0,i=v*width;u<width;u++,i++){
        const key=C[i]|M[i]<<8|Y[i]<<16|K[i]<<24;
        if(key!==was){
          was=key;const ci=C[i]*3,mi=M[i]*3,yi=Y[i]*3,ki=K[i]*3;
          r=c[ci]*m[mi]*y[yi]*k[ki];g=c[ci+1]*m[mi+1]*y[yi+1]*k[ki+1];b=c[ci+2]*m[mi+2]*y[yi+2]*k[ki+2];
        }
        R[u]=r;G[u]=g;B[u]=b;
      }
    },data);
  }
  return finishColor(src,view,{width:w,height:h,data,screen:'cmyk'},sheet);
}

// Transparent Quick Apply keeps straight RGB and crops to actual coverage.
// The stops are source-over. CMYK has four independently displaced alphas,
// so derive the union from the masks, never from the original silhouette.
function renderClearColor(src,plates){
  const {width,height}=src;
  const gradient=plates.length===3;
  const screen=gradient?'gradient':'cmyk';
  if((!gradient&&plates.length!==4)||plates.some(({result})=>result.screen!==screen||
    result.width!==width||result.height!==height||result.data.length!==width*height)){
    throw Error('透明輸出需要完整的三色色標或四色墨版。');
  }
  const [A,B,C,D]=plates.map(p=>p.result.data);
  const rect=inkBounds(A,width,height,B,C,D);
  const data=new Uint8Array(rect.width*rect.height*4);
  const [a,b,c,d]=plates.map(({ink})=>gradient?rgb(ink):multiplyTable(rgb(ink)));
  for(let y=0,j=0;y<rect.height;y++){
    let i=(rect.top+y)*width+rect.left;
    for(let x=0;x<rect.width;x++,i++,j+=4){
      if(gradient){
        const light=C[i],mid=B[i]*(1-light/255),dark=A[i]*(1-(light+mid)/255);
        const total=light+mid+dark;
        if(!total)continue;
        for(let t=0;t<3;t++)data[j+t]=Math.round((a[t]*dark+b[t]*mid+c[t]*light)/total);
        data[j+3]=src.alpha?src.alpha[i]:255;
      }else{
        if(!(A[i]||B[i]||C[i]||D[i]))continue;
        const blank=(255-A[i])*(255-B[i])*(255-C[i])*(255-D[i])/(255**4);
        for(let t=0;t<3;t++){
          const overWhite=a[A[i]*3+t]*b[B[i]*3+t]*c[C[i]*3+t]*d[D[i]*3+t];
          data[j+t]=Math.round(clamp((overWhite-blank)/(1-blank),0,1)*255);
        }
        data[j+3]=Math.round(255*(1-blank));
      }
    }
  }
  return {...rect,screen,data,components:4};
}

// Auto levels: the source lightness at 0.5 % and 99.5 % of the visible
// pixels, weighted by opacity, so a few stray specks do not decide.
function autoLevels(src,clip=.005){
  const hist=new Float64Array(256),{luma,alpha}=src;let total=0;
  for(let i=0;i<luma.length;i++){const w=alpha?alpha[i]:255;if(w){hist[luma[i]]+=w;total+=w;}}
  if(!total)return {blackPoint:0,whitePoint:255};
  let black=0,white=255,sum=0;
  for(;black<255;black++){sum+=hist[black];if(sum>total*clip)break;}
  sum=0;for(;white>0;white--){sum+=hist[white];if(sum>total*clip)break;}
  black=Math.min(black,250);
  if(white<black+5)white=Math.min(255,black+5),black=white-5;
  return {blackPoint:black,whitePoint:white};
}

return {ditherPatterns,reach,allSolid,enlargeInto,proofScale,proofPlate,proofSource,proofTexture,simplified,contourField,impressTexture,weaveHeight,layerPaper,paperPixels,paperProof,trimPlate,autoLevels,stretch,renderClearColor,cmykDefaults,cmykPreset,processMasks,sheetWear,paperTear,tearFrame,coarsePlate,renderCmyk,gradientDefaults,gradientSettings,gradientMasks,renderGradient,offset,pairDefaults,pairPreset,renderPair,renderPairPlates,renderClearPair,stocks,paperTile,paperTexture,DEFAULTS,settings,hasTransfer,render,renderPreview,renderMask,renderPixelInk,original,area,tone};
})();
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
let host=null;
// Random tools (v0.6.105): embedded copy of engine/random.js.
const createRandom=(function(){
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
return function createRandom(engine){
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
})();
const roll=createRandom(engine);
const createEffects=(function(){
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
return function createEffects(){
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
})();
const stage=createEffects();
// The panel in four languages (v0.6.183). Traditional Chinese is the text in
// this file and in index.html, unchanged. say, sayTitle and inkAttribute show
// that text in the current language and remember the Chinese, so the language
// can change at any time. Saved looks, style files, layer names and the
// characters of the text effect never pass through here.
const createTongue=(function(){
'use strict';
// Panel words in English, Japanese and Korean (v0.6.183). The panel is written
// in Traditional Chinese, often with the English beside it. This turns any
// string it writes into one of the other languages, just before it is shown,
// so nothing that is stored, compared or sent to Photoshop changes.
// The table comes from lang/terms.txt. tools/embed.js copies both into main.js.
return function(rows){
  const langs=['en','ja','ko'],han=/[\u3400-\u9fff\uff08-\uff1f\u3001-\u3011]/;
  const exact=new Map(rows.map(r=>[r[0],r.slice(1)])),caches=langs.map(()=>new Map());
  // A row with holes is a pattern: {t} is translated too, {n} is a number and
  // {s} is kept as it is. The one with the most fixed letters is tried first.
  const patterns=rows.filter(r=>/\{[tns]\}/.test(r[0])).map(r=>{
    const kinds=[];
    const text=r[0].split(/(\{[tns]\})/).map(s=>/^\{[tns]\}$/.test(s)?(kinds.push(s[1]),s[1]==='n'?'(-?[\\d.,]+)':'([\\s\\S]+?)'):s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')).join('');
    return {re:new RegExp('^'+text+'$'),kinds,out:r.slice(1),quoted:r[0].includes('「{t}」'),fixed:r[0].replace(/\{[tns]\}/g,'').length};
  }).sort((a,b)=>b.fixed-a.fixed);
  const both=(a,join,b)=>a&&b?a+join+b:null;
  // Returns null when some part of the text has no translation.
  function find(s,k){
    const hit=exact.get(s);
    if(hit)return hit[k];
    if(!han.test(s))return s;
    let m;
    if((m=/^\s+|\s+$/.exec(s))){const t=find(s.trim(),k);return t&&s.replace(s.trim(),()=>t);}
    if((m=/^((?:✓|▾|▴|▸|⇅|🎲|🔒|🎨|☆|＋|\+)\s*)([\s\S]+)$/u.exec(s))){const t=find(m[2],k);return t&&m[1]+t;}
    if((m=/^([\s\S]+?)( •)$/.exec(s))){const t=find(m[1],k);return t&&t+m[2];}
    for(const q of patterns){
      m=q.re.exec(s);
      if(!m)continue;
      let whole=true;
      const parts=q.kinds.map((kind,i)=>{
        const part=m[i+1];
        if(kind==='s')return k===1?part:part.replace(/、/g,', ');
        if(kind==='n')return part;
        const t=find(part,k);if(t===null)whole=false;
        return t===null?part:t;
      });
      // A name in quotes that is not in the table is the user's own.
      if(!whole&&!q.quoted)continue;
      return q.out[k].replace(/\{(\d)\}/g,(_,n)=>parts[n-1]);
    }
    if((m=/^([^·。]+?)(\s*(?:%|‰|°|×100|×|px|\(px\)|lpi|[－–-]?\d+(?:\.\d+)?(?:\s?(?:%|px|°|‰|×|lpi))?|#[0-9A-Fa-f]{6}))$/.exec(s))){const t=find(m[1],k);if(t)return t+m[2];}
    // Error [step] / message, and the numbered steps: 06 / English · 中文.
    if((m=/^Error \[([\s\S]*?)\] \/ ([\s\S]+)$/.exec(s)))return ['Error','エラー','오류'][k]+' ['+(find(m[1],k)||m[1])+'] / '+(find(m[2],k)||m[2]);
    if((m=/^([0-9a-z]{1,4}|Ink [AB]) \/ (?:[\x20-\x7e]+ · )*([\s\S]+)$/.exec(s))){const t=find(m[2],k);if(t)return m[1]+' / '+t;}
    // English / 中文 keeps one of the two; 中文 / native error keeps both.
    let i=s.indexOf(' / ');
    if(i>0){
      const a=s.slice(0,i),b=s.slice(i+3);
      if(!han.test(a)){const t=find(b,k);if(t)return t;}
      else{const t=both(find(a,k),' / ',find(b,k));if(t)return t;}
    }
    if((m=/^([^：]+)：([\s\S]+)$/.exec(s))){
      if(/^(?:配方|Recipe|Effect)$/.test(m[1])){const t=find(m[2],k);if(t)return t;}
      const t=both(find(m[1],k),': ',find(m[2],k));if(t)return t;
    }
    if((m=/^(?:Effect|Recipe): ([\s\S]+)$/.exec(s))){const t=find(m[1],k);if(t)return t;}
    for(const mark of ['。',' · ','、',' '])for(i=s.indexOf(mark);i>0;i=s.indexOf(mark,i+1)){
      const a=s.slice(0,i),b=s.slice(i+mark.length);
      // Glow 光暈強度: the English in front of a name says the same thing.
      if(mark===' '&&!han.test(a)&&/^[\x20-\x7e]*[A-Za-z]{2}[\x20-\x7e]*$/.test(a)){const t=find(b,k);if(t)return t;}
      const t=both(find(a,k),mark==='。'?k===1?'。':'. ':mark==='、'?k===1?'、':', ':mark,find(b,k));
      if(t)return t;
    }
    return null;
  }
  function look(s,lang){
    const k=langs.indexOf(lang);
    if(k<0||!s)return s;
    const cache=caches[k];
    if(cache.has(s))return cache.get(s);
    if(cache.size>3000)cache.clear();
    const t=find(s,k);cache.set(s,t);
    return t;
  }
  return {
    langs:['zh',...langs],
    // The language of a host locale such as zh_TW, ja_JP or en_US.
    of:locale=>{const l=String(locale||'').slice(0,2).toLowerCase();return !l||l==='zh'?'zh':langs.includes(l)?l:'en';},
    text:(s,lang)=>{s=String(s);const t=look(s,lang);return t===null?s:t;},
    known:(s,lang)=>look(String(s),lang)!==null,
  };
};
})();
const tongue=createTongue((function(){
return [
["讀取圖層","Read Layer","レイヤー読込","레이어 읽기"],
["啟動中…","Starting…","起動中…","시작 중…"],
["請在 Photoshop 選取圖層或群組","Select a layer or group in Photoshop","Photoshopでレイヤーまたはグループを選択","Photoshop에서 레이어나 그룹을 선택하세요"],
["尚未讀取圖層","No layer read yet","レイヤー未読込","읽은 레이어 없음"],
["原圖，還沒加效果","Original, no effect applied","元画像(効果なし)","원본, 효과 없음"],
["全景","Fit","全体","전체"],
["看完整張圖","Show the whole picture","画像全体を表示","이미지 전체 보기"],
["原圖","Original","元画像","원본"],
["按 🎲 抽一款風格","Press 🎲 for a style","🎲 でスタイルを選ぶ","🎲를 눌러 스타일 뽑기"],
["風格","Styles","スタイル","스타일"],
["調整","Adjust","調整","조정"],
["收藏","Saved","保存済み","보관함"],
["分頁","Pages","ページ","페이지"],
["上一款","Previous Style","前のスタイル","이전 스타일"],
["下一款","Next Style","次のスタイル","다음 스타일"],
["復原","Undo","取り消し","실행 취소"],
["重做","Redo","やり直し","다시 실행"],
["隨機風格","Random Style","ランダム","랜덤 스타일"],
["從目前顯示的風格中抽一款","Draw from the styles shown","表示中のスタイルからランダムに選ぶ","표시된 스타일 중 하나를 무작위로 뽑기"],
["變化","Vary","変化","변형"],
["風格變化","Vary Style","スタイルの変化","스타일 변형"],
["隨機與變化","Random and Vary","ランダムと変化","랜덤과 변형"],
["同一款風格，換一組細節","Same style, new details","同じスタイルで細部だけ変える","같은 스타일에서 세부만 바꾸기"],
["鎖定","Lock","ロック","잠금"],
["鎖定要保留的項目","Lock what to keep","残す項目をロック","유지할 항목 잠그기"],
["隨機與換風格時保留","Keep when a style changes","スタイル変更時に残す","스타일이 바뀌어도 유지"],
["保留{t}","Keep {1}","{1}を残す","{1} 유지"],
["網版","Screen","スクリーン","스크린"],
["網點","Dots","網点","망점"],
["色調","Tone","階調","톤"],
["配色","Color","配色","색상"],
["質感","Texture","質感","질감"],
["舊紙","Old Paper","古紙","낡은 종이"],
["套印","Registration","見当","핀트"],
["紙材","Paper Stock","用紙","용지"],
["紙張","Paper","用紙","용지"],
["特效","Effects","効果","효과"],
["隨機","Random","ランダム","랜덤"],
["全部","All","すべて","전체"],
["印刷","Print","印刷","인쇄"],
["底片","Film","フィルム","필름"],
["故障","Glitch","グリッチ","글리치"],
["光學","Optics","光学","광학"],
["螢幕","Display","画面","화면"],
["文字","Text","文字","문자"],
["手繪","Drawn","手描き","손그림"],
["拼貼","Collage","コラージュ","콜라주"],
["發光","Glow","発光","발광"],
["清除","Clear","消去","지우기"],
["清除搜尋","Clear search","検索を消去","검색 지우기"],
["配合圖片","Fit Image","画像に適応","이미지 맞춤"],
["網點大小與明暗配合讀取的圖片","Match dot size and tone to the picture that was read","網点の大きさと明暗を読み込んだ画像に合わせる","망점 크기와 명암을 읽은 이미지에 맞추기"],
["風格分類","Style groups","スタイルの分類","스타일 분류"],
["搜尋風格","Search styles","スタイルを検索","스타일 검색"],
["細節調整","Adjustments","詳細調整","세부 조정"],
["老明信片","Aged Postcard","古い絵はがき","오래된 엽서"],
["鮮豔平版","Vivid Offset","鮮やかオフセット","선명한 오프셋"],
["復古套印","Retro Misprint","レトロ版ズレ","레트로 핀트 어긋남"],
["漫畫網點","Comic Pop","コミック網点","만화 망점"],
["影印小誌","Zine","コピー誌","복사 진"],
["孔版雙色","Riso Duotone","リソ2色","리소 2색"],
["摺疊海報","Folded Poster","折りポスター","접힌 포스터"],
["凹版網點","Mezzotint","メゾチント","메조틴트"],
["漸變網點","Gradient Halftone","グラデ網点","그라데이션 망점"],
["雙墨套印","Overprint","2色刷り重ね","2색 겹쳐찍기"],
["凸版壓印","Letterpress","活版印刷","레터프레스"],
["手工印章","Hand Stamp","手彫りスタンプ","수제 도장"],
["帆布印刷","Canvas Print","キャンバス印刷","캔버스 인쇄"],
["過期底片","Expired Film","期限切れフィルム","유통기한 지난 필름"],
["黑白底片","B&W Film","白黒フィルム","흑백 필름"],
["版畫線條","Woodcut","木版画","목판화"],
["刺繡","Embroidery","刺しゅう","자수"],
["網版平塗","Screen Print","シルク印刷","실크스크린"],
["輪廓線刻","Contour Engraving","等高線彫り","등고선 새김"],
["藍曬","Cyanotype","青写真","청사진"],
["銅版蝕刻","Etching","エッチング","에칭"],
["普普色塊","Pop Art","ポップアート","팝아트"],
["色散印刷","Chromatic Print","色ズレ印刷","색수차 인쇄"],
["CRT 螢幕","CRT Screen","CRT画面","CRT 화면"],
["故障切片","Glitch Slices","グリッチ断片","글리치 조각"],
["影印機","Photocopier","コピー機","복사기"],
["掃描噪聲","Scanner Noise","スキャンノイズ","스캔 노이즈"],
["拖影","Motion Smear","モーション残像","모션 잔상"],
["稜鏡","Prism","プリズム","프리즘"],
["條紋玻璃","Reeded Glass","リブガラス","줄무늬 유리"],
["波浪扭曲","Wave Warp","波のゆがみ","물결 왜곡"],
["霓虹光暈","Neon Glow","ネオン","네온 글로우"],
["街機螢幕","Arcade Monitor","アーケード画面","오락실 화면"],
["綠色終端","Green Terminal","緑の端末","녹색 터미널"],
["琥珀終端","Amber Terminal","琥珀の端末","호박색 터미널"],
["家用錄影帶","Home Video Tape","ホームビデオ","가정용 비디오"],
["追蹤不良","Bad Tracking","トラッキング不良","트래킹 불량"],
["弱訊號電視","Weak Signal","弱い電波","약한 전파"],
["早期彩電","Early Color TV","初期カラーTV","초기 컬러 TV"],
["監視畫面","Security Camera","防犯カメラ","감시 카메라"],
["終端 ASCII","Terminal ASCII","端末ASCII","터미널 ASCII"],
["點字藝術","Braille Art","点字アート","점자 아트"],
["BBS 方塊","BBS Blocks","BBSブロック","BBS 블록"],
["數字雨","Digital Rain","デジタルの雨","디지털 비"],
["文字填充","Word Fill","文字で埋める","글자 채움"],
["彩色 ASCII","Color ASCII","カラーASCII","컬러 ASCII"],
["同心圓線","Vinyl Rings","レコード溝","레코드 홈"],
["放射光芒","Sun Rays","太陽の光線","태양 광선"],
["點描插畫","Dotwork","点描画","점묘화"],
["感熱收據","Thermal Receipt","感熱レシート","감열 영수증"],
["玻璃磚","Glass Brick","ガラスブロック","유리 블록"],
["霧面玻璃","Frosted Glass","すりガラス","반투명 유리"],
["油畫","Oil Paint","油絵","유화"],
["水彩","Watercolor","水彩画","수채화"],
["水墨","Ink Wash","水墨画","수묵화"],
["蠟筆畫","Crayon","クレヨン画","크레용화"],
["鉛筆素描","Pencil Sketch","鉛筆デッサン","연필 소묘"],
["色鉛筆","Colored Pencil","色鉛筆","색연필"],
["馬賽克磁磚","Mosaic Tiles","モザイクタイル","모자이크 타일"],
["彩繪玻璃","Stained Glass","ステンドグラス","스테인드글라스"],
["碎玻璃","Shattered Glass","割れたガラス","깨진 유리"],
["剪紙層疊","Layered Paper","重ね切り絵","겹친 종이"],
["撕紙拼貼","Torn Collage","ちぎり絵","찢은 종이 콜라주"],
["編織紙條","Woven Paper","紙編み","엮은 종이"],
["切條拼貼","Sliced Strips","短冊コラージュ","띠 콜라주"],
["拼豆","Fuse Beads","アイロンビーズ","비즈 공예"],
["十字繡","Cross Stitch","クロスステッチ","십자수"],
["針織毛衣","Knitted Wool","編み物","니트"],
["漏光底片","Light Leak","光漏れ","빛샘"],
["刮傷老片","Scratched Reel","傷んだフィルム","긁힌 영화 필름"],
["散景光點","Bokeh Lights","玉ボケ","보케 빛망울"],
["雨窗","Rainy Window","雨の窓","비 오는 창"],
["放射爆衝","Zoom Burst","ズーム流し","줌 버스트"],
["漫畫集中線","Focus Lines","集中線","만화 집중선"],
["熱感應","Heat Camera","サーモ画像","열화상"],
["鐳射箔","Holographic Foil","ホログラム箔","홀로그램 박"],
["掌上遊戲機","Pocket Console","携帯ゲーム機","휴대용 게임기"],
["迷幻海報","Psychedelic Poster","サイケポスター","사이키델릭 포스터"],
["蠟染","Batik","ろうけつ染め","바틱"],
["三色疊影","Three-Ink Echo","3色の残像","3색 겹침"],
["拍立得","Instant Print","インスタント写真","즉석 사진"],
["郵票","Postage Stamp","切手","우표"],
["底片格","Film Strip","フィルムのコマ","필름 스트립"],
["聲波線","Scope Lines","音波の線","음파 선"],
["粉紅脈衝","Pink Pulse","ピンクの波形","핑크 펄스"],
["橘紫波線","Dusk Waves","夕暮れの波","노을 물결"],
["熾熱脊線","Ember Ridges","燃える稜線","불꽃 능선"],
["發光燈點","Lamp Dots","電球ドット","전구 도트"],
["彩色燈牆","Color Lamp Wall","カラー電飾","컬러 전구 벽"],
["琥珀點陣","Amber Bitmap","琥珀ドット","호박색 비트맵"],
["青光碎點","Cyan Grit","青緑の粒子","청록 입자"],
["斜織微光","Slanted Weave","斜め織り","사선 직조"],
["夜光抖色","Night Dither","夜光ディザ","야광 디더"],
["綠光瀑流","Green Cascade","緑の滝","초록 폭포"],
["黑白波紋","Mono Ripple","白黒の波紋","흑백 물결"],
["像素融流","Pixel Melt","溶けるピクセル","녹는 픽셀"],
["暗夜留紅","Dusk Red","夜に残る赤","어둠 속 빨강"],
["圓點網版","Classic Dot","丸網点","원형 망점"],
["實色墨版","Solid Ink","ベタ版","솔리드 잉크"],
["線條網版","Line Screen","万線スクリーン","선 스크린"],
["顆粒網版","Grain Screen","砂目スクリーン","그레인 스크린"],
["二階調","Threshold","2階調化","한계값"],
["雙色孔版","Two Color Riso","リソ2色","2색 리소"],
["漸層對應","Gradient Map","グラデーション","그라디언트 맵"],
["四色網版","CMYK Halftone","CMYK網点","CMYK 망점"],
["點陣抖色","Bitmap Dither","ディザ","비트맵 디더"],
["感熱紙","Thermal Print","感熱紙","감열 인쇄"],
["絲網印刷","Screen Print","シルクスクリーン","실크스크린"],
["Xerox Copy / 影印","Xerox Copy","コピー機","복사기"],
["影印","Photocopy","コピー","복사기"],
["交叉線","Crosshatch","クロスハッチ","크로스해치"],
["同心圓","Concentric","同心円","동심원"],
["放射線","Sunburst","放射線","방사선"],
["點描","Stipple","点描","점묘"],
["連續調","Continuous Tone","連続階調","연속 톤"],
["交叉線網版","Crosshatch","クロスハッチ","크로스해치"],
["同心圓網版","Concentric","同心円","동심원"],
["放射線網版","Sunburst","放射線","방사선"],
["點描網版","Stipple","点描","점묘"],
["隨機網版","Random","ランダム","랜덤"],
["隨機外觀","Random Look","ランダムな外観","랜덤 룩"],
["不用風格，隨機抽網版與參數","Draw a screen and settings at random, without a style","スタイルを使わず、スクリーンと設定をランダムに選ぶ","스타일 없이 스크린과 설정을 무작위로 뽑기"],
["A 下層","A Bottom","A 下の版","A 아래"],
["B 上層","B Top","B 上の版","B 위"],
["下層墨版","Ink A, bottom","A版(下)","잉크 A(아래)"],
["上層墨版","Ink B, top","B版(上)","잉크 B(위)"],
["交換","Swap","入替","교체"],
["交換上下層","Swap A and B","A版とB版を入れ替え","A와 B 바꾸기"],
["調整 {s} 版","Edit the {1} plate","{1}版を調整","{1}판 조정"],
["暗部","Shadows","シャドウ","어두운 영역"],
["中間調","Midtones","中間調","중간 영역"],
["亮部","Highlights","ハイライト","밝은 영역"],
["{t}色標","{1} stop","{1}の分岐点","{1} 정지점"],
["反轉","Reverse","反転","반전"],
["反轉色標","Reverse stops","分岐点を反転","정지점 반전"],
["三階插畫","3 Levels","3段階","3단계"],
["五階","5 Levels","5段階","5단계"],
["九階","9 Levels","9段階","9단계"],
["連續漸層","Continuous","連続","연속"],
["色階數","Number of levels","階調数","단계 수"],
["中間色位置","Midpoint","中間点","중간점"],
["顆粒","Grain","粒子","그레인"],
["排列種子","Seed","配置シード","배치 시드"],
["Classic","Classic","クラシック","클래식"],
["Pop","Pop","ポップ","팝"],
["Sunset","Sunset","夕焼け","노을"],
["Mint","Mint","ミント","민트"],
["Misprint","Misprint","版ズレ","어긋남"],
["Vintage","Vintage","ヴィンテージ","빈티지"],
["Graphic","Graphic","グラフィック","그래픽"],
["News","News","新聞","신문"],
["Newsprint","Newsprint","新聞","신문"],
["Vivid","Vivid","ビビッド","비비드"],
["自訂","Custom","カスタム","사용자"],
["橙藍","Classic: orange and blue","クラシック: オレンジと青","클래식: 주황과 파랑"],
["螢光粉與孔版藍","Pop: fluorescent pink and riso blue","ポップ: 蛍光ピンクとリソの青","팝: 형광 핑크와 리소 블루"],
["向日葵黃與朱紅","Sunset: sunflower and vermilion","夕焼け: ひまわり色と朱","노을: 해바라기색과 주홍"],
["藍綠與紫羅蘭","Mint: teal and violet","ミント: 青緑と紫","민트: 청록과 보라"],
["朱紅與孔版藍套印錯位","Misprint: vermilion and riso blue, out of register","版ズレ: 朱とリソの青","어긋남: 주홍과 리소 블루"],
["經典四色","Classic CMYK","クラシックCMYK","클래식 CMYK"],
["復古褪色","Vintage, faded","ヴィンテージ(退色)","빈티지(바랜 색)"],
["高對比","Graphic, high contrast","グラフィック(高コントラスト)","그래픽(고대비)"],
["報紙印刷","Newsprint","新聞印刷","신문 인쇄"],
["鮮豔網點","Vivid dots","鮮やかな網点","선명한 망점"],
["雙色預設","Two Color Presets","2色プリセット","2색 사전 설정"],
["四色預設","CMYK Presets","CMYKプリセット","CMYK 사전 설정"],
["還原最近的自訂四色設定","Bring back the last custom CMYK settings","直前のカスタムCMYK設定に戻す","마지막 사용자 CMYK 설정 되돌리기"],
["黑版生成","Black Gen.","墨版生成","먹판 생성"],
["偏移","Offset","オフセット","오프셋"],
["歸零","Zero","ゼロ","0으로"],
["紙張伸縮","Paper Stretch","紙の伸縮","종이 신축"],
["X 水平偏移，正值向右","Horizontal offset, positive to the right","水平オフセット(正の値で右)","가로 오프셋, 양수는 오른쪽"],
["Y 垂直偏移，正值向下","Vertical offset, positive down","垂直オフセット(正の値で下)","세로 오프셋, 양수는 아래"],
["紙張伸縮，千分比，正值變寬，以畫布中線為準","Paper stretch in per mille, positive is wider, from the middle of the canvas","紙の伸縮(‰)、正の値で広がる、カンバス中央が基準","종이 신축(‰), 양수는 넓어짐, 캔버스 중앙 기준"],
["本版網版","Plate Screen","版のスクリーン","판 스크린"],
["線條","Line","万線","선"],
["顆粒 FM","Grain (FM)","砂目(FM)","그레인(FM)"],
["放射","Sunburst","放射","방사"],
["抖色","Dither","ディザ","디더"],
["像素","Pixels","ピクセル","픽셀"],
["像素樣式","Pixel Style","ピクセルの種類","픽셀 스타일"],
["像素格","Cell Size","マスの大きさ","셀 크기"],
["抖色強度","Dither","ディザ強度","디더 강도"],
["原色方格","True Colour Pixels","原色ピクセル","원색 픽셀"],
["16 色像素","16 Colour Pixels","16色ピクセル","16색 픽셀"],
["四階暮色","Four Tone Sunset","夕暮れの4色","노을 4색"],
["針式點陣","Dot Matrix Printer","ドット印刷","도트 프린터"],
["翻點看板","Flip Dot Sign","反転式ドット","플립닷 간판"],
["網版套用全部","Screen to All","全版に適用","모든 판에 적용"],
["單版預覽","Solo","この版だけ","이 판만"],
["錯開網角","Spread Angles","網角をずらす","망각도 벌리기"],
["網點形狀","Dot Shape","網点の形","망점 모양"],
["圓點","Round","円","원형"],
["方點","Square","四角","사각"],
["菱形點","Diamond","ひし形","마름모"],
["橢圓點","Ellipse","楕円","타원"],
["十字點","Cross","十字","십자"],
["歐幾里得點","Euclidean","ユークリッド","유클리드"],
["環形點","Ring","リング","고리"],
["六角點","Hexagon","六角形","육각"],
["星形點","Star","星","별"],
["三角點","Triangle","三角","삼각"],
["編織點","Woven","織り目","직조"],
["橢圓拉長","Stretch","楕円の伸び","타원 늘이기"],
["環徑","Ring Size","リング径","고리 크기"],
["十字細度","Cross Thinness","十字の細さ","십자 가늘기"],
["星芒銳度","Star Points","星の鋭さ","별 날카로움"],
["方點圓角","Corner Radius","角の丸み","모서리 둥글기"],
["菱點圓角","Corner Radius","角の丸み","모서리 둥글기"],
["六角圓角","Corner Radius","角の丸み","모서리 둥글기"],
["上下交錯","Alternate","上下交互","위아래 교차"],
["相鄰三角一上一下","Neighbouring triangles point up and down","隣り合う三角を上下交互に","이웃한 삼각형을 위아래로"],
["間距","Spacing","間隔","간격"],
["網線數","Ruling","線数","선수"],
["圖片 {n} ppi","Image {1} ppi","画像 {1} ppi","이미지 {1} ppi"],
["LPI","LPI","線数","선수"],
["角度","Angle","角度","각도"],
["粒徑","Grain Size","粒の大きさ","입자 크기"],
["橫向拉長","Stretch","横に伸ばす","가로 늘이기"],
["抖色圖樣","Pattern","パターン","패턴"],
["有序","Bayer 8×8","Bayer 8×8","베이어 8×8"],
["藍噪","Blue Noise","ブルーノイズ","블루 노이즈"],
["聚集點","Cluster 8×8","集中型 8×8","클러스터 8×8"],
["阿特金森","Atkinson","Atkinson","앳킨슨"],
["Floyd–Steinberg / 誤差擴散","Floyd–Steinberg","Floyd–Steinberg","플로이드–스타인버그"],
["斯圖基","Stucki","Stucki","스터키"],
["拜耳抖色","Bayer","ベイヤー","베이어"],
["藍噪抖色","Blue Noise","ブルーノイズ","블루 노이즈"],
["曲線擴散","Riemersma","リーマースマ","리머스마"],
["諾爾抖色","Knoll","ノール","놀"],
["抖色格","Cell","セル","셀"],
["色階","Levels","階調数","단계"],
["墨邊外擴","Ink Spread","インクの広がり","잉크 번짐"],
["邊緣毛邊","Rough Edge","縁の荒れ","거친 가장자리"],
["網版種子","Screen Seed","版シード","스크린 시드"],
["網紗","Mesh","紗の目","망사"],
["點描種子","Stipple Seed","点描シード","점묘 시드"],
["點徑","Dot Size","点の大きさ","점 크기"],
["光芒數","Rays","光線の数","광선 수"],
["螺旋臂","Spiral Arms","らせんの腕","나선 팔"],
["圓心水平","Center X","中心 X","중심 X"],
["圓心垂直","Center Y","中心 Y","중심 Y"],
["交叉層數","Layers","重ねる層","겹 수"],
["交叉角度","Cross Angle","交差角度","교차 각도"],
["翻印次數","Generation","複写回数","복사 횟수"],
["影印深淺","Darkness","濃さ","진하기"],
["碳粉雜點","Specks","トナーの点","토너 잡티"],
["影印種子","Copy Seed","コピーシード","복사 시드"],
["褪色","Fade","退色","바램"],
["斷點","Dead Dots","印字抜け","끊긴 점"],
["列印頭種子","Head Seed","ヘッドシード","헤드 시드"],
["門檻","Threshold","しきい値","한계값"],
["碳粉顆粒","Toner","トナー粒子","토너 입자"],
["碳粉種子","Toner Seed","トナーシード","토너 시드"],
["絲網種子","Screen Seed","版シード","스크린 시드"],
["顆粒種子","Grain Seed","粒子シード","입자 시드"],
["更多網版","More","その他","더 보기"],
["網點不勻","Jitter","網点のムラ","망점 불균일"],
["混合網點","Hybrid","混合網点","혼합 망점"],
["網點旋轉","Twist","網点の回転","망점 회전"],
["波浪幅度","Wave","波の幅","물결 폭"],
["波長","Wavelength","波長","파장"],
["漸變","Gradient","変化量","점차 변화"],
["漸變方向","Direction","変化の方向","변화 방향"],
["有機","Organic","有機的","유기적"],
["虛線","Dash","破線","점선"],
["浮雕位移","Relief","浮き彫り","부조"],
["版畫隨形","Follow Form","形に沿う","형태 따라가기"],
["線材","Thread","糸の質感","실 질감"],
["輪廓線","Contour","等高線","등고선"],
["線條靠邊","Hug Edges","縁に寄せる","가장자리 맞춤"],
["換排列","New Pattern","別の配置","새 배치"],
["收起","Less","閉じる","접기"],
["黑點","Black Point","黒点","검은 점"],
["白點","White Point","白点","흰 점"],
["自動色階","Auto Levels","自動レベル","자동 레벨"],
["依原圖明暗設定黑點與白點","Set the black and white points from the picture","元画像の明暗から黒点と白点を設定","원본 명암으로 검은 점과 흰 점 설정"],
["銳利化","Sharpen","シャープ","선명도"],
["銳利化 %（負值柔化）","Sharpen %, negative softens","シャープ %(負の値でぼかす)","선명도 %(음수는 흐리게)"],
["局部對比","Local Contrast","局所コントラスト","국부 대비"],
["局部半徑","Local Radius","局所半径","국부 반경"],
["反相","Invert","階調の反転","반전"],
["色調套用全部","Tone to All","階調を全版に","톤을 모든 판에"],
["對比","Contrast","コントラスト","대비"],
["濃度","Density","濃度","농도"],
["中間調 ×100","Gamma ×100","ガンマ ×100","감마 ×100"],
["中間調 (×100)","Gamma (×100)","ガンマ (×100)","감마 (×100)"],
["更多色調","More","その他","더 보기"],
["底片顆粒","Film Grain","フィルム粒子","필름 그레인"],
["簡化色塊","Simplify","色面を簡略化","색면 단순화"],
["網點擴張","Dot Gain","ドットゲイン","망점 확대"],
["最小網點","Min. Dot","最小網点","최소 망점"],
["色調分離","Posterize","ポスタリゼーション","포스터화"],
["最大墨量","Max. Ink","最大インク量","최대 잉크량"],
["油墨","Ink","インク","잉크"],
["油墨與配色","Ink and Color","インクと配色","잉크와 색상"],
["四色與疊色","CMYK and overprints","CMYKと掛け合わせ","CMYK와 겹침색"],
["RGB 近似色","RGB approximation","RGB近似色","RGB 근사색"],
["RISO / 孔版墨色","RISO inks","リソのインク","RISO 잉크"],
["孔版墨色","Riso inks","リソのインク","리소 잉크"],
["RGB 微調","RGB","RGB調整","RGB 조정"],
["收合 RGB","Hide RGB","RGBを閉じる","RGB 닫기"],
["完成","Done","完了","완료"],
["隨機配色","Random Color","ランダム配色","랜덤 배색"],
["連動紙色","Paper Too","紙色も変更","종이색도 함께"],
["墨色與紙色一起換，再按一次換另一組","Changes the inks and the paper; press again for another set","インクと紙の色を変更。もう一度押すと別の組","잉크와 종이색을 바꿉니다. 다시 누르면 다른 조합"],
["經典孔版","Classic Riso","王道リソ","클래식 리소"],
["日系復古","Japanese Retro","和風レトロ","일본 레트로"],
["流行海報","Pop Poster","ポップ広告","팝 포스터"],
["老式印刷","Vintage Print","昔の印刷","옛날 인쇄"],
["獨立刊物","Indie Zine","インディー誌","독립 잡지"],
["柔和插畫","Soft Art","やわらか挿絵","부드러운 삽화"],
["復古新聞紙","Newspaper","古新聞","옛 신문"],
["實驗配色","Experimental","実験的","실험적"],
["印刷色票","Ink swatches","印刷色見本","인쇄 색상표"],
["開啟或收合印刷色票","Show or hide the ink swatches","印刷色見本を開閉","인쇄 색상표 열기/닫기"],
["油墨色碼","Ink color code","インクのカラーコード","잉크 색상 코드"],
["紅色通道","Red channel","レッドチャンネル","빨강 채널"],
["綠色通道","Green channel","グリーンチャンネル","초록 채널"],
["藍色通道","Blue channel","ブルーチャンネル","파랑 채널"],
["青","Cyan","シアン","시안"],
["洋紅","Magenta","マゼンタ","마젠타"],
["黃","Yellow","イエロー","옐로"],
["黑","Black","ブラック","블랙"],
["紅","Red","レッド","레드"],
["綠","Green","グリーン","그린"],
["藍","Blue","ブルー","블루"],
["灰","Gray","グレー","그레이"],
["{s} 青","{1} Cyan","{1} シアン","{1} 시안"],
["{s} 洋紅","{1} Magenta","{1} マゼンタ","{1} 마젠타"],
["{s} 黃","{1} Yellow","{1} イエロー","{1} 옐로"],
["{s} 黑","{1} Black","{1} ブラック","{1} 블랙"],
["{s} 紅","{1} Red","{1} レッド","{1} 레드"],
["{s} 綠","{1} Green","{1} グリーン","{1} 그린"],
["{s} 藍","{1} Blue","{1} ブルー","{1} 블루"],
["{s} 灰","{1} Gray","{1} グレー","{1} 그레이"],
["螢光粉","Fluorescent Pink","蛍光ピンク","형광 핑크"],
["朱紅","Vermilion","朱色","주홍"],
["鮮橙","Bright Orange","鮮やかなオレンジ","밝은 주황"],
["向日葵黃","Sunflower","ひまわり色","해바라기색"],
["藍綠","Teal","青緑","청록"],
["孔版藍","Riso Blue","リソブルー","리소 블루"],
["深藍","Navy","紺","남색"],
["紫羅蘭","Violet","バイオレット","바이올렛"],
["預設墨黑","Default black","標準の黒","기본 검정"],
["亮白紙","Bright white","白色度の高い紙","밝은 흰 종이"],
["暖白紙","Warm white","暖かい白","따뜻한 흰 종이"],
["象牙紙","Ivory","アイボリー","아이보리"],
["再生紙","Recycled","再生紙","재생지"],
["牛皮紙","Kraft","クラフト紙","크라프트지"],
["霧藍紙","Misty blue","くすんだ青","안개 파랑"],
["鼠尾草綠紙","Sage green","セージグリーン","세이지 그린"],
["粉彩紙","Pastel pink","パステルピンク","파스텔 핑크"],
["自訂紙色","Custom paper","カスタムの紙色","사용자 종이색"],
["油墨質感","Ink Texture","インクの質感","잉크 질감"],
["質感預設","Texture Presets","質感プリセット","질감 사전 설정"],
["磨損","Worn","かすれ","마모"],
["濕墨","Wet","にじみ","젖은 잉크"],
["廉價","Cheap","安い印刷","저가 인쇄"],
["孔版","Stencil","孔版","공판"],
["舊海報","Poster","古ポスター","낡은 포스터"],
["日曬","Faded","日焼け","햇빛 바램"],
["缺墨","Dropout","インク抜け","잉크 빠짐"],
["墨色不均","Mottle","インクのムラ","잉크 얼룩"],
["邊緣暈染","Bleed","縁のにじみ","가장자리 번짐"],
["重影","Doubling","二重写り","이중 인쇄"],
["重影距離","Ghost Shift","ずれの距離","겹침 거리"],
["刮痕","Scratches","傷","긁힘"],
["更多質感","More","その他","더 보기"],
["拖墨","Slur","スラー","슬러"],
["污點","Hickeys","ヒッキー","히키"],
["起髒","Scumming","地汚れ","바탕 오염"],
["實地中空","Hollow Solids","ベタの中抜け","솔리드 속 빠짐"],
["邊緣缺墨","Edge Loss","縁の欠け","가장자리 결손"],
["布紋","Fabric","布目","천 무늬"],
["壓印","Impression","押し跡","눌림"],
["質感大小","Texture Size","質感の大きさ","질감 크기"],
["墨紋種子","Ink Seed","インクシード","잉크 시드"],
["質感套用另一版","Texture to Other Plate","もう一方の版に適用","다른 판에 질감 적용"],
["換墨紋","New Seed","別のムラ","새 얼룩"],
["隨機換一組墨紋位置","Move the ink marks at random","ムラの位置をランダムに変更","얼룩 위치를 무작위로 변경"],
["直向送紙","Vertical Press","縦送り","세로 급지"],
["重影與拖墨改往下","Doubling and slur run downward","二重写りとスラーを下向きに","이중 인쇄와 슬러를 아래로"],
["關閉","Off","オフ","꺼짐"],
["已啟用","On","オン","켜짐"],
["暈染向外最多 2 px","Bleed reaches 2 px at most","にじみは最大2 px","번짐은 최대 2 px"],
["清除質感","Clear","消去","지우기"],
["整體","Overall","全体","전체"],
["色散","Dispersion","色収差","색수차"],
["玻璃","Glass","ガラス","유리"],
["扭曲","Warp","ゆがみ","왜곡"],
["光暈","Glow","グロー","글로우"],
["鏡頭","Lens","レンズ","렌즈"],
["光點","Light Dots","光の点","빛점"],
["疊影","Echo","重なり","겹침"],
["外框","Frame","フレーム","프레임"],
["錄影","VHS","ビデオ","비디오"],
["天線","Antenna","アンテナ","안테나"],
["監視","CCTV","監視","감시"],
["其他特效","More Effects","その他の効果","다른 효과"],
["其他特效 {n} 類","{1} More","他 {1} 種","다른 효과 {1}종"],
["只看使用中","In Use Only","使用中のみ","사용 중만"],
["特效大小","Effect Size","効果の大きさ","효과 크기"],
["特效種子","Effect Seed","効果シード","효과 시드"],
["畫面對比","Contrast","コントラスト","대비"],
["飽和度","Saturation","彩度","채도"],
["亮度","Brightness","明るさ","밝기"],
["亮度 Gamma ×100","Brightness, gamma ×100","明るさ ガンマ×100","밝기 감마 ×100"],
["通道","Channels","チャンネル","채널"],
["RGB 光色","RGB light","RGBの光","RGB 빛"],
["CMYK 墨色","CMYK ink","CMYKインク","CMYK 잉크"],
["偏移量","Shift","ずれ幅","이동량"],
["方向","Direction","方向","방향"],
["邊緣色散","Edge Fringe","縁の色収差","가장자리 색수차"],
["拖影長度","Smear Length","残像の長さ","잔상 길이"],
["殘影","Echo","残像","잔상"],
["保留主體","Keep Subject","被写体を残す","피사체 유지"],
["徑向色散","Radial Fringe","放射状の色収差","방사형 색수차"],
["折射分身","Facets","屈折の分身","굴절 분신"],
["彩虹光暈","Rainbow Halo","虹の光輪","무지개 후광"],
["中心 X","Center X","中心 X","중심 X"],
["中心 Y","Center Y","中心 Y","중심 Y"],
["玻璃種類","Glass Type","ガラスの種類","유리 종류"],
["條紋","Reeded","リブ","줄무늬"],
["方格","Blocks","格子","격자"],
["霧面","Frosted","すり","반투명"],
["折射強度","Refraction","屈折の強さ","굴절 강도"],
["紋路間距","Pattern Pitch","模様の間隔","무늬 간격"],
["玻璃反光","Highlights","ガラスの反射","유리 반사"],
["扭曲種類","Warp Type","ゆがみの種類","왜곡 종류"],
["波浪","Wave","波","물결"],
["漩渦","Twirl","渦","소용돌이"],
["液化","Liquify","ゆがみ","픽셀 유동화"],
["扭曲強度","Strength","ゆがみの強さ","왜곡 강도"],
["扭曲尺度","Scale","ゆがみの大きさ","왜곡 크기"],
["光暈強度","Glow Strength","グローの強さ","글로우 강도"],
["起始亮度","Threshold","開始する明るさ","시작 밝기"],
["光暈半徑","Glow Radius","グローの半径","글로우 반경"],
["霓虹輪廓","Neon Edges","ネオンの輪郭","네온 윤곽"],
["線條多寡","Line Amount","線の量","선의 양"],
["霓虹顏色","Neon Color","ネオンの色","네온 색"],
["招牌彩色","Sign colors","看板の色","간판 색"],
["原圖色彩","Image colors","元画像の色","원본 색"],
["畫法","Medium","画材","기법"],
["關","Off","オフ","끔"],
["蠟筆","Crayon","クレヨン","크레용"],
["鉛筆","Pencil","鉛筆","연필"],
["筆觸大小","Brush Size","筆の大きさ","붓 크기"],
["細節","Detail","細部","세부"],
["顏料厚薄","Paint Depth","絵具の厚み","물감 두께"],
["畫紙留白","Bare Edge","紙の余白","종이 여백"],
["筆色","Pencil Color","鉛筆の色","연필 색"],
["鉛筆灰","Graphite","黒鉛","흑연"],
["拼貼種類","Pieces","種類","조각 종류"],
["磁磚","Tiles","タイル","타일"],
["剪紙","Paper Cut","切り絵","종이 오리기"],
["撕紙","Torn Paper","ちぎり紙","찢은 종이"],
["編織","Woven","編み","엮기"],
["切條","Strips","短冊","띠"],
["針織","Knit","編み物","뜨개"],
["每片大小","Piece Size","1片の大きさ","조각 크기"],
["接縫粗細","Seam","継ぎ目","이음매"],
["錯位","Shift","ずれ","어긋남"],
["厚度與光影","Thickness","厚みと影","두께와 그림자"],
["漏光","Light Leak","光漏れ","빛샘"],
["漏光顏色","Leak Color","光漏れの色","빛샘 색"],
["橙黃","Orange","オレンジ","주황"],
["粉紫","Pink","ピンク紫","분홍 보라"],
["灰塵刮痕","Dust","ほこりと傷","먼지와 긁힘"],
["雨滴","Raindrops","雨粒","빗방울"],
["放射模糊","Zoom Blur","放射状ぼかし","방사형 흐림"],
["集中線","Focus Lines","集中線","집중선"],
["漸層模糊","Gradual Blur","段階ぼかし","점진 흐림"],
["模糊方向","Blur Direction","ぼかしの方向","흐림 방향"],
["色階效果","Tone Effect","階調の効果","톤 효과"],
["掌機","Pocket Console","携帯ゲーム機","휴대용 게임기"],
["迷幻色帶","Psychedelic","サイケ","사이키델릭"],
["混合","Mix","混合","혼합"],
["光點種類","Dot Type","点の種類","빛점 종류"],
["脈衝線","Pulse Lines","波形の線","펄스 선"],
["波線雙色","Two-tone Waves","2色の波線","2색 물결선"],
["燈點","Lamps","電球","전구"],
["碎點","Grit","粒子","입자"],
["斜紋","Slant","斜線","사선"],
["夜色","Night","夜","밤"],
["光瀑","Cascade","滝","폭포"],
["暗調方塊","Dark Blocks","暗いブロック","어두운 블록"],
["光的顏色","Light Color","光の色","빛의 색"],
["原配色","Original","元の配色","원래 색"],
["圖片色","Image","画像の色","이미지 색"],
["螢光","Fluorescent","蛍光","형광"],
["火紅","Fire","炎の赤","불꽃 빨강"],
["冰藍","Ice Blue","氷の青","얼음 파랑"],
["桃紅","Hot Pink","桃色","진분홍"],
["光點大小","Mark Size","点の大きさ","빛점 크기"],
["起伏與強度","Strength","起伏と強さ","기복과 강도"],
["邊框寬度","Frame Width","枠の幅","테두리 폭"],
["水平切片","Slices","横スライス","가로 조각"],
["切片高度","Slice Height","スライスの高さ","조각 높이"],
["區塊錯位","Block Shift","ブロックのずれ","블록 어긋남"],
["切片色散","Slice Fringe","スライスの色ずれ","조각 색수차"],
["色彩抹開","Color Bleed","色にじみ","색 번짐"],
["銳化光暈","Edge Halo","縁の光輪","가장자리 후광"],
["掃描線抖動","Line Jitter","走査線の揺れ","주사선 떨림"],
["追蹤噪聲帶","Tracking","トラッキング","트래킹 노이즈"],
["底部切換帶","Head Switch","下端の乱れ","하단 전환 띠"],
["掉幀斑點","Dropouts","ドロップアウト","드롭아웃"],
["雪花","Snow","砂嵐","지지직 노이즈"],
["垂直滾動","Vertical Roll","縦流れ","세로 흐름"],
["滾動橫條","Hum Bar","横帯の流れ","가로 띠 흐름"],
["低解析","Low Resolution","低解像度","저해상도"],
["隔行錯位","Interlace","インターレース","인터레이스"],
["時間戳底框","Stamp Area","日時の枠","시간 표시 틀"],
["掃描線","Scanlines","走査線","주사선"],
["掃描線間距","Line Pitch","走査線の間隔","주사선 간격"],
["螢光罩形狀","Mask Shape","マスクの形","마스크 모양"],
["直條","Stripes","縦縞","세로줄"],
["長孔","Slots","スロット","슬롯"],
["螢光罩強度","Mask Strength","マスクの強さ","마스크 강도"],
["螢光罩間距","Mask Pitch","マスクの間隔","마스크 간격"],
["螢光暈開","Phosphor Glow","蛍光のにじみ","형광 번짐"],
["螢光衰減","Phosphor Decay","蛍光の減衰","형광 감쇠"],
["螢幕弧度","Curvature","画面の湾曲","화면 곡률"],
["暗角","Vignette","周辺減光","비네팅"],
["螢光色","Phosphor","蛍光体の色","형광체 색"],
["彩色","Color","カラー","컬러"],
["綠光","Green","緑","녹색"],
["琥珀","Amber","琥珀","호박색"],
["藍白","Blue-white","青白","청백"],
["餘暉","Afterglow","残光","잔광"],
["紅藍會聚偏移","Convergence","コンバーゼンス","컨버전스"],
["碳粉斑","Toner Specks","トナー汚れ","토너 얼룩"],
["掃描條紋","Streaks","スキャンの筋","스캔 줄무늬"],
["濃淡橫帶","Banding","濃淡の帯","농담 띠"],
["邊緣黑邊","Black Edge","黒い縁","검은 테두리"],
["走紙抖動","Page Slip","紙送りのずれ","급지 흔들림"],
["掃描雜訊","Sensor Noise","スキャンノイズ","스캔 노이즈"],
["字元","Characters","文字の種類","문자 종류"],
["點字","Braille","点字","점자"],
["方塊字","Blocks","ブロック","블록"],
["自訂文字","Your Text","自由な文字","사용자 문자"],
["填字方式","Fill","埋め方","채우기 방식"],
["循環填滿","Repeat","繰り返す","반복 채우기"],
["依亮度選字","By Brightness","明るさで選ぶ","밝기로 선택"],
["字元高度","Character Size","文字の高さ","문자 높이"],
["欄寬","Column Width","列の幅","열 너비"],
["欄寬（字高的 %）","Column width, % of the height","列の幅(文字の高さに対する %)","열 너비(문자 높이의 %)"],
["筆畫粗細","Stroke","線の太さ","획 굵기"],
["字元階梯","Ramp","文字の段階","문자 단계"],
["全部 95 字","All 95","全95字","전체 95자"],
["十階","10 Steps","10段階","10단계"],
["數字","Digits","数字","숫자"],
["符號","Symbols","記号","기호"],
["貼合輪廓","Follow Edges","輪郭に沿う","윤곽 따라가기"],
["底色","Ground","下地","바탕"],
["深底亮字","Light on Dark","暗い地に明るい字","어두운 바탕"],
["紙底墨字","Ink on Paper","紙にインク","종이에 잉크"],
["誤差擴散","Error Diffusion","誤差拡散","오차 확산"],
["字元色彩","Letter Color","文字の色","문자 색"],
["單色","Single","単色","단색"],
["16 色","16 Colors","16色","16색"],
["雨的字元","Rain Letters","雨の文字","비의 문자"],
["片假名","Katakana","カタカナ","가타카나"],
["二進位","Binary","2進数","이진수"],
["雨絲明暗","Rain","雨の明暗","빗줄기 명암"],
["換一種","New Seed","別の配置","다른 배치"],
["特效換一種","New effect seed","効果の配置を変える","효과 배치 바꾸기"],
["清除特效","Clear Effects","効果を消去","효과 지우기"],
["特效先改畫面，再照目前的網版製版。","Effects change the picture first; the current screen is then made from it.","効果で画像を変えてから、現在のスクリーンで製版します。","효과가 이미지를 먼저 바꾼 뒤 현재 스크린으로 제판합니다."],
["這些字都還沒有字形，先排 PRINT LAB：{s}","None of these characters can be drawn yet, so PRINT LAB is used: {1}","使える字形がないため PRINT LAB で代用: {1}","지원하지 않는 글자라 PRINT LAB으로 대신합니다: {1}"],
["這些字還沒有字形，會略過：{s}","These characters cannot be drawn yet and are skipped: {1}","未対応の文字は省きます: {1}","지원하지 않는 글자는 건너뜁니다: {1}"],
["紙張與舊紙","Paper and Old Paper","用紙と古紙","용지와 낡은 종이"],
["紙張範圍","Paper Area","用紙の範囲","용지 범위"],
["整張畫布","Whole Canvas","カンバス全体","캔버스 전체"],
["圖層邊界","Layer Bounds","レイヤーの範囲","레이어 경계"],
["純色","Plain","無地","단색"],
["非塗佈","Uncoated","非塗工紙","비도공지"],
["新聞紙","Newsprint","新聞用紙","신문 용지"],
["冷壓水彩","Cold Press","水彩紙 中目","중목 수채"],
["霧面模造","Woodfree","上質紙","모조지"],
["象牙卡紙","Ivory Board","アイボリー","아이보리지"],
["手工紙","Handmade","手すき紙","수제지"],
["細紋素描","Sketch","スケッチ紙","스케치지"],
["圖畫紙","Drawing","画用紙","도화지"],
["熱壓水彩","Hot Press","水彩紙 細目","세목 수채"],
["粗紋水彩","Rough","水彩紙 荒目","황목 수채"],
["蜂巢粉彩","Pastel","パステル紙","파스텔지"],
["瓦楞紙","Corrugated","段ボール","골판지"],
["牛皮紙板","Kraft Board","クラフト板紙","크라프트 보드"],
["磨舊紙箱","Worn Box","古い箱","낡은 상자"],
["帆布","Canvas","キャンバス","캔버스천"],
["非塗佈印刷紙","Uncoated printing paper","非塗工印刷用紙","비도공 인쇄용지"],
["冷壓水彩紙","Cold press watercolor paper","水彩紙 中目","중목 수채화지"],
["霧面模造紙","Matte woodfree paper","つや消し上質紙","무광 모조지"],
["細紋素描紙","Fine sketch paper","細目スケッチ紙","고운 스케치지"],
["學用圖畫紙","School drawing paper","学校用画用紙","학생용 도화지"],
["熱壓水彩紙","Hot press watercolor paper","水彩紙 細目","세목 수채화지"],
["粗紋水彩紙","Rough watercolor paper","水彩紙 荒目","황목 수채화지"],
["蜂巢紋粉彩紙","Honeycomb pastel paper","ハニカム目パステル紙","벌집무늬 파스텔지"],
["裸露瓦楞紙","Exposed corrugated board","むき出しの段ボール","드러난 골판지"],
["紙紋強度","Texture","紙目の強さ","종이결 강도"],
["紙紋尺寸","Scale","紙目の大きさ","종이결 크기"],
["收合","Close","閉じる","닫기"],
["透明底","Transparent","透明","투명 배경"],
["恢復紙張","Restore Paper","用紙を戻す","용지 복원"],
["選擇紙材與紙色","Choose paper and paper color","用紙と紙色を選ぶ","용지와 종이색 선택"],
["紙張色碼","Paper color code","用紙のカラーコード","용지 색상 코드"],
["隨機舊紙","Random Old Paper","ランダム古紙","랜덤 낡은 종이"],
["摺痕","Fold","折り目","접힌 자국"],
["摺法","Fold layout","折り方","접는 방식"],
["十字","Cross","十字","십자"],
["十字摺","Fold in four","十字折り","십자 접기"],
["直摺","Vertical","縦折り","세로"],
["橫摺","Horizontal","横折り","가로"],
["三摺","Thirds","三つ折り","3단"],
["揉皺","Crumpled","しわ","구김"],
["摺線偏移","Fold Shift","折り位置","접는 위치"],
["撕邊","Torn Edge","破れた縁","찢긴 가장자리"],
["日曬褪色","Sun Fade","日焼け","햇빛 바램"],
["水漬","Water Stain","水染み","물 얼룩"],
["更多舊紙","More","その他","더 보기"],
["圖釘孔","Pin Holes","画びょう穴","압정 구멍"],
["活頁孔","Punch Holes","とじ穴","펀치 구멍"],
["摺角","Dog Ear","角折れ","접힌 귀퉁이"],
["膠帶撕痕","Tape Marks","テープ跡","테이프 자국"],
["樣張標記","Proof Marks","校正マーク","교정 표시"],
["指紋","Thumbprint","指紋","지문"],
["本次已套用","applied","適用済み","적용됨"],
["僅試印","proof only","プレビューのみ","미리보기만"],
["合併輸出","merged on output","統合して出力","병합 출력"],
["紙色與紙紋分層","paper color and texture on separate layers","紙色と紙目を別レイヤーに","종이색과 종이결 분리"],
["獨立紙色層","separate paper layer","紙色を別レイヤーに","종이색 별도 레이어"],
["透明輸出","Transparent output","透明で出力","투명 출력"],
["白底預覽","shown on white","プレビューは白地","흰 바탕 미리보기"],
["新增墨版只加墨。請另按「套用紙張」。","Adding an ink adds ink only. Press Apply Paper for the paper.","インク追加ではインクだけが増えます。用紙は「用紙を適用」で。","잉크 추가는 잉크만 더합니다. 용지는 ‘용지 적용’을 누르세요."],
["套用純色會將原有紙紋調至 0%。","Applying Plain sets the paper texture to 0%.","無地を適用すると紙目は0%になります。","단색을 적용하면 종이결이 0%가 됩니다."],
["選紙材或紙色即可恢復紙張。","Pick a paper or a paper color to bring the paper back.","用紙か紙色を選ぶと用紙が戻ります。","용지나 종이색을 고르면 용지가 돌아옵니다."],
["按「套用」時一起輸出。","Written together when you press Apply.","「適用」で一緒に出力されます。","‘적용’을 누르면 함께 출력됩니다."],
["保留所選紙色","keeps the chosen paper color","選んだ紙色のまま","선택한 종이색 유지"],
["隨機設定","Random Options","ランダム設定","랜덤 설정"],
["隨機強度","Strength","強さ","강도"],
["隨機網版的強度","How far Random goes","ランダムの強さ","랜덤의 강도"],
["微調","Subtle","控えめ","약하게"],
["標準","Normal","標準","보통"],
["探索","Wild","大胆","과감하게"],
["含舊紙","Old Paper Too","古紙も含む","낡은 종이도"],
["探索時含舊紙","Include old paper when wild","大胆のとき古紙も含める","과감하게일 때 낡은 종이 포함"],
["相似變化","Similar","似た変化","비슷한 변형"],
["從基準產生相似變化","Make similar looks from the base","基準から似た変化を作る","기준에서 비슷한 변형 만들기"],
["相似","Similar","類似","유사"],
["設為基準","Set Base","基準にする","기준 설정"],
["換成基準","New Base","基準を変更","기준 변경"],
["回基準","To Base","基準へ","기준으로"],
["回到基準","Back to base","基準に戻る","기준으로 돌아가기"],
["解除","Clear","解除","해제"],
["解除基準","Clear base","基準を解除","기준 해제"],
["按「設為基準」或直接按「相似」，從目前的效果產生相似變化。","Press Set Base, or just Similar, to make similar looks from this one.","「基準にする」または「類似」を押すと、今の効果から似た変化を作ります。","‘기준 설정’이나 ‘유사’를 누르면 지금 효과에서 비슷한 변형을 만듭니다."],
["基準是{t}，切回同一種製版方式即可使用。","The base is {1}. Go back to that kind of screen to use it.","基準は{1}です。同じ製版方式に戻すと使えます。","기준은 {1}입니다. 같은 제판 방식으로 돌아가면 쓸 수 있습니다."],
["基準：{t}","Base: {1}","基準: {1}","기준: {1}"],
["☆ 收藏","☆ Save","☆ 保存","☆ 저장"],
["收藏名稱","Name","名前","이름"],
["收藏目前效果","Save the current look","今の効果を保存","현재 효과 저장"],
["載入收藏 {n}","Load saved look {1}","保存した効果 {1} を読み込む","보관한 효과 {1} 불러오기"],
["刪除收藏 {n}","Delete saved look {1}","保存した効果 {1} を削除","보관한 효과 {1} 삭제"],
["設定槽","Slots","スロット","슬롯"],
["設定 {n}","Slot {1}","スロット {1}","슬롯 {1}"],
["儲存","Save","保存","저장"],
["儲存設定","Save to slot","スロットに保存","슬롯에 저장"],
["套用","Apply","適用","적용"],
["套用儲存","Load slot","スロットを読込","슬롯 불러오기"],
["風格檔","Style File","スタイルファイル","스타일 파일"],
["匯出目前風格","Export","書き出し","내보내기"],
["匯入風格檔","Import","読み込み","가져오기"],
["輸出","Output","出力","출력"],
["輸出模式","Output mode","出力モード","출력 모드"],
["四色輸出模式","CMYK output mode","CMYKの出力モード","CMYK 출력 모드"],
["漸層輸出模式","Gradient output mode","グラデーションの出力モード","그라디언트 출력 모드"],
["四色可編輯群組","Editable CMYK","編集可能なCMYK","편집 가능한 CMYK"],
["三色可編輯群組","Editable Stops","編集可能な3色","편집 가능한 3색"],
["快速套用","Quick Apply","クイック適用","빠른 적용"],
["可編輯群組","Editable Group","編集可能なグループ","편집 가능한 그룹"],
["獨立墨版","Independent Ink","独立したインク版","독립 잉크"],
["遮色片墨版","Masked Ink","マスク付きインク版","마스크 잉크"],
["套用紙張","Apply Paper","用紙を適用","용지 적용"],
["建立四色群組","Apply as CMYK Group","CMYKグループを作成","CMYK 그룹 만들기"],
["建立三色群組","Apply as 3-Stop Group","3色グループを作成","3색 그룹 만들기"],
["新增兩版","Add 2 Inks","2版を追加","잉크 2판 추가"],
["新增墨版","Add Ink","インク版を追加","잉크판 추가"],
["Reset","Reset","リセット","초기화"],
["Reset {s} 版","Reset {1}","{1}版リセット","{1}판 초기화"],
["CMYK · RGB 疊印模擬","CMYK, simulated","CMYK(RGBで再現)","CMYK(RGB 시뮬레이션)"],
["本次雙色疊印","Two inks","2色刷り","2색 겹쳐찍기"],
["本次墨版 · 透明像素","This ink, transparent","今回のインク版(透明)","이번 잉크(투명)"],
["本次墨版 · 遮色片","This ink, masked","今回のインク版(マスク)","이번 잉크(마스크)"],
["原圖 · 彩色","Original, color","元画像(カラー)","원본(컬러)"],
["原圖 · 灰階","Original, gray","元画像(グレー)","원본(회색조)"],
["更新中…","Updating…","更新中…","업데이트 중…"],
["全景更新中…","Updating full view…","全体を更新中…","전체 업데이트 중…"],
["未更新","Not updated","未更新","업데이트 안 됨"],
["讀取中…","Reading…","読み込み中…","읽는 중…"],
["合併讀取","merged copy","統合して読込","병합해 읽음"],
["依圖層透明度填色。建議使用去背素材。","Fills by the layer's transparency. Works best with a cut-out.","レイヤーの透明度で塗ります。切り抜き素材がおすすめです。","레이어 투명도대로 칠합니다. 배경을 지운 소재를 권합니다."],
["圖層完全不透明，將輸出滿版色塊。","The layer is fully opaque, so this gives a solid block.","レイヤーが完全に不透明なので、全面ベタになります。","레이어가 완전히 불투명해 전면 솔리드가 됩니다."],
["保留透明度，忽略明暗與網點設定。","Keeps transparency and ignores tone and dot settings.","透明度を保ち、明暗と網点の設定は無視します。","투명도를 유지하고 명암과 망점 설정은 무시합니다."],
["⚠ 角度相近，可能撞網：{s}","⚠ Close angles, risk of moiré: {1}","⚠ 角度が近くモアレの恐れ: {1}","⚠ 각도가 가까워 무아레 우려: {1}"],
["{t} {n} 款","{1} ({2})","{1} {2}種","{1} {2}종"],
["符合 {n} 款","{1} match","{1}件が一致","{1}개 일치"],
["沒有符合的風格，換個字或按「清除」","No style matches. Try another word or press Clear.","一致するスタイルがありません。別の語にするか「消去」を。","맞는 스타일이 없습니다. 다른 말로 찾거나 ‘지우기’를 누르세요."],
["目前套用「{t}」在「{t}」","Now using “{1}” in {2}","使用中の「{1}」は「{2}」にあります","지금 쓰는 ‘{1}’은 ‘{2}’에 있습니다"],
["第 {n} / {n} 款：{t}（已手調）","{1} of {2}: {3} (edited)","{1} / {2}: {3}(調整済み)","{1} / {2}: {3}(직접 조정)"],
["第 {n} / {n} 款：{t} · 網點放大 {n} 倍","{1} of {2}: {3}, dots {4}×","{1} / {2}: {3} · 網点 {4}倍","{1} / {2}: {3} · 망점 {4}배"],
["第 {n} / {n} 款：{t}","{1} of {2}: {3}","{1} / {2}: {3}","{1} / {2}: {3}"],
["第 {n} / {n} 款：「{t}」","{1} of {2}: “{3}”","{1} / {2}: 「{3}」","{1} / {2}: ‘{3}’"],
["鎖定 {n}","Lock {1}","ロック {1}","잠금 {1}"],
["雙色","Two Color","2色","2색"],
["四色","CMYK","4色","4색"],
["漸層","Gradient","グラデーション","그라디언트"],
["{t} 手調","{1} edited","{1} 調整","{1} 조정"],
["我的風格","My Style","マイスタイル","내 스타일"],
["讀取按鈕已連接","Ready","準備完了","준비됨"],
["可以讀取圖層","Ready to read a layer","レイヤーを読み込めます","레이어를 읽을 수 있습니다"],
["就緒","Ready","準備完了","준비됨"],
["已收到點擊","Click received","クリックを受け付けました","클릭을 받았습니다"],
["已讀取，準備預覽","Read, preparing the preview","読み込み完了、プレビューを準備中","읽기 완료, 미리보기 준비 중"],
["正在運算預覽","Rendering the preview","プレビューを計算中","미리보기 계산 중"],
["正在編碼預覽","Encoding the preview","プレビューを変換中","미리보기 변환 중"],
["正在顯示預覽","Showing the preview","プレビューを表示中","미리보기 표시 중"],
["預覽完成","Preview ready","プレビュー完了","미리보기 완료"],
["預覽完成（局部 {n} 秒，全景 {n} 秒）","Preview ready (detail {1} s, full {2} s)","プレビュー完了(部分 {1}秒、全体 {2}秒)","미리보기 완료(부분 {1}초, 전체 {2}초)"],
["正在套用紙張…","Applying the paper…","用紙を適用中…","용지 적용 중…"],
["正在運算透明墨版…","Rendering the transparent ink…","透明なインク版を計算中…","투명 잉크판 계산 중…"],
["正在運算墨版遮色片…","Rendering the ink mask…","インク版のマスクを計算中…","잉크판 마스크 계산 중…"],
["正在運算…","Rendering at full size…","原寸で計算中…","원본 크기로 계산 중…"],
["{t}。同層可繼續，換層請按 Read。","{1}. Carry on with this layer, or press Read Layer for another.","{1}。同じレイヤーはそのまま続行、別のレイヤーは「レイヤー読込」を。","{1}. 같은 레이어는 계속할 수 있고, 다른 레이어는 ‘레이어 읽기’를 누르세요."],
["已新增{t}，位於來源正上方","Added: {1}, just above the source","{1}を元レイヤーのすぐ上に追加しました","{1}을(를) 원본 바로 위에 추가했습니다"],
["已新增{t}，試紙請另按「套用紙張」","Added: {1}. Press Apply Paper for the paper","{1}を追加しました。用紙は「用紙を適用」で","{1}을(를) 추가했습니다. 용지는 ‘용지 적용’을 누르세요"],
["已新增{t}","Added: {1}","{1}を追加しました","{1}을(를) 추가했습니다"],
["已套用紙張 {s} · {t} · Paper + Paper Texture","Paper applied: {1}, {2}, on Paper + Paper Texture","用紙を適用しました: {1} · {2} · Paper + Paper Texture","용지를 적용했습니다: {1} · {2} · Paper + Paper Texture"],
["已套用紙張 {s} · Paper","Paper applied: {1}, on Paper","用紙を適用しました: {1} · Paper","용지를 적용했습니다: {1} · Paper"],
["雙色效果圖層","two-color effect layer","2色の効果レイヤー","2색 효과 레이어"],
["雙色可編輯群組","two-color editable group","2色の編集可能なグループ","2색 편집 가능한 그룹"],
["雙色獨立墨版（透明像素）","two independent inks (transparent pixels)","2色の独立したインク版(透明ピクセル)","2색 독립 잉크(투명 픽셀)"],
["雙色遮色片墨版","two masked inks","2色のマスク付きインク版","2색 마스크 잉크"],
["獨立墨版（透明像素）","independent ink (transparent pixels)","独立したインク版(透明ピクセル)","독립 잉크(투명 픽셀)"],
["效果圖層","effect layer","効果レイヤー","효과 레이어"],
["請重新讀取來源","Read the source again","元のレイヤーを読み込み直してください","원본을 다시 읽어 주세요"],
["請改選原始像素圖層並重新讀取。","Select the original pixel layer and read it again.","元のピクセルレイヤーを選んで読み込み直してください。","원본 픽셀 레이어를 선택해 다시 읽어 주세요."],
["讀取失敗","Reading failed","読み込みに失敗しました","읽기 실패"],
["讀取失敗 / Read failed","Reading failed","読み込みに失敗しました","읽기 실패"],
["{t}。不喜歡可按 ↶ Undo","{1}. Press ↶ to undo","{1}。元に戻すには ↶","{1}. 되돌리려면 ↶"],
["特效換一種排列","Effects rearranged","効果の配置を変えました","효과 배치를 바꿨습니다"],
["已清除特效","Effects cleared","効果を消去しました","효과를 지웠습니다"],
["已反轉色標","Stops reversed","分岐点を反転しました","정지점을 반전했습니다"],
["已自動設定色階","Levels set automatically","レベルを自動設定しました","레벨을 자동으로 설정했습니다"],
["Auto Levels {s} / 已自動設定色階","Levels set automatically: {1}","レベルを自動設定しました: {1}","레벨을 자동으로 설정했습니다: {1}"],
["網角已錯開","Screen angles spread","網角をずらしました","망각도를 벌렸습니다"],
["已交換上下層","Plates swapped","版を入れ替えました","판을 바꿨습니다"],
["已套用到全部版","Applied to all plates","すべての版に適用しました","모든 판에 적용했습니다"],
["色調已套用到全部版","Tone applied to all plates","階調をすべての版に適用しました","톤을 모든 판에 적용했습니다"],
["質感已套用到另一版","Texture applied to the other plate","質感をもう一方の版に適用しました","질감을 다른 판에 적용했습니다"],
["請使用 #RRGGBB 格式","Use the form #RRGGBB","#RRGGBB の形式で入力してください","#RRGGBB 형식으로 입력하세요"],
["無法載入{t}。請確認 assets/paper 完整或改選純色。","Could not load {1}. Check that assets/paper is complete, or choose Plain.","{1}を読み込めません。assets/paper を確認するか、無地を選んでください。","{1}을(를) 불러올 수 없습니다. assets/paper를 확인하거나 단색을 고르세요."],
["已儲存設定 {n}","Saved to slot {1}","スロット {1} に保存しました","슬롯 {1}에 저장했습니다"],
["Look {n} saved / 已儲存{t}設定 {n}","Saved to slot {1}: {2}","スロット {1} に保存しました: {2}","슬롯 {1}에 저장했습니다: {2}"],
["尚未儲存","Nothing saved here yet","まだ保存されていません","아직 저장한 것이 없습니다"],
["已套用儲存設定 {n}","Loaded slot {1}","スロット {1} を読み込みました","슬롯 {1}을 불러왔습니다"],
["已復原，回到{t}製版（還可復原 {n} 步）","Undone, back to {1} ({2} more)","取り消して{1}に戻りました(あと{2}回)","실행 취소, {1}(으)로 돌아감({2}단계 더 가능)"],
["已復原，回到{t}製版","Undone, back to {1}","取り消して{1}に戻りました","실행 취소, {1}(으)로 돌아감"],
["已復原（還可復原 {n} 步）","Undone ({1} more)","取り消しました(あと{1}回)","실행 취소({1}단계 더 가능)"],
["已復原","Undone","取り消しました","실행 취소했습니다"],
["已重做（還可重做 {n} 步）","Redone ({1} more)","やり直しました(あと{1}回)","다시 실행({1}단계 더 가능)"],
["已重做","Redone","やり直しました","다시 실행했습니다"],
["隨機{t}（保留網版）：{t}","Random {1}, screen kept: {2}","ランダム {1}(スクリーン維持): {2}","랜덤 {1}(스크린 유지): {2}"],
["隨機{t}：{t}","Random {1}: {2}","ランダム {1}: {2}","랜덤 {1}: {2}"],
["外觀","look","外観","룩"],
["色階 連續","continuous","連続階調","연속 단계"],
["色階 {n}","{1} levels","{1}段階","{1}단계"],
["黑版 {n}","black {1}","墨版 {1}","먹판 {1}"],
["實色","Solid","ベタ","솔리드"],
["所有項目都已保留，沒有可以隨機的設定","Everything is locked, so there is nothing to draw","すべてロック中のため、変えられる設定がありません","모두 잠겨 있어 바꿀 설정이 없습니다"],
["所有項目都已保留，沒有可以變化的設定","Everything is locked, so there is nothing to vary","すべてロック中のため、変化させる設定がありません","모두 잠겨 있어 변형할 설정이 없습니다"],
["這次抽到的設定和目前相同，請再按一次","The draw matched the current settings; press again","今と同じ設定になりました。もう一度押してください","지금과 같은 설정이 나왔습니다. 다시 눌러 주세요"],
["已設為基準。按「相似」產生相似變化","Base set. Press Similar for similar looks","基準にしました。「類似」で似た変化を作れます","기준으로 설정했습니다. ‘유사’를 눌러 비슷한 변형을 만드세요"],
["基準是{t}，切回同一種製版方式再按「相似」","The base is {1}. Go back to that kind of screen, then press Similar","基準は{1}です。同じ製版方式に戻して「類似」を押してください","기준은 {1}입니다. 같은 제판 방식으로 돌아가 ‘유사’를 누르세요"],
["基準是{t}，請切回同一種製版方式","The base is {1}. Go back to that kind of screen first","基準は{1}です。同じ製版方式に戻してください","기준은 {1}입니다. 같은 제판 방식으로 돌아가세요"],
["相似變化：{t}。按「回基準」可回到原本的效果","Similar look: {1}. Press To Base to go back","似た変化: {1}。「基準へ」で元に戻せます","비슷한 변형: {1}. ‘기준으로’를 누르면 원래대로 돌아갑니다"],
["已回到基準效果","Back to the base look","基準の効果に戻りました","기준 효과로 돌아왔습니다"],
["已解除基準","Base cleared","基準を解除しました","기준을 해제했습니다"],
["配色已保留，先取消「保留配色」","Color is locked; unlock it first","配色はロック中です。先に解除してください","색상이 잠겨 있습니다. 먼저 해제하세요"],
["色調「{t}」第 {n} 組：{t} · 紙 {s}。再按一次換另一組","“{1}”, set {2}: {3}, paper {4}. Press again for another","「{1}」{2}組目: {3} · 紙 {4}。もう一度押すと別の組","‘{1}’ {2}번째 조합: {3} · 종이 {4}. 다시 누르면 다른 조합"],
["色調「{t}」第 {n} 組：{t}。再按一次換另一組","“{1}”, set {2}: {3}. Press again for another","「{1}」{2}組目: {3}。もう一度押すと別の組","‘{1}’ {2}번째 조합: {3}. 다시 누르면 다른 조합"],
["四色墨不變","CMYK inks unchanged","CMYKのインクはそのまま","CMYK 잉크는 그대로"],
["收藏已滿 {n} 個，先按 ✕ 刪除一個","All {1} places are full; press ✕ to delete one","保存は{1}件までです。✕ で1件削除してください","보관함 {1}개가 가득 찼습니다. ✕로 하나를 지우세요"],
["已收藏「{s}」","Saved “{1}”","「{1}」を保存しました","‘{1}’을(를) 저장했습니다"],
["已載入收藏「{s}」","Loaded “{1}”","「{1}」を読み込みました","‘{1}’을(를) 불러왔습니다"],
["已刪除收藏「{s}」","Deleted “{1}”","「{1}」を削除しました","‘{1}’을(를) 삭제했습니다"],
["無法切換到這個收藏的製版方式","Could not switch to the kind of screen this was saved with","保存時の製版方式に切り替えられません","저장된 제판 방식으로 바꿀 수 없습니다"],
["已套用配方「{t}」，紙材可在「調整」的「紙張」更換，每項設定都能再單獨調整","“{1}” applied. Change the paper under Adjust, Paper; every setting can still be edited","「{1}」を適用しました。用紙は「調整」の「用紙」で変更でき、各設定も調整できます","‘{1}’을(를) 적용했습니다. 용지는 ‘조정’의 ‘용지’에서 바꾸고, 모든 설정을 따로 조정할 수 있습니다"],
["隨機風格：「{t}」，每項設定都能再調整","Random style: “{1}”. Every setting can still be edited","ランダム: 「{1}」。各設定も調整できます","랜덤 스타일: ‘{1}’. 모든 설정을 더 조정할 수 있습니다"],
["風格變化：「{t}」，每項設定都能再調整","Variation of “{1}”. Every setting can still be edited","「{1}」の変化です。各設定も調整できます","‘{1}’의 변형입니다. 모든 설정을 더 조정할 수 있습니다"],
["已匯入風格「{t}」，每項設定都能再調整","Imported “{1}”. Every setting can still be edited","「{1}」を読み込みました。各設定も調整できます","‘{1}’을(를) 가져왔습니다. 모든 설정을 더 조정할 수 있습니다"],
["先按「隨機風格」或選一個風格，再按變化","Pick a style or press Random Style first, then Vary","先に「ランダム」を押すかスタイルを選んでから「変化」を","먼저 ‘랜덤 스타일’을 누르거나 스타일을 고른 뒤 ‘변형’을 누르세요"],
["風格、預設與隨機的網點會配合讀取的圖片","Dots of styles, presets and Random now fit the picture","スタイル・プリセット・ランダムの網点を画像に合わせます","스타일, 사전 설정, 랜덤의 망점을 이미지에 맞춥니다"],
["改用固定數值，不隨圖片調整","Fixed values, not fitted to the picture","固定値を使い、画像には合わせません","이미지에 맞추지 않고 고정값을 씁니다"],
["沒有選擇位置，沒有匯出","No place chosen, nothing exported","保存先が選ばれなかったため書き出していません","위치를 고르지 않아 내보내지 않았습니다"],
["已匯出風格「{t}」","Exported “{1}”","「{1}」を書き出しました","‘{1}’을(를) 내보냈습니다"],
["匯出失敗：{s}","Export failed: {1}","書き出しに失敗しました: {1}","내보내기 실패: {1}"],
["沒有選擇檔案，設定沒有改變","No file chosen, nothing changed","ファイルが選ばれなかったため変更していません","파일을 고르지 않아 바뀐 것이 없습니다"],
["檔案打不開：{s}","The file could not be opened: {1}","ファイルを開けません: {1}","파일을 열 수 없습니다: {1}"],
["風格檔讀不進來：{t}設定沒有改變。","The style file could not be read. {1} Nothing changed.","スタイルファイルを読み込めません。{1} 設定は変わっていません。","스타일 파일을 읽을 수 없습니다. {1} 설정은 바뀌지 않았습니다."],
["風格檔讀不進來：{t}","The style file could not be read. {1}","スタイルファイルを読み込めません。{1}","스타일 파일을 읽을 수 없습니다. {1}"],
["檔案是空的。","The file is empty.","ファイルが空です。","파일이 비어 있습니다."],
["檔案太大，不像是單一風格。","The file is too large for a single style.","1つのスタイルにしては大きすぎます。","스타일 하나로 보기에는 파일이 너무 큽니다."],
["不是正確的 JSON，可能沒有存完整。","It is not valid JSON and may be incomplete.","正しいJSONではありません。保存が不完全な可能性があります。","올바른 JSON이 아닙니다. 저장이 덜 된 것일 수 있습니다."],
["這不是 PRINT LAB 匯出的風格檔。","It was not exported by PRINT LAB.","PRINT LAB が書き出したファイルではありません。","PRINT LAB에서 내보낸 파일이 아닙니다."],
["缺少格式版本 version。","The format version is missing.","形式のバージョン version がありません。","형식 버전 version이 없습니다."],
["格式版本是 {n}，這一版 PRINT LAB 只認得到 {n}。請先更新外掛。","Its format version is {1}; this PRINT LAB reads up to {2}. Update the plug-in first.","形式のバージョンは{1}ですが、このPRINT LABは{2}までです。プラグインを更新してください。","형식 버전이 {1}인데 이 PRINT LAB은 {2}까지 읽습니다. 플러그인을 업데이트하세요."],
["製版方式 mode「{s}」不認得，應該是 {s}。","Unknown mode “{1}”; it should be one of {2}.","mode「{1}」は不明です。{2} のいずれかです。","알 수 없는 mode ‘{1}’입니다. {2} 중 하나여야 합니다."],
["state 應該是一組設定。","state should be a set of settings.","state は設定の組である必要があります。","state는 설정 묶음이어야 합니다."],
["雙色的 state 要有兩個墨版。","A two-color state needs two plates.","2色の state には2版が必要です。","2색 state에는 판이 두 개 있어야 합니다."],
["四色的 state.inks 要有四個墨版。","A CMYK state.inks needs four plates.","CMYKの state.inks には4版が必要です。","CMYK state.inks에는 판이 네 개 있어야 합니다."],
["漸層的 state.colors 要有三個顏色。","A gradient state.colors needs three colors.","グラデーションの state.colors には3色が必要です。","그라디언트 state.colors에는 색이 세 개 있어야 합니다."],
["缺少名稱 name。","The name is missing.","名前 name がありません。","이름 name이 없습니다."],
["放大倍率 zoom 應該是 0.05 到 20 的數字。","zoom should be a number from 0.05 to 20.","zoom は0.05から20の数値です。","zoom은 0.05에서 20 사이의 숫자여야 합니다."],
["{s} 應該是一組設定。","{1} should be a set of settings.","{1} は設定の組である必要があります。","{1}은(는) 설정 묶음이어야 합니다."],
["{s} 是不認得的設定。","{1} is not a known setting.","{1} は不明な設定です。","{1}은(는) 알 수 없는 설정입니다."],
["{s} 的值 {s} 型別不對。","{1} has a value of the wrong type: {2}.","{1} の値 {2} は型が違います。","{1}의 값 {2}은(는) 형식이 다릅니다."],
["{s} 的值 {s} 超出範圍。","{1} is out of range: {2}.","{1} の値 {2} は範囲外です。","{1}의 값 {2}이(가) 범위를 벗어났습니다."],
["四色預設 state.base「{s}」不認得。","Unknown CMYK preset state.base “{1}”.","CMYKプリセット state.base「{1}」は不明です。","알 수 없는 CMYK 사전 설정 state.base ‘{1}’입니다."],
["黑版生成 state.black 的值 {s} 應該是 0 到 100。","state.black is {1}; it should be 0 to 100.","state.black の値 {1} は0から100です。","state.black의 값 {1}은(는) 0에서 100이어야 합니다."],
["這一版沒有特效功能。","This version has no effects.","このバージョンには効果がありません。","이 버전에는 효과 기능이 없습니다."],
["紙色 paper.hex 的值 {s} 不是 #RRGGBB。","paper.hex is {1}, not #RRGGBB.","paper.hex の値 {1} は #RRGGBB ではありません。","paper.hex의 값 {1}은(는) #RRGGBB가 아닙니다."],
["這一版沒有紙材「{s}」。","This version has no paper “{1}”.","このバージョンに用紙「{1}」はありません。","이 버전에는 용지 ‘{1}’이(가) 없습니다."],
["紙張 {s} 的值 {s} 應該是 {n} 到 {n}。","{1} is {2}; it should be {3} to {4}.","{1} の値 {2} は{3}から{4}です。","{1}의 값 {2}은(는) {3}에서 {4}이어야 합니다."],
["特效 {s} 應該是一組設定。","{1} should be a set of settings.","{1} は設定の組である必要があります。","{1}은(는) 설정 묶음이어야 합니다."],
["紙張 paper 應該是一組設定。","paper should be a set of settings.","paper は設定の組である必要があります。","paper는 설정 묶음이어야 합니다."],
["特效 fx.{s} 是不認得的設定。","fx.{1} is not a known setting.","fx.{1} は不明な設定です。","fx.{1}은(는) 알 수 없는 설정입니다."],
["特效 fx.{s} 的值 {s} 型別不對。","fx.{1} has a value of the wrong type: {2}.","fx.{1} の値 {2} は型が違います。","fx.{1}의 값 {2}은(는) 형식이 다릅니다."],
["特效 fx.{s} 的值 {s} 超出範圍。","fx.{1} is out of range: {2}.","fx.{1} の値 {2} は範囲外です。","fx.{1}의 값 {2}이(가) 범위를 벗어났습니다."],
["特效 fx 應該是一組設定。","fx should be a set of settings.","fx は設定の組である必要があります。","fx는 설정 묶음이어야 합니다."],
["只能讀取 RGB 文件，這份是{t}。請先另存副本，再到「影像 > 模式」改成「RGB 色彩」/ Alpha 僅支援 RGB / mode={s}","Only RGB documents can be read; this one is {1}. Save a copy, then choose Image > Mode > RGB Color. / mode={2}","RGBの書類だけ読み込めます。この書類は{1}です。複製を保存し、「イメージ」>「モード」>「RGBカラー」に変更してください。 / mode={2}","RGB 문서만 읽을 수 있습니다. 이 문서는 {1}입니다. 사본을 저장한 뒤 ‘이미지 > 모드 > RGB 색상’으로 바꾸세요. / mode={2}"],
["索引色","Indexed Color","インデックスカラー","인덱스 색상"],
["灰階","Grayscale","グレースケール","회색 음영"],
["點陣圖","Bitmap","モノクロ2階調","비트맵"],
["其他模式","another mode","その他のモード","다른 모드"],
["Alpha 僅支援 8 位元 / depth={s}","Only 8 bits/channel is supported. / depth={1}","8 bit/チャンネルのみ対応しています。 / depth={1}","채널당 8비트만 지원합니다. / depth={1}"],
["Alpha 暫不支援工作區域文件","Documents with artboards are not supported yet","アートボードのある書類にはまだ対応していません","아트보드가 있는 문서는 아직 지원하지 않습니다"],
["Alpha 上限 2400 萬像素 / {s}","The limit is 24 million pixels / {1}","上限は2400万画素です / {1}","최대 2400만 픽셀입니다 / {1}"],
["請選取要製版的圖層，再重新讀取。","Select the layer to print from, then read again.","製版するレイヤーを選んで読み込み直してください。","제판할 레이어를 선택한 뒤 다시 읽으세요."],
["無法確認選取圖層 ID，請重新讀取。","The selected layer's ID could not be checked. Read again.","選択レイヤーのIDを確認できません。読み込み直してください。","선택한 레이어의 ID를 확인할 수 없습니다. 다시 읽으세요."],
["無法確認選取圖層，請重新讀取。","The selected layer could not be checked. Read again.","選択レイヤーを確認できません。読み込み直してください。","선택한 레이어를 확인할 수 없습니다. 다시 읽으세요."],
["剪裁圖層要和它的底圖一起看。請同時選取底圖與剪裁圖層，或選取它們所在的群組。","A clipping mask needs its base layer. Select both, or the group they are in.","クリッピングマスクはベースのレイヤーと一緒に選ぶか、グループごと選んでください。","클리핑 마스크는 기준 레이어와 함께 선택하거나 그룹째 선택하세요."],
["填色或調整圖層要和下方的圖層一起看。請一起選取，或選取它們所在的群組。","A fill or adjustment layer needs the layers below. Select them together, or their group.","塗りつぶしや調整レイヤーは下のレイヤーと一緒に選ぶか、グループごと選んでください。","칠이나 조정 레이어는 아래 레이어와 함께 선택하거나 그룹째 선택하세요."],
["這是 PRINT LAB 輸出的圖層，請選取原始的一般像素圖層或群組。","This layer was made by PRINT LAB. Select the original pixel layer or group.","PRINT LAB が出力したレイヤーです。元のピクセルレイヤーかグループを選んでください。","PRINT LAB이 만든 레이어입니다. 원본 픽셀 레이어나 그룹을 선택하세요."],
["無法確認選取圖層的位置，請重新讀取。","The selected layer's place could not be checked. Read again.","選択レイヤーの位置を確認できません。読み込み直してください。","선택한 레이어의 위치를 확인할 수 없습니다. 다시 읽으세요."],
["選取圖層已變更，請重新讀取。","The selected layers changed. Read again.","選択レイヤーが変わりました。読み込み直してください。","선택한 레이어가 바뀌었습니다. 다시 읽으세요."],
["建立暫時合併副本","Making a temporary merged copy","一時的な統合コピーを作成中","임시 병합 사본 만드는 중"],
["無法確認暫時群組","The temporary group could not be checked","一時グループを確認できません","임시 그룹을 확인할 수 없습니다"],
["無法確認暫時合併副本","The temporary merged copy could not be checked","一時的な統合コピーを確認できません","임시 병합 사본을 확인할 수 없습니다"],
["移除暫時合併副本失敗，請檢查文件","The temporary merged copy could not be removed; check the document","一時的な統合コピーを削除できません。書類を確認してください","임시 병합 사본을 지우지 못했습니다. 문서를 확인하세요"],
["Photoshop 無法合併這些圖層，請先另製合併副本","Photoshop cannot merge these layers; make a merged copy first","Photoshopで統合できません。先に統合コピーを作ってください","Photoshop이 이 레이어들을 병합할 수 없습니다. 병합 사본을 먼저 만드세요"],
["無法確認暫時合併副本已移除，請檢查文件","Could not confirm that the temporary copy is gone; check the document","一時コピーの削除を確認できません。書類を確認してください","임시 사본이 지워졌는지 확인할 수 없습니다. 문서를 확인하세요"],
["無法確認來源圖層 ID，請重新讀取。","The source layer's ID could not be checked. Read again.","元レイヤーのIDを確認できません。読み込み直してください。","원본 레이어의 ID를 확인할 수 없습니다. 다시 읽으세요."],
["正在讀取像素 {s}","Reading pixels {1}","ピクセルを読み込み中 {1}","픽셀 읽는 중 {1}"],
["正在讀取像素","Reading pixels","ピクセルを読み込み中","픽셀 읽는 중"],
["這個文字、形狀或智慧型物件無法直接讀取，請先另製像素副本","This text, shape or smart object cannot be read directly; make a pixel copy first","テキスト、シェイプ、スマートオブジェクトは直接読み込めません。先にラスタライズしたコピーを作ってください","문자, 모양, 고급 개체는 바로 읽을 수 없습니다. 래스터화한 사본을 먼저 만드세요"],
["來源沒有可讀取的像素。","The source has no pixels to read.","読み込めるピクセルがありません。","읽을 픽셀이 없습니다."],
["轉換像素資料","Converting pixel data","ピクセルデータを変換中","픽셀 데이터 변환 중"],
["未取得原始解析度像素。","Full resolution pixels were not returned.","原寸のピクセルを取得できませんでした。","원본 해상도의 픽셀을 받지 못했습니다."],
["不支援的像素格式：{s}","Unsupported pixel format: {1}","未対応のピクセル形式: {1}","지원하지 않는 픽셀 형식: {1}"],
["已取消讀取","Reading was cancelled","読み込みを取り消しました","읽기를 취소했습니다"],
["選取圖層在畫布內沒有可見像素。","The selected layer has no visible pixels on the canvas.","選択レイヤーにはカンバス内に見えるピクセルがありません。","선택한 레이어에 캔버스 안에서 보이는 픽셀이 없습니다."],
["請選取一個來源像素圖層。","Select one source pixel layer.","元になるピクセルレイヤーを1つ選んでください。","원본 픽셀 레이어를 하나 선택하세요."],
["請選取原始像素圖層，避免再次製版。","Select the original pixel layer, not one already printed.","製版済みではなく、元のピクセルレイヤーを選んでください。","이미 제판한 것이 아닌 원본 픽셀 레이어를 선택하세요."],
["僅支援選取單一像素圖層。","Select a single pixel layer.","ピクセルレイヤーを1つだけ選んでください。","픽셀 레이어를 하나만 선택하세요."],
["等待 Modal","Waiting for Photoshop","Photoshopの応答待ち","Photoshop 응답 대기 중"],
["連接 BatchPlay","Connecting to Photoshop","Photoshopに接続中","Photoshop에 연결 중"],
["取得文件資訊","Getting document details","書類の情報を取得中","문서 정보 가져오는 중"],
["連接 Imaging API","Connecting to the Imaging API","Imaging APIに接続中","Imaging API에 연결 중"],
["核對選取圖層","Checking the selected layer","選択レイヤーを確認中","선택한 레이어 확인 중"],
["讀取時文件已變更或取消，請重新讀取。","The document changed or reading was cancelled. Read again.","書類が変わったか、取り消されました。読み込み直してください。","문서가 바뀌었거나 취소되었습니다. 다시 읽으세요."],
["未取得來源像素","No source pixels were returned","元のピクセルを取得できませんでした","원본 픽셀을 받지 못했습니다"],
["已取消預覽","The preview was cancelled","プレビューを取り消しました","미리보기를 취소했습니다"],
["未取得預覽影像","No preview image was returned","プレビュー画像を取得できませんでした","미리보기 이미지를 받지 못했습니다"],
["來源文件已變更，請重新讀取","The source document changed; read again","元の書類が変わりました。読み込み直してください","원본 문서가 바뀌었습니다. 다시 읽으세요"],
["缺少墨版資料","Plate data is missing","版のデータがありません","판 데이터가 없습니다"],
["透明墨版尺寸或像素資料不符","The transparent ink has the wrong size or pixel data","透明インク版の寸法かデータが合いません","투명 잉크판의 크기나 픽셀 데이터가 맞지 않습니다"],
["輸出尺寸不符","The output size does not match","出力の寸法が合いません","출력 크기가 맞지 않습니다"],
["提交歷史紀錄失敗，請檢查文件","The history state could not be saved; check the document","ヒストリーを確定できません。書類を確認してください","작업 내역을 저장하지 못했습니다. 문서를 확인하세요"],
["回復歷史紀錄失敗，請檢查文件","The history state could not be restored; check the document","ヒストリーを元に戻せません。書類を確認してください","작업 내역을 되돌리지 못했습니다. 문서를 확인하세요"],
["無法確認來源圖層的位置，請重新讀取。","The source layer's place could not be checked. Read again.","元レイヤーの位置を確認できません。読み込み直してください。","원본 레이어의 위치를 확인할 수 없습니다. 다시 읽으세요."],
["無法確認來源上方的圖層","The layer above the source could not be checked","元レイヤーの上のレイヤーを確認できません","원본 위의 레이어를 확인할 수 없습니다"],
["無法確認新增的像素圖層數量","The number of new pixel layers could not be checked","追加したピクセルレイヤーの数を確認できません","추가된 픽셀 레이어 수를 확인할 수 없습니다"],
["無法確認新圖層位於來源正上方，已停止以保護原圖。","Could not confirm that the new layer is just above the source. Stopped to protect the picture.","新しいレイヤーが元のすぐ上にあるか確認できないため、保護のため停止しました。","새 레이어가 원본 바로 위에 있는지 확인할 수 없어 원본 보호를 위해 멈췄습니다."],
["無法確認新圖層的位置","The new layer's place could not be checked","新しいレイヤーの位置を確認できません","새 레이어의 위치를 확인할 수 없습니다"],
["無法確認輸出圖層位置，已停止以保護原圖。新層 {s}","The output layer's place could not be checked. Stopped to protect the picture. New layer {1}","出力レイヤーの位置を確認できないため、保護のため停止しました。新レイヤー {1}","출력 레이어의 위치를 확인할 수 없어 원본 보호를 위해 멈췄습니다. 새 레이어 {1}"],
["無法取得歷史紀錄 ID","The history ID could not be read","ヒストリーのIDを取得できません","작업 내역 ID를 가져올 수 없습니다"],
["建立效果圖層","Creating the effect layer","効果レイヤーを作成中","효과 레이어 만드는 중"],
["寫入效果像素","Writing the effect pixels","効果のピクセルを書き込み中","효과 픽셀 쓰는 중"],
["無法建立 RGBA 像素資料。","RGBA pixel data could not be made.","RGBAのピクセルデータを作れません。","RGBA 픽셀 데이터를 만들 수 없습니다."],
["無法確認透明墨版的圖層或像素範圍。","The transparent ink's layer or bounds could not be checked.","透明インク版のレイヤーか範囲を確認できません。","투명 잉크판의 레이어나 범위를 확인할 수 없습니다."],
["已取消","Cancelled","取り消しました","취소했습니다"],
["無法確認完整的純色填滿圖層 {s}","The solid fill layer could not be checked: {1}","べた塗りレイヤーを確認できません: {1}","단색 칠 레이어를 확인할 수 없습니다: {1}"],
["無法確認新增的圖層數量 · {s}","The number of new layers could not be checked: {1}","追加したレイヤーの数を確認できません: {1}","추가된 레이어 수를 확인할 수 없습니다: {1}"],
["無法確認新圖層 ID · {s}","The new layer's ID could not be checked: {1}","新しいレイヤーのIDを確認できません: {1}","새 레이어의 ID를 확인할 수 없습니다: {1}"],
["無法確認新增圖層的位置 · {s}","The new layer's place could not be checked: {1}","追加したレイヤーの位置を確認できません: {1}","추가된 레이어의 위치를 확인할 수 없습니다: {1}"],
["無法確認圖層順序 · {s}","The layer order could not be checked: {1}","レイヤーの順序を確認できません: {1}","레이어 순서를 확인할 수 없습니다: {1}"],
["無法檢查選取範圍","The selection could not be checked","選択範囲を確認できません","선택 영역을 확인할 수 없습니다"],
["無法保留選取範圍，請先取消選取","The selection could not be kept; deselect first","選択範囲を保持できません。先に選択を解除してください","선택 영역을 유지할 수 없습니다. 먼저 선택을 해제하세요"],
["無法備份選取範圍","The selection could not be backed up","選択範囲を退避できません","선택 영역을 백업할 수 없습니다"],
["墨版遮色片範圍不符","The ink mask's bounds do not match","インク版マスクの範囲が合いません","잉크판 마스크의 범위가 맞지 않습니다"],
["墨版遮色片長度不符","The ink mask's length does not match","インク版マスクの長さが合いません","잉크판 마스크의 길이가 맞지 않습니다"],
["墨版遮色片讀回不符 · pixel {s}","The ink mask read back differently at pixel {1}","書き込んだインク版マスクが一致しません(ピクセル {1})","다시 읽은 잉크판 마스크가 다릅니다(픽셀 {1})"],
["色標遮色片或混合模式不符","A stop's mask or blend mode does not match","分岐点のマスクか描画モードが合いません","정지점의 마스크나 혼합 모드가 맞지 않습니다"],
["無法確認頂層群組 ID","The top group's ID could not be checked","最上位グループのIDを確認できません","최상위 그룹의 ID를 확인할 수 없습니다"],
["群組、圖層順序或遮色片驗證失敗","The group, layer order or masks did not pass the check","グループ、順序、マスクの確認に失敗しました","그룹, 레이어 순서, 마스크 확인에 실패했습니다"],
["無法確認三色群組與紙張的疊印順序。","The order of the 3-stop group and the paper could not be checked.","3色グループと用紙の重なり順を確認できません。","3색 그룹과 용지의 순서를 확인할 수 없습니다."],
["色標順序不符。","The stops are out of order.","分岐点の順序が合いません。","정지점 순서가 맞지 않습니다."],
["群組內紙紋未正確剪裁至 Paper。","The paper texture is not clipped to Paper.","紙目が Paper にクリッピングされていません。","종이결이 Paper에 클리핑되지 않았습니다."],
["墨版混合或連結狀態不符","An ink's blending or link does not match","インク版の描画モードかリンクが合いません","잉크판의 혼합이나 연결 상태가 맞지 않습니다"],
["無法確認群組名稱","The group's name could not be checked","グループ名を確認できません","그룹 이름을 확인할 수 없습니다"],
["未選取新 Paper 圖層","The new Paper layer is not selected","新しい Paper レイヤーが選択されていません","새 Paper 레이어가 선택되지 않았습니다"],
["PRINT LAB 群組 · {t}","PRINT LAB group: {1}","PRINT LAB グループ: {1}","PRINT LAB 그룹: {1}"],
["Paper Texture 含有效果或未辨識的欄位（{s}），已停止以保留紙紋。","Paper Texture has effects or an unknown field ({1}). Stopped to keep it.","Paper Texture に効果か不明な項目({1})があるため停止しました。","Paper Texture에 효과나 알 수 없는 항목({1})이 있어 멈췄습니다."],
["Paper Texture 的 ID、名稱或圖層位置不符。","The ID, name or place of Paper Texture does not match.","Paper Texture のID、名前、位置が合いません。","Paper Texture의 ID, 이름, 위치가 맞지 않습니다."],
["Paper Texture 須為像素圖層，讀回類型 {s}。","Paper Texture must be a pixel layer; found type {1}.","Paper Texture はピクセルレイヤーである必要があります(種類 {1})。","Paper Texture는 픽셀 레이어여야 합니다(종류 {1})."],
["Paper Texture 含有遮色片。","Paper Texture has a mask.","Paper Texture にマスクがあります。","Paper Texture에 마스크가 있습니다."],
["Paper Texture 未確認剪裁至 Paper，group={s}","Paper Texture is not confirmed as clipped to Paper, group={1}","Paper Texture の Paper へのクリッピングを確認できません, group={1}","Paper Texture가 Paper에 클리핑되었는지 확인할 수 없습니다, group={1}"],
["Paper Texture 須為線性光源，讀回 {s}。","Paper Texture must use Linear Light; found {1}.","Paper Texture の描画モードはリニアライトにしてください(現在 {1})。","Paper Texture는 선형 라이트여야 합니다(현재 {1})."],
["無法確認群組名稱或 ID。","The group's name or ID could not be checked.","グループの名前かIDを確認できません。","그룹의 이름이나 ID를 확인할 수 없습니다."],
["群組含遮色片或剪裁，無法續加。","The group has a mask or is clipped, so nothing can be added.","グループにマスクかクリッピングがあるため追加できません。","그룹에 마스크나 클리핑이 있어 추가할 수 없습니다."],
["請先顯示並解除鎖定 PRINT LAB 群組。","Show and unlock the PRINT LAB group first.","先に PRINT LAB グループを表示し、ロックを解除してください。","PRINT LAB 그룹을 먼저 표시하고 잠금을 해제하세요."],
["Paper Texture 下方缺少 Paper。","There is no Paper under Paper Texture.","Paper Texture の下に Paper がありません。","Paper Texture 아래에 Paper가 없습니다."],
["群組內沒有可辨識的墨版或紙張。","The group has no ink or paper that can be recognised.","グループ内に認識できるインク版や用紙がありません。","그룹에 알아볼 수 있는 잉크판이나 용지가 없습니다."],
["請將子群組「{s}」移到群組外。","Move the subgroup “{1}” out of the group.","サブグループ「{1}」をグループの外へ移してください。","하위 그룹 ‘{1}’을(를) 그룹 밖으로 옮기세요."],
["圖層「{s}」的 ID 無效或重複。","The ID of layer “{1}” is invalid or repeated.","レイヤー「{1}」のIDが無効か重複しています。","레이어 ‘{1}’의 ID가 잘못되었거나 중복됩니다."],
["有多個 Paper，請只保留一張紙。","There is more than one Paper. Keep only one.","Paper が複数あります。1つだけ残してください。","Paper가 여러 개입니다. 하나만 남기세요."],
["Paper 下方僅支援一般像素素材。請將「{s}」移到群組外。","Only plain pixel layers may sit under Paper. Move “{1}” out of the group.","Paper の下に置けるのは通常のピクセルレイヤーだけです。「{1}」をグループの外へ。","Paper 아래에는 일반 픽셀 레이어만 둘 수 있습니다. ‘{1}’을(를) 그룹 밖으로 옮기세요."],
["只允許一個 Paper Texture，請放在 Paper 正上方。","Only one Paper Texture is allowed, just above Paper.","Paper Texture は1つだけ、Paper のすぐ上に置いてください。","Paper Texture는 하나만, Paper 바로 위에 두세요."],
["Paper 須使用正常模式。","Paper must use Normal blending.","Paper の描画モードは「通常」にしてください。","Paper는 표준 모드여야 합니다."],
["「{s}」不符合墨版命名。請還原版名，或將素材移到群組外。","“{1}” is not an ink name. Restore its name or move it out of the group.","「{1}」はインク版の名前ではありません。名前を戻すか、グループの外へ移してください。","‘{1}’은(는) 잉크판 이름이 아닙니다. 이름을 되돌리거나 그룹 밖으로 옮기세요."],
["墨版編號重複，請檢查「{s}」。","An ink number is repeated; check “{1}”.","インク版の番号が重複しています。「{1}」を確認してください。","잉크판 번호가 중복됩니다. ‘{1}’을(를) 확인하세요."],
["「{s}」須為無遮色片的像素墨版。","“{1}” must be a pixel ink without a mask.","「{1}」はマスクのないピクセルのインク版にしてください。","‘{1}’은(는) 마스크 없는 픽셀 잉크판이어야 합니다."],
["「{s}」缺少遮色片。","“{1}” has no mask.","「{1}」にマスクがありません。","‘{1}’에 마스크가 없습니다."],
["請將「{s}」設為 Multiply（色彩增值）。","Set “{1}” to Multiply.","「{1}」の描画モードを「乗算」にしてください。","‘{1}’을(를) ‘곱하기’로 설정하세요."],
["無法確認群組底端。","The bottom of the group could not be checked.","グループの下端を確認できません。","그룹의 아래 끝을 확인할 수 없습니다."],
["無法取得圖層清單","The list of layers could not be read","レイヤーの一覧を取得できません","레이어 목록을 가져올 수 없습니다"],
["無法確認群組起點。","The start of the group could not be checked.","グループの始まりを確認できません。","그룹의 시작을 확인할 수 없습니다."],
["無法確認圖層結構","The layer structure could not be checked","レイヤー構造を確認できません","레이어 구조를 확인할 수 없습니다"],
["請將同名圖層「PRINT LAB」改名。","Rename the other layer called “PRINT LAB”.","同名のレイヤー「PRINT LAB」の名前を変えてください。","같은 이름의 레이어 ‘PRINT LAB’의 이름을 바꾸세요."],
["請將 PRINT LAB 群組移至文件最外層。","Move the PRINT LAB group to the top level.","PRINT LAB グループを最上位の階層へ移してください。","PRINT LAB 그룹을 문서의 최상위로 옮기세요."],
["有多個同名群組，請將其他 PRINT LAB 群組改名。","There is more than one PRINT LAB group. Rename the others.","PRINT LAB グループが複数あります。他の名前を変えてください。","PRINT LAB 그룹이 여러 개입니다. 나머지의 이름을 바꾸세요."],
["無法確認新圖層位於共用群組內","Could not confirm that the new layer is in the shared group","新しいレイヤーが共有グループ内にあるか確認できません","새 레이어가 공유 그룹 안에 있는지 확인할 수 없습니다"],
["請先顯示並解除鎖定 Paper，再套用紙色。","Show and unlock Paper first, then apply the color.","先に Paper を表示しロックを解除してから紙色を適用してください。","Paper를 먼저 표시하고 잠금을 해제한 뒤 종이색을 적용하세요."],
["請先啟用並連結 Paper 的遮色片。","Turn on and link the mask of Paper first.","先に Paper のマスクを有効にしてリンクしてください。","Paper의 마스크를 먼저 켜고 연결하세요."],
["無法確認原有 Paper 遮色片，已保留原圖。請檢查遮色片。","The existing Paper mask could not be checked, so nothing was changed. Check the mask.","既存の Paper マスクを確認できないため変更していません。マスクを確認してください。","기존 Paper 마스크를 확인할 수 없어 그대로 두었습니다. 마스크를 확인하세요."],
["無法確認更新後的紙張顏色。","The new paper color could not be checked.","更新後の紙色を確認できません。","바뀐 종이색을 확인할 수 없습니다."],
["無法確認 Paper 已恢復整張畫布。","Could not confirm that Paper covers the whole canvas again.","Paper がカンバス全体に戻ったか確認できません。","Paper가 캔버스 전체로 돌아왔는지 확인할 수 없습니다."],
["請確認 Paper Texture 可見、未鎖定，且沒有遮色片。","Make sure Paper Texture is visible, unlocked and has no mask.","Paper Texture が表示され、ロックもマスクもないことを確認してください。","Paper Texture가 보이고 잠금과 마스크가 없는지 확인하세요."],
["寫入紙紋","Writing the paper texture","紙目を書き込み中","종이결 쓰는 중"],
["無法確認紙紋符合來源圖層邊界。","Could not confirm that the paper texture fits the source layer.","紙目が元レイヤーの範囲に合うか確認できません。","종이결이 원본 레이어 경계에 맞는지 확인할 수 없습니다."],
["無法確認紙紋涵蓋整張畫布。","Could not confirm that the paper texture covers the canvas.","紙目がカンバス全体を覆うか確認できません。","종이결이 캔버스 전체를 덮는지 확인할 수 없습니다."],
["核對剪裁與線性光源","Checking the clipping and Linear Light","クリッピングとリニアライトを確認中","클리핑과 선형 라이트 확인 중"],
["Paper Texture 未緊接在 Paper 上方。","Paper Texture is not just above Paper.","Paper Texture が Paper のすぐ上にありません。","Paper Texture가 Paper 바로 위에 있지 않습니다."],
["未選取已核對的 Paper Texture。","The checked Paper Texture is not selected.","確認済みの Paper Texture が選択されていません。","확인한 Paper Texture가 선택되지 않았습니다."],
["無法確認紙紋的不透明度。","The paper texture's opacity could not be checked.","紙目の不透明度を確認できません。","종이결의 불투명도를 확인할 수 없습니다."],
["紙紋像素尺寸不符。","The paper texture has the wrong pixel size.","紙目のピクセル寸法が合いません。","종이결의 픽셀 크기가 맞지 않습니다."],
["共用群組、圖層順序或遮色片驗證失敗","The shared group, layer order or masks did not pass the check","共有グループ、順序、マスクの確認に失敗しました","공유 그룹, 레이어 순서, 마스크 확인에 실패했습니다"],
["共用群組的新墨版或遮色片驗證失敗","The new ink or mask in the shared group did not pass the check","共有グループの新しい版かマスクの確認に失敗しました","공유 그룹의 새 판이나 마스크 확인에 실패했습니다"],
["建立透明像素墨版","Creating the transparent ink","透明なインク版を作成中","투명 잉크판 만드는 중"],
["建立遮色片墨版","Creating the masked ink","マスク付きインク版を作成中","마스크 잉크판 만드는 중"],
["無法確認新墨版的 ID。","The new ink's ID could not be checked.","新しいインク版のIDを確認できません。","새 잉크판의 ID를 확인할 수 없습니다."],
["寫入透明墨版","Writing the transparent ink","透明なインク版を書き込み中","투명 잉크판 쓰는 중"],
["寫入{t}遮色片","Writing the mask: {1}","マスクを書き込み中: {1}","마스크 쓰는 중: {1}"],
["色標","Stops","分岐点","정지점"],
["感熱","Thermal","感熱紙","감열"],
["絲網","Screen print","シルクスクリーン","실크스크린"],
["核對墨版","Checking the ink","インク版を確認中","잉크판 확인 중"],
["紙紋參數不符。","The paper texture settings do not match.","紙目の設定が合いません。","종이결 설정이 맞지 않습니다."],
["雙色墨版資料不符。","The two-color plate data does not match.","2色の版データが合いません。","2색 판 데이터가 맞지 않습니다."],
["未知的四色預設。","Unknown CMYK preset.","不明なCMYKプリセットです。","알 수 없는 CMYK 사전 설정입니다."],
["需要四色遮色片。","Four CMYK masks are needed.","CMYKのマスクが4枚必要です。","CMYK 마스크 네 개가 필요합니다."],
["需要三個色標。","Three stops are needed.","分岐点が3つ必要です。","정지점 세 개가 필요합니다."],
["核對漸層對應群組","Checking the gradient map group","グラデーションマップのグループを確認中","그라디언트 맵 그룹 확인 중"],
["檢查來源","Checking the source","元レイヤーを確認中","원본 확인 중"],
["遮色片格式不符","The mask has the wrong format","マスクの形式が合いません","마스크 형식이 맞지 않습니다"],
["此版本缺少遮色片 API，請改用 Quick Apply","This Photoshop has no mask API; use Quick Apply","このバージョンにはマスクAPIがありません。クイック適用を使ってください","이 버전에는 마스크 API가 없습니다. 빠른 적용을 쓰세요"],
["來源圖層紙張範圍不符。","The paper area does not match the source layer.","用紙の範囲が元レイヤーと合いません。","용지 범위가 원본 레이어와 맞지 않습니다."],
["撕邊紙張遮色片格式不符","The torn paper mask has the wrong format","破れた縁のマスク形式が合いません","찢긴 종이 마스크의 형식이 맞지 않습니다"],
["此版本缺少遮色片 API，請改用整張畫布。","This Photoshop has no mask API; use Whole Canvas.","このバージョンにはマスクAPIがありません。「カンバス全体」にしてください。","이 버전에는 마스크 API가 없습니다. ‘캔버스 전체’를 쓰세요."],
["此版本缺少遮色片 API，請把撕邊設為 0","This Photoshop has no mask API; set Torn Edge to 0","このバージョンにはマスクAPIがありません。「破れた縁」を0にしてください","이 버전에는 마스크 API가 없습니다. ‘찢긴 가장자리’를 0으로 하세요"],
["檢查共用群組","Checking the shared group","共有グループを確認中","공유 그룹 확인 중"],
["新增紙張","Adding the paper","用紙を追加中","용지 추가 중"],
["更新紙色","Updating the paper color","紙色を更新中","종이색 업데이트 중"],
["核對輸出群組","Checking the output group","出力グループを確認中","출력 그룹 확인 중"],
["核對雙色墨版","Checking the two inks","2色のインク版を確認中","2색 잉크판 확인 중"],
["核對紙紋圖層","Checking the paper texture","紙目のレイヤーを確認中","종이결 레이어 확인 중"],
["核對紙張與紙紋順序","Checking the paper and texture order","用紙と紙目の順序を確認中","용지와 종이결 순서 확인 중"],
["建立紙張底色","Creating the paper color","紙色を作成中","종이색 만드는 중"],
["建立紙紋","Creating the paper texture","紙目を作成中","종이결 만드는 중"],
["核對三色與紙張","Checking the stops and the paper","3色と用紙を確認中","3색과 용지 확인 중"],
["建立油墨圖層","Creating the ink layer","インクレイヤーを作成中","잉크 레이어 만드는 중"],
["還原選取範圍","Restoring the selection","選択範囲を復元中","선택 영역 복원 중"],
["Solid Ink 需要讀取選取圖層的透明度。","Solid Ink needs the transparency of the selected layer.","ベタ版には選択レイヤーの透明度が必要です。","솔리드 잉크에는 선택한 레이어의 투명도가 필요합니다."],
["紙材資料不完整，請重新解壓縮外掛。","The paper files are incomplete. Install the plug-in again.","用紙のデータが不完全です。プラグインを入れ直してください。","용지 데이터가 불완전합니다. 플러그인을 다시 설치하세요."],
["紙紋尺寸或強度超出範圍。","The paper texture's scale or strength is out of range.","紙目の大きさか強さが範囲外です。","종이결의 크기나 강도가 범위를 벗어났습니다."],
["沒有可輸出的油墨，請檢查素材、濃度或製版方式。","There is no ink to write. Check the picture, density or screen.","出力するインクがありません。素材、濃度、スクリーンを確認してください。","출력할 잉크가 없습니다. 소재, 농도, 스크린을 확인하세요."],
["無法確認來源圖層範圍。","The source layer's bounds could not be checked.","元レイヤーの範囲を確認できません。","원본 레이어의 범위를 확인할 수 없습니다."],
["紙張輸出範圍不符。","The paper's output area does not match.","用紙の出力範囲が合いません。","용지 출력 범위가 맞지 않습니다."],
["透明墨版需要來源圖層的透明度。","A transparent ink needs the source layer's transparency.","透明なインク版には元レイヤーの透明度が必要です。","투명 잉크판에는 원본 레이어의 투명도가 필요합니다."],
["偏移後整版超出畫布，請調整 X 或 Y。","The offset moves the whole plate off the canvas. Change X or Y.","オフセットで版全体がカンバスの外に出ます。XかYを調整してください。","오프셋 때문에 판 전체가 캔버스를 벗어납니다. X나 Y를 조정하세요."],
["未知的雙色預設。","Unknown two-color preset.","不明な2色プリセットです。","알 수 없는 2색 사전 설정입니다."],
["需要兩個墨版。","Two inks are needed.","インク版が2つ必要です。","잉크판 두 개가 필요합니다."],
["偏移後沒有可輸出的油墨，請調整 X、Y 或濃度。","No ink is left after the offset. Change X, Y or the density.","オフセット後に出力するインクがありません。X、Y、濃度を調整してください。","오프셋 후 출력할 잉크가 없습니다. X, Y, 농도를 조정하세요."],
["{t} 可先將偏移歸零。","{1} Setting the offset to zero may help.","{1} まずオフセットを0に戻してみてください。","{1} 먼저 오프셋을 0으로 해 보세요."],
["漸層對應的來源尺寸不符。","The gradient map source has the wrong size.","グラデーションマップの元の寸法が合いません。","그라디언트 맵 원본의 크기가 맞지 않습니다."],
["需要 C、M、Y、K 四個墨版。","Four inks, C, M, Y and K, are needed.","C、M、Y、Kの4版が必要です。","C, M, Y, K 네 판이 필요합니다."],
["彩色來源資料不符。","The color source data does not match.","カラーの元データが合いません。","컬러 원본 데이터가 맞지 않습니다."],
["透明輸出需要完整的三色色標或四色墨版。","Transparent output needs all three stops or all four inks.","透明出力には3つの分岐点か4つのインク版がすべて必要です。","투명 출력에는 정지점 세 개나 잉크판 네 개가 모두 필요합니다."],
["{s} 等 {n} 層","{1} and more, {2} layers","{1} ほか計{2}レイヤー","{1} 외, 총 {2}개 레이어"],
["色調分離 階","Posterize, levels","ポスタリゼーション","포스터화 단계"],
["語言","Language","言語","언어"],
["紙 {s}","paper {1}","紙 {1}","종이 {1}"],
["尚未儲存設定 {n}","Slot {1} is empty","スロット {1} は空です","슬롯 {1}은 비어 있습니다"],
["尚未儲存{t}設定 {n}","Slot {2} is empty: {1}","スロット {2} は空です: {1}","슬롯 {2}은 비어 있습니다: {1}"],
["已套用儲存{t}設定 {n}","Loaded slot {2}: {1}","スロット {2} を読み込みました: {1}","슬롯 {2}을 불러왔습니다: {1}"]
];
})());
let lang='zh',rewording=false,langOpen=false,fixedWords=null;
const langKey='printlab.lang',told=new Map();
const tr=s=>lang==='zh'?s:tongue.text(s,lang);
// A source is the Chinese text, or a function of the translator where a name
// from the document or from the user sits inside it.
function show(el,what,source){
  const text=typeof source==='function'?source(tr):tr(source);
  if(what==='text'){if(el.textContent!==text)el.textContent=text;}
  else if(what==='title')el.title=text;
  else el.setAttribute(what,text);
}
function tell(el,what,source){
  const key=el.id||el,entry=told.get(key)||{};
  entry.el=el;entry[what]=source;told.set(key,entry);
  show(el,what,source);
}
const say=(el,source)=>tell(el,'text',source),sayTitle=(el,source)=>tell(el,'title',source);
// The words of index.html: names, titles and menus, gathered the first time
// another language is shown. What the panel writes itself is in told.
function gatherWords(){
  const list=[];
  if(typeof document.querySelectorAll!=='function')return list;
  for(const el of document.querySelectorAll('#panel *')){
    const tag=String(el.tagName||'').toLowerCase(),known=told.get(el.id||el)||{};
    if(tag==='sp-menu'||tag==='sp-menu-item')continue;
    if(tag==='sp-dropdown')list.push({el,items:Array.from(el.querySelectorAll('sp-menu-item')).map(item=>item.textContent.trim())});
    else if(!el.children.length&&known.text===undefined){
      const text=String(el.textContent||'').trim();
      if(text&&/[^\x00-\x7f]|[A-Za-z]{2}/.test(text))list.push({el,what:'text',source:text});
    }
    for(const what of ['title','aria-label','placeholder']){
      const text=known[what]===undefined&&el.getAttribute(what);
      if(text)list.push({el,what,source:text});
    }
  }
  return list;
}
function reword(){
  if(!fixedWords)fixedWords=gatherWords();
  $('panel').className=lang==='zh'?'':'words '+lang;
  const menus=[];
  for(const {el,what,source,items} of fixedWords){
    if(what){show(el,what,source);continue;}
    // A menu keeps its old words until its items are made again, and then
    // needs its choice set once more.
    const menu=el.querySelector('sp-menu'),at=Math.max(0,Number(el.selectedIndex)||0);
    menu.innerHTML='';
    items.forEach((text,i)=>{
      const item=document.createElement('sp-menu-item');
      item.textContent=tr(text);if(i===at)item.setAttribute('selected','');
      menu.appendChild(item);
    });
    menus.push([el,at]);
  }
  const settle=()=>{for(const [el,at] of menus)el.selectedIndex=at;};
  if(menus.length){rewording=true;settle();setTimeout(()=>{settle();setTimeout(()=>{rewording=false;},0);},0);}
  for(const entry of told.values())for(const what of ['text','title','aria-label'])if(entry[what]!==undefined)show(entry.el,what,entry[what]);
}
function setLang(next){
  if(busy||next===lang||!tongue.langs.includes(next))return;
  lang=next;
  try{const store=lookStore();if(store)store.setItem(langKey,lang);}catch(_){}
  reword();syncStyle();syncLang();
}
// The language chosen before, or the one Photoshop runs in.
function restoreLang(){
  let saved=null;
  try{const store=lookStore();saved=store&&store.getItem(langKey);}catch(_){}
  if(tongue.langs.includes(saved)){lang=saved;return;}
  try{lang=tongue.of(require('uxp').host.uiLocale);}catch(_){lang='zh';}
}
const langMarks={zh:'繁',en:'EN',ja:'日',ko:'한'};
function openLang(open){langOpen=open&&!busy;syncLang();}
function syncLang(){
  $('langToggle').textContent=langMarks[lang];
  inkAttribute($('langToggle'),'expanded',langOpen);
  $('langRow').style.display=langOpen?'flex':'none';
  for(const id of tongue.langs){inkAttribute($('lang_'+id),'pressed',id===lang);$('lang_'+id).style.borderColor=id===lang?'#59A8FF':'#777777';}
}
let initialized=false,src=null,p=Object.assign({},engine.DEFAULTS),busy=false,zoom=null,cx=0,cy=0,timer=null,revision=0,rendering=false,pendingBase=null,pendingDetail=null;
// Disclosure state never enters a saved look, preview job or Undo step.
// Three pages share the space under the preview (v0.6.178): find a style,
// adjust it, or open what was saved. One page shows at a time, and one group
// of settings on the Adjust page.
let openPage='style',openDetail='',detailPicked=false;
const pages={style:'styleDetail',adjust:'adjustPage',look:'savedDetail'};
const detailPanels={screen:'screenDetail',tone:'toneDetail',color:'colorDetail',transfer:'transferControls',effect:'effectDetail',sheet:'sheetDetail',random:'randomDetail'};
const transferKeys=['dropout','mottle','bleed','ghost','ghostShift','slur','hickey','scratch','scum','hollow','edgeLoss','fabric','impress','fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','inkSeed'];
const thresholdKeys=['threshold','toner','tonerSeed','localContrast','localRadius'];
// Keep single-screen settings apart from the two plates. Field edits can
// replace p, so save the current object before switching editors.
const pair=engine.pairDefaults();
let paired=false,editing=0,single=null;
let fourColor=false,processIndex=0,blackGeneration=100;
// CMYK fold belongs to the sheet, not to a plate: styles, Random and Reset
// keep it, and every plate is stamped with it when rendered or applied.
let cmykFold={fold:0,foldLayout:'cross',foldShift:0,torn:0,pins:0,punch:0,dogEar:0,tape:0,marks:0,thumb:0,sun:0,stain:0,mottle:0,dropout:0,sheetSeed:0,bleed:0,ghost:0,ghostShift:3,slur:0,pressDown:false,hickey:0,scratch:0,scum:0,hollow:0,edgeLoss:0,fabric:0,film:0,simplify:0,wearSize:100,inkSeed:1};
// CMYK press textures (v0.6.93): Bleed, Doubling and Slur follow each
// plate's own dots, but one setting serves all four plates, like the
// sheet. Hickeys, Scratches, Scumming, Hollow Solids and the ink seed that
// places them joined in v0.6.94. The Ink Texture panel shows them in CMYK and edits these values;
// the current plate's p mirrors them so the panel needs no new controls.
const cmykPressKeys=['bleed','ghost','ghostShift','slur','pressDown','hickey','scratch','scum','hollow','edgeLoss','fabric','film','simplify','wearSize','inkSeed'];
function pressFromSheet(){if(fourColor)for(const k of cmykPressKeys)p[k]=cmykFold[k];}
function pressToSheet(){if(fourColor)for(const k of cmykPressKeys)cmykFold[k]=p[k];}
let processInks=engine.cmykDefaults();
const presetNames=['Classic','Vintage','Graphic','Newsprint','Vivid'];
const presetButtons=[...presetNames,'Custom'];
// Defaults, presets and Random follow the picture's size (v0.6.134), by the
// same rule as the styles: sizeZoom is 1 until a larger picture is read with
// Fit to Picture on. Engine presets stay as written.
let sizeZoom=1;
const sized=q=>roll.sizePlate(q,sizeZoom);
const cmykLook=name=>{const choice=engine.cmykPreset(name);return {...choice,inks:choice.inks.map(sized)};};
const pairLook=name=>engine.pairPreset(name).map(sized);
let presetValues=presetNames.map(cmykLook);
const processFields=['screen','spacing','angle','dotShape','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound','triangleFlip','hybrid','twist','blackPoint','whitePoint','sharpen','contrast','density','gamma','dotGain','minDot','posterize','maxInk','jitter','wave','waveLength','gradient','gradientAngle','organic','dash','relief','lineEdge','engrave','thread','contour','arms','centerX','centerY','rays','hatchLayers','hatchAngle','ditherCell','ditherPattern','stippleSize','ink','offsetX','offsetY','stretch'];
let processBase='Classic',processStyle='Classic',savedCustom=null;
function currentInks(){
  return processInks.map((stored,i)=>Object.assign({},i===processIndex?p:stored,cmykFold));
}
function syncPresets(){
  if(!fourColor){syncPairPresets();return;}
  const inks=currentInks();
  const match=presetValues.findIndex(preset=>preset.black===blackGeneration&&
    preset.inks.every((ink,i)=>processFields.every(k=>ink[k]===inks[i][k])));
  processStyle=presetNames[match]||'Custom';
  if(match<0)savedCustom={inks,black:blackGeneration,base:processBase};
  else processBase=processStyle;
  for(const name of presetButtons){
    const button=$('preset'+name),selected=processStyle===name;
    const label=(selected?'✓ ':'')+(name==='Custom'?'自訂':name==='Newsprint'?'News':name);
    say(button,label);
    inkAttribute(button,'pressed',selected);
    button.style.borderColor=selected?'#59A8FF':'#777777';
  }
  $('presetCustom').style.opacity=savedCustom?'1':'0.5';
  inkAttribute($('presetCustom'),'disabled',busy||!savedCustom);
}
function choosePreset(name){
  if(!fourColor||busy||name===processStyle)return;
  const choice=name==='Custom'?savedCustom:cmykLook(name);
  if(!choice)return;
  // Keep the manual snapshot separate from the live plate editor.
  processBase=choice.base||name;
  blackGeneration=choice.black;
  processInks=choice.inks.map(ink=>Object.assign({},ink));
  p=processInks[processIndex];
  sync();schedule();
}
function syncProcess(){
  if(!fourColor)return;
  syncPresets();
  for(let i=0;i<4;i++){
    const id='process'+i,active=i===processIndex;
    inkAttribute($(id),'pressed',active);
    $(id).style.borderColor=active?'#59A8FF':'#777777';
    $(id+'Mark').style.backgroundColor=(active?p:processInks[i]).ink;
    say($(id+'Text'),(active?'✓ ':'')+'CMYK'[i]);
  }
  $('blackGen').value=blackGeneration;
  $('blackGenN').value=String(blackGeneration);
  $('cmykFold').value=cmykFold.fold;$('cmykFoldN').value=String(cmykFold.fold);
  $('cmykTorn').value=cmykFold.torn;$('cmykTornN').value=String(cmykFold.torn);
  $('cmykPins').value=cmykFold.pins;$('cmykPinsN').value=String(cmykFold.pins);
  $('cmykDogEar').value=cmykFold.dogEar;$('cmykDogEarN').value=String(cmykFold.dogEar);
  $('cmykTape').value=cmykFold.tape;$('cmykTapeN').value=String(cmykFold.tape);
  $('cmykMarks').value=cmykFold.marks;$('cmykMarksN').value=String(cmykFold.marks);
  $('cmykThumb').value=cmykFold.thumb;$('cmykThumbN').value=String(cmykFold.thumb);
  $('cmykPunch').value=cmykFold.punch;$('cmykPunchN').value=String(cmykFold.punch);
  $('cmykSun').value=cmykFold.sun;$('cmykSunN').value=String(cmykFold.sun);
  $('cmykStain').value=cmykFold.stain;$('cmykStainN').value=String(cmykFold.stain);
  $('cmykFoldShift').value=cmykFold.foldShift;$('cmykFoldShiftN').value=String(cmykFold.foldShift);
  $('cmykMottle').value=cmykFold.mottle;$('cmykMottleN').value=String(cmykFold.mottle);
  $('cmykDropout').value=cmykFold.dropout;$('cmykDropoutN').value=String(cmykFold.dropout);
  syncCmykFold();
  syncSheetPosters();
  say($('reset'),'Reset '+'CMYK'[processIndex]+' 版');
}
// Sheet presets for CMYK and Gradient Map: one press sets every sheet
// effect they share across their plates (the ones it leaves out to 0), a
// second press clears its own. The fold layout and fold shift are kept.
// Poster is folded and torn; Faded (v0.6.39) sun-faded in a shop window.
const sheetKeys=['fold','torn','pins','punch','dogEar','tape','thumb','sun','stain','mottle','dropout'];
const sheetPresets={Poster:{fold:60,torn:40,pins:50,mottle:25,dropout:15},Faded:{sun:70,mottle:30,dropout:10}};
const sheetPresetLabels={Poster:'舊海報',Faded:'日曬'};
const sheetPresetOn=(name,sheet)=>sheetKeys.every(k=>sheet[k]===(sheetPresets[name][k]??0));
// Old Sheet (v0.6.102): one ＋ 舊紙 section in the detail bar for every mode.
// It shows the current mode's sheet: single and Two Color, CMYK or Gradient
// Map. The dot marks a sheet with any effect on.
function sheetMode(){return fourColor?'cmyk':mapping?'map':'single';}
function syncSheets(){
  const mode=sheetMode();
  for(const [pre,sheet] of [['single',p],['cmyk',cmykFold],['map',mapParams]]){
    const display=pre===mode?'block':'none';
    if($(pre+'Sheet').style.display!==display)$(pre+'Sheet').style.display=display;
    if(pre!==mode)continue;
    const used=(pre==='single'?['fold','torn','pins','punch','dogEar','tape','thumb','sun','stain']:sheetKeys).some(k=>sheet[k]>0)||sheet.marks>0;
    const label='紙張'+(used?' •':''),toggle=$('sheetToggle');
    say(toggle,label);
  }
}
// Random Sheet (v0.6.51): one press draws a fresh old sheet: a fold and its
// layout and shift, torn edge, pin holes, sun fade and water stain, and for
// CMYK and Gradient Map mottle and dropout too. Some effects stay off so
// each draw has its own character; at least one is always on. One Undo step.
function randomSheetValues(random=Math.random,wear=false){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  const maybe=(chance,lo,hi)=>random()<chance?int(lo,hi):0;
  for(;;){
    const v={fold:maybe(.6,40,90),foldLayout:pick(['cross','vertical','horizontal','thirds','crumple']),torn:maybe(.5,20,70),
      pins:maybe(.35,40,80),punch:maybe(.2,30,90),dogEar:maybe(.25,30,80),tape:maybe(.25,30,80),thumb:maybe(.2,30,70),sun:maybe(.45,30,80),stain:maybe(.35,40,90)};
    v.foldShift=v.fold?int(-15,15):0;
    // A new sheet each press (v0.6.55): the marks move even when two draws
    // pick the same amounts.
    v.sheetSeed=int(1,999);
    if(wear)Object.assign(v,{mottle:maybe(.6,10,40),dropout:maybe(.4,5,20)});
    if(sheetKeys.some(k=>v[k]>0))return v;
  }
}
function randomSheet(pre){
  if(busy)return;
  if(pre==='cmyk'){if(!fourColor)return;cmykFold={...cmykFold,...randomSheetValues(Math.random,true)};syncProcess();}
  else if(pre==='map'){if(!mapping)return;mapParams=engine.gradientSettings({...mapParams,...randomSheetValues(Math.random,true)});syncGradient();}
  else{if(mapping||fourColor)return;Object.assign(p,randomSheetValues());sync();syncPresets();}
  schedule();
  status('Random sheet / 隨機舊紙。不喜歡可按 ↶ Undo');
}
function syncSheetPosters(){
  syncSheets();
  for(const [pre,sheet] of [['cmyk',cmykFold],['map',mapParams]])for(const name of Object.keys(sheetPresets)){
    const id=pre+name,selected=sheetPresetOn(name,sheet),label=(selected?'✓ ':'')+sheetPresetLabels[name];
    say($(id),label);
    inkAttribute($(id),'pressed',selected);
    $(id).style.borderColor=selected?'#59A8FF':'#777777';
  }
}
function sheetPresetToggle(name,sheet){
  const on=sheetPresetOn(name,sheet),values={};
  if(on)for(const k of Object.keys(sheetPresets[name]))values[k]=0;
  else for(const k of sheetKeys)values[k]=sheetPresets[name][k]??0;
  return values;
}
function setupProcess(){
  for(const name of presetButtons)bindSwatch('preset'+name,()=>choosePreset(name));
  for(let i=0;i<4;i++)bindSwatch('process'+i,()=>{
    if(!fourColor||busy||processIndex===i)return;
    processInks[processIndex]=p;
    processIndex=i;p=processInks[i];
    sync();if(solo)schedule();
  });
  function update(value){
    if(!fourColor||busy)return;
    const before=blackGeneration;
    if(String(value).trim()&&Number.isFinite(Number(value)))blackGeneration=Math.min(100,Math.max(0,Math.round(Number(value))));
    syncProcess();
    if(blackGeneration!==before)schedule();
  }
  const slide=()=>update($('blackGen').value);
  bind('blackGen','input',slide);bind('blackGen','change',slide);
  bind('blackGenN','change',()=>update($('blackGenN').value));
  bind('processOutput','change',changeOutput);
  // Fold, Torn Edge, Mottle and Dropout belong to the sheet and are shared
  // by all four plates.
  for(const [key,id] of [['fold','cmykFold'],['foldShift','cmykFoldShift'],['torn','cmykTorn'],['pins','cmykPins'],['punch','cmykPunch'],['dogEar','cmykDogEar'],['tape','cmykTape'],['marks','cmykMarks'],['thumb','cmykThumb'],['sun','cmykSun'],['stain','cmykStain'],['mottle','cmykMottle'],['dropout','cmykDropout']]){
    const sheet=value=>{
      if(!fourColor||busy)return;
      const before=cmykFold[key];
      if(String(value).trim()&&Number.isFinite(Number(value)))cmykFold[key]=engine.settings({[key]:Number(value)})[key];
      syncProcess();
      if(cmykFold[key]!==before)schedule();
    };
    bind(id,'input',()=>sheet($(id).value));bind(id,'change',()=>sheet($(id).value));
    bind(id+'N','change',()=>sheet($(id+'N').value));
  }
  for(const pre of ['single','cmyk','map'])bindSwatch(pre+'SheetDice',()=>randomSheet(pre));
  for(const name of Object.keys(sheetPresets))bindSwatch('cmyk'+name,()=>{
    if(!fourColor||busy)return;
    cmykFold={...cmykFold,...sheetPresetToggle(name,cmykFold)};syncProcess();schedule();
  });
  for(const [name,id] of Object.entries(cmykFoldIds))bindSwatch(id,()=>{
    if(!fourColor||busy||cmykFold.foldLayout===name)return;
    cmykFold.foldLayout=name;syncCmykFold();schedule();
  });
}
const cmykFoldIds={cross:'cmykFoldCross',vertical:'cmykFoldVertical',horizontal:'cmykFoldHorizontal',thirds:'cmykFoldThirds',crumple:'cmykFoldCrumple'};
function syncCmykFold(){syncFoldButtons(cmykFoldIds,cmykFold.foldLayout,'cmykFoldRow',cmykFold.fold);}
// Four fold layout buttons, one checked: shared by CMYK and Gradient Map.
// The row only shows once there is a fold to lay out, keeping the panel short.
function syncFoldButtons(ids,layout,row,amount){
  if(row){
    const display=amount>0?'flex':'none';
    // The Fold Shift slider sits right below its layout row and hides with it.
    for(const id of [row,row.replace('FoldRow','FoldShiftRow')])if($(id).style.display!==display)$(id).style.display=display;
  }
  for(const [name,id] of Object.entries(ids)){
    const button=$(id),selected=layout===name,label=(selected?'✓ ':'')+foldLabels[name];
    say(button,label);
    inkAttribute(button,'pressed',selected);
    button.style.borderColor=selected?'#59A8FF':'#777777';
  }
}

let mapping=false,mapParams=engine.gradientDefaults(),stopIndex=0;
const stopNames=['暗部','中間調','亮部'];
const levelChoices=[3,5,9,256];
const gradientKeys=['midpoint','grain','seed','blackPoint','whitePoint','sharpen','fold','foldShift','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','mottle','dropout'];
function syncStops(){
  if(!mapping)return;
  for(let i=0;i<3;i++){
    const id='stop'+i,active=i===stopIndex;
    inkAttribute($(id),'pressed',active);
    $(id).style.borderColor=active?'#59A8FF':'#777777';
    $(id+'Mark').style.backgroundColor=mapParams.colors[i];
    say($(id+'Text'),(active?'✓ ':'')+stopNames[i]);
  }
  say($('inkLabel'),stopNames[stopIndex]);
}
function syncGradient(){
  for(const k of gradientKeys){
    $('map'+k).value=mapParams[k];
    $('map'+k+'N').value=String(mapParams[k]);
  }
  p.ink=mapParams.colors[stopIndex];
  syncInk();
  syncFoldButtons(mapFoldIds,mapParams.foldLayout,'mapFoldRow',mapParams.fold);
  syncSheetPosters();
}
const mapFoldIds={cross:'mapFoldCross',vertical:'mapFoldVertical',horizontal:'mapFoldHorizontal',thirds:'mapFoldThirds',crumple:'mapFoldCrumple'};
// Reverse: shadows take the highlight colour and highlights the shadow
// colour; the midtone stays. The selected stop keeps its place.
function reverseStops(){
  if(!mapping||busy)return;
  mapParams.colors.reverse();
  syncStops();syncGradient();schedule();
  status('Stops reversed / 已反轉色標');
}
function setupGradient(){
  for(let i=0;i<3;i++)bindSwatch('stop'+i,()=>{
    if(!mapping||busy)return;
    stopIndex=i;p.ink=mapParams.colors[i];syncInk();
  });
  bindSwatch('mapReverse',reverseStops);
  bindSwatch('mapAuto',()=>{
    if(!mapping||busy||!src)return;
    mapParams=engine.gradientSettings({...mapParams,...engine.autoLevels(src)});
    syncGradient();schedule();
    status('Levels '+mapParams.blackPoint+'–'+mapParams.whitePoint+' / 已自動設定色階');
  });
  bind('mapLevels','change',()=>{
    if(!mapping||busy)return;
    mapParams.levels=levelChoices[Number($('mapLevels').selectedIndex)]||3;
    schedule();
  });
  for(const key of gradientKeys){
    const id='map'+key;
    function update(raw){
      if(!mapping||busy)return;
      const before=mapParams[key];
      if(String(raw).trim())mapParams=engine.gradientSettings({...mapParams,[key]:Number.isFinite(Number(raw))?Number(raw):before});
      // Raising the black point can push the white point up too.
      for(const k of gradientKeys){$('map'+k).value=mapParams[k];$('map'+k+'N').value=String(mapParams[k]);}
      syncFoldButtons(mapFoldIds,mapParams.foldLayout,'mapFoldRow',mapParams.fold);
      syncSheetPosters();
      if(mapParams[key]!==before)schedule();
    }
    const slide=()=>update($(id).value);
    bind(id,'input',slide);bind(id,'change',slide);
    bind(id+'N','change',()=>update($(id+'N').value));
  }
  bind('mapOutput','change',changeOutput);
  for(const name of Object.keys(sheetPresets))bindSwatch('map'+name,()=>{
    if(!mapping||busy)return;
    mapParams=engine.gradientSettings({...mapParams,...sheetPresetToggle(name,mapParams)});syncGradient();schedule();
  });
  for(const [name,id] of Object.entries(mapFoldIds))bindSwatch(id,()=>{
    if(!mapping||busy||mapParams.foldLayout===name)return;
    mapParams.foldLayout=name;syncGradient();schedule();
  });
}

const pairStyleNames=['Classic','Pop','Sunset','Mint','Misprint'];
let pairBase='Classic';
// Mark the matching style. Any manual change leaves every style unmarked,
// and Reset then returns a plate to the style it started from.
function syncPairPresets(){
  if(!paired)return;
  const plates=currentPair();
  for(const name of pairStyleNames){
    const preset=pairLook(name),button=$('pair'+name);
    const selected=preset.every((plate,i)=>processFields.every(k=>plate[k]===plates[i][k]));
    if(selected)pairBase=name;
    const label=(selected?'✓ ':'')+name;
    say(button,label);
    inkAttribute(button,'pressed',selected);
    button.style.borderColor=selected?'#59A8FF':'#777777';
  }
}
function choosePair(name){
  if(!paired||busy)return;
  const plates=pairLook(name);
  pairBase=name;
  pair[0]=plates[0];pair[1]=plates[1];p=pair[editing];
  sync();schedule();
}
// Two dot plates within 15 degrees (modulo 90; line plates modulo 180)
// beat into a visible moire. Only a warning: no pixel depends on it.
function syncMoire(){
  const note=$('moireNote');
  if(!(paired||fourColor)){if(note.textContent)say(note,'');note.style.display=$('moireFix').style.display='none';return;}
  const plates=paired?currentPair():currentInks(),names=paired?['A','B']:['C','M','Y','K'],close=[];
  for(let i=0;i<plates.length;i++)for(let j=i+1;j<plates.length;j++){
    const a=plates[i],b=plates[j];
    if(a.screen!==b.screen||(a.screen!=='dot'&&a.screen!=='line')||!(a.density>0)||!(b.density>0))continue;
    const period=a.screen==='dot'?90:180,diff=((a.angle-b.angle)%period+period)%period,gap=Math.min(diff,period-diff);
    if(gap<15)close.push(names[i]+'/'+names[j]+' '+Math.round(gap)+'°');
  }
  const text=close.length?'⚠ 角度相近，可能撞網：'+close.join('、'):'';
  say(note,text);
  note.style.display=text?'block':'none';
  $('moireFix').style.display=text?'flex':'none';
}
// Spread Angles restores the classic screen angles, 15/75 for Two Color and
// C15 M75 Y0 K45 for CMYK, and keeps every other plate setting.
const spreadTable={2:[15,75],4:[15,75,0,45]};
function spreadAngles(){
  if(busy||!(paired||fourColor))return;
  const plates=paired?pair:processInks,index=paired?editing:processIndex,angles=spreadTable[plates.length];
  plates.forEach((plate,i)=>{(i===index?p:plate).angle=angles[i];});
  sync();syncPresets();schedule();
  status('Angles spread / 網角已錯開');
}
// Two Color prints both plates on one sheet (v0.6.43): the fold, its
// layout and shift, the torn edge and sun fade are the sheet's. Editing them
// on either plate sets both, and both plates take plate A's ink seed for
// those marks, so they land in the same place.
const pairSheetKeys=['fold','foldLayout','foldShift','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','sheetSeed','wearSize'];
function shareSheet(){
  if(!paired)return;
  const other=pair[1-editing];
  if(other&&other!==p)for(const key of pairSheetKeys)other[key]=p[key];
}
function currentPair(){
  const plates=pair.map((stored,i)=>Object.assign({},i===editing?p:stored));
  // A sheet seed drawn by Random Sheet (v0.6.55) wins over plate A's ink seed.
  const seed=plates[0].sheetSeed||engine.settings(plates[0]).inkSeed;
  for(const plate of plates)plate.sheetSeed=seed;
  return plates;
}
function syncPair(){
  if(!paired)return;
  for(const [i,id] of ['plateA','plateB'].entries()){
    const active=editing===i;
    inkAttribute($(id),'pressed',active);
    $(id).style.borderColor=active?'#59A8FF':'#777777';
    $(id+'Mark').style.backgroundColor=(active?p:pair[i]).ink;
    say($(id+'Text'),(active?'✓ ':'')+(i?'B 上層':'A 下層'));
  }
  say($('reset'),editing?'Reset B 版':'Reset A 版');
  syncPairPresets();
}
// Swap trades every setting of A and B, so the lower ink prints on top.
// The edited side stays, now showing the other plate's settings.
function swapPlates(){
  if(busy||!paired)return;
  pair[editing]=p;
  pair.reverse();
  p=pair[editing];
  sync();schedule();
  status('Plates swapped / 已交換上下層');
}
function syncRegistration(){
  if(paired||fourColor){
    for(const axis of ['offsetX','offsetY'])$(axis).value=String(p[axis]);
    $('stretch').value=String(engine.stretch(p.stretch));
  }
}
function setupRegistration(){
  function move(x,y){
    if(!(paired||fourColor)||busy)return;
    const changed=p.offsetX!==x||p.offsetY!==y;
    p.offsetX=x;p.offsetY=y;
    syncRegistration();
    if(changed){syncPresets();schedule();}
  }
  function grow(n){
    if(!(paired||fourColor)||busy)return;
    const value=engine.stretch(n),changed=engine.stretch(p.stretch)!==value;
    p.stretch=value;
    syncRegistration();
    if(changed){syncPresets();schedule();}
  }
  // Zero clears the whole registration: both offsets and paper stretch.
  bind('zeroOffset','click',()=>{grow(0);move(0,0);});
  bind('stretch','change',()=>{
    const raw=$('stretch').value.trim();
    if(raw!==''&&Number.isFinite(Number(raw)))grow(Number(raw));
    else syncRegistration();
  });
  bind('stretch','keydown',event=>{
    if(!(paired||fourColor)||busy||!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    grow(engine.stretch(p.stretch)+(event.key==='ArrowUp'?1:-1)*(event.shiftKey?5:1));
  });
  for(const key of ['offsetX','offsetY']){
    const field=$(key);
    const update=n=>key==='offsetX'?move(engine.offset(n),p.offsetY):move(p.offsetX,engine.offset(n));
    bind(key,'change',()=>{
      const raw=field.value.trim();
      if(raw!==''&&Number.isFinite(Number(raw)))update(Number(raw));
      else syncRegistration();
    });
    bind(key,'keydown',event=>{
      if(!(paired||fourColor)||busy||!['ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();
      update(p[key]+(event.key==='ArrowUp'?1:-1)*(event.shiftKey?10:1));
    });
  }
}
// Copy the edited plate's screen and its structure to every other plate.
// Ink, angle, registration and tone stay per plate, so a CMYK set keeps
// its separation and its screen angles.
const plateCopyKeys=['screen','spacing','dotShape','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound','triangleFlip','jitter','hybrid','twist','grainSize','seed','grainStretch','stippleSeed','stippleSize','wave','waveLength','gradient','gradientAngle','organic','dash','relief','lineEdge','engrave','thread','contour','arms','centerX','centerY','rays','hatchLayers','hatchAngle','ditherCell','ditherPattern','toner'];
function copyPlateScreen(){
  if(busy||!(paired||fourColor))return;
  const plates=paired?pair:processInks,index=paired?editing:processIndex;
  plates.forEach((plate,i)=>{if(i!==index)for(const k of plateCopyKeys)plate[k]=p[k];});
  syncPresets();schedule();
  status((paired?'Two Color':'CMYK')+' plates use '+p.screen+' / 已套用到全部版');
}
// Copy Tone to All: the edited plate's levels, sharpen and tone sliders
// go to every other plate; screens, inks, angles and offsets stay.
const toneCopyKeys=['blackPoint','whitePoint','sharpen','film','simplify','contrast','density','gamma','dotGain','minDot','posterize','maxInk'];
function copyTone(){
  if(busy||!(paired||fourColor))return;
  const plates=paired?pair:processInks,index=paired?editing:processIndex;
  plates.forEach((plate,i)=>{if(i!==index)for(const k of toneCopyKeys)plate[k]=p[k];});
  syncPresets();schedule();
  status('Tone copied / 色調已套用到全部版');
}
function editPlate(i){
  if(!paired||busy||editing===i)return;
  pair[editing]=p;
  editing=i;p=pair[i];
  sync();if(solo)schedule();
}
// Solo previews only the edited plate: the other plates get zero density,
// so they print no ink. Output always uses every plate.
let solo=false;
function previewPlates(plates,index){
  return solo?plates.map((plate,i)=>i===index?plate:Object.assign({},plate,{density:0})):plates;
}
function toggleSolo(){
  if(busy||!(paired||fourColor))return;
  solo=!solo;syncSolo();schedule();
}
function syncSolo(){
  const button=$('plateSolo'),label=(solo?'✓ ':'')+'單版預覽';
  say(button,label);
  inkAttribute(button,'pressed',solo);
  button.style.borderColor=solo?'#59A8FF':'#777777';
}
// Ellipse Stretch, Ring Size, Cross Thin, Star Points and the Square, Diamond and Hex Round sliders each shape one
// dot, so show each row with its shape only.
function syncEllipse(){
  for(const [id,shape] of [['ellipseRow','ellipse'],['ringRow','ring'],['crossRow','cross'],['starRow','star'],['squareRow','square'],['diamondRow','diamond'],['hexRow','hex'],['triangleRow','triangle']]){
    const row=$(id);
    if(row)row.style.display=p.dotShape===shape?'flex':'none';
  }
  syncFlip();
}
// Alternate: every other triangle, in a checkerboard, points down.
function syncFlip(){
  const button=$('triangleFlip');if(!button)return;
  const label=(p.triangleFlip?'✓ ':'')+'⇅ 上下交錯';
  say(button,label);
  inkAttribute(button,'pressed',!!p.triangleFlip);
  button.style.borderColor=p.triangleFlip?'#59A8FF':'#777777';
}
function toggleFlip(){
  if(busy)return;
  p.triangleFlip=!p.triangleFlip;syncFlip();syncPresets();schedule();
}
const thermalKeys=['fade','streaks','thermalSeed'];
const printKeys=['printLevels','printSpread','printRough','printSeed','printMesh'];
const xeroxKeys=['copyGen','copyDark','copySpeck','copySeed'];
const keys=[...transferKeys,'wearSize','simplify','foldShift',...thresholdKeys,...thermalKeys,...printKeys,...xeroxKeys,'grainStretch','arms','rays','centerX','centerY','wave','waveLength','gradient','gradientAngle','organic','hatchLayers','ditherCell','spacing','angle','grainSize','seed','blackPoint','whitePoint','sharpen','film','contrast','density','gamma','dotGain','minDot','posterize','maxInk','jitter','hybrid','twist','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound','dash','relief','lineEdge','engrave','thread','contour','hatchAngle','stippleSeed','stippleSize'];
let lastStage='Startup';
function status(s,isError=false){
  if(!isError)lastStage=s;
  const footer=$('status'),diagnostic=$('readStatus');
  if(footer)say(footer,s);
  if(diagnostic){
    say(diagnostic,s);
    diagnostic.style.display=isError?'block':'none';
    diagnostic.className='status diagnostic'+(isError?' diagnosticError':'');
  }
  console.log('[PRINT LAB 0.6.188-alpha.1]',s);
}
function error(e,stage=lastStage){console.error('[PRINT LAB]',e);status('Error ['+stage+'] / '+(e.message||String(e)),true);}
function buttons(){
  for(const name of presetButtons)inkAttribute($('preset'+name),'disabled',busy||(name==='Custom'&&!savedCustom));
  for(const name of pairStyleNames)inkAttribute($('pair'+name),'disabled',busy);
  inkAttribute($('negative'),'disabled',busy);
  inkAttribute($('pressDown'),'disabled',busy);
  for(const id of Object.values(foldIds))inkAttribute($(id),'disabled',busy);
  if($('triangleFlip'))inkAttribute($('triangleFlip'),'disabled',busy);
  for(const name of textureNames)inkAttribute($('texture'+name),'disabled',busy);
  inkAttribute($('inkSeedDice'),'disabled',busy);
  inkAttribute($('textureCopy'),'disabled',busy);
  inkAttribute($('plateSwap'),'disabled',busy);
  inkAttribute($('lookSave'),'disabled',busy);
  for(const key of [...Object.keys(pages),...Object.keys(detailPanels)])inkAttribute($(key+'Toggle'),'disabled',busy);
  syncUndo();
  for(let i=0;i<3;i++)inkAttribute($('lookSlot'+i),'disabled',busy);
  inkAttribute($('toneCopy'),'disabled',busy);
  syncEffects();
  inkAttribute($('autoLevels'),'disabled',busy||!src);
  inkAttribute($('compare'),'disabled',busy);
  inkAttribute($('patternDice'),'disabled',busy);
  syncLook();
  inkAttribute($('plateCopy'),'disabled',busy);
  inkAttribute($('moireFix'),'disabled',busy);
  inkAttribute($('plateSolo'),'disabled',busy);
  for(const id of ['blackGen','blackGenN','cmykFold','cmykFoldN','cmykTorn','cmykTornN','cmykPins','cmykPinsN','cmykPunch','cmykPunchN','cmykDogEar','cmykDogEarN','cmykTape','cmykTapeN','cmykMarks','cmykMarksN','cmykThumb','cmykThumbN','cmykSun','cmykSunN','cmykStain','cmykStainN','cmykMottle','cmykMottleN','cmykDropout','cmykDropoutN','cmykFoldShift','cmykFoldShiftN','processOutput'])$(id).disabled=busy;
  for(const id of [...Object.values(cmykFoldIds),...Object.values(mapFoldIds),'cmykPoster','mapPoster','cmykFaded','mapFaded','cmykSheetDice','mapSheetDice','singleSheetDice'])inkAttribute($(id),'disabled',busy);
  for(let i=0;i<4;i++)inkAttribute($('process'+i),'disabled',busy);
  for(const id of ['mapOutput','mapLevels',...gradientKeys.map(k=>'map'+k),...gradientKeys.map(k=>'map'+k+'N')])$(id).disabled=busy;
  for(const id of ['stop0','stop1','stop2','mapReverse'])inkAttribute($(id),'disabled',busy);
  inkAttribute($('mapAuto'),'disabled',busy||!src);
  for(const id of ['load','apply','reset','zoomSlider'])$(id).disabled=busy||((id!=='load'&&id!=='reset')&&!src);
  inkAttribute($('fit'),'disabled',busy||!src);
  for(const id of [...keys,...keys.map(k=>k+'N'),'lpiN','offsetX','offsetY','stretch','zeroOffset','ink','outputMode','screenMode','dotShape','ditherPattern','plateScreen','paper','paperDone','clearPaper','textureStrength','textureScale','transferClear',...inkChannels,'inkRGBToggle','inkDone'])$(id).disabled=busy;
  $('applyPaper').disabled=busy||!src||sheet!==stackSheet;
  for(const id of ['plateA','plateB','paperCanvas','paperLayer','stock0',...engine.stocks.map((_,i)=>'stock'+(i+1)),'paperSwatch',...papers.map((_,i)=>'paperPreset'+i),'inkSwatch',...printInks.map((_,i)=>'inkPreset'+i)])inkAttribute($(id),'disabled',busy);
}
// Screen references only. CMYK samples use FOGRA39L Coated -> sRGB,
// relative colorimetric. The second row approximates stencil-print inks.
const printInks=[
  ['C 青','#00A1E4'],['M 洋紅','#E60C80'],['Y 黃','#FFED00'],['K 黑','#2B2B2A'],
  ['M+Y 紅','#E41E25'],['C+Y 綠','#009847'],['C+M 藍','#383286'],['K 50% 灰','#9E9F9F'],
  ['螢光粉','#FF48B0'],['朱紅','#F15060'],['鮮橙','#F47014'],['向日葵黃','#FFB511'],
  ['藍綠','#00838A'],['孔版藍','#0078BF'],['深藍','#254E89'],['紫羅蘭','#765BA7']
];
const inkChannels=['inkR','inkG','inkB'];
let paletteOpen=false,rgbOpen=false;
// Negative belongs to the single-ink plate being edited and shows a check.
function syncNegative(){
  const button=$('negative'),label=(p.invert?'✓ ':'')+'反相';
  say(button,label);
  inkAttribute(button,'pressed',!!p.invert);
  button.style.borderColor=p.invert?'#59A8FF':'#777777';
}
// Vertical Press turns doubling and slur down the page. It belongs to the
// plate's ink texture, so Clear Texture and Reset turn it off.
function syncPress(){
  const button=$('pressDown'),label=(p.pressDown?'✓ ':'')+'直向送紙';
  say(button,label);
  inkAttribute(button,'pressed',!!p.pressDown);
  button.style.borderColor=p.pressDown?'#59A8FF':'#777777';
  syncFold();syncGhost();
}
// Fold Layout belongs to the ink texture with the fold amount: four
// buttons, one checked. Clear Texture and Reset return to the cross fold.
const foldLabels={cross:'十字',vertical:'直摺',horizontal:'橫摺',thirds:'三摺',crumple:'揉皺'};
const foldIds={cross:'foldCross',vertical:'foldVertical',horizontal:'foldHorizontal',thirds:'foldThirds',crumple:'foldCrumple'};
function syncFold(){
  const display=p.fold>0?'flex':'none';
  if($('foldRow').style.display!==display)$('foldRow').style.display=display;
  if($('foldShiftRow').style.display!==display)$('foldShiftRow').style.display=display;
  for(const name of Object.keys(foldLabels)){
    const button=$(foldIds[name]),selected=(p.foldLayout||'cross')===name,label=(selected?'✓ ':'')+foldLabels[name];
    say(button,label);
    inkAttribute(button,'pressed',selected);
    button.style.borderColor=selected?'#59A8FF':'#777777';
  }
}
function chooseFold(name){
  if(busy||p.foldLayout===name)return;
  p.foldLayout=name;syncFold();syncPresets();schedule();
}
// The preview always stays (v0.6.178): only the page under it scrolls, so a
// change is in view while it is made. A panel too short for that scrolls as
// a whole instead, as an unpinned one did before.
const shortPanel=600,snugPanel=680;
let pinned=true,snug=false;
function scroller(){return pinned?$('adjustPage'):$('scrollBody');}
function fitPanel(){
  const h=Number($('panel').clientHeight),known=Number.isFinite(h)&&h>0,stay=!known||h>=shortPanel,small=known&&stay&&h<snugPanel;
  if(stay===pinned&&small===snug)return;
  pinned=stay;snug=small;
  const body=$('scrollBody');
  body.style.overflowY=pinned?'':'auto';
  if(pinned)body.scrollTop=0;
  $('controls').style.flex=pinned?'':'none';
  for(const id of Object.values(pages)){$(id).style.flex=pinned?'':'none';$(id).style.overflowY=pinned?'':'visible';}
  $('recipeRow').style.flex=pinned?'':'none';
  $('recipeRow').style.maxHeight=pinned?'':'285px';
  $('previewBox').style.height=snug?'150px':'';
}
// Original: show the source luminance the screens read, at the same zoom
// and pan, until pressed again. Apply is unchanged.
let comparing=false;
function syncCompare(){
  const button=$('compare'),label=(comparing?'✓ ':'')+'原圖';
  say(button,label);
  inkAttribute(button,'pressed',comparing);
  button.style.borderColor=comparing?'#59A8FF':'#777777';
}
// One and two inks read lightness; Four Color separates the colours.
function originalLabel(){return fourColor?'原圖 · 彩色':'原圖 · 灰階';}
// Only the button turns it on, and only once there is a picture. Any change
// to the look turns it off (v0.6.182): a style picked while it was on used to
// leave the plain picture up, which read as a preview that does not work.
function toggleCompare(){
  if(busy||!src)return;
  comparing=!comparing;syncCompare();
  say($('previewLabel'),previewTitle());
  schedule(false,true);
}
function leaveOriginal(){
  if(!comparing)return;
  comparing=false;syncCompare();
  say($('previewLabel'),previewTitle());
}
// The note and the amber frame follow what is on screen, not the button, so
// they stay until the effect has really taken the picture's place.
function markOriginal(on){
  $('originalNote').style.display=on?'block':'none';
  $('previewBox').style.borderColor=on?'#E0A040':'#666666';
}
function togglePress(){
  if(busy)return;
  p.pressDown=!p.pressDown;pressToSheet();syncPress();syncPresets();schedule();
}
function toggleNegative(){
  if(busy||paired||fourColor||mapping)return;
  p.invert=!p.invert;syncNegative();schedule();
}
// A two- or four-color plate shows the rows its own screen uses.
function plateRows(){
  if(!(paired||fourColor))return;
  // A threshold plate (v0.6.127) shows its own cutoff and toner, as the
  // single Threshold screen does, and no grid or tone curve.
  const cut=p.screen==='threshold';
  $('thresholdControls').style.display=cut?'flex':'none';
  $('toneControls').style.display=cut?'none':'flex';
  $('shapeControls').style.display=$('jitterControls').style.display=p.screen==='dot'||!p.screen?'flex':'none';
  $('gridControls').style.display=cut||p.screen==='grain'||p.screen==='dither'||p.screen==='tone'?'none':'flex';
  $('ditherControls').style.display=p.screen==='dither'?'flex':'none';
  $('grainControls').style.display=p.screen==='grain'?'flex':'none';
  $('angleRow').style.display=p.screen==='stipple'?'none':'flex';
  $('stippleControls').style.display=p.screen==='stipple'?'flex':'none';
  $('waveControls').style.display=p.screen==='dot'||p.screen==='line'||p.screen==='hatch'||p.screen==='circle'||p.screen==='ray'?'flex':'none';
  $('gradientControls').style.display=p.screen==='dot'?'flex':'none';
  $('hatchControls').style.display=p.screen==='hatch'?'flex':'none';
  $('dashControls').style.display=p.screen==='line'?'flex':'none';
  $('edgeControls').style.display=p.screen==='line'||p.screen==='circle'||p.screen==='ray'?'flex':'none';
  $('circleControls').style.display=p.screen==='circle'||p.screen==='ray'?'flex':'none';
  $('rayControls').style.display=p.screen==='ray'?'flex':'none';
  $('armsRow').style.display=p.screen==='circle'?'flex':'none';
  $('spacingRow').style.display=p.screen==='ray'?'none':'flex';
}
function inkAttribute(el,key,value){
  if(typeof el.setAttribute!=='function')return;
  if(key==='label')tell(el,'aria-label',value);else el.setAttribute('aria-'+key,String(value));
}
function paintSwatch(el,hex){
  el.style.backgroundColor=hex;
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const linear=v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);
  el.style.color=.2126*linear(r)+.7152*linear(g)+.0722*linear(b)>.179?'#000000':'#FFFFFF';
}
function syncInk(){
  syncRegistration();
  syncProcess();
  syncStops();
  syncPair();
  $('ink').value=p.ink;
  paintSwatch($('inkSwatch'),p.ink);
  let label=p.ink===engine.DEFAULTS.ink?'預設墨黑':'自訂';
  printInks.forEach(([name,hex],i)=>{
    const chip=$('inkPreset'+i),selected=hex===p.ink;
    if(selected)label=name;
    // Avoid rewriting all 16 chips during every RGB slider event.
    if(selected || chip.textContent){
      say(chip,selected?'✓':'');
      inkAttribute(chip,'pressed',selected);
    }
  });
  say($('inkName'),label);
  inkChannels.forEach((id,i)=>{
    const v=parseInt(p.ink.slice(1+i*2,3+i*2),16);
    if(String($(id).value)!==String(v))$(id).value=v;
    say($(id+'Value'),String(v));
  });
}
function setInk(hex){
  if(busy)return;
  const next=hex.toUpperCase(),changed=p.ink!==next;
  p.ink=next;
  if(mapping)mapParams.colors[stopIndex]=next;
  syncInk();
  if(changed)schedule();
}
function showPalette(open,rgb=false){
  if(busy)return;
  if(open&&paperOpen)showPaper(false);
  paletteOpen=open;
  rgbOpen=open&&rgb;
  $('inkPalette').style.display=open?'flex':'none';
  $('inkRGB').style.display=rgbOpen?'flex':'none';
  say($('inkRGBToggle'),rgbOpen?'收合 RGB':'RGB 微調');
  inkAttribute($('inkSwatch'),'expanded',open);
  inkAttribute($('inkRGBToggle'),'expanded',rgbOpen);
  if(open)scrollToPalette();
}
// An opened palette starts at the top of the page.
function scrollToPalette(){
  setTimeout(()=>{
    const body=scroller(),row=$(paperOpen?'paperRow':'inkRow');
    if(!(paletteOpen||paperOpen)||!Number.isFinite(row.offsetTop)||!Number.isFinite(body.offsetTop))return;
    body.scrollTop=Math.max(0,row.offsetTop-(row.offsetParent===body?0:body.offsetTop));
  },0);
}
function bindSwatch(id,action){
  bind(id,'click',action);
  bind(id,'keydown',e=>{
    if(id==='inkSwatch'&&e.key==='Escape'){showPalette(false);return;}
    if(e.key==='Enter'||e.key===' '){
      if(e.preventDefault)e.preventDefault();
      if(!e.repeat)action();
    }
  });
}
function setupInk(){
  bind('ink','change',()=>{
    const hex=$('ink').value.trim();
    if(busy)return;
    if(/^#[0-9a-f]{6}$/i.test(hex))setInk(hex);
    else{syncInk();status('Color / 請使用 #RRGGBB 格式');}
  });
  bindSwatch('inkSwatch',()=>showPalette(!paletteOpen));
  const close=()=>{
    if(busy||!paletteOpen)return;
    showPalette(false);
    if(typeof $('inkSwatch').focus==='function')$('inkSwatch').focus();
  };
  bind('inkDone','click',close);
  bind('inkPalette','keydown',e=>{if(e.key==='Escape')close();});
  bind('inkRGBToggle','click',()=>{if(paletteOpen)showPalette(true,!rgbOpen);});
  printInks.forEach(([name,hex],i)=>{
    const id='inkPreset'+i,chip=$(id);
    paintSwatch(chip,hex);
    sayTitle(chip,name+' '+hex);
    inkAttribute(chip,'label',name+' '+hex);
    inkAttribute(chip,'pressed',false);
    bindSwatch(id,()=>{if(paletteOpen)setInk(hex);});
  });
  inkChannels.forEach((id,i)=>{
    const update=()=>{
      if(busy||!rgbOpen)return;
      const v=Number($(id).value);
      if(!Number.isInteger(v)||v<0||v>255)return;
      const pos=1+2*i;
      setInk(p.ink.slice(0,pos)+v.toString(16).padStart(2,'0')+p.ink.slice(pos+2));
    };
    bind(id,'input',update);
    bind(id,'change',update);
  });
  showPalette(false);
}
// Keep the shared trial, regular result, CMYK and gradient sheets separate.
// Switching presets only changes inks and registration.
const papers=[
  ['亮白紙','#FFFFFF'],['暖白紙','#FAF7EF'],['象牙紙','#F4E9CE'],['再生紙','#D6D1C5'],
  ['牛皮紙','#C7A276'],['霧藍紙','#D2E0E7'],['鼠尾草綠紙','#D5DFCC'],['粉彩紙','#F3D8D4']
];
function blankSheet(){return {hex:'#FFFFFF',stock:null,scale:100,strength:50,clear:false};}
const resultSheet=blankSheet(),stackSheet=blankSheet();
const processSheet=blankSheet(),mapSheet={...blankSheet(),clear:null};
let sheet=resultSheet,paperOpen=false,appliedSheet=null;
// One physical extent across stocks and output modes. The layer snapshot
// stays untouched, including its history ID for repeat Apply.
let fitPaper=false;
const boundedSheets=new WeakMap();
function paperSource(source){
  if(!fitPaper||clearOutput())return source;
  if(!boundedSheets.has(source))boundedSheets.set(source,engine.layerPaper(source));
  return boundedSheets.get(source);
}
// Preserve the original paperless stops and white Quick output until the
// first explicit gradient sheet choice, then share that choice across both.
function clearOutput(){
  return sheet.clear??(outputMode()==='gradient');
}
// Torn Edge, Pin Holes, Punch Holes and Dog Ear cut the paper too: the edge belongs to the sheet the ink is
// on. Two Color uses the plate torn more (A on a tie); CMYK and Gradient
// Map use their shared sheet values.
function paperTearParams(){
  if(fourColor)return {torn:cmykFold.torn,pins:cmykFold.pins,punch:cmykFold.punch,dogEar:cmykFold.dogEar,inkSeed:engine.settings(currentInks()[0]).inkSeed,sheetSeed:cmykFold.sheetSeed,wearSize:cmykFold.wearSize};
  if(mapping)return {torn:mapParams.torn,pins:mapParams.pins,punch:mapParams.punch,dogEar:mapParams.dogEar,inkSeed:1,sheetSeed:mapParams.sheetSeed};
  if(paired){const [a,b]=currentPair().map(q=>engine.settings(q));return b.torn>a.torn?b:a;}
  return {torn:p.torn,pins:p.pins,punch:p.punch,dogEar:p.dogEar,inkSeed:p.inkSeed,sheetSeed:p.sheetSeed,wearSize:p.wearSize};
}
// A clear output has no paper to tear. The shared Independent Ink stack
// tears its Paper when Apply Paper runs (v0.6.31).
function tearsPaper(){const q=engine.settings(paperTearParams());return !clearOutput()&&(q.torn>0||q.pins>0||q.punch>0||q.dogEar>0);}
// Store only geometry and edge settings for a future mask comparison.
// Never close over the source alpha, luminance, colour or texture cache.
function maskRecipe({width,height,paperRect},params){
  const area={width,height,paperRect};
  return ()=>engine.paperTear(area,params);
}
function paperSheet(source,texture){
  const out=colorPaper(texture);
  if(!out.clear&&(source.paperRect||tearsPaper())){
    out.paperRect=source.paperRect;
    const draw=maskRecipe(source,paperTearParams());
    out.tear=sheet===stackSheet?draw:draw();
  }
  return out;
}
function colorPaper(texture){
  return {hex:sheet.hex,clear:clearOutput(),texture};
}
function paperKey(){
  const tear=tearsPaper()?engine.settings(paperTearParams()):null;
  return [fitPaper,sheet.hex,sheet.stock?.id,sheet.scale,sheet.strength,tear?tear.torn+'/'+tear.pins+'/'+tear.punch+'/'+tear.dogEar+'/'+(tear.sheetSeed||tear.inkSeed)+'/'+tear.wearSize:'',impressing()?'impress'+p.impress:''].join('/');
}
function paperState(){
  const shared=sheet===stackSheet,clear=clearOutput();
  const material=sheet.stock?sheet.stock.label+' '+sheet.strength+'%':'純色';
  const message=shared?(appliedSheet===paperKey()?'本次已套用':'僅試印'):
    outputMode()==='quick'?'合併輸出':sheet.stock?'紙色與紙紋分層':'獨立紙色層';
  say($('paperState'),clear?'透明輸出 · 白底預覽':(fitPaper?'圖層邊界 · ':'')+material+' · '+message);
  for(const [id,label,on] of [['paperCanvas','整張畫布',!fitPaper],['paperLayer','圖層邊界',fitPaper]]){
    say($(id),(on?'✓ ':'')+label);
    $(id).style.borderColor=on?'#69A9FF':'#777';
    inkAttribute($(id),'pressed',on);
  }
  say($('clearPaper'),clear?'恢復紙張':'透明底');
  inkAttribute($('clearPaper'),'pressed',clear);
  say($('paperHint'),shared?(sheet.stock?'新增墨版只加墨。請另按「套用紙張」。':'套用純色會將原有紙紋調至 0%。'):
    clear?'選紙材或紙色即可恢復紙張。':'按「套用」時一起輸出。');
}
function proofSettings(params,texture){
  if(clearOutput()||sheet.hex==='#FFFFFF')return params;
  if(texture)return {...params,paper:sheet.hex};
  // A single Multiply plate on a solid sheet. Keep actual ink bytes unchanged.
  const ink='#'+[1,3,5].map(i=>{
    const channel=hex=>parseInt(hex.slice(i,i+2),16);
    return Math.round(channel(params.ink)*channel(sheet.hex)/255).toString(16).padStart(2,'0');
  }).join('');
  return {...params,ink,paper:sheet.hex};
}
// Stock and tint are independent after choosing a stock's suggested base.
// Only read a packaged binary when a proof or Apply Paper needs it.
const tileCache=new Map();
async function readTile(stock){
  try{
    const storage=require('uxp').storage;
    const root=await storage.localFileSystem.getPluginFolder();
    const assets=await root.getEntry('assets');
    const folder=await assets.getEntry('paper');
    const file=await folder.getEntry(stock.id+'.bin');
    return engine.paperTile(stock,await file.read({format:storage.formats.binary}));
  }catch(e){
    throw Error('無法載入'+stock.label+'。請確認 assets/paper 完整或改選純色。 / '+(e.message||e));
  }
}
// plain: the stock alone, for a reduced proof that presses its own relief.
async function currentTexture(plain=false){
  const stock=sheet.stock,scale=sheet.scale,strength=sheet.strength;
  if(!stock||clearOutput())return null;
  // Keep at most three stocks and their mip levels while browsing the library.
  let entry=tileCache.get(stock.id);
  if(entry)tileCache.delete(stock.id);
  else entry=readTile(stock).catch(e=>{
    if(tileCache.get(stock.id)===entry)tileCache.delete(stock.id);
    throw e;
  });
  tileCache.set(stock.id,entry);
  if(tileCache.size>3)tileCache.delete(tileCache.keys().next().value);
  const texture=engine.paperTexture(await entry,scale,strength);
  // Impression (v0.6.119) reliefs the paper grain from the single plate.
  return impressing()&&!plain?engine.impressTexture(texture,printed(paperSource(src)),p):texture;
}
// Picture effects (v0.6.135) work on the picture before any plate is made,
// so one set serves every mode: the source goes through the stage, and the
// screens, plates and outputs print the result. The host always gets the
// source that was read. fxDraft holds every control; fx is what a look
// stores, null while no effect is on.
let fxDraft=stage.settings({}),fx=null,fxGroup='shift',fxAll=false;
function setFx(next){fxDraft=stage.settings(next||{size:Math.round(sizeZoom*100)});fx=stage.compact(fxDraft);}
function changeFx(values){
  if(busy)return;
  const next=stage.settings({...fxDraft,...values}),was=JSON.stringify(fx);
  fxDraft=next;fx=stage.compact(next);
  syncEffects();
  if(JSON.stringify(fx)!==was)schedule();
}
// shrink: how many times the proof's picture is reduced; scale: picture
// pixels to one proof pixel, which only fine tube patterns read.
// What a zoomed view reads of the picture: itself and what its plates look
// at round it. null when that is all of it.
function readBy(art,spec){
  if(!fx||impressing()||tearsPaper())return null;
  const room=Math.max(...(mapping?[{}]:fourColor?currentInks():paired?currentPair():[p]).map(q=>engine.reach(art,q)));
  return Number.isFinite(room)?{left:spec.left-room,top:spec.top-room,width:spec.width+2*room,height:spec.height+2*room}:null;
}
function printed(art,options={}){return fx?stage.apply(art,fx,{tinted:fourColor,...options}):art;}
// The same picture for a preview, with a pause between effects: the panel
// answers in between, and a preview nobody waits for any more stops there
// and gives null (v0.6.171).
async function printedFor(job,art,options={}){
  if(!fx)return art;
  const run=stage.steps(art,fx,{tinted:fourColor,slices:true,...options});
  for(let since=Date.now();;){
    const r=run.next();
    if(r.done)return r.value;
    if(Date.now()-since<24)continue;
    await new Promise(done=>setTimeout(done,0));
    if(!valid(job))return null;
    since=Date.now();
  }
}
function syncEffects(){
  const on=!!fx,toggle=$('effectToggle'),label='特效'+(on?' •':'');
  say(toggle,label);
  const used=stage.groups.some(([id])=>stage.active(fxDraft,id)),all=fxAll||!used;
  for(const [id,name] of stage.groups){
    const tab=$('fxTab_'+id),chosen=id===fxGroup,text=name+(stage.active(fxDraft,id)?' •':'');
    say(tab,text);
    tab.style.display=all||chosen||stage.active(fxDraft,id)?'flex':'none';
    inkAttribute(tab,'pressed',chosen);inkAttribute(tab,'disabled',busy);tab.style.borderColor=chosen?'#59A8FF':'#777777';
    $('fxGroup_'+id).style.display=chosen?'flex':'none';
  }
  for(const c of stage.controls){
    const id='fx_'+c.key,value=fxDraft[c.key];
    if(stage.folds(c))$('fxRow_'+c.key).style.display=stage.shown(c,fxDraft)?'flex':'none';
    if(stage.menu(c)){$(id).selectedIndex=Math.max(0,c.choices.findIndex(([choice])=>choice===value));$(id).disabled=busy;}
    else if(c.choices)for(const [choice] of c.choices){const el=$(id+'_'+choice),chosen=choice===value;inkAttribute(el,'pressed',chosen);inkAttribute(el,'disabled',busy);el.style.borderColor=chosen?'#59A8FF':'#777777';}
    else{$(id).value=value;$(id).disabled=busy;if(!c.text){$(id+'N').value=String(value);$(id+'N').disabled=busy;}
      else{const lost=stage.missing(value),none=lost.length&&lost.length===new Set(String(value).replace(/\s/g,'')).size,note=!lost.length?'':none?'這些字都還沒有字形，先排 PRINT LAB：'+lost.join(''):'這些字還沒有字形，會略過：'+lost.join('');say($(id+'Note'),note);}}
  }
  // With effects in use only those families show; the rest are one press away.
  const more=$('fxMore'),hint=fxAll?'只看使用中':'其他特效 '+stage.groups.filter(([id])=>$('fxTab_'+id).style.display==='none').length+' 類';
  say(more,hint);
  more.style.display=used?'flex':'none';inkAttribute(more,'expanded',fxAll);inkAttribute(more,'disabled',busy);
  // Nothing on: say what effects do. Something on: what to do with it.
  $('fxTools').style.display=on?'flex':'none';$('fxState').style.display=on?'none':'flex';
  inkAttribute($('fxClear'),'disabled',busy||!on);inkAttribute($('fxDice'),'disabled',busy||!on);
}
// Opening ＋ 特效 lands on a family in use, so its sliders are there at once.
function showUsedEffects(){
  fxAll=false;
  if(stage.active(fxDraft,fxGroup)&&fxGroup!=='base')return;
  // Glow mostly finishes another family, so that one comes first.
  const inUse=stage.groups.filter(([id])=>id!=='base'&&stage.active(fxDraft,id)),used=inUse.find(([id])=>id!=='glow')||inUse[0];
  if(used)fxGroup=used[0];
}
function setupEffects(){
  bindSwatch('fxMore',()=>{if(busy)return;fxAll=!fxAll;syncEffects();});
  for(const [id] of stage.groups)bindSwatch('fxTab_'+id,()=>{if(busy)return;fxGroup=id;syncEffects();});
  for(const c of stage.controls){
    const id='fx_'+c.key;
    if(stage.menu(c)){bind(id,'change',()=>{const choice=c.choices[Number($(id).selectedIndex)];if(choice&&choice[0]!==fxDraft[c.key])changeFx({[c.key]:choice[0]});});continue;}
    if(c.choices){for(const [choice] of c.choices)bindSwatch(id+'_'+choice,()=>changeFx({[c.key]:choice}));continue;}
    if(c.text){bind(id,'change',()=>changeFx({[c.key]:String($(id).value)}));continue;}
    const slide=()=>{const v=Number($(id).value);if(Number.isFinite(v)&&v!==fxDraft[c.key])changeFx({[c.key]:v});};
    bind(id,'input',slide);bind(id,'change',slide);
    bind(id+'N','change',()=>{const text=String($(id+'N').value).trim(),v=Number(text);if(text&&Number.isFinite(v))changeFx({[c.key]:v});else syncEffects();});
  }
  bindSwatch('fxDice',()=>{if(busy||!fx)return;changeFx({seed:1+Math.floor(Math.random()*999)});status('Effect / 特效換一種排列。不喜歡可按 ↶ Undo');});
  bindSwatch('fxClear',()=>{if(busy||!fx)return;setFx(null);syncEffects();schedule();status('Effects off / 已清除特效');});
  syncEffects();
}
function impressing(){return !fourColor&&!paired&&!mapping&&!!src&&p.impress>0;}
function syncStock(){
  const stock=sheet.stock;
  say($('stockName'),stock?stock.label:'純色');
  $('textureControls').style.display=stock?'flex':'none';
  paperState();
  for(let i=0;i<=engine.stocks.length;i++){
    const selected=(i===0?!stock:stock===engine.stocks[i-1]),el=$('stock'+i);
    el.className='stock'+(selected?' stockSelected':'');
    inkAttribute(el,'pressed',selected);
  }
  $('textureStrength').value=sheet.strength;
  $('textureScale').value=sheet.scale;
  say($('strengthValue'),sheet.strength+'%');
  say($('scaleValue'),sheet.scale+'%');
}
function setupStocks(){
  [null,...engine.stocks].forEach((stock,i)=>{
    const id='stock'+i,el=$(id);
    const label=stock?stock.label+' '+stock.hex:'純色 · 保留所選紙色';
    sayTitle(el,label);inkAttribute(el,'label',label);
    bindSwatch(id,()=>{
      if(!paperOpen||busy)return;
      sheet.clear=false;sheet.stock=stock;
      if(stock)sheet.hex=stock.hex;
      syncStock();syncPaper();schedule();scrollToPalette();
    });
  });
  for(const id of ['textureStrength','textureScale']){
    const slide=()=>{
      if(!sheet.stock||!paperOpen||busy)return;
      const v=Math.round(Number($(id).value));
      if(!Number.isFinite(v))return;
      if(id==='textureStrength'){
        const value=Math.max(0,Math.min(100,v));
        if(value===sheet.strength)return;
        sheet.strength=value;
      }else{
        const value=Math.max(50,Math.min(200,v));
        if(value===sheet.scale)return;
        sheet.scale=value;
      }
      sheet.clear=false;syncStock();schedule();
    };
    bind(id,'input',slide);bind(id,'change',slide);
  }
  syncStock();
}
function syncPaper(){
  paperState();
  $('paper').value=sheet.hex;
  paintSwatch($('paperSwatch'),sheet.hex);
  let label='自訂紙色';
  papers.forEach(([name,hex],i)=>{
    const chip=$('paperPreset'+i),selected=hex===sheet.hex;
    if(selected)label=name;
    say(chip,selected?'✓':'');
    inkAttribute(chip,'pressed',selected);
  });
  say($('paperName'),label);
  sayTitle($('paperSwatch'),(sheet.stock?sheet.stock.label+' · ':'')+label+' '+sheet.hex);
}
function pickPaper(hex){
  if(busy)return;
  const next=hex.trim().toUpperCase();
  if(!/^#[0-9A-F]{6}$/.test(next)){
    syncPaper();
    status('Paper / 請使用 #RRGGBB 格式');
    return;
  }
  const changed=clearOutput()||next!==sheet.hex;
  sheet.clear=false;
  sheet.hex=next;
  syncPaper();
  if(changed)schedule();
}
// Ghost Shift only matters while there is some Doubling, so its row stays
// out of the way until then. The distance is kept while hidden.
function syncGhost(){
  const display=p.ghost>0?'flex':'none';
  if($('ghostShiftRow').style.display!==display)$('ghostShiftRow').style.display=display;
  // Vertical Press only turns Doubling and Slur, so it hides while both are
  // 0. Its on/off state is kept.
  const press=p.ghost>0||p.slur>0?'flex':'none';
  if($('pressRow').style.display!==press)$('pressRow').style.display=press;
  // The ink seed only changes a texture that is on, so the seed slider and
  // New Seed hide until one is. The seed is kept.
  const seed=engine.hasTransfer(p)?'flex':'none';
  // CMYK takes only the press textures that follow each plate's dots; its
  // sheet wear lives in the CMYK Old Sheet section.
  const plain=fourColor?'none':'flex';
  for(const id of ['dropoutRow','mottleRow','texturePresets'])if($(id).style.display!==plain)$(id).style.display=plain;
  // Impression reliefs the paper from one plate: single screens only.
  const solo=fourColor||paired?'none':'flex';
  if($('impressRow').style.display!==solo)$('impressRow').style.display=solo;
  for(const id of ['inkSeedRow','inkSeedDiceRow'])if($(id).style.display!==seed)$(id).style.display=seed;
  // Texture Size only matters while a texture, the film grain or Simplify is on.
  const sized=engine.hasTransfer(p)||p.film>0||p.simplify>0?'flex':'none';
  if($('wearSizeRow').style.display!==sized)$('wearSizeRow').style.display=sized;
  // The bleed note only matters with some Bleed. It keeps its place so
  // Clear Texture stays at the right of the row.
  const hint=p.bleed>0?'visible':'hidden';
  if($('bleedHint').style.visibility!==hint)$('bleedHint').style.visibility=hint;
}
function syncTransfer(){
  syncFold();
  syncGhost();
  syncSheets();
  const enabled=engine.hasTransfer(p);
  say($('transferState'),enabled?'已啟用':'關閉');
  say($('transferToggle'),'質感'+(enabled?' •':''));
  syncTexturePresets();
}
function syncDetails(){
  const solid=p.screen==='solid'&&!paired&&!fourColor&&!mapping;
  const texture=!mapping;
  $('processSettings').style.display=fourColor?'flex':'none';
  $('mapSettings').style.display=$('mapTone').style.display=mapping?'flex':'none';
  $('thresholdTone').style.display=p.screen==='threshold'&&!paired&&!fourColor&&!mapping?'flex':'none';
  const visible={screen:!solid,tone:!solid,color:true,transfer:texture,effect:true,sheet:true,random:true};
  if(!visible[openDetail])openDetail=solid?'color':'screen';
  for(const [key,id] of Object.entries(pages)){
    $(id).style.display=openPage===key?'flex':'none';
    inkAttribute($(key+'Toggle'),'expanded',openPage===key);
  }
  for(const [key,id] of Object.entries(detailPanels)){
    const toggle=$(key+'Toggle'),active=openDetail===key;
    (key==='transfer'?$('transferRow'):toggle).style.display=visible[key]?'flex':'none';
    $(id).style.display=active?'flex':'none';
    inkAttribute(toggle,'expanded',active);
  }
  const screenName=mapping?'漸層':'網版';
  say($('screenToggle'),screenName);
  syncTransfer();
  syncEffects();
  inkAttribute($('screenToggle'),'label',mapping?'Gradient / 漸層':'Screen / 網版');
  syncMore();
  $('dotControls').style.display=mapping||solid?'none':'flex';
}
// Controls that are rarely touched wait in a box at the end of their section
// (v0.6.172). It opens by itself when something in it is in use as the
// section opens or a look arrives; the button says so while it is closed.
const moreGroups={
  screen:{jitterControls:['jitter','hybrid','twist'],waveControls:['wave'],gradientControls:['gradient','organic'],dashControls:['dash','relief','engrave','thread','contour'],edgeControls:['lineEdge']},
  tone:{toneMore:['film','simplify','dotGain','minDot','posterize','maxInk']},
  texture:{textureMore:['slur','hickey','scum','hollow','edgeLoss','fabric','impress']},
  sheet:{sheetMore:['pins','punch','dogEar','tape','marks','thumb']}
};
const moreNames={screen:'更多網版',tone:'更多色調',texture:'更多質感',sheet:'更多舊紙'},moreShown={},moreSeen={};
function moreUsed(key){
  const from=key==='sheet'?mapping?mapParams:fourColor?cmykFold:p:p;
  return Object.entries(moreGroups[key]).some(([id,names])=>$(id).style.display!=='none'&&names.some(name=>name==='maxInk'?from[name]<100:Number(from[name])>0));
}
function moreAny(key){return key!=='screen'||Object.keys(moreGroups.screen).some(id=>$(id).style.display!=='none');}
function moreOpen(key){return moreShown[key]??!!moreSeen[key];}
function syncMore(){
  for(const key of Object.keys(moreGroups)){
    const used=moreUsed(key);if(used)moreSeen[key]=true;
    const open=moreOpen(key),text=open?'▴ 收起':'▾ '+moreNames[key]+(used?' •':'');
    for(const id of key==='sheet'?['sheet','cmykSheet','mapSheet']:[key]){
      const button=$(id+'MoreToggle'),any=moreAny(key);
      say(button,text);
      button.style.display=any?'flex':'none';$(id+'More').style.display=any&&open?'flex':'none';
      inkAttribute(button,'expanded',open);inkAttribute(button,'disabled',busy);
    }
  }
  // These four only shape the one above them.
  for(const [id,by] of [['waveLength','wave'],['gradientAngle','gradient'],['localRadius','localContrast'],['tonerSeed','toner']])$(id+'Row').style.display=p[by]>0?'flex':'none';
}
function toggleMore(key){
  if(busy)return;
  moreShown[key]=!moreOpen(key);
  try{const store=lookStore();if(store)store.setItem('printlab.more',Object.keys(moreShown).filter(k=>moreShown[k]).join());}catch(_){}
  syncMore();
}
function restoreMore(){try{const v=lookStore()&&lookStore().getItem('printlab.more');for(const key of String(v||'').split(','))if(moreGroups[key])moreShown[key]=true;}catch(_){}}
function showDetail(key){
  if(busy)return;
  if(key!=='color'&&paletteOpen)showPalette(false);
  if(key!=='sheet'&&paperOpen)showPaper(false);
  openDetail=key;
  // What is in use now decides, not what was in use a while ago.
  for(const k of Object.keys(moreGroups))moreSeen[k]=false;
  if(key==='effect')showUsedEffects();
  syncDetails();
}
// Until a group has been picked by hand, Adjust opens on what makes the look:
// its effects when it has any, its screen otherwise.
function showPage(key){
  if(busy)return;
  openPage=key;fitPanel();
  if(key==='adjust')showDetail(detailPicked?openDetail:stage.groups.some(([id])=>id!=='base'&&stage.active(fxDraft,id))?'effect':'screen');
  else syncDetails();
  if(key==='style')setTimeout(showChosenStyle,0);
}
function setupDetails(){
  for(const key of Object.keys(pages))bindSwatch(key+'Toggle',()=>showPage(key));
  for(const key of Object.keys(detailPanels))bindSwatch(key+'Toggle',()=>{if(!busy)detailPicked=true;showDetail(key);});
  bind('adjustPage','keydown',e=>{if(e.key!=='Escape')return;if(paletteOpen)showPalette(false);if(paperOpen)showPaper(false);});
  syncDetails();
}
// Texture presets set every ink texture amount at once, keeping the ink seed
// and press direction. The matching preset shows a check; any slider change
// that leaves the set unmarks it.
const texturePresets={
  Worn:{dropout:30,mottle:35,hickey:40,scratch:30},
  Wet:{bleed:50,ghost:25,ghostShift:2,slur:35,mottle:20},
  Cheap:{mottle:45,dropout:15,scum:40,bleed:20},
  Stencil:{hollow:45,mottle:30,dropout:10,scum:15},
  // An old poster taken off the wall: folded, torn at the edges, pinned at
  // the corners (v0.6.48), a little worn and scratched.
  Poster:{fold:60,mottle:25,dropout:15,scratch:15,torn:40,pins:50},
  // A poster left in a shop window (v0.6.39): sun-faded from the edges,
  // a little uneven and patchy.
  Faded:{sun:70,mottle:30,dropout:10}
};
const textureNames=Object.keys(texturePresets),textureLabels={Worn:'磨損',Wet:'濕墨',Cheap:'廉價',Stencil:'孔版',Poster:'舊海報',Faded:'日曬'};
function textureValues(name){
  const values={};
  for(const key of transferKeys)if(key!=='inkSeed')values[key]=texturePresets[name][key]??engine.DEFAULTS[key];
  return values;
}
function syncTexturePresets(){
  for(const name of textureNames){
    const values=textureValues(name),selected=Object.keys(values).every(k=>p[k]===values[k]);
    const button=$('texture'+name),label=(selected?'✓ ':'')+textureLabels[name];
    say(button,label);
    inkAttribute(button,'pressed',selected);
    button.style.borderColor=selected?'#59A8FF':'#777777';
  }
}
// New Seed draws another ink seed, never the current one, so every press
// moves the hickeys, scratches, dropout and mottle.
// New Pattern: pick a new seed for the current screen's random layout,
// the same way New Seed does for the ink texture.
const patternSeeds={grain:['seed','顆粒種子'],stipple:['stippleSeed','點描種子'],thermal:['thermalSeed','列印頭種子'],print:['printSeed','絲網種子'],xerox:['copySeed','影印種子'],threshold:['tonerSeed','碳粉種子']};
// Organic dots are laid out by the same seed, which had no control of its own
// on the dot screen (OD3, v0.6.178).
function patternSeed(){return mapping?null:patternSeeds[p.screen]||(p.organic>0&&(p.screen==='dot'||!p.screen)?['seed','排列種子']:null);}
function syncPattern(){
  const entry=patternSeed();
  $('patternRow').style.display=entry?'flex':'none';
  say($('patternName'),entry?entry[1]+' '+p[entry[0]]:'');
}
function newPattern(){
  const entry=patternSeed();
  if(busy||!entry)return;
  const key=entry[0];
  let seed=p[key];
  while(seed===p[key])seed=1+Math.floor(Math.random()*999);
  p[key]=seed;sync();syncPresets();schedule();
}
// Auto Levels: read the source once and set the black and white points of
// the edited screen or plate from its 0.5 % and 99.5 % lightness.
function autoLevel(){
  if(busy||!src||mapping)return;
  Object.assign(p,engine.autoLevels(src));
  sync();syncPresets();schedule();
  status('Levels '+p.blackPoint+'–'+p.whitePoint+' / 已自動設定色階');
}
function newInkSeed(){
  if(busy)return;
  let seed=p.inkSeed;
  while(seed===p.inkSeed)seed=1+Math.floor(Math.random()*999);
  p.inkSeed=seed;pressToSheet();sync();syncPresets();schedule();
}
// Two Color: copy the edited plate's whole ink texture, seed and press
// direction included, to the other plate. CMYK plates take no texture.
function copyTexture(){
  if(busy||!paired)return;
  const other=pair[1-editing];
  for(const key of transferKeys)other[key]=p[key];
  other.pressDown=p.pressDown;other.wearSize=p.wearSize;
  other.foldLayout=p.foldLayout;other.foldShift=p.foldShift;
  syncPresets();schedule();
  status('Ink texture copied / 質感已套用到另一版');
}
function chooseTexture(name){
  if(busy)return;
  Object.assign(p,textureValues(name));
  sync();syncPresets();schedule();
}
function resetTransfer(){
  for(const key of transferKeys)p[key]=engine.DEFAULTS[key];
  p.pressDown=false;p.foldLayout='cross';p.foldShift=0;p.sheetSeed=0;p.wearSize=sized(engine.DEFAULTS).wearSize;
}
function showPaper(open){
  if(busy)return;
  if(open&&paletteOpen)showPalette(false);
  paperOpen=open;
  syncDetails();
  $('paperPalette').style.display=open?'flex':'none';
  inkAttribute($('paperSwatch'),'expanded',open);
  if(open)scrollToPalette();
}
function setupPaper(){
  setupStocks();
  bindSwatch('paperSwatch',()=>showPaper(!paperOpen));
  for(const id of ['paperCanvas','paperLayer'])bindSwatch(id,()=>{
    if(busy||!paperOpen)return;
    const fit=id==='paperLayer';
    if(fitPaper===fit&&sheet.clear===false)return;
    fitPaper=fit;
    sheet.clear=false;
    paperState();schedule();
  });
  bind('paper','change',()=>pickPaper($('paper').value));
  bind('applyPaper','click',()=>apply(true));
  bind('clearPaper','click',()=>{
    if(busy||sheet===stackSheet)return;
    sheet.clear=!clearOutput();
    paperState();schedule();
  });
  const close=()=>{
    if(busy||!paperOpen)return;
    showPaper(false);
    if(typeof $('paperSwatch').focus==='function')$('paperSwatch').focus();
  };
  bind('paperDone','click',close);
  bind('paperSection','keydown',e=>{if(e.key==='Escape')close();});
  papers.forEach(([name,hex],i)=>{
    const id='paperPreset'+i,chip=$(id);
    paintSwatch(chip,hex);
    sayTitle(chip,name+' '+hex);
    inkAttribute(chip,'label',name+' '+hex);
    bindSwatch(id,()=>{if(paperOpen)pickPaper(hex);});
  });
  syncPaper();
  showPaper(false);
}
// Integer UXP ticks give the first half of the track to 2–6 px, while
// retaining an exact tick for every tenth of a pixel through 40 px.
function tickToSpacing(tick){
  const x=Math.max(0,Math.min(1000,tick));
  const px=x<=300?2+x/150:x<=500?4+(x-300)/100:x<=700?6+(x-500)/50:10+(x-700)/10;
  return Math.round(px*10)/10;
}
function spacingToTick(px){
  return Math.round(px<=4?(px-2)*150:px<=6?300+(px-4)*100:px<=10?500+(px-6)*50:700+(px-10)*10);
}
// Screen ruling in lines per inch from the document resolution, e.g.
// 300 ppi at 5 px is 60 lpi. The LPI field works the other way: typing
// 85 at 300 ppi sets the spacing to 3.5 px, within the 2-40 px range.
let ppi=null;
const roundLpi=lpi=>lpi>=100?Math.round(lpi):Math.round(lpi*10)/10;
function syncRuling(){
  const note=$('rulingNote'),row=$('lpiRow');
  if(!ppi){if(note.textContent)say(note,'');row.style.display='none';return;}
  const lpi=roundLpi(ppi/p.spacing),text='圖片 '+Math.round(ppi)+' ppi';
  say(note,text);
  $('lpiN').value=String(lpi);
  row.style.display='flex';
}
function setLpi(){
  if(busy)return;
  const v=Number($('lpiN').value.trim());
  if(ppi&&v>0&&Number.isFinite(v))p=engine.settings(Object.assign({},p,{spacing:ppi/v}));
  sync();schedule();
}
function sync(){
  pressFromSheet();
  syncTransfer();
  syncPress();
  syncMoire();
  syncPattern();
  syncRuling();
  for(const k of keys){
    $(k).value=k==='spacing'?spacingToTick(p[k]):k==='grainSize'?Math.round(p[k]*10):p[k];
    $(k+'N').value=String(p[k]);
  }
  $('dotShape').selectedIndex=Math.max(0,['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle','woven'].indexOf(p.dotShape));
  syncEllipse();
  $('ditherPattern').selectedIndex=Math.max(0,engine.ditherPatterns.indexOf(p.ditherPattern));
  $('plateScreen').selectedIndex=paired||fourColor?Math.max(0,['dot','line','grain','stipple','circle','ray','hatch','dither','threshold','tone'].indexOf(p.screen)):0;
  plateRows();
  syncNegative();
  syncInk();
}
// Viewport geometry uses document coordinates; zoom never changes effect settings.
function viewport(src,vw,vh,z,cx,cy,quality){
  vw=Math.max(1,Math.floor(vw));vh=Math.max(1,Math.floor(vh));
  const scale=z===null?Math.min(1,vw/src.width,vh/src.height):z;
  const w=z===null?src.width:Math.min(src.width,Math.max(1,Math.floor(vw/scale+1e-8))),h=z===null?src.height:Math.min(src.height,Math.max(1,Math.floor(vh/scale+1e-8)));
  const left=Math.max(0,Math.min(src.width-w,Math.round(cx-w/2))),top=Math.max(0,Math.min(src.height-h,Math.round(cy-h/2)));
  const displayW=Math.max(1,Math.min(vw,Math.round(w*scale))),displayH=Math.max(1,Math.min(vh,Math.round(h*scale)));
  // Render at native pixel size when magnified, or downsample for fit/zoom out.
  const factor=Math.min(1,quality/Math.max(w,h));
  return {left,top,width:w,height:h,outWidth:Math.max(1,Math.round(w*factor)),outHeight:Math.max(1,Math.round(h*factor)),displayW,displayH,scale};
}
const zoomSteps=[.02,.05,.1,.125,.25,.33,.5,.667,1,1.5,2,3,4];
function stepZoom(z,dir){return dir>0?(zoomSteps.find(n=>n>z+1e-5)||Math.max(z,4)):(zoomSteps.slice().reverse().find(n=>n<z-1e-5)||Math.min(z,.02));}
function boxSize(){const el=$('previewBox');return [Math.max(1,el.clientWidth||280),Math.max(1,el.clientHeight||220)];}
function viewSpec(quality){const [w,h]=boxSize();return viewport(src,w,h,zoom,cx,cy,quality===1280&&zoom!==null&&zoom>=1?Math.max(quality,w,h):quality);}
// Logarithmic slider: left = full image, right = 400%. No redundant zoom controls.
function fitScale(){const [w,h]=boxSize();return Math.min(1,w/src.width,h/src.height);}
function sliderScale(fit,value){return fit*Math.pow(4/fit,Math.max(0,Math.min(100,value))/100);}
function scaleSlider(fit,scale){return Math.max(0,Math.min(100,Math.round(100*Math.log(scale/fit)/Math.log(4/fit))));}
function updateZoom(syncSlider=true){if(!src){say($('zoomLabel'),'—');return;}const v=viewSpec(1280);say($('zoomLabel'),(v.scale*100<1?(v.scale*100).toFixed(2):Math.round(v.scale*100))+'%');if(syncSlider){const n=zoomTick=zoom===null?0:scaleSlider(fitScale(),v.scale);if(Number($('zoomSlider').value)!==n)$('zoomSlider').value=n;}}
function constrainCenter(){const v=viewSpec(1280);cx=v.left+v.width/2;cy=v.top+v.height/2;}
// Navigation never replaces the image source. A cached overview moves under a clipped viewport.
let navRevision=0,navTimer=null,liveNav=null,drag=null,zoomTick=0,boxAt='';
const buffers={base:[{id:'image'},{id:'imageBack'}],detail:[{id:'detailImage'},{id:'detailBack'}]};
let front={base:null,detail:null},baseQuality=0,baseDirty=false,detailMark='';
function release(slot){slot.url=null;}
function hideDetails(){for(const slot of buffers.detail)$(slot.id).style.display='none';front.detail=null;}
function clearPreview(){
  for(const type of ['base','detail'])for(const slot of buffers[type]){
    $(slot.id).style.display='none';
    release(slot);
  }
  front={base:null,detail:null};markOriginal(false);
  baseQuality=0;baseDirty=false;
  say($('previewState'),'');
  $('empty').style.display='block';
}
function positionBase(){if(!src)return;const [vw,vh]=boxSize(),v=viewSpec(1280);boxAt=vw+'x'+vh;const sx=v.displayW/v.width,sy=v.displayH/v.height;
  for(const slot of buffers.base){const el=$(slot.id);el.style.width=(src.width*sx)+'px';el.style.height=(src.height*sy)+'px';el.style.left=((vw-v.displayW)/2-v.left*sx)+'px';el.style.top=((vh-v.displayH)/2-v.top*sy)+'px';}
}
function positionDetail(el,v){const [w,h]=boxSize();el.style.width=v.displayW+'px';el.style.height=v.displayH+'px';el.style.left=((w-v.displayW)/2)+'px';el.style.top=((h-v.displayH)/2)+'px';}
function needDetail(){
  const fine=fourColor||mapping||paired||engine.hasTransfer(p)||p.screen==='threshold'||p.screen==='dither'||p.screen==='thermal'||p.screen==='print'||p.screen==='xerox'||p.screen==='ray'||p.screen==='stipple'||p.screen==='grain'||(p.screen!=='solid'&&p.screen!=='tone'&&p.spacing<5);
  return src&&zoom!==null&&(baseQuality<Math.max(src.width,src.height)||(fine&&zoom>1));
}
function requestDetail(){clearTimeout(navTimer);clearTimeout(liveNav);if(!busy&&!drag&&front.base&&!front.detail&&needDetail()){const live=liveDetailStep();if(live)liveNav=setTimeout(()=>{if(!busy&&!drag&&front.base&&!front.detail)enqueue({type:'detail',lead:baseDirty,live,r:revision,n:navRevision,q:1280});},40);}navTimer=setTimeout(()=>{navTimer=null;if(!busy&&!drag&&front.base&&needDetail()&&!(front.detail&&detailMark===revision+'/'+navRevision))enqueue({type:'detail',lead:baseDirty,r:revision,n:navRevision,q:1280});},220);}
// A new view while a change is still being drawn goes first as well.
function leadAgain(){if(baseDirty&&front.base&&!drag&&needDetail())enqueue({type:'detail',lead:true,r:revision,n:navRevision,q:1280});}
function navigate(syncSlider=true){if(!src||busy)return;if(zoom!==null&&zoom<=fitScale()){zoom=null;cx=src.width/2;cy=src.height/2;}constrainCenter();updateZoom(syncSlider);navRevision++;pendingDetail=null;hideDetails();positionBase();leadAgain();requestDetail();}
// A panel may report a resize while its size is the same, for one when a
// status line changes; that used to drop the clear view being drawn and
// fall back to the soft overview (SM1, v0.6.176). A real change keeps the
// clear view in its place until the new one is ready.
function resized(){
  if(!src||busy)return;
  const [vw,vh]=boxSize();
  if(boxAt===vw+'x'+vh)return;
  const slot=front.detail,was=slot&&slot.spec;
  if(!was||zoom===null||zoom<=fitScale()){navigate();return;}
  constrainCenter();updateZoom();navRevision++;pendingDetail=null;positionBase();
  const v=viewSpec(1280),k=v.displayW/v.width,el=$(slot.id);
  el.style.left=((vw-v.displayW)/2+(was.left-v.left)*k)+'px';el.style.top=((vh-v.displayH)/2+(was.top-v.top)*k)+'px';
  leadAgain();requestDetail();
}
function changeZoom(dir){if(!src||busy)return;zoom=stepZoom(viewSpec(1280).scale,dir);navigate();}
function endDrag(e){if(!drag)return;if(e&&e.pointerId!==drag.id)return;const id=drag.id;drag=null;try{const el=$('previewBox');if(el.hasPointerCapture&&el.hasPointerCapture(id))el.releasePointerCapture(id);}catch(_){}requestDetail();}
// Double-click the preview (v0.6.64): from the overview, jump to 100 %
// on the spot clicked (200 % for a picture that already shows at 100 %);
// when zoomed in, back to the overview. Two presses count as one when
// they come within 60 ms, as a host that sends both pointer and mouse
// events does for a single click.
let lastTap=null;
function tapZoom(e){
  if(!src||busy||e.button!==0&&e.button!==undefined||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return false;
  const now=Date.now(),prev=lastTap;
  if(prev&&prev.src===src&&now-prev.t<60&&Math.abs(e.clientX-prev.x)<2&&Math.abs(e.clientY-prev.y)<2)return false;
  lastTap={t:now,x:e.clientX,y:e.clientY,src};
  if(!prev||prev.src!==src||now-prev.t>400||Math.abs(e.clientX-prev.x)>6||Math.abs(e.clientY-prev.y)>6)return false;
  lastTap=null;
  if(zoom!==null){zoom=null;cx=src.width/2;cy=src.height/2;navigate();return true;}
  const v=viewSpec(1280),[vw,vh]=boxSize();let lx,ly;
  try{const r=$('previewBox').getBoundingClientRect();lx=e.clientX-r.left;ly=e.clientY-r.top;}catch(_){}
  if(Number.isFinite(lx)&&Number.isFinite(ly)){
    cx=v.left+(lx-(vw-v.displayW)/2)*v.width/v.displayW;cy=v.top+(ly-(vh-v.displayH)/2)*v.height/v.displayH;
  }
  zoom=fitScale()>=1?2:1;navigate();return true;
}
function startDrag(e){if(tapZoom(e))return;if(drag||!src||busy||e.button!==0&&e.button!==undefined)return;const v=viewSpec(1280);if(v.width===src.width&&v.height===src.height)return;if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:v.left+v.width/2,cy:v.top+v.height/2,scale:v.scale};clearTimeout(navTimer);navRevision++;pendingDetail=null;try{if(e.pointerId!==undefined&&$('previewBox').setPointerCapture)$('previewBox').setPointerCapture(e.pointerId);}catch(_){}if(e.preventDefault)e.preventDefault();}
function moveDrag(e){if(!drag||!src||busy||e.pointerId!==drag.id)return;if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;cx=drag.cx-(e.clientX-drag.x)/drag.scale;cy=drag.cy-(e.clientY-drag.y)/drag.scale;constrainCenter();navRevision++;pendingDetail=null;hideDetails();positionBase();if(e.preventDefault)e.preventDefault();}
function invalidate(){revision++;navRevision++;clearTimeout(timer);clearTimeout(navTimer);pendingBase=null;pendingDetail=null;pendingLive=null;clearTimeout(liveTimer);clearTimeout(liveNav);stopAhead();}
// When the last change came, and how long its clear view took.
let changedAt=0,clearAfter=0;
const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
function schedule(keepWriteStatus=false,view=false){
  if(!view&&!busy)leaveOriginal();
  shareSheet();
  trackUndo();
  syncRuling();
  syncMoire();
  syncMore();
  invalidate();if(!src||busy)return;
  baseDirty=true;
  // Zoomed in, what is on screen comes first and the overview behind it
  // after (v0.6.175). The last clear view stays until the new one is ready.
  // A slider on the move gets a moment longer, so it is not held up.
  const lead=front.base&&!drag&&needDetail();
  changedAt=Date.now();clearAfter=0;
  if(!lead)hideDetails();
  say($('previewState'),'更新中…');
  // One high-quality frame per settled parameter change. Initial read renders immediately.
  // Large documents on slow screens first show a quick 480 px overview,
  // then replace it with the full 1280 px frame.
  // A slider on the move, or a style just picked, is answered at once by a
  // live view worked out at about the size it is shown (v0.6.179). The exact
  // one follows when the change has settled.
  const live=lead?liveDetailStep():liveStep(),soon=!!live&&!lead,exact=lead&&!fx&&!live,moving=sliding?src:null;
  if(live)liveTimer=setTimeout(()=>{if(live)enqueue({type:lead?'detail':'base',lead,live,moving,r:revision,n:navRevision,q:1280,keepWriteStatus});},0);
  const job=!live&&coarseFirst()?{type:'base',r:revision,q:480,then:1280,keepWriteStatus}:{type:'base',r:revision,q:1280,keepWriteStatus};
  if(!front.base&&!live)enqueue(job);
  else timer=setTimeout(()=>{if(lead&&!drag&&needDetail())enqueue({type:'detail',lead:true,r:revision,n:navRevision,q:1280,keepWriteStatus});enqueue(job);},exact?0:lead&&sliding?300:sliding||!soon?160:front.base?60:0);
}
// Screens whose overview gets much cheaper at 480 px: their dots fall
// below a pixel there and use the tone fallback. Screens that compute every
// document pixel anyway gain nothing. Ink texture is left out of the quick
// overview (quickPlate), so it no longer stops one (v0.6.96).
const coarseScreens=['dot','line','hatch','circle','ray','stipple'];
function coarseFirst(){
  // An effect reads the whole picture, so a placeholder would not come sooner.
  if(!src||comparing||fx||Math.max(src.width,src.height)<2000||fastProof(paperSource(src),overview(1280))>1)return false;
  if(fourColor)return true;
  if(mapping)return false;
  if(paired)return currentPair().every(q=>engine.coarsePlate(engine.settings(quickPlate(q))));
  return coarseScreens.includes(p.screen);
}
// The quick overview is a placeholder of a second or two. Ink texture works
// on every document pixel, so draw it without the texture and let the full
// overview bring the texture in (v0.6.96). CMYK keeps its sheet marks,
// which follow the reduced plates, and leaves out only the press textures.
// Two Color plates leave out all of it (v0.6.97), so textured dot plates
// get the quick overview drawn straight at 480 px too.
const pressKeys=['bleed','ghost','slur','hickey','scratch','scum','hollow','edgeLoss','fabric'];
const quickSheetKeys=['dropout','mottle','fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain'];
function quickPlate(q,sheet=true){
  const out={...q};
  for(const k of pressKeys)out[k]=0;
  if(sheet)for(const k of quickSheetKeys)out[k]=0;
  return out;
}
// Live views (v0.6.179) stand in while something changes. The overview is
// drawn on a reduction close to the size of the preview box, so it holds a
// hundredth of the pixels of a large picture. Marks finer than three of its
// pixels could not be seen at that size and become even tone.
let pendingLive=null,liveTimer=null;
const liveMid=4,wornSheet=['fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','mottle','dropout','grain'];
function screenRatio(){return typeof window!=='undefined'&&window.devicePixelRatio>0?window.devicePixelRatio:1;}
function liveStep(){
  if(!src||comparing||zoom!==null&&front.base&&needDetail())return 0;
  const [w,h]=boxSize(),shown=Math.min(720,Math.max(320,Math.max(w,h)*screenRatio())),k=Math.floor(Math.max(src.width,src.height)/shown);
  if(k<2||paperSource(src).paperRect||mapping&&wornSheet.some(key=>mapParams[key]>0))return 0;
  if(k<liveMid)return k;
  // Reduced twice, by four and then the rest, so both steps can be kept. A
  // little under the size on screen: the exact view is a moment away, and a
  // quick answer is worth more until then. Never under 360 pixels.
  const least=liveMid*Math.floor(Math.max(src.width,src.height)/360/liveMid);
  return Math.max(liveMid,Math.min(least,liveMid*Math.round(1.35*k/liveMid)));
}
function liveSource(k){return k<=liveMid?engine.proofSource(src,k):engine.proofSource(engine.proofSource(src,liveMid),k/liveMid);}
// Film grain, Simplify and Sharpen reach less than a pixel of the reduced
// picture, and read all of it for one small view. Live views do without.
const liveSkips={film:0,simplify:0,sharpen:0};
const liveMarks=['dot','line','hatch','circle','stipple','grain'];
function livePlate(q,k){
  const out={...engine.proofPlate(q,k),...liveSkips},size=out.screen==='grain'?out.grainSize:out.spacing;
  if((!out.screen||liveMarks.includes(out.screen))&&!(size>=3))return {...out,screen:'tone',spacing:Math.max(2,out.spacing||2)};
  return out;
}
// Zoomed in, the marks are drawn on document pixels as always; only the
// picture effects under them are worked out on the reduced picture and
// enlarged over the part in view. 0 when the exact view is as quick or when
// a plate looks at more of the picture than that.
function liveDetailStep(){
  if(comparing||Math.min(src.width,src.height)<4*320||paperSource(src).paperRect||impressing()||tearsPaper()&&!src.alpha)return 0;
  const plates=mapping?[]:fourColor?currentInks():paired?currentPair():[p],far=['engrave','contour','localContrast'];
  if(mapping||fourColor&&far.some(key=>cmykFold[key])||plates.some(q=>far.some(key=>q[key])||!Number.isFinite(engine.reach(src,q))))return 0;
  // Without effects the marks alone are quick, unless one of these is on.
  if(!fx)return Object.keys(liveSkips).some(key=>fourColor&&cmykFold[key]>0||plates.some(q=>q[key]>0))?liveMid:0;
  return src.alpha&&!engine.allSolid(src.alpha)?0:liveMid;
}
let windowKept=null;
function windowed(small,k,rect){
  const {width:W,height:H}=src,n=W*H,tinted=!!small.color;
  // One pair of full-size planes, filled only where this view reads.
  if(!windowKept||windowKept.n!==n||windowKept.W!==W)windowKept={n,W,luma:new Uint8Array(n),data:null};
  if(tinted&&!windowKept.data)windowKept.data=new Uint8Array(3*n);
  const x0=Math.max(0,Math.floor(rect.left)-2),y0=Math.max(0,Math.floor(rect.top)-2),x1=Math.min(W,Math.ceil(rect.left+rect.width)+2),y1=Math.min(H,Math.ceil(rect.top+rect.height)+2);
  engine.enlargeInto(tinted?small.color.data:small.luma,small.width,small.height,k,tinted?3:1,tinted?windowKept.data:windowKept.luma,W,x0,y0,x1,y1);
  const out={mode:src.mode,width:W,height:H,luma:windowKept.luma,alpha:src.alpha};
  if(tinted){
    const {luma,data}=windowKept;
    for(let y=y0;y<y1;y++)for(let i=y*W+x0,j=3*i,end=y*W+x1;i<end;i++,j+=3)luma[i]=.2126*data[j]+.7152*data[j+1]+.0722*data[j+2]+.5;
    out.color={left:0,top:0,width:W,height:H,data};
  }
  return out;
}
// The whole picture, fitted into q pixels.
// Picture pixels per pixel on the user's screen. The frame is up to 1280 px
// wide and the host shrinks it into the preview box, so tube patterns must
// fade for that size, not for the frame's, or they beat against the screen.
function shownScale(spec,whole){
  const ratio=typeof window!=='undefined'&&window.devicePixelRatio>0?window.devicePixelRatio:1;
  const shown=(whole?src.width*fitScale():spec.displayW)*ratio;
  return Math.max(1,spec.width/Math.min(spec.outWidth,shown||spec.outWidth));
}
function overview(q){
  const f=Math.min(1,q/Math.max(src.width,src.height));
  return {left:0,top:0,width:src.width,height:src.height,outWidth:Math.max(1,Math.round(src.width*f)),outHeight:Math.max(1,Math.round(src.height*f))};
}
// How many times smaller the overview may be worked out (v0.6.134). Large
// dots and textures on a large picture look the same from a reduction.
function fastProof(art,spec){
  if(comparing||mapping)return 1;
  let k=engine.proofScale(art,fourColor?currentInks():paired?currentPair():[p],spec);
  while(k>1&&fx&&!stage.reducible(fx,k))k--;
  return k;
}
// A slider on the move changes faster than a live view is drawn. Such a view
// is shown even when the slider has gone on: the next is already waiting, and
// throwing it away would leave the picture still until the hand rests.
function valid(job){return (job.r===revision||!!job.moving&&job.moving===src)&&!!src&&!busy&&(job.type==='base'||((!baseDirty||job.lead)&&job.n===navRevision&&!drag));}
function enqueue(job){if(!valid(job))return;if(job.live)pendingLive=job;else if(job.type==='base')pendingBase=job;else pendingDetail=job;if(!rendering)drain();}
async function frameURL(frame){
  // Use only the previously working Photoshop JPEG data URL path, not ImageBlob.
  return {url:await host.preview(frame)};
}
function waitForPaint(el){return new Promise(resolve=>{let done=false,t;
  const finish=ok=>{if(done)return;done=true;clearTimeout(t);try{el.removeEventListener('load',loaded);el.removeEventListener('error',failed);}catch(_){}resolve(ok);};
  const loaded=()=>finish(true),failed=()=>finish(false);
  try{el.addEventListener('load',loaded);el.addEventListener('error',failed);}catch(_){}
  // Some UXP versions omit load events. Retain the current frame during the wait.
  t=setTimeout(()=>finish(true),120);
});}
async function present(job,spec,frame){
  if(!valid(job))return false;
  const type=job.type,old=front[type],slot=buffers[type].find(s=>s!==old),el=$(slot.id);
  // Prepare the inactive JPEG without disturbing the last accepted frame.
  el.style.display='none';release(slot);slot.url=frame.url;
  if(type==='base')positionBase();else positionDetail(el,spec);
  el.style.opacity='0';const ready=waitForPaint(el);el.src=slot.url;el.style.display='block';const painted=await ready;
  if(!painted){el.style.display='none';release(slot);throw Error('JPEG preview display failed');}
  if(!valid(job)){if(slot.url===frame.url){el.style.display='none';release(slot);}return false;}
  if(type==='base')positionBase();else positionDetail(el,spec);
  // Never depend on z-index changes in UXP. If both base images stay
  // visible, document order can put imageBack above every other update.
  el.style.opacity='1';
  if(old)$(old.id).style.display='none';
  if(type==='detail')slot.spec=spec;
  front[type]=slot;$('empty').style.display='none';markOriginal(comparing);return true;
}
async function drain(){
  rendering=true;
  try{while(pendingLive||pendingBase||pendingDetail){const job=pendingLive||(pendingDetail&&pendingDetail.lead?pendingDetail:pendingBase||pendingDetail);if(job===pendingLive)pendingLive=null;else if(job===pendingDetail)pendingDetail=null;else pendingBase=null;if(!valid(job))continue;
    if(job.type==='detail'&&front.detail&&detailMark===job.r+'/'+job.n)continue;
    const live=job.live||0;
    let stage='05 / Rendering preview · 正在運算預覽';
    try{let spec;if(job.type==='base')spec={...overview(job.q),coarse:!!job.then};else spec=viewSpec(job.q);
      let proof=comparing?src:paperSource(src);
      const fast=live?job.type==='base'?live:1:job.type==='base'&&!job.then?fastProof(proof,spec):1;
      let texture=sheet.stock&&sheet.strength?await currentTexture(fast>1):null;
      if(!valid(job))continue;
      // One reduction of the picture, with every size divided alike.
      const small=live&&job.type==='detail'?q=>({...q,...liveSkips}):live&&fast>1?q=>livePlate(q,fast):fast>1?q=>engine.proofPlate(q,fast):q=>q;
      if(fast>1){proof=live?liveSource(fast):engine.proofSource(proof,fast);spec={...spec,width:proof.width,height:proof.height,...(live?{outWidth:proof.width,outHeight:proof.height}:{})};}
      if(!comparing){
        if(live&&job.type==='detail'&&fx){
          const near=readBy(proof,spec),art=near&&await printedFor(job,engine.proofSource(proof,live),{shrink:live,scale:Math.max(1,shownScale(spec,false)/live),near:{left:near.left/live-3,top:near.top/live-3,width:near.width/live+6,height:near.height/live+6}});
          if(!art)continue;
          proof=windowed(art,live,near);
        }else proof=await printedFor(job,proof,{shrink:fast,scale:shownScale(spec,job.type==='base'),near:job.type==='base'?null:readBy(proof,spec)});
        if(!proof)continue;
      }
      if(fast>1){
        texture=engine.proofTexture(texture,fast);
        if(texture&&impressing())texture=engine.impressTexture(texture,proof,small(p));
      }
      const quick=job.type==='base'&&!!job.then;
      const frame=comparing?engine.original(src,spec,fourColor):fourColor?engine.renderCmyk(proof,previewPlates(currentInks(),processIndex).map(q=>quick?quickPlate(q,false):small(q)),blackGeneration,spec,colorPaper(texture)):
        mapping?engine.renderGradient(proof,mapParams,spec,colorPaper(texture)):paired?engine.renderPair(proof,previewPlates(currentPair(),editing).map(q=>quick?quickPlate(q):small(q)),spec,sheet.clear?'#FFFFFF':sheet.hex,texture):
        engine.renderPreview(proof,proofSettings(quick?quickPlate(p):small(p),texture),spec,texture);
      if(!comparing&&tearsPaper())engine.tearFrame(frame,proof,spec,{...small(paperTearParams()),paper:sheet.hex});
      if(proof.paperRect){
        const r=proof.paperRect;
        let overflow=null;
        if(sheet===stackSheet&&(spec.left<r.left||spec.top<r.top||
            spec.left+spec.width>r.left+r.width||spec.top+spec.height>r.top+r.height)){
          // Independent ink keeps registration and press spread beyond the
          // sheet. Only those previews need the extra over-white samples.
          const plates=paired?previewPlates(currentPair(),editing):[p];
          if(plates.some(q=>q.offsetX||q.offsetY||q.stretch||q.bleed||q.ghost||q.slur||q.hickey)){
            overflow=paired?engine.renderPair(proof,plates,spec):
              engine.renderPreview(proof,{...p,paper:'#FFFFFF'},spec);
          }
        }
        engine.paperProof(frame,r,spec,overflow);
      }
      if(!valid(job))continue;
      stage='05b / Encoding JPEG · 正在編碼預覽';
      if(!front.base&&!job.keepWriteStatus)status(stage);
      const url=await frameURL(frame);
      if(!valid(job))continue;
      stage='05c / Displaying JPEG · 正在顯示預覽';
      if(!front.base&&!job.keepWriteStatus)status(stage);
      const shown=await present(job,spec,url);
      if(!shown||!valid(job))continue;
      if(live)continue;
      if(job.type==='detail'){detailMark=job.r+'/'+job.n;if(job.lead){if(!clearAfter)clearAfter=Date.now()-changedAt;say($('previewState'),'全景更新中…');}}
      // A quick overview is only a placeholder: keep the state and go on to
      // the full frame unless a newer change already replaced it.
      if(job.type==='base'&&job.then){
        if(!pendingBase)pendingBase={...job,q:job.then,then:0};
        continue;
      }
      if(job.type==='base'){
        baseDirty=false;
        baseQuality=Math.max(frame.width,frame.height);
        say($('previewState'),'');
        if(!job.keepWriteStatus)status('06 / Preview ready · 預覽完成'+(clearAfter?'（局部 '+seconds(clearAfter)+'，全景 '+seconds(Date.now()-changedAt)+'）':''));
        requestDetail();
        planAhead();
      }
    }catch(e){
      // The exact view follows a live one and reports what is wrong.
      if(!valid(job)||job.live)continue;
      // The view kept on screen belongs to the settings before.
      if(job.lead){console.error('[PRINT LAB]',stage,e);hideDetails();continue;}
      if(job.type==='base')say($('previewState'),'未更新');
      if(job.keepWriteStatus)console.error('[PRINT LAB]',stage,e);
      else error(e,stage);
    }
  }}finally{rendering=false;}
}
function clearSource(message){
  endDrag();
  invalidate();
  src=null;zoom=null;appliedSheet=null;paperState();
  ppi=null;syncRuling();
  updateSolidHint();
  updateZoom();
  $('zoomSlider').value=0;
  say($('sourceInfo'),message);
  clearPreview();
}
function outputMode(){
  if(fourColor)return Number($('processOutput').selectedIndex)===1?'quick':'cmyk';
  if(mapping)return Number($('mapOutput').selectedIndex)===1?'quick':'gradient';
  const index=Number($('outputMode').selectedIndex);
  return index===3?'masked':index===2?'ink':index===1?'editable':'quick';
}
function requiresOriginal(){
  const mode=outputMode();
  return fourColor||mapping||paired||p.screen==='solid'||mode==='ink'||mode==='masked';
}
function updateSolidHint(){
  const solid=p.screen==='solid';
  $('solidHint').style.display=solid?'block':'none';
  if(!solid)return;
  let text='依圖層透明度填色。建議使用去背素材。';
  if(src && src.alpha){
    // Only scan when loading or switching to solid, never during navigation.
    let i=0;
    while(i<src.alpha.length && src.alpha[i]===255)i++;
    text=i===src.alpha.length?'圖層完全不透明，將輸出滿版色塊。':'保留透明度，忽略明暗與網點設定。';
  }
  say($('solidHint'),text);
}
// Saved look: three slots per mode kept in UXP localStorage, so they
// survive a Photoshop restart. Without storage they last for the session.
// Single-screen slot 1 keeps the v0.5.72 key, so an earlier saved look
// stays; Two Color, Gradient Map and CMYK (v0.5.105) have keys of their own.
const lookKeys=['printlab.look.v1','printlab.look.v1.2','printlab.look.v1.3'],screenOrder=['dot','solid','line','grain','threshold','pair','gradient','cmyk','dither','thermal','print','xerox','hatch','circle','ray','stipple','tone'];
const lookMemory={single:[null,null,null],pair:[null,null,null],gradient:[null,null,null],cmyk:[null,null,null]};
const lookModeNames={single:'',pair:'雙色',gradient:'漸層',cmyk:'四色'};
let lookSlot=0;
function lookMode(){return paired?'pair':fourColor?'cmyk':mapping?'gradient':'single';}
function lookKey(slot,mode){return mode==='single'?lookKeys[slot]:'printlab.look.'+mode+'.'+(slot+1);}
function lookStore(){try{return typeof localStorage!=='undefined'&&localStorage?localStorage:null;}catch(_){return null;}}
// A stored look must have the shape of its mode, or it is ignored.
function validLook(look,mode){
  if(!look||typeof look!=='object')return false;
  if(mode==='pair')return Array.isArray(look)&&look.length===2&&look.every(plate=>plate&&typeof plate==='object');
  if(Array.isArray(look))return false;
  if(mode==='gradient')return Array.isArray(look.colors)&&look.colors.length===3;
  if(mode==='cmyk')return Array.isArray(look.inks)&&look.inks.length===4&&look.inks.every(ink=>ink&&typeof ink==='object');
  return true;
}
function readLook(slot=lookSlot,mode=lookMode()){
  let text=lookMemory[mode][slot];
  try{const store=lookStore();if(store){const saved=store.getItem(lookKey(slot,mode));if(saved)text=saved;}}catch(_){}
  if(!text)return null;
  try{const look=JSON.parse(text);return validLook(look,mode)?look:null;}catch(_){return null;}
}
function syncLook(){
  $('historyRow').style.display='flex';
  inkAttribute($('lookRecall'),'disabled',busy||!readLook());
  for(let i=0;i<lookKeys.length;i++){
    const el=$('lookSlot'+i);if(!el)continue;
    const active=i===lookSlot;
    inkAttribute(el,'pressed',active);inkAttribute(el,'disabled',busy);
    el.style.borderColor=active?'#59A8FF':'#777777';
    // A dot marks a slot that holds a look.
    say(el,String(i+1)+(readLook(i)?' •':''));
  }
}
function pickLook(slot){
  if(busy||slot===lookSlot)return;
  lookSlot=slot;syncLook();
}
function saveLook(){
  if(busy)return;
  const mode=lookMode(),name=lookModeNames[mode];
  lookMemory[mode][lookSlot]=JSON.stringify(historyState(mode));
  try{const store=lookStore();if(store)store.setItem(lookKey(lookSlot,mode),lookMemory[mode][lookSlot]);}catch(_){}
  syncLook();
  status('Look '+(lookSlot+1)+' saved / 已儲存'+name+'設定 '+(lookSlot+1));
}
function recallLook(){
  if(busy)return;
  const mode=lookMode(),name=lookModeNames[mode],look=readLook();
  if(look)setFx(roll.fxOf(mode,look));
  syncEffects();
  if(!look){status('No saved look '+(lookSlot+1)+' / 尚未儲存'+name+'設定 '+(lookSlot+1));return;}
  if(mode!=='single'){
    // Recall is one undo step of its mode.
    applyState(JSON.stringify(look),mode);sync();schedule();
    status('Look '+(lookSlot+1)+' recalled / 已套用儲存'+name+'設定 '+(lookSlot+1));
    return;
  }
  const next=engine.settings(roll.withFx(mode,look,null)),index=screenOrder.indexOf(next.screen),screen=p.screen;
  p=Object.assign(p,next,{screen});
  if(index>=0&&next.screen!==screen){$('screenMode').selectedIndex=index;changeScreen();}
  else{sync();schedule();}
  status('Look '+(lookSlot+1)+' recalled / 已套用儲存設定 '+(lookSlot+1));
}
// Undo: settings before each change, newest last, kept apart for the
// single screen, Two Color, Gradient Map and CMYK. Slider moves of the same
// parameters in a row, such as one drag, merge into one step; buttons,
// fields and menus always make a new step. Redo walks forward again until
// the next change.
const undoLimit=30;
let sliding=false;
const history={single:{undo:[],redo:[],base:null,keys:''},pair:{undo:[],redo:[],base:null,keys:''},cmyk:{undo:[],redo:[],base:null,keys:''},gradient:{undo:[],redo:[],base:null,keys:''}};
function historyMode(){return paired?'pair':fourColor?'cmyk':mapping?'gradient':'single';}
// Two Color keeps both plates; the plate being edited is not a step.
// p is the plate being edited; pair[editing] and processInks[processIndex]
// catch up when the plate changes, so read p for it. CMYK also keeps black
// generation and the preset it started from. Gradient Map keeps its stops,
// levels and tone; the selected stop is not a step.
function historyState(mode){return roll.withFx(mode,plainState(mode),fx);}
function plainState(mode){
  if(mode==='gradient')return engine.gradientSettings(mapParams);
  if(mode==='pair')return pair.map((plate,i)=>engine.settings(i===editing?p:plate));
  if(mode==='cmyk')return {inks:processInks.map((ink,i)=>engine.settings(i===processIndex?p:ink)),black:blackGeneration,base:processBase,fold:{...cmykFold}};
  return engine.settings(p);
}
// Changed keys as paths, such as spacing, 1.angle or inks.2.density.
function changedKeys(now,before,prefix=''){
  const out=[];
  for(const k of Object.keys(now)){
    const a=now[k],b=before&&typeof before==='object'?before[k]:undefined;
    if(a&&typeof a==='object')out.push(changedKeys(a,b,prefix+k+'.'));
    else if(JSON.stringify(a)!==JSON.stringify(b))out.push(prefix+k);
  }
  return out.filter(Boolean).join(',');
}
function trackUndo(){
  const mode=historyMode();
  for(const key of Object.keys(history))if(key!==mode){history[key].base=null;history[key].keys='';}
  if(!mode){syncUndo();return;}
  const h=history[mode],now=historyState(mode),text=JSON.stringify(now);
  if(h.base===null||text===h.base){h.base=text;syncUndo();return;}
  const changed=changedKeys(now,JSON.parse(h.base));
  if(!(sliding&&h.keys===changed&&h.undo.length)){h.undo.push({text:h.base});if(h.undo.length>undoLimit)h.undo.shift();}
  // Only a slider move can be merged into by the next one.
  h.redo=[];h.keys=sliding?changed:'';h.base=text;syncUndo();
}
function endSlide(){const mode=historyMode();if(mode)history[mode].keys='';}
function syncUndo(){
  const mode=historyMode(),h=mode?history[mode]:null;
  if($('lookUndo'))inkAttribute($('lookUndo'),'disabled',busy||!h||!h.undo.length);
  if($('lookRedo'))inkAttribute($('lookRedo'),'disabled',busy||!h||!h.redo.length);
  if($('lookRandom'))inkAttribute($('lookRandom'),'disabled',busy);
  syncKeep();
}
// Put a stored Two Color, Gradient Map or CMYK state into the panel.
function applyState(text,mode){
  const saved=JSON.parse(text);
  if(mode==='gradient'){
    mapParams=engine.gradientSettings(saved);
    $('mapLevels').selectedIndex=Math.max(0,levelChoices.indexOf(mapParams.levels));
    syncStops();syncGradient();return;
  }
  if(mode==='pair'){
    pair[editing]=p;
    for(let i=0;i<2;i++)Object.assign(pair[i],engine.settings(saved[i]));
    plateRows();syncPattern();return;
  }
  if(mode==='cmyk'){
    processInks[processIndex]=p;
    for(let i=0;i<4;i++)Object.assign(processInks[i],engine.settings(saved.inks[i]));
    if(Number.isFinite(saved.black))blackGeneration=Math.min(100,Math.max(0,Math.round(saved.black)));
    if(presetNames.includes(saved.base))processBase=saved.base;
    // Looks saved before v0.6.9 carry no fold and keep the current one.
    if(saved.fold&&typeof saved.fold==='object'){const q=engine.settings(saved.fold);cmykFold={fold:q.fold,foldLayout:q.foldLayout,foldShift:q.foldShift,torn:q.torn,pins:q.pins,punch:q.punch,dogEar:q.dogEar,tape:q.tape,marks:q.marks,thumb:q.thumb,sun:q.sun,stain:q.stain,mottle:q.mottle,dropout:q.dropout,sheetSeed:q.sheetSeed,bleed:q.bleed,ghost:q.ghost,ghostShift:q.ghostShift,slur:q.slur,pressDown:q.pressDown,hickey:q.hickey,scratch:q.scratch,scum:q.scum,hollow:q.hollow,edgeLoss:q.edgeLoss,fabric:q.fabric,film:q.film,simplify:q.simplify,wearSize:q.wearSize,inkSeed:q.inkSeed};}
    plateRows();syncPattern();
  }
}
// Put back a stored state without recording a new step.
function restoreSettings(text,mode=historyMode()){
  const h=history[mode];
  setFx(roll.fxOf(mode,JSON.parse(text)));
  if(mode!=='single'){
    applyState(text,mode);
    h.base=JSON.stringify(historyState(mode));h.keys='';
    sync();syncEffects();schedule();return;
  }
  syncEffects();
  const before=engine.settings(roll.withFx(mode,JSON.parse(text),null)),index=screenOrder.indexOf(before.screen),screen=p.screen;
  h.base=JSON.stringify(roll.withFx(mode,before,fx));h.keys='';
  p=Object.assign(p,before,{screen});
  if(index>=0&&before.screen!==screen){$('screenMode').selectedIndex=index;changeScreen();}
  else{sync();schedule();}
}
// A style, favourite or imported file also brings its paper, and moves the
// blue frame in the library. Its step remembers both sides (v0.6.174), so
// Undo and Redo put them back too. A paper picked by hand since then stays.
let paperWas=null;
const paperNow=()=>({hex:sheet.hex,stock:sheet.stock,scale:sheet.scale,strength:sheet.strength});
const samePaper=(a,b)=>a.hex===b.hex&&(a.stock&&a.stock.id)===(b.stock&&b.stock.id)&&a.scale===b.scale&&a.strength===b.strength;
function putStyle(item,place=()=>{}){
  const before=historyMode(),was=styleHistory[styleIndex]||null,top=history[item.mode].undo[history[item.mode].undo.length-1];
  const left=before===item.mode?null:leaving(before);
  if(!putItem(item))return false;
  place();
  const h=history[historyMode()],from=paperWas,to=paperNow();
  if(h.undo[h.undo.length-1]===top){
    if(!left&&samePaper(from,to))return true;
    pushStep(h.undo,{text:h.base});h.redo=[];syncUndo();
  }
  const step=h.undo[h.undo.length-1];
  step.style={from:{paper:from,entry:was},to:{paper:to,entry:styleHistory[styleIndex]||null}};
  // The step also leads out of this kind of plate, back to the one before.
  if(left){step.left=left;history[before].redo=[];}
  return true;
}
// Each kind of plate has its own Undo steps. A style, favourite or imported
// file made for another kind used to leave the old one behind for good
// (v0.6.176): its step now keeps what was left, and Undo goes back there.
function pushStep(list,step){list.push(step);if(list.length>undoLimit)list.shift();}
// Effects belong to no plate kind, so they do not count as work done there.
const platesOf=mode=>JSON.stringify(roll.withFx(mode,plainState(mode),null));
const leaving=mode=>({mode,text:JSON.stringify(historyState(mode)),plain:platesOf(mode)});
function enterMode(mode){
  // Single screens share one mode; go to the one that is still set there.
  $('screenMode').selectedIndex=screenOrder.indexOf(mode==='single'?single.screen:mode);changeScreen();
  return historyMode()===mode;
}
function followStyle(from,to){
  if(!samePaper(from.paper,to.paper)&&samePaper(paperNow(),from.paper)){Object.assign(sheet,to.paper);syncStock();syncPaper();schedule();}
  const at=to.entry?styleHistory.indexOf(to.entry):-1;
  if(to.entry===null||at>=0){styleIndex=at;styleLast=at<0?null:to.entry.recipe;}
  syncStyle();
}
function undo(){
  const mode=historyMode(),h=mode&&history[mode];
  if(busy||!h||!h.undo.length)return;
  const step=h.undo.pop(),again={text:JSON.stringify(historyState(mode)),style:step.style},left=step.left;
  if(!left)h.redo.push(again);
  restoreSettings(step.text,mode);
  if(step.style)followStyle(step.style.to,step.style.from);
  let now=h;
  if(left&&enterMode(left.mode)){
    now=history[left.mode];
    // Changed by hand since: keep that as a step of its own.
    if(platesOf(left.mode)!==left.plain)pushStep(now.undo,{text:JSON.stringify(roll.withFx(left.mode,plainState(left.mode),roll.fxOf(left.mode,JSON.parse(left.text))))});
    now.redo.push({...again,into:mode});
    restoreSettings(left.text,left.mode);
    syncStyle();
  }
  status('Undo / 已復原'+(left?'，回到'+(lookModeNames[left.mode]||'單色')+'製版':'')+(now.undo.length?'（還可復原 '+now.undo.length+' 步）':''));
}
function redo(){
  const mode=historyMode(),h=mode&&history[mode];
  if(busy||!h||!h.redo.length)return;
  const step=h.redo.pop(),into=step.into,left=into?leaving(mode):undefined;
  if(into&&!enterMode(into)){h.redo.push(step);return;}
  const at=into||mode;
  pushStep(history[at].undo,{text:JSON.stringify(historyState(at)),style:step.style,left});
  restoreSettings(step.text,at);
  if(step.style)followStyle(step.style.from,step.style.to);
  const more=history[at].redo.length;
  status('Redo / 已重做'+(more?'（還可重做 '+more+' 步）':''));
}
// Random Look: a quick way to explore. It picks a single screen and a few
// of its main settings, keeps ink, paper, tone and texture, and is one
// Undo step.
const randomScreens=['dot','line','grain','threshold','dither','thermal','print','xerox','hatch','circle','ray','stipple'];
const cleanScreen={engrave:0,thread:0,contour:0,organic:0,gradient:0,hybrid:0,twist:0,wave:0,dash:0,relief:0,lineEdge:0,jitter:0,grainStretch:1};
const randomLabels=['圓點網版','線條網版','顆粒網版','二階調','點陣抖色','感熱紙','絲網印刷','影印','交叉線','同心圓','放射線','點描'];
// Keep Screen: 🎲 keeps the screen (each plate's screen in Two Color, the
// shared plate screen in CMYK, levels and grain in Gradient Map) and only
// varies the rest. It is a panel switch for this session, not saved.
// v0.6.105: Keep is the Screen item of the Keep row in the Random options;
// the other items (dot, tone, colour, texture, old sheet, registration) are
// kept the same way. Locks are panel state for this session, not saved.
const locks={screen:false,dot:false,tone:false,color:false,texture:false,sheet:false,registration:false,paper:false,effect:false};
// The Keep row (v0.6.167) serves Random Style, Vary and Random Screen alike.
// It stays out of the way until something has been drawn; 🔒 opens or closes
// it by hand, and that choice is kept between sessions.
const lockShownKey='printlab.locks';
let lockShown=false;
function restoreLocks(){try{const v=lookStore()&&lookStore().getItem(lockShownKey);lockShown=v==='1';}catch(_){}}
const locksOpen=()=>lockShown;
function toggleLocks(){
  if(busy)return;
  lockShown=!locksOpen();
  try{const store=lookStore();if(store)store.setItem(lockShownKey,lockShown?'1':'0');}catch(_){}
  syncLocks();
}
function syncLocks(){
  const open=locksOpen(),n=Object.values(locks).filter(Boolean).length,button=$('lockToggle'),label='🔒 '+(n?'鎖定 '+n:'鎖定');
  say(button,label);
  inkAttribute(button,'expanded',open);inkAttribute(button,'disabled',busy);button.style.borderColor=n?'#59A8FF':'#777777';
  $('styleLockRow').style.display=open?'flex':'none';
}
function syncKeep(){
  if($('randomDetail'))syncRandom();
  if($('styleDetail'))syncStyle();
}
// Each shape's own option, so a random Ellipse, Ring, Cross, Star,
// Square, Diamond, Hex or Triangle is not always the default one.
function randomShapeOptions(shape,random=Math.random){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  if(shape==='ellipse')return {ellipseStretch:int(105,200)};
  if(shape==='ring')return {ringSize:int(12,36)};
  if(shape==='cross')return {crossThin:int(2,6)};
  if(shape==='star')return {starPoint:int(2,6)};
  if(shape==='square')return {squareRound:pick([0,0,30,60,90])};
  if(shape==='diamond')return {diamondRound:pick([0,0,30,60,90])};
  if(shape==='hex')return {hexRound:pick([0,0,30,60,90])};
  if(shape==='triangle')return {triangleFlip:random()<.5};
  return {};
}
function randomSettings(random=Math.random,keep=null){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  // Structure left by a style (engraving, contours, a gradient) would show
  // through every later draw: start each one clean (v0.6.134).
  const screen=keep||pick(randomScreens),next={...cleanScreen,screen,spacing:int(4,14),angle:15*int(0,6)};
  if(screen==='dot'){
    Object.assign(next,{dotShape:pick(['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle']),jitter:pick([0,0,20,40])});
    Object.assign(next,randomShapeOptions(next.dotShape,random));
  }
  // Lines: often plain, sometimes dashed, embossed, edge-ruled or waved.
  else if(screen==='line')Object.assign(next,{dash:pick([0,0,30,60]),relief:pick([0,0,20,50]),lineEdge:pick([0,0,50,100]),wave:pick([0,0,20,40]),waveLength:int(20,80)});
  else if(screen==='grain')Object.assign(next,{grainSize:int(2,6),seed:int(1,999)});
  else if(screen==='threshold')next.threshold=int(100,160);
  else if(screen==='dither'||screen==='thermal')Object.assign(next,{ditherCell:int(1,4),ditherPattern:pick(engine.ditherPatterns)});
  else if(screen==='print')Object.assign(next,{printLevels:int(2,4),printSeed:int(1,999)});
  else if(screen==='xerox')Object.assign(next,{copyGen:int(1,4),copySeed:int(1,999)});
  else if(screen==='hatch')Object.assign(next,{hatchLayers:int(2,3),hatchAngle:15*int(2,6)});
  else if(screen==='circle')next.arms=int(0,4);
  else if(screen==='ray')next.rays=int(60,240);
  else if(screen==='stipple')Object.assign(next,{spacing:stippleSpacing(next.spacing),stippleSeed:int(1,999),stippleSize:int(100,160)});
  return next;
}
// A stipple carries less detail than dots of the same spacing: draw it finer.
function stippleSpacing(spacing){return Math.max(4,Math.round(spacing*.6));}
// Two Color: a random style, a plate screen each (often shared), one
// spacing and angles 30-60 degrees apart, so the plates rarely beat.
const randomPlateScreens=['dot','line','grain','stipple','dither','hatch'],randomPlateLabels=['圓點','線條','顆粒','點描','抖色','交叉線'];
const plateLabels={dot:'圓點',tone:'連續調',line:'線條',grain:'顆粒',stipple:'點描',dither:'抖色',hatch:'交叉線',circle:'同心圓',ray:'放射線'};
function plateLabel(screen){return plateLabels[screen]||screen;}
function randomPairSettings(random=Math.random,keep=null){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  const style=pick(pairStyleNames),plates=engine.pairPreset(style),spacing=int(4,12),first=pick(randomPlateScreens),same=random()<.6;
  const angle=15*int(0,5),turn=pick([30,45,60]);
  plates.forEach((plate,i)=>{
    const screen=keep?keep[i]:i&&!same?pick(randomPlateScreens):first;
    Object.assign(plate,{screen,spacing,angle:(angle+i*turn)%180});
    if(screen==='dot'){plate.dotShape=pick(['round','round','ellipse','square','diamond','hex','triangle']);Object.assign(plate,randomShapeOptions(plate.dotShape,random));}
    if(screen==='dither')plate.ditherPattern=pick(['bayer','blue','cluster']);
  });
  if(plates.some(plate=>plate.screen==='stipple'))for(const plate of plates)plate.spacing=stippleSpacing(spacing);
  return {style,plates:plates.map(plate=>engine.settings(sized(plate)))};
}
function drawPair(current,random=Math.random){
  const {style,plates}=randomPairSettings(random,locks.screen?current.map(plate=>plate.screen):null);
  return {state:plates,style};
}
function pairMessage(plates,style){
  const name=plate=>plateLabel(plate.screen);
  return 'Random Two Color / 隨機雙色'+(locks.screen?'（保留網版）':'')+'：'+style+' · A '+name(plates[0])+' B '+name(plates[1])+' '+plates[0].spacing+'px。不喜歡可按 ↶ Undo';
}
// Gradient Map: a dark, a mid and a light stop from related hues, a
// midpoint, levels and grain; levels, black and white points stay.
function hslHex(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))));};
  return '#'+[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function randomGradientSettings(random=Math.random,keep=null){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  const hue=int(0,359),turn=pick([30,60,150,180,210]);
  return {
    colors:[hslHex(hue,int(35,60),int(12,22)),hslHex(hue+turn,int(50,75),int(45,58)),hslHex(hue+turn+pick([0,30,-30]),int(30,60),int(86,93))],
    midpoint:int(35,65),levels:keep?keep.levels:pick(levelChoices),grain:keep?keep.grain:pick([0,0,10,25])
  };
}
function drawGradient(current,random=Math.random){
  return {state:engine.gradientSettings({...current,...randomGradientSettings(random,locks.screen?current:null)})};
}
function gradientMessage(g){
  return 'Random gradient / 隨機漸層'+(locks.screen?'（保留網版）':'')+'：'+g.colors.join(' → ')+' · 色階 '+(g.levels>=256?'連續':g.levels)+'。不喜歡可按 ↶ Undo';
}
// CMYK: a preset with its inks and angles, one plate screen for all four
// plates, a spacing and a black generation.
function randomCmykSettings(random=Math.random,keep=null){
  const pick=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))],int=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
  const style=pick(presetNames),choice=engine.cmykPreset(style),screen=keep||pick(['dot','dot','dot','line','grain','stipple','dither']),spacing=int(4,10);
  const shape=pick(['round','round','ellipse','square','diamond','euclid']),pattern=pick(['bayer','blue','cluster']);
  const options=randomShapeOptions(shape,random);
  const inks=choice.inks.map(ink=>engine.settings(sized({...ink,screen,spacing:screen==='stipple'?stippleSpacing(spacing):spacing,...(screen==='dot'?{dotShape:shape,...options}:{}),...(screen==='dither'?{ditherPattern:pattern}:{})})));
  return {style,black:10*int(4,10),inks};
}
function drawCmyk(current,random=Math.random){
  const {style,black,inks}=randomCmykSettings(random,locks.screen?current.inks[processIndex].screen:null);
  return {state:{inks,black,base:style,fold:{...current.fold}}};
}
function cmykMessage(c){
  const ink=c.inks[processIndex];
  return 'Random CMYK / 隨機四色'+(locks.screen?'（保留網版）':'')+'：'+(c.base==='Newsprint'?'News':c.base)+' · '+plateLabel(ink.screen)+' '+ink.spacing+'px · 黑版 '+c.black+'。不喜歡可按 ↶ Undo';
}
function drawSingle(current,random=Math.random){
  // Sizes are drawn for a small picture; bring only those to this one, and
  // keep the current Texture Size with the texture (v0.6.134).
  const {wearSize,...drawn}=sized(randomSettings(random,locks.screen?current.screen:null));
  return {state:engine.settings(Object.assign({},current,drawn))};
}
// The one size a screen is drawn with; Threshold and the like have none.
function screenSize(q){
  if(['dot','line','hatch','circle','stipple'].includes(q.screen))return ' '+q.spacing+'px';
  if(q.screen==='grain')return ' '+q.grainSize+'px';
  if(q.screen==='dither'||q.screen==='thermal')return ' '+q.ditherCell+'px';
  return '';
}
function singleMessage(q){
  return 'Random look / 隨機外觀'+(locks.screen?'（保留網版）':'')+'：'+(randomLabels[randomScreens.indexOf(q.screen)]||'實色')+screenSize(q)+'。不喜歡可按 ↶ Undo';
}
// Put a whole mode state into the panel as one Undo step.
function putState(mode,state){
  // Effects stay as set; only a style, favourite, look or Undo changes them.
  state=roll.withFx(mode,state,null);
  if(mode!=='single'){applyState(JSON.stringify(state),mode);sync();schedule();return;}
  const next=engine.settings(state),index=screenOrder.indexOf(next.screen),screen=p.screen;
  p=Object.assign(p,next,{screen});
  if(index>=0&&next.screen!==screen){$('screenMode').selectedIndex=index;changeScreen();}
  else{sync();schedule();}
}
// Random (v0.6.105): three strengths. Normal keeps the earlier Random.
// Subtle nudges the current look. Wild adds textures, a tone change, Two
// Color misregistration and, if allowed, an old sheet. Kept items always
// come back from the current look, and a draw that repeats one of the last
// few is drawn again.
let randomStrength='normal',randomWithSheet=false,randomPaperLink=false;
const recentDraws=[];
const strengthNames={subtle:'微調',normal:'',wild:'探索'};
function sheetDraw(random,wear){return randomSheetValues(random,wear);}
function randomLook(){
  if(busy)return;
  syncLocks();
  const mode=historyMode(),current=plainState(mode);
  if(roll.allLocked(mode,locks)){status('All kept / 所有項目都已保留，沒有可以隨機的設定');return;}
  let meta=null;
  // CMYK shares one plate screen: Keep takes the edited plate's screen for
  // all four plates, as before.
  const kept=mode==='cmyk'&&locks.screen?{...current,inks:current.inks.map(ink=>({...ink,screen:current.inks[processIndex].screen}))}:current;
  const draw=()=>{
    let next;
    if(randomStrength==='subtle')next=roll.nudge(mode,current,Math.random);
    else{
      const drawn=mode==='pair'?drawPair(current):mode==='cmyk'?drawCmyk(current):mode==='gradient'?drawGradient(current):drawSingle(current);
      meta=drawn;next=drawn.state;
      if(randomStrength==='wild')next=roll.wild(mode,next,Math.random,{zoom:sizeZoom,sheet:randomWithSheet&&!locks.sheet?sheetDraw:null});
    }
    return roll.refine(mode,roll.applyLocks(mode,next,kept,locks));
  };
  // A screen with few settings, such as Solid Ink under Keep, can draw the
  // look already on screen: draw again before saying so.
  const next=roll.fresh(draw,recentDraws,5,roll.signature(current));
  if(JSON.stringify(next)===JSON.stringify(current)){status('Random / 這次抽到的設定和目前相同，請再按一次');return;}
  if(mode==='pair')pair[editing]=p;
  putState(mode,next);
  if(randomStrength!=='normal'){
    status('Random '+randomStrength+' / 隨機'+strengthNames[randomStrength]+'：'+lookSummary(mode,next)+'。不喜歡可按 ↶ Undo');
    return;
  }
  status(mode==='pair'?pairMessage(next,meta.style):mode==='cmyk'?cmykMessage(next):mode==='gradient'?gradientMessage(next):singleMessage(next));
}
function lookSummary(mode,state){
  if(mode==='pair')return 'A '+plateLabel(state[0].screen)+' B '+plateLabel(state[1].screen)+' '+state[0].spacing+'px';
  if(mode==='cmyk')return plateLabel(state.inks[0].screen)+' '+state.inks[0].spacing+'px · 黑版 '+state.black;
  if(mode==='gradient')return state.colors.join(' → ');
  return (randomLabels[randomScreens.indexOf(state.screen)]||'實色')+screenSize(state);
}
// Similar (v0.6.105): variations of one base look. Every press starts from
// the same base, so the variations never drift away from it. The base keeps
// its screen, colours and paper; kept items follow the current panel.
let similarBase=null;
function baseMode(){return similarBase&&similarBase.mode;}
function setBase(){
  if(busy)return;
  const mode=historyMode();
  similarBase={mode,text:JSON.stringify(historyState(mode))};
  syncRandom();
  status('Base set / 已設為基準。按「相似」產生相似變化');
}
function similarLook(){
  if(busy)return;
  const mode=historyMode();
  if(!similarBase){similarBase={mode,text:JSON.stringify(historyState(mode))};}
  if(similarBase.mode!==mode){status('Similar / 基準是'+(lookModeNames[similarBase.mode]||'單色')+'，切回同一種製版方式再按「相似」');return;}
  if(roll.allLocked(mode,locks)){status('All kept / 所有項目都已保留，沒有可以變化的設定');return;}
  const base=JSON.parse(similarBase.text),current=historyState(mode);
  const next=roll.refine(mode,roll.applyLocks(mode,roll.nudge(mode,base,Math.random),current,locks));
  if(mode==='pair')pair[editing]=p;
  putState(mode,next);syncRandom();
  status('Similar / 相似變化：'+lookSummary(mode,next)+'。按「回基準」可回到原本的效果');
}
function toBase(){
  if(busy||!similarBase)return;
  if(similarBase.mode!==historyMode()){status('Base / 基準是'+(lookModeNames[similarBase.mode]||'單色')+'，請切回同一種製版方式');return;}
  if(historyMode()==='pair')pair[editing]=p;
  putState(similarBase.mode,JSON.parse(similarBase.text));
  status('Back to base / 已回到基準效果');
}
function clearBase(){if(busy)return;similarBase=null;syncRandom();status('Base cleared / 已解除基準');}
// Random Colour (v0.6.105): only the inks change, from curated print
// palettes; screens, tone, textures and the sheet stay. Paper changes too
// only with Change Paper Too. Palette colours are RGB screen
// approximations of print colours.
// Tone presets (v0.6.121): one family of the print palettes by name. The
// inks and, unless the paper is kept, the paper colour change; nothing else
// does. A second press on the same family takes its other palette. CMYK
// keeps its process inks and takes only the paper.
const tones=roll.toneList();
let toneLast=null,toneVariant=0;
function loadTone(i){
  const tone=tones[i];
  if(busy||!tone)return;
  const mode=historyMode(),current=historyState(mode);
  if(locks.color){status('Tone / 配色已保留，先取消「保留配色」');return;}
  toneVariant=toneLast===tone.family?(toneVariant+1)%tone.variants:0;toneLast=tone.family;
  const out=roll.colorize(mode,current,()=>0,{paper:sheet.hex,linkPaper:!locks.paper,family:tone.family,variant:toneVariant});
  if(mode!=='cmyk'){
    if(mode==='pair')pair[editing]=p;
    putState(mode,roll.applyLocks(mode,out.state,current,{...locks,color:false}));
  }
  if(out.paper)pickPaper(out.paper);
  const inks=mode==='pair'?out.state.map(q=>q.ink).join(' + '):mode==='gradient'?out.state.colors.join(' → '):mode==='cmyk'?'四色墨不變':out.state.ink;
  status('Tone / 色調「'+tone.label+'」第 '+(toneVariant+1)+' 組：'+inks+(out.paper?' · 紙 '+out.paper:'')+'。再按一次換另一組');
}
function randomColor(){
  if(busy)return;
  const mode=historyMode(),current=historyState(mode);
  if(locks.color){status('Random color / 配色已保留，先取消「保留配色」');return;}
  const out=roll.colorize(mode,current,Math.random,{paper:sheet.hex,linkPaper:randomPaperLink&&!locks.paper,cmykStyles:presetNames});
  if(mode==='pair')pair[editing]=p;
  putState(mode,roll.applyLocks(mode,out.state,current,{...locks,color:false}));
  if(out.paper)pickPaper(out.paper);
  const inks=mode==='pair'?out.state.map(q=>q.ink).join(' + '):mode==='gradient'?out.state.colors.join(' → '):mode==='cmyk'?'四色':out.state.ink;
  status('Random color / 隨機配色：'+out.name+' · '+inks+(out.paper?' · 紙 '+out.paper:'')+'。不喜歡可按 ↶ Undo');
}
// Strength, Include Old Sheet and Change Paper Too are kept between
// sessions; locks and the base are not.
const randomKey='printlab.random.v1';
function saveRandomPrefs(){
  try{const store=lookStore();if(store)store.setItem(randomKey,JSON.stringify({strength:randomStrength,sheet:randomWithSheet,paper:randomPaperLink}));}catch(_){}
}
function restoreRandom(){
  try{
    const store=lookStore(),text=store&&store.getItem(randomKey),saved=text?JSON.parse(text):null;
    if(saved&&typeof saved==='object'){
      if(['subtle','normal','wild'].includes(saved.strength))randomStrength=saved.strength;
      randomWithSheet=saved.sheet===true;randomPaperLink=saved.paper===true;
    }
  }catch(_){}
  readFavoriteStore();
  syncRandom();
}
function chooseStrength(name){if(busy)return;randomStrength=name;saveRandomPrefs();syncRandom();}
function toggleLock(item){if(busy)return;locks[item]=!locks[item];syncKeep();}
function toggleRandomSheet(){if(busy)return;randomWithSheet=!randomWithSheet;saveRandomPrefs();syncRandom();}
function togglePaperLink(){if(busy)return;randomPaperLink=!randomPaperLink;saveRandomPrefs();syncRandom();}
// Favourites (v0.6.105): up to eight named looks of any mode, with their
// paper, kept in UXP localStorage. No pixels or document data are stored.
const favoriteKey='printlab.favorites.v1';
let favorites=[],favoriteMemory=null;
function readFavoriteStore(){
  let text=favoriteMemory;
  try{const store=lookStore(),saved=store&&store.getItem(favoriteKey);if(saved)text=saved;}catch(_){}
  favorites=text?roll.readFavorites(text):[];
}
function writeFavoriteStore(){
  favoriteMemory=roll.writeFavorites(favorites);
  try{const store=lookStore();if(store)store.setItem(favoriteKey,favoriteMemory);}catch(_){}
}
function saveFavorite(){
  if(busy)return;
  if(favorites.length>=roll.favoriteLimit){status('Favourites / 收藏已滿 '+roll.favoriteLimit+' 個，先按 ✕ 刪除一個');return;}
  const mode=historyMode(),field=$('favoriteName'),typed=String(field.value||'').trim().slice(0,24);
  const name=typed||tr((lookModeNames[mode]||'單色')+' '+lookSummary(mode,historyState(mode))).slice(0,24);
  favorites.push({name,mode,state:JSON.parse(JSON.stringify(historyState(mode))),paper:{hex:sheet.hex,stock:sheet.stock,scale:sheet.scale,strength:sheet.strength,clear:sheet.clear}});
  writeFavoriteStore();field.value='';syncRandom();
  status('Favourite saved / 已收藏「'+name+'」');
}
function loadFavorite(i){
  if(busy||!favorites[i])return;
  if(putStyle(favorites[i]))status('Favourite loaded / 已載入收藏「'+favorites[i].name+'」');
}
// Built-in recipes (v0.6.107) go through the favourite loader. The paper
// carries no clear flag, so the output mode and paper mask stay as set.
// Other stocks are picked in PAPER afterwards, like any look.
function loadRecipe(i){
  const entry=roll.recipeList()[i];
  if(busy||!entry)return;
  const item=roll.recipeItem(entry.recipe);
  if(item)applyStyle(item,'Recipe applied / 已套用配方「'+item.name+'」，紙材可在「調整」的「紙張」更換，每項設定都能再單獨調整');
}
// Random Style draws each matching recipe once per round. Vary stays
// with the current recipe even when a filter hides its thumbnail.
// The last 120 styles keep hand edits independently of the filters.
const styleLimit=120;
let styleHistory=[],styleIndex=-1,styleScope=[],styleBag=[],styleLast=null;
// Fit to Picture (v0.6.133): sizes and tone of a style follow the picture
// that was read. On by default and kept between sessions; switched off, a
// style sets the exact values in docs/RECIPES.md.
const styleFitKey='printlab.styleFit';
let styleFit=true,fitSource=null,fitStats=null;
function fitted(item){
  // Effects in the order and range the panel keeps them, so looks compare.
  const tidy=q=>{const e=roll.fxOf(q.mode,q.state);return e?{...q,state:roll.withFx(q.mode,q.state,stage.compact(e))}:q;};
  if(!styleFit||!src)return tidy(item);
  if(fitSource!==src){fitSource=src;fitStats=roll.pictureStats(src);}
  // A style from a file keeps its own tones and only changes size.
  if(item.fileZoom)return tidy(roll.rescale(item,roll.pictureZoom(fitStats)/item.fileZoom));
  return tidy(roll.fitItem(item,fitStats));
}
function restoreStyleFit(){
  try{const store=lookStore();if(store&&store.getItem(styleFitKey)==='0')styleFit=false;}catch(_){}
}
// Bring every size that still holds its default to the picture's scale. A
// value set by hand, by a style or by Random stays as it is.
function settleSizes(){
  if(src&&fitSource!==src){fitSource=src;fitStats=roll.pictureStats(src);}
  const next=styleFit&&src?roll.pictureZoom(fitStats):1,before=sizeZoom;
  if(next===before)return false;
  const move=(q,base)=>{
    const from=roll.sizePlate(base,before),to=roll.sizePlate(base,next);
    for(const k of roll.sizeKeys)if(q[k]===(from[k]??engine.DEFAULTS[k]))q[k]=to[k]??engine.DEFAULTS[k];
  };
  // The look a style left on screen has its own refit.
  const entry=styleHistory[styleIndex],styled=entry&&entry.mode,wear=Math.round(before*100);
  if(styled!=='pair')pair.forEach((q,i)=>move(paired&&i===editing?p:q,engine.pairPreset(pairBase)[i]));
  if(styled!=='cmyk'){
    const base=engine.cmykPreset(processBase).inks;
    processInks.forEach((q,i)=>move(fourColor&&i===processIndex?p:q,base[i]));
    if(cmykFold.wearSize===wear)cmykFold.wearSize=Math.round(next*100);
  }
  const plain=paired||mapping||fourColor?single:p;
  if(plain&&styled!=='single')move(plain,engine.DEFAULTS);
  if(fxDraft.size===Math.round(before*100)&&!(entry&&fx)){fxDraft={...fxDraft,size:Math.round(next*100)};fx=stage.compact(fxDraft);syncEffects();}
  sizeZoom=next;presetValues=presetNames.map(cmykLook);
  sync();
  const h=history[historyMode()];h.base=JSON.stringify(historyState(historyMode()));h.keys='';
  return true;
}
function toggleStyleFit(){
  if(busy)return;
  styleFit=!styleFit;
  try{const store=lookStore();if(store)store.setItem(styleFitKey,styleFit?'1':'0');}catch(_){}
  const moved=settleSizes();
  if(!refitStyle()){syncStyle();if(moved)schedule();}
  status(styleFit?'Fit / 風格、預設與隨機的網點會配合讀取的圖片':'Fit / 改用固定數值，不隨圖片調整');
}
// Draw the current style again for this picture, unless it was hand-tuned.
function refitStyle(){
  const entry=styleHistory[styleIndex];
  if(busy||!src||!entry||!entry.raw||styleTuned(entry))return false;
  const item=fitted(entry.raw);
  if(historyMode()!==entry.mode||JSON.stringify(roll.keepForStyle(item,{mode:entry.mode,state:entry.state},locks).state)===JSON.stringify(entry.state))return false;
  const kept=roll.keepForStyle(item,{mode:entry.mode,state:historyState(entry.mode)},locks);
  if(!putItem({...kept,paper:kept.paper||undefined}))return false;
  const snap=styleSnapshot();
  Object.assign(entry,snap,{applied:styleText(snap),zoom:item.zoom||1});
  syncStyle();
  return true;
}
function styleTuned(entry){return historyMode()!==entry.mode||styleText(styleSnapshot())!==entry.applied;}
function styleSnapshot(){
  const mode=historyMode();
  return {mode,state:JSON.parse(JSON.stringify(historyState(mode))),paper:{hex:sheet.hex,stock:sheet.stock,scale:sheet.scale,strength:sheet.strength}};
}
function styleText(snap){return JSON.stringify([snap.mode,snap.state,snap.paper.hex,snap.paper.stock&&snap.paper.stock.id,snap.paper.scale,snap.paper.strength]);}
// Keep the hand-tuned state of the style being left before moving on.
function saveStyleEdits(){
  const entry=styleHistory[styleIndex];
  if(entry&&historyMode()===entry.mode)Object.assign(entry,styleSnapshot());
}
// Call after the new style is in place; save the edits first.
function recordStyle(item,raw){
  styleHistory=styleHistory.slice(0,styleIndex+1);
  const snap=styleSnapshot();
  styleHistory.push({name:item.name,recipe:item.recipe,raw,zoom:item.zoom||1,...snap,applied:styleText(snap)});
  if(styleHistory.length>styleLimit)styleHistory.shift();
  styleIndex=styleHistory.length-1;styleLast=item.recipe;
  syncStyle();
}
// A style button, Random Style and Vary all keep the eight Keep items.
function applyStyle(raw,message){
  const item=fitted(raw);
  const current={mode:historyMode(),state:historyState(historyMode())};
  const kept=roll.keepForStyle(item,current,locks);
  saveStyleEdits();
  // Each mode has its own sheet, so a kept paper is carried to the style's mode.
  const held=locks.paper?{hex:sheet.hex,stock:sheet.stock,scale:sheet.scale,strength:sheet.strength}:undefined;
  if(!putStyle({...kept,paper:kept.paper||held},()=>recordStyle(item,raw)))return;
  status(message);
}
function randomStyle(){
  if(busy||!styleScope.length)return;
  if(styleScope.length===1&&styleScope[0]===styleLast)return varyStyle();
  if(!styleBag.length)styleBag=roll.styleRound(Math.random,styleLast,styleScope);
  const id=styleBag.shift();
  const item=roll.styleVariant(id,Math.random);
  applyStyle(item,'Style / 隨機風格：「'+item.name+'」，每項設定都能再調整');setTimeout(showChosenStyle,0);
}
function varyStyle(){
  if(busy)return;
  const entry=styleHistory[styleIndex];
  if(!entry||!entry.recipe){status('Vary / 先按「隨機風格」或選一個風格，再按變化');return;}
  const item=roll.styleVariant(entry.recipe,Math.random);
  applyStyle(item,'Style / 風格變化：「'+item.name+'」，每項設定都能再調整');
}
function stepStyle(d){
  if(busy)return;
  const next=styleIndex+d;
  if(next<0||next>=styleHistory.length)return;
  saveStyleEdits();
  const entry=styleHistory[next];
  if(!putStyle({mode:entry.mode,state:entry.state,paper:entry.paper},()=>{styleIndex=next;styleLast=entry.recipe;}))return;
  syncStyle();setTimeout(showChosenStyle,0);
  status('Style / 第 '+(next+1)+' / '+styleHistory.length+' 款：「'+entry.name+'」');
}
// A style as a JSON file (v0.6.144), through the host's own file pickers.
// Closing a picker is not an error, and a file that does not pass every
// check changes nothing.
const pluginVersion='0.6.188';
async function exportStyle(){
  if(busy)return;
  const entry=styleHistory[styleIndex],snap=styleSnapshot(),name=(entry&&entry.mode===snap.mode?entry.name:'我的風格')+(entry&&styleTuned(entry)?' 手調':'');
  try{
    const {storage}=require('uxp'),file=await storage.localFileSystem.getFileForSaving('PRINT LAB '+tr(name).replace(/[\\/:*?"<>|]/g,'')+'.json',{types:['json']});
    if(!file){status('Export / 沒有選擇位置，沒有匯出');return;}
    await file.write(roll.writeStyle({name:name.slice(0,24),...snap},{zoom:sizeZoom,plugin:pluginVersion}));
    status('Exported / 已匯出風格「'+name+'」');
  }catch(e){status('Export failed / 匯出失敗：'+(e&&e.message||e));}
}
async function importStyle(){
  if(busy)return;
  let text;
  try{
    const {storage}=require('uxp');let file=await storage.localFileSystem.getFileForOpening({types:['json'],allowMultiple:false});
    if(Array.isArray(file))file=file[0];
    if(!file){status('Import / 沒有選擇檔案，設定沒有改變');return;}
    text=await file.read();
  }catch(e){status('Import failed / 檔案打不開：'+(e&&e.message||e));return;}
  if(busy)return;
  let item;
  try{item=roll.readStyle(text,stage);}catch(e){status(String(e&&e.message||e)+'設定沒有改變。');return;}
  applyStyle(item,'Imported / 已匯入風格「'+item.name+'」，每項設定都能再調整');
}
// Groups and search (v0.6.144) only hide chips: the style in use stays lit,
// and when it is hidden the line above the chips says where it is.
let styleGroup='all',styleQuery='';
const styleMenu=roll.styleGroups.filter(([id])=>id==='all'||roll.recipeList().some(q=>q.cat===id));
function syncStyleFind(current){
  const list=roll.recipeList(),shown=new Set([...roll.findStyles(styleGroup,styleQuery),...foundInWords()]);
  // Input and change can both fire, and every draw refreshes this view.
  // Only a different set of results starts a fresh round.
  if(shown.size!==styleScope.length||styleScope.some(id=>!shown.has(id))){
    styleScope=Array.from(shown);
    styleBag=[];
  }
  inkAttribute($('styleRandom'),'disabled',busy||!shown.size);
  const at=styleMenu.findIndex(([id])=>id===styleGroup);if(Number($('styleGroup').selectedIndex)!==at)$('styleGroup').selectedIndex=at;
  list.forEach(({recipe},i)=>{const el=$('recipe'+i);if(el)el.style.display=shown.has(recipe)?'flex':'none';});
  inkAttribute($('styleSearchClear'),'disabled',!styleQuery);$('styleSearchClear').style.display=styleQuery?'flex':'none';
  // Clear stands where Fit to Picture was, so the search field keeps its width.
  $('styleFit').style.display=styleQuery?'none':'flex';
  const now=current&&!shown.has(current)?list.find(q=>q.recipe===current):null;
  const text=(shown.size?(shown.size<list.length?'符合 '+shown.size+' 款':''):'沒有符合的風格，換個字或按「清除」')+(now?(shown.size<list.length?'。':'')+'目前套用「'+now.name+'」在「'+roll.styleGroups.find(([id])=>id===now.cat)[1]+'」':'');
  say($('styleNone'),text);
  $('styleNone').style.display=text?'block':'none';
}
// The style in use is brought into view when the page opens and when a random
// or earlier style arrives; a chip already in view never moves.
function showChosenStyle(){
  if(openPage!=='style')return;
  const entry=styleHistory[styleIndex],i=entry?roll.recipeList().findIndex(q=>q.recipe===entry.recipe):-1,box=$('recipeRow'),chip=i<0?null:$('recipe'+i);
  if(!chip||chip.style.display==='none'||!Number.isFinite(chip.offsetTop)||!Number.isFinite(box.offsetTop))return;
  const top=chip.offsetTop-(chip.offsetParent===box?0:box.offsetTop),end=top+(chip.offsetHeight||0),from=box.scrollTop||0;
  if(box.clientHeight&&top>=from&&end<=from+box.clientHeight)return;
  box.scrollTop=Math.max(0,top-60);
}
// The search knows the Chinese and English names. In another language it also
// knows the name that is on screen.
function foundInWords(){
  const tidy=s=>s.toLowerCase().replace(/[\s·・-]+/g,''),q=tidy(styleQuery);
  if(lang==='zh'||!q)return [];
  return roll.recipeList().filter(r=>(styleGroup==='all'||r.cat===styleGroup)&&
    [r.name,roll.styleGroups.find(([id])=>id===r.cat)[1]].some(name=>tidy(tr(name)).includes(q))).map(r=>r.recipe);
}
function pickStyleGroup(id){styleGroup=id;syncStyle();}
function searchStyles(text){styleQuery=String(text||'').trim();if(!styleQuery)$('styleSearch').value='';syncStyle();}
function syncStyle(){
  const entry=styleHistory[styleIndex];
  for(const [id,off] of [['styleVary',!entry],['stylePrev',styleIndex<=0],['styleNext',styleIndex>=styleHistory.length-1],...tones.map((_,i)=>['tone'+i,!!locks.color])])inkAttribute($(id),'disabled',busy||off);
  // Colours are kept: the tones and Random Colour grey out (TN3). Set here,
  // so it does not depend on how a host restyles changed attributes.
  for(const el of [...tones.map((_,i)=>$('tone'+i)),$('randomColor')])el.style.opacity=locks.color?'.4':'1';
  for(const item of roll.styleItems){
    const el=$('styleLock'+item[0].toUpperCase()+item.slice(1)),on=!!locks[item],label=roll.styleItemLabels[item];
    say(el,label);
    inkAttribute(el,'pressed',on);inkAttribute(el,'disabled',busy);el.style.borderColor=on?'#59A8FF':'#777777';
  }
  syncLocks();
  const tuned=entry&&historyMode()===entry.mode&&styleTuned(entry);
  const fit=$('styleFit'),fitLabel=(styleFit?'✓ ':'')+'配合圖片';
  say(fit,fitLabel);
  inkAttribute(fit,'pressed',styleFit);inkAttribute(fit,'disabled',busy);fit.style.borderColor=styleFit?'#59A8FF':'#777777';
  const text=entry?'第 '+(styleIndex+1)+' / '+styleHistory.length+' 款：'+entry.name+(tuned?'（已手調）':entry.zoom>1?' · 網點放大 '+Math.round(entry.zoom*10)/10+' 倍':''):'按 🎲 抽一款風格';
  say($('styleState'),text);
  const current=entry&&historyMode()===entry.mode?entry.recipe:null;
  syncStyleFind(current);
  roll.recipeList().forEach(({recipe},i)=>{
    const el=$('recipe'+i);if(!el)return;
    const on=recipe===current,name='styleChip'+(on?' styleChosen':'');
    if(el.className!==name)el.className=name;
    inkAttribute(el,'pressed',on);inkAttribute(el,'disabled',busy);
  });
}
function putItem(item){
  // Switch to the favourite's mode first, as it was left, then put its look
  // in one step.
  if(item.mode!==historyMode())enterMode(item.mode);
  if(historyMode()!==item.mode){status('Favourite / 無法切換到這個收藏的製版方式');return false;}
  paperWas=paperNow();
  if(item.mode==='pair')pair[editing]=p;
  setFx(roll.fxOf(item.mode,item.state));syncEffects();
  putState(item.mode,item.state);
  if(item.paper){Object.assign(sheet,item.paper);syncStock();syncPaper();schedule();}
  return true;
}
function deleteFavorite(i){
  if(busy||!favorites[i])return;
  const [item]=favorites.splice(i,1);
  writeFavoriteStore();syncRandom();
  status('Favourite deleted / 已刪除收藏「'+item.name+'」');
}
function syncRandom(){
  const mode=historyMode();
  for(const [name,id] of [['subtle','strengthSubtle'],['normal','strengthNormal'],['wild','strengthWild']]){
    const on=randomStrength===name,el=$(id);
    inkAttribute(el,'pressed',on);inkAttribute(el,'disabled',busy);el.style.borderColor=on?'#59A8FF':'#777777';
  }
  for(const [flag,id,text] of [[randomWithSheet,'randomSheet','含舊紙'],[randomPaperLink,'paperLink','連動紙色']]){
    const el=$(id),label=(flag?'✓ ':'')+text;
    say(el,label);
    inkAttribute(el,'pressed',flag);el.style.borderColor=flag?'#59A8FF':'#777777';
  }
  $('randomSheet').style.display=randomStrength==='wild'?'flex':'none';
  const hasBase=!!similarBase,match=hasBase&&similarBase.mode===mode;
  say($('setBase'),hasBase?'換成基準':'設為基準');
  inkAttribute($('toBase'),'disabled',busy||!match);inkAttribute($('clearBase'),'disabled',busy||!hasBase);
  say($('baseState'),!hasBase?'按「設為基準」或直接按「相似」，從目前的效果產生相似變化。':
    match?'基準：'+lookSummary(mode,JSON.parse(similarBase.text)):'基準是'+(lookModeNames[similarBase.mode]||'單色')+'，切回同一種製版方式即可使用。');
  inkAttribute($('randomColor'),'disabled',busy||!!locks.color);
  for(let i=0;i<8;i++){
    const row=$('favRow'+i),item=favorites[i];
    row.style.display=item?'flex':'none';
    if(item){
      say($('fav'+i),t=>item.name+(item.mode!=='single'?' · '+t(lookModeNames[item.mode]):''));
    }
  }
  inkAttribute($('favoriteSave'),'disabled',busy||favorites.length>=roll.favoriteLimit);
}
function changeScreen(){
  if(busy)return;
  const next=screenOrder[Number($('screenMode').selectedIndex)]||'dot';
  if(next===(fourColor?'cmyk':mapping?'gradient':paired?'pair':p.screen))return;
  if(paired)pair[editing]=p;
  if(fourColor)processInks[processIndex]=p;
  if(paired||mapping||fourColor){p=single;single=null;}
  paired=next==='pair';mapping=next==='gradient';fourColor=next==='cmyk';
  if(paired||mapping||fourColor)single=p;
  if(fourColor){
    showPaper(false);
    p=processInks[processIndex];
  }else if(paired)p=pair[editing];
  else if(mapping){
    showPaper(false);
    p=engine.settings({ink:mapParams.colors[stopIndex]});
    syncGradient();
  }else p.screen=next;
  if(!paired)say($('reset'),'Reset');
  if(!mapping)say($('inkLabel'),'油墨');
  $('mapControls').style.display=mapping?'flex':'none';
  $('mapOutput').style.display=mapping?'flex':'none';
  $('processControls').style.display=fourColor?'flex':'none';
  $('processOutput').style.display=fourColor?'flex':'none';
  $('outputMode').style.display=mapping||fourColor?'none':'flex';
  $('pairControls').style.display=paired?'flex':'none';
  $('sharpenRow').style.display=fourColor?'none':'flex';
  // Film Grain belongs to the picture: one value for every CMYK plate.
  $('filmRow').style.display=$('simplifyRow').style.display=mapping?'none':'flex';
  $('toneCopyRow').style.display=paired||fourColor?'flex':'none';
  syncLook();
  $('pairPresets').style.display=paired?'flex':'none';
  $('textureCopyRow').style.display=paired?'flex':'none';
  $('registration').style.display=paired||fourColor?'flex':'none';
  $('stretchRow').style.display=paired||fourColor?'flex':'none';
  sync();
  const cutoff=next==='threshold';
  $('thresholdControls').style.display=cutoff?'flex':'none';
  $('toneControls').style.display=mapping||cutoff?'none':'flex';
  $('gridControls').style.display=cutoff||next==='grain'||next==='dither'||next==='thermal'||next==='print'||next==='xerox'||next==='tone'?'none':'flex';
  $('printControls').style.display=next==='print'?'flex':'none';
  $('xeroxControls').style.display=next==='xerox'?'flex':'none';
  $('hatchControls').style.display=next==='hatch'?'flex':'none';
  $('waveControls').style.display=next==='dot'||next==='line'||next==='hatch'||next==='circle'||next==='ray'?'flex':'none';
  $('gradientControls').style.display=next==='dot'?'flex':'none';
  $('dashControls').style.display=next==='line'?'flex':'none';
  $('edgeControls').style.display=next==='line'||next==='circle'||next==='ray'?'flex':'none';
  $('negativeRow').style.display=paired||fourColor||mapping||next==='solid'?'none':'flex';
  $('circleControls').style.display=next==='circle'||next==='ray'?'flex':'none';
  $('rayControls').style.display=next==='ray'?'flex':'none';
  $('armsRow').style.display=next==='circle'?'flex':'none';
  $('angleRow').style.display=next==='circle'||next==='stipple'?'none':'flex';
  $('stippleControls').style.display=next==='stipple'?'flex':'none';
  $('spacingRow').style.display=next==='ray'?'none':'flex';
  $('ditherControls').style.display=next==='dither'||next==='thermal'?'flex':'none';
  $('thermalControls').style.display=next==='thermal'?'flex':'none';
  $('shapeControls').style.display=$('jitterControls').style.display=(next==='dot'||((paired||fourColor)&&p.screen!=='line'))&&!mapping?'flex':'none';
  $('plateScreenControls').style.display=paired||fourColor?'flex':'none';
  $('grainControls').style.display=next==='grain'?'flex':'none';
  plateRows();
  syncDetails();
  changeOutput();
  updateSolidHint();
  // Start the new mode's undo history even before a preview exists.
  trackUndo();
  // Reuse the same layer snapshot, zoom and pan when the source is compatible.
  if(src)schedule();
  else clearPreview();
}
function previewTitle(){
  const mode=outputMode(),shared=mode==='ink'||mode==='masked';
  return comparing?originalLabel():fourColor?'CMYK · RGB 疊印模擬':mapping?'漸層對應':paired?'本次雙色疊印':shared?(mode==='ink'?'本次墨版 · 透明像素':'本次墨版 · 遮色片'):p.screen==='solid'?'實色墨版':p.screen==='threshold'?'二階調':p.screen==='tone'?'連續調':p.screen==='dither'?'點陣抖色':p.screen==='thermal'?'感熱紙':p.screen==='print'?'絲網印刷':p.screen==='xerox'?'影印':p.screen==='hatch'?'交叉線網版':p.screen==='circle'?'同心圓網版':p.screen==='ray'?'放射線網版':p.screen==='stipple'?'點描網版':p.screen==='grain'?'顆粒網版':p.screen==='line'?'線條網版':'圓點網版';
}
function changeOutput(){
  if(busy)return;
  const mode=outputMode(),shared=mode==='ink'||mode==='masked';
  const next=fourColor?processSheet:mapping?mapSheet:shared?stackSheet:resultSheet;
  const reproof=next!==sheet&&(sheet.hex!==next.hex||sheet.stock||next.stock||sheet.clear!==next.clear);
  if(next!==sheet)showPaper(false);
  sheet=next;
  syncStock();syncPaper();
  $('paperSection').style.display='flex';
  $('applyPaper').style.display=shared?'flex':'none';
  $('clearPaper').style.display=shared?'none':'flex';
  $('applyPaper').disabled=!src||!shared;
  say($('previewLabel'),previewTitle());
  say($('apply'),mode==='cmyk'?'Apply / 建立四色群組':mode==='gradient'?'Apply / 建立三色群組':shared?(paired?'Add 2 Inks / 新增兩版':'Add Ink / 新增墨版'):'Apply / 套用');
  if(reproof&&src)schedule();
  if(requiresOriginal()&&src&&src.generated){
    clearSource('請重新讀取來源');
    buttons();
    status('請改選原始像素圖層並重新讀取。',true);
  }
}
async function load(){
  if(busy)return;status('01 / Click received · 已收到點擊');fitPanel();busy=true;
  try{
    clearSource('讀取中…');buttons();
    status('01b / Connecting Photoshop API');if(!host)host=createHost();
    src=await host.capture(status,'layer',requiresOriginal());
    ppi=src.resolution||null;syncRuling();
    updateSolidHint();
    // v0.6.104: a group or several layers read from a merged copy.
    // The names in the document stay as they are in every language.
    const {name,layerName,composite,width,height}=src;
    say($('sourceInfo'),t=>name+' · '+(composite?t(layerName)+' · '+t('合併讀取'):layerName)+' · '+width+' × '+height+' px');
    status('05 / Source ready · 已讀取，準備預覽');
    cx=src.width/2;cy=src.height/2;updateZoom();
  }catch(e){src=null;say($('sourceInfo'),'讀取失敗 / Read failed');error(e);}
  // A style picked before this picture was read settles on it now.
  finally{busy=false;buttons();if(src){settleSizes();if(!refitStyle())schedule();}}
}
// What a plate's layer name says about its dots, in the order the Quick and
// Editable names use: shape, gradient and its direction, organic share.
function plateMark(q){
  if(q.screen!=='dot')return '';
  return (q.dotShape!=='round'?' '+q.dotShape[0].toUpperCase()+q.dotShape.slice(1):'')+(q.gradient?' G'+q.gradient+'/'+q.gradientAngle:'')+(q.organic?' Or'+q.organic:'');
}
// Quick Apply's picture, worked out in slices (v0.6.179): one effect a few
// rows at a time, then the plates a band at a time, with room between for
// the panel. go(ms) lets the panel in and answers whether to carry on; null
// when it does not.
const bandPixels=1572864;
async function quickFrame(source,go){
  const params=Object.assign({},p),plates=paired?currentPair():null,gradient=mapping?engine.gradientSettings(mapParams):null,inks=fourColor?currentInks():null,black=blackGeneration;
  const given=paperSource(source);
  let art=given;
  if(fx)for(const run=stage.steps(given,fx,{tinted:fourColor,slices:true});;){const r=run.next();if(r.done){art=r.value;break;}if(!await go())return null;}
  const rect=art.paperRect,view=rect||{left:0,top:0,width:art.width,height:art.height};
  const texture=(inks||gradient?sheet.strength||outputMode()!=='quick':sheet.strength)?await currentTexture():null;
  if(!await go())return null;
  if(sheet.clear||clearOutput()){
    if(inks||gradient)return engine.renderClearColor(art,inks?markPlates(engine.processMasks(art,inks,black),inks):engine.gradientMasks(art,gradient));
    const frame=plates?engine.renderClearPair(art,plates):engine.renderPixelInk(art,params);
    frame.components=4;return frame;
  }
  const paper=colorPaper(texture),part=at=>inks?engine.renderCmyk(art,inks,black,at,paper):gradient?engine.renderGradient(art,gradient,at,paper):
    plates?engine.renderPair(art,plates,at,sheet.hex,texture):engine.render(art,proofSettings(params,texture),at,texture);
  // A plate whose every mark follows from the marks before it is drawn whole.
  const whole=gradient||(inks||plates||[params]).some(q=>!Number.isFinite(engine.reach(art,q)))||view.width*view.height<=bandPixels;
  let frame;
  if(whole)frame=part(rect||{});
  else{
    const rows=Math.max(64,Math.floor(bandPixels/view.width)),data=new Uint8Array(3*view.width*view.height);
    for(let top=0;top<view.height;top+=rows){
      const band=part({left:view.left,top:view.top+top,width:view.width,height:Math.min(rows,view.height-top)});
      data.set(band.data,3*view.width*top);
      if(!frame)frame={...band};
      if(!await go())return null;
    }
    frame={...frame,data,width:view.width,height:view.height};
  }
  if(tearsPaper())engine.tearFrame(frame,art,rect||{},{...paperTearParams(),paper:sheet.hex});
  return rect?engine.paperPixels(frame,rect):frame;
}
// The four plates of the editable CMYK group, drawn the same way: {art, planes}.
async function plateFrames(source,go){
  const inks=currentInks(),black=blackGeneration,given=paperSource(source);
  let art=given;
  if(fx)for(const run=stage.steps(given,fx,{tinted:true,slices:true});;){const r=run.next();if(r.done){art=r.value;break;}if(!await go())return null;}
  const {width,height}=art,rect=art.paperRect;
  let planes=null;
  if(!await go())return null;
  if(width*height<=bandPixels||inks.some(q=>!Number.isFinite(engine.reach(art,q))))planes=engine.processMasks(art,inks,black);
  else{
    const rows=Math.max(64,Math.floor(bandPixels/width));
    for(let top=0;top<height;top+=rows){
      const part=engine.processMasks(art,inks,black,{left:0,top,width,height:Math.min(rows,height-top)});
      if(!planes)planes=part.map(q=>({...q,result:{...q.result,width,height,data:new Uint8Array(width*height)}}));
      part.forEach((q,i)=>planes[i].result.data.set(q.result.data,width*top));
      if(!await go())return null;
    }
  }
  if(rect)for(const q of planes)engine.trimPlate(q.result,rect);
  return {art,planes:markPlates(planes,inks)};
}
const drawnAhead=['quick','cmyk'];
const outputFrame=(source,go)=>outputMode()==='cmyk'?plateFrames(source,go):quickFrame(source,go);
function markPlates(list,from){list.forEach((plate,i)=>{plate.result.mark=plateMark(from[i]);});return list;}
const breathe=()=>new Promise(done=>setTimeout(done,0));
// Everything Quick Apply's picture depends on.
function quickKey(){
  return JSON.stringify([fourColor?[currentInks(),blackGeneration]:mapping?mapParams:paired?currentPair():p,fourColor,mapping,paired,fx,sheet.hex,sheet.stock&&sheet.stock.id,sheet.scale,sheet.strength,sheet.clear,fitPaper,outputMode()]);
}
// Worked out ahead (v0.6.179): once a preview has settled and nothing else is
// going on, the panel uses the pause to draw what Quick Apply would write.
// Any change throws it away. A press of Apply takes it, finished or not.
let ahead=null,aheadTimer=null;
const aheadAfter=700,aheadFrom=2e6;
function stopAhead(){clearTimeout(aheadTimer);if(ahead)ahead.stop=true;ahead=null;}
function planAhead(){
  clearTimeout(aheadTimer);
  if(!src||busy||comparing||!drawnAhead.includes(outputMode())||requiresOriginal()&&src.generated||src.width*src.height<aheadFrom)return;
  if(ahead&&ahead.luma===src.luma&&ahead.key===quickKey())return;
  aheadTimer=setTimeout(()=>{
    if(!src||busy||rendering||drag||baseDirty){if(src&&!busy)planAhead();return;}
    const job=ahead={key:quickKey(),luma:src.luma,stop:false,hurry:false,frame:null,work:null};
    let since=Date.now();
    const go=async()=>{
      if(job.stop)return false;
      if(Date.now()-since<(job.hurry?250:14))return true;
      do await new Promise(done=>setTimeout(done,job.hurry?0:4));while(!job.stop&&!job.hurry&&(rendering||drag));
      since=Date.now();return !job.stop;
    };
    job.work=outputFrame(src,go).then(frame=>{job.frame=frame;return frame;},e=>{if(ahead===job)ahead=null;throw e;});
    // Apply works it out again and reports; here nobody is waiting.
    job.work.catch(()=>{});
  },aheadAfter);
}
// The picture for this press of Apply: the one drawn ahead when it is of
// exactly these settings, or a new one.
async function quickResult(source,key,held){
  if(held&&held.luma===source.luma&&held.key===key&&!held.stop){
    held.hurry=true;
    try{const frame=held.frame||await held.work;if(frame)return frame;}catch(_){}
  }
  let since=Date.now();
  return outputFrame(source,async()=>{if(Date.now()-since>250){await breathe();since=Date.now();}return true;});
}
const ditherSuffix={blue:' Blue',cluster:' Cluster',atkinson:' Atkinson',floyd:' Floyd',random:' Random',stucki:' Stucki',riemersma:' Riemersma',knoll:' Knoll'};
async function apply(paperOnly=false){
  if(!src||busy||(paperOnly&&sheet!==stackSheet))return;
  const source=src,params=Object.assign({},p),mode=outputMode();
  const plates=paired&&!paperOnly?currentPair():null;
  const gradient=mapping?engine.gradientSettings(mapParams):null;
  const inks=fourColor?currentInks():null,black=blackGeneration,style=processStyle;
  const pixel=mode==='ink',masked=mode==='masked'||mode==='editable';
  const type=params.screen==='line'?'Line':'Classic';
  const wave=(params.wave?' W'+params.wave+'/'+params.waveLength:'')+(params.screen==='line'&&params.dash?' D'+params.dash:'')+(params.screen==='line'&&params.relief?' R'+params.relief:'')+((params.screen==='line'||params.screen==='circle'||params.screen==='ray')&&params.lineEdge?' Edge'+params.lineEdge:'');
  const name=(params.screen==='solid'?'PRINT LAB — Solid Ink':
    params.screen==='grain'?'PRINT LAB — Grain '+params.grainSize+'px S'+params.seed+(params.grainStretch>1?' X'+params.grainStretch:''):
    params.screen==='dither'?'PRINT LAB — Dither '+params.ditherCell+'px'+(ditherSuffix[params.ditherPattern]||''):
    params.screen==='stipple'?'PRINT LAB — Stipple '+params.spacing+'px S'+params.stippleSeed+(params.stippleSize>100?' D'+params.stippleSize:''):
    params.screen==='ray'?'PRINT LAB — Sunburst '+params.rays+' rays '+params.angle+'° C'+params.centerX+'/'+params.centerY+wave:
    params.screen==='circle'?'PRINT LAB — '+(params.arms?'Spiral':'Concentric')+' '+params.spacing+'px C'+params.centerX+'/'+params.centerY+(params.arms?' A'+params.arms:'')+wave:
    params.screen==='hatch'?'PRINT LAB — Crosshatch '+params.spacing+'px '+params.angle+'° L'+params.hatchLayers+(params.hatchAngle!==90?' X'+params.hatchAngle:'')+wave:
    params.screen==='tone'?'PRINT LAB — Continuous Tone':
    params.screen==='xerox'?'PRINT LAB — Xerox G'+params.copyGen+' D'+params.copyDark+' K'+params.copySpeck+' S'+params.copySeed:
    params.screen==='print'?'PRINT LAB — Screen Print L'+params.printLevels+' +'+params.printSpread+'px R'+params.printRough+' S'+params.printSeed+(params.printMesh?' M'+params.printMesh:''):
    params.screen==='thermal'?'PRINT LAB — Thermal '+params.ditherCell+'px'+(ditherSuffix[params.ditherPattern]||'')+' F'+params.fade+' D'+params.streaks+' S'+params.thermalSeed:
    params.screen==='threshold'?'PRINT LAB — Threshold '+params.threshold+' T'+params.toner+' S'+params.tonerSeed+(params.localContrast?' L'+params.localContrast+'r'+params.localRadius:''):
    'PRINT LAB — '+type+' '+params.spacing+'px '+params.angle+'°'+(params.screen==='line'||params.screen==='dot'?wave:'')+(params.screen==='dot'&&params.dotShape!=='round'?' '+params.dotShape[0].toUpperCase()+params.dotShape.slice(1):'')+(params.screen==='dot'&&params.dotShape==='ellipse'&&params.ellipseStretch!==125?' E'+params.ellipseStretch:'')+(params.screen==='dot'&&params.dotShape==='ring'&&params.ringSize!==22?' O'+params.ringSize:'')+(params.screen==='dot'&&params.dotShape==='cross'&&params.crossThin!==3?' C'+params.crossThin:'')+(params.screen==='dot'&&params.dotShape==='star'&&params.starPoint!==3?' P'+params.starPoint:'')+(params.screen==='dot'&&params.dotShape==='square'&&params.squareRound?' Q'+params.squareRound:'')+(params.screen==='dot'&&params.dotShape==='diamond'&&params.diamondRound?' D'+params.diamondRound:'')+(params.screen==='dot'&&params.dotShape==='hex'&&params.hexRound?' R'+params.hexRound:'')+(params.screen==='dot'&&params.dotShape==='triangle'&&params.triangleFlip?' Alt':'')+(params.screen==='dot'&&params.gradient?' G'+params.gradient+'/'+params.gradientAngle:'')+(params.screen==='dot'&&params.organic?' Or'+params.organic:'')+(params.screen==='dot'&&params.jitter?' J'+params.jitter:'')+(params.screen==='dot'&&params.hybrid?' H'+params.hybrid:'')+(params.screen==='dot'&&params.twist&&params.dotShape!=='round'?' Tw'+params.twist:''))+(params.invert&&!plates&&!inks&&!gradient&&params.screen!=='solid'?' Neg':'');
  const refillDetail=!front.detail&&needDetail();
  const drawn=ahead,wanted=drawnAhead.includes(mode)?quickKey():'';ahead=null;clearTimeout(aheadTimer);
  busy=true;invalidate();buttons();
  status(paperOnly?'Paper / 正在套用紙張…':pixel?'Rendering RGBA / 正在運算透明墨版…':masked?'Rendering mask / 正在運算墨版遮色片…':'Rendering full resolution / 正在運算…');
  try{
    await new Promise(r=>setTimeout(r,25));
    const quick=mode==='quick'&&!paperOnly,plated=mode==='cmyk'&&!paperOnly?await quickResult(source,wanted,drawn):null;
    const art=quick?null:plated?plated.art:printed(paperSource(source)),rect=quick?null:art.paperRect;
    const trim=frame=>rect?engine.trimPlate(frame,rect):frame;
    const trimAll=layers=>{
      if(rect)for(const layer of layers)trim(layer.result);
      return layers;
    };
    const write=(frame,title)=>host.apply(source,frame,title,status);
    if(paperOnly){
      const paper=paperSheet(art,await currentTexture());
      src=await host.applyPaper(source,sheet.hex,status,paper.texture,paper.tear,rect);
      appliedSheet=paperKey();paperState();
    }else if(inks||gradient){
      if(quick)src=await write(await quickResult(source,wanted,drawn),inks?'PRINT LAB — CMYK '+style:'PRINT LAB — Gradient Map');
      else{
        const paper=colorPaper(await currentTexture()),torn=paperSheet(art,paper.texture);
        if(inks)src=await host.applyCmyk(source,plated.planes,status,style,torn);
        else src=await host.applyGradient(source,trimAll(engine.gradientMasks(art,gradient)),status,torn);
      }
    }else if(quick){
      src=await write(await quickResult(source,wanted,drawn),plates?'PRINT LAB — Two Color Riso':name);
    }else if(mode==='editable'){
      const paper=paperSheet(art,await currentTexture());
      if(plates)src=await host.applyPair(source,trimAll(markPlates(engine.renderPairPlates(art,plates,false),plates)),mode,status,paper);
      else src=await host.applyEditable(source,trim(engine.renderMask(art,params)),params,name,status,paper);
    }else if(plates){
      src=await host.applyPair(source,markPlates(engine.renderPairPlates(art,plates,pixel),plates),mode,status);
    }else if(pixel){
      const frame=engine.renderPixelInk(art,params);
      frame.mark=plateMark(params);
      src=await host.applyInk(source,frame,params,status);
    }else{
      const mask=engine.renderMask(art,params);
      mask.mark=plateMark(params);
      src=await host.applyMaskedInk(source,mask,params,status);
    }
    // The same pixels go on under the same name, so everything already worked
    // out from them still holds (v0.6.179).
    src=Object.assign(source,src);
    const output=mode==='cmyk'?'四色可編輯群組':mode==='gradient'?'三色可編輯群組':pixel?'獨立墨版（透明像素）':mode==='masked'?'遮色片墨版':masked?'可編輯群組':'效果圖層';
    const note=sheet===stackSheet?(appliedSheet!==paperKey()?'，試紙請另按「套用紙張」':''):
      clearOutput()?' · 透明底':sheet.stock?' · '+sheet.stock.label:'';
    const message=paperOnly?'已套用紙張 '+sheet.hex+(sheet.stock?' · '+sheet.stock.label+' · Paper + Paper Texture':' · Paper'):
      '已新增'+(plates?'雙色':'')+output+note+(mode==='quick'?'，位於來源正上方':'');
    status('Applied / '+message+'。同層可繼續，換層請按 Read。');
  }catch(e){
    if(e.staleSource)clearSource('請重新讀取來源');
    error(e);
  }finally{
    busy=false;buttons();
    // An immediate Apply interrupts pending previews even on rollback.
    // Resume the proof only, keeping the exact write result visible.
    if(src){
      // What was written is the effect, so that is what the preview shows.
      if(baseDirty||comparing)schedule(true);
      else if(refillDetail)requestDetail();
      if(!baseDirty&&drawn&&drawn.frame&&drawn.luma===src.luma&&!drawn.stop)ahead=drawn;
    }
  }
}
const bound={};
// Slider events (input, and change on a control with a number field) mark
// the change as part of a drag, which Undo merges into one step; sliding
// is declared with the undo history.
function bind(id,event,fn){
  const el=$(id);if(!el)throw Error('Missing control: '+id);const key=id+':'+event;if(bound[key]===el)return;
  const slider=event==='input'||(event==='change'&&!!$(id+'N'));
  // A slider's change event ends the drag, so the next drag is a new step.
  // Changing the words of a menu is not a choice in it.
  if(event==='change'&&!slider){const pick=fn;fn=e=>rewording?undefined:pick(e);}
  el.addEventListener(event,slider?e=>{sliding=true;try{return fn(e);}finally{sliding=false;if(event==='change')endSlide();}}:fn);bound[key]=el;
}
function setup(){if(initialized&&bound['load:click']===$('load'))return;
  if(!$('load'))return;
  try{restoreLang();bind('load','click',load);status('Ready / 讀取按鈕已連接');bind('apply','click',()=>apply());
  bind('outputMode','change',changeOutput);
  bind('screenMode','change',changeScreen);
  bindSwatch('plateA',()=>editPlate(0));
  for(const name of pairStyleNames)bindSwatch('pair'+name,()=>choosePair(name));
  bindSwatch('negative',toggleNegative);
  bindSwatch('pressDown',togglePress);
  for(const [name,id] of Object.entries(foldIds))bindSwatch(id,()=>chooseFold(name));bindSwatch('triangleFlip',toggleFlip);
  bindSwatch('moireFix',spreadAngles);
  for(const name of textureNames)bindSwatch('texture'+name,()=>chooseTexture(name));
  bindSwatch('inkSeedDice',newInkSeed);
  bindSwatch('textureCopy',copyTexture);
  bindSwatch('plateSwap',swapPlates);
  bindSwatch('toneCopy',copyTone);
  bindSwatch('autoLevels',autoLevel);
  bindSwatch('compare',toggleCompare);
  bindSwatch('langToggle',()=>openLang(!langOpen));for(const id of tongue.langs)bindSwatch('lang_'+id,()=>{setLang(id);openLang(false);});
  fitPanel();
  for(const [name,id] of [['subtle','strengthSubtle'],['normal','strengthNormal'],['wild','strengthWild']])bindSwatch(id,()=>chooseStrength(name));
  bindSwatch('lockToggle',toggleLocks);restoreLocks();
  restoreMore();for(const [id,key] of [['screen','screen'],['tone','tone'],['texture','texture'],['sheet','sheet'],['cmykSheet','sheet'],['mapSheet','sheet']])bindSwatch(id+'MoreToggle',()=>toggleMore(key));
  bindSwatch('randomSheet',toggleRandomSheet);bindSwatch('paperLink',togglePaperLink);
  bindSwatch('similar',similarLook);bindSwatch('setBase',setBase);bindSwatch('toBase',toBase);bindSwatch('clearBase',clearBase);
  bindSwatch('randomColor',randomColor);bindSwatch('favoriteSave',saveFavorite);
  for(let i=0;i<8;i++){bindSwatch('fav'+i,()=>loadFavorite(i));bindSwatch('favDel'+i,()=>deleteFavorite(i));}
  roll.recipeList().forEach((_,i)=>{if($('recipe'+i))bindSwatch('recipe'+i,()=>loadRecipe(i));});
  bind('styleGroup','change',()=>pickStyleGroup((styleMenu[Number($('styleGroup').selectedIndex)]||styleMenu[0])[0]));
  for(const event of ['input','change'])bind('styleSearch',event,()=>searchStyles($('styleSearch').value));
  bindSwatch('styleSearchClear',()=>searchStyles(''));
  bindSwatch('styleExport',exportStyle);bindSwatch('styleImport',importStyle);
  bindSwatch('styleFit',toggleStyleFit);bindSwatch('styleRandom',randomStyle);bindSwatch('styleVary',varyStyle);bindSwatch('stylePrev',()=>stepStyle(-1));bindSwatch('styleNext',()=>stepStyle(1));tones.forEach((_,i)=>{if($('tone'+i))bindSwatch('tone'+i,()=>loadTone(i));});
  for(const item of roll.styleItems)bindSwatch('styleLock'+item[0].toUpperCase()+item.slice(1),()=>toggleLock(item));
  restoreStyleFit();
  syncStyle();
  restoreRandom();
  bindSwatch('patternDice',newPattern);
  bindSwatch('lookSave',saveLook);bindSwatch('lookRecall',recallLook);bindSwatch('lookUndo',undo);bindSwatch('lookRedo',redo);bindSwatch('lookRandom',randomLook);
  for(let i=0;i<lookKeys.length;i++)bindSwatch('lookSlot'+i,()=>pickLook(i));
  bindSwatch('plateCopy',copyPlateScreen);
  bindSwatch('plateSolo',toggleSolo);
  bindSwatch('plateB',()=>editPlate(1));
  setupRegistration();setupGradient();setupProcess();
  setupEffects();
  setupDetails();
  bind('transferClear','click',()=>{
    if(busy)return;
    resetTransfer();pressToSheet();sync();schedule();
  });
  bind('reset','click',()=>{
    if(busy)return;
    if(fourColor){
      p=cmykLook(processBase).inks[processIndex];sync();schedule();return;
    }
    if(mapping){
      mapParams=engine.gradientDefaults();stopIndex=0;
      $('mapLevels').selectedIndex=0;syncGradient();schedule();return;
    }
    if(paired){
      p=pairLook(pairBase)[editing];sync();schedule();return;
    }
    p.ink=engine.DEFAULTS.ink;
    resetTransfer();
    const visible=p.screen==='solid'?[]:p.screen==='threshold'?[...thresholdKeys,'invert']:
      ['invert','blackPoint','whitePoint','sharpen','film','simplify','contrast','density','gamma','dotGain','minDot','posterize','maxInk',...(p.screen==='grain'?['grainSize','seed','grainStretch']:p.screen==='dither'?['ditherCell','ditherPattern']:p.screen==='thermal'?['ditherCell','ditherPattern',...thermalKeys]:p.screen==='print'?printKeys:p.screen==='xerox'?xeroxKeys:p.screen==='hatch'?['spacing','angle','hatchLayers','hatchAngle','wave','waveLength']:p.screen==='circle'?['spacing','arms','centerX','centerY','wave','waveLength','lineEdge']:p.screen==='stipple'?['spacing','stippleSeed','stippleSize']:p.screen==='ray'?['rays','angle','centerX','centerY','wave','waveLength','lineEdge']:p.screen==='line'?['spacing','angle','wave','waveLength','dash','relief','lineEdge','engrave','thread','contour']:['spacing','angle','dotShape','ellipseStretch','ringSize','crossThin','starPoint','squareRound','diamondRound','hexRound','triangleFlip','jitter','hybrid','twist','wave','waveLength','gradient','gradientAngle','organic'])];
    const defaults=sized(engine.DEFAULTS);
    for(const key of visible)p[key]=defaults[key];
    sync();schedule();
  });
  bind('plateScreen','change',()=>{
    if(busy||!(paired||fourColor))return;
    const screen=['dot','line','grain','stipple','circle','ray','hatch','dither','threshold','tone'][Number($('plateScreen').selectedIndex)]||'dot';
    if(screen===p.screen)return;
    p.screen=screen;
    plateRows();syncPattern();
    syncPresets();schedule();
  });
  bind('ditherPattern','change',()=>{
    if(busy)return;
    const pattern=engine.ditherPatterns[Number($('ditherPattern').selectedIndex)]||'bayer';
    if(pattern===p.ditherPattern)return;
    p.ditherPattern=pattern;syncPresets();schedule();
  });
  bind('dotShape','change',()=>{
    if(busy)return;
    const shape=['round','square','diamond','ellipse','cross','euclid','ring','hex','star','triangle','woven'][Number($('dotShape').selectedIndex)]||'round';
    if(shape===p.dotShape)return;
    p.dotShape=shape;syncEllipse();syncPresets();schedule();
  });
  bindSwatch('fit',()=>{if(busy||!src)return;zoom=null;cx=src.width/2;cy=src.height/2;navigate();});
  const onZoom=()=>{if(!src||busy)return;const value=Number($('zoomSlider').value);if(!Number.isFinite(value)||value===zoomTick)return;zoomTick=value;const requested=value<=0?null:sliderScale(fitScale(),value);if(requested===zoom)return;zoom=requested;if(zoom===null){cx=src.width/2;cy=src.height/2;}navigate(false);};
  bind('zoomSlider','input',onZoom);bind('zoomSlider','change',onZoom);
  try{bind('previewBox','pointerdown',startDrag);bind('previewBox','pointermove',moveDrag);bind('previewBox','pointerup',endDrag);bind('previewBox','pointercancel',endDrag);bind('previewBox','pointerleave',e=>{if(drag){try{if($('previewBox').hasPointerCapture&&$('previewBox').hasPointerCapture(drag.id))return;}catch(_){}endDrag(e);}});}catch(e){console.log('Pointer events unavailable',e);}
  // Mouse fallback for hosts that do not dispatch pointer events. Ignore compatibility mouse events during pointer drag.
  try{bind('previewBox','mousedown',startDrag);bind('previewBox','mousemove',moveDrag);bind('previewBox','mouseup',endDrag);bind('previewBox','mouseleave',endDrag);}catch(e){console.log('Mouse events unavailable',e);}
  // Optional wheel and resize events; slider remains available if host omits them.
  try{let lastWheel=0;bind('previewBox','wheel',e=>{if(!src||busy||!Number.isFinite(e.deltaY)||e.deltaY===0)return;if(e.preventDefault)e.preventDefault();if(e.stopPropagation)e.stopPropagation();const now=Date.now();if(now-lastWheel<90)return;lastWheel=now;changeZoom(e.deltaY<0?1:-1);});}catch(e){console.log('Wheel unavailable',e);}
  try{if(typeof window!=='undefined'&&window.addEventListener&&!bound.resize){let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{fitPanel();resized();},100);});bound.resize=true;}}catch(e){console.log('Resize event unavailable',e);}
  for(const k of keys){
    const slider=$(k),field=$(k+'N');
    const onSlide=()=>{
      const v=Number(slider.value);
      if(busy||!Number.isFinite(v))return;
      const value=k==='spacing'?tickToSpacing(v):k==='grainSize'?v/10:v;
      if(value===p[k])return;
      p[k]=value;pressToSheet();field.value=String(value);syncTransfer();if(k==='organic')syncPattern();syncPresets();schedule();
    };
    bind(k,'input',onSlide);bind(k,'change',onSlide);
    bind(k+'N','change',()=>{
      if(busy)return;
      const v=field.value.trim();
      if(v!==''&&Number.isFinite(Number(v))){p=engine.settings(Object.assign({},p,{[k]:Number(v)}));pressToSheet();}
      sync();schedule();
    });
  }
  bind('lpiN','change',setLpi);
  bind('spacing','keydown',e=>{
    if(busy||!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const delta=e.key==='ArrowLeft'||e.key==='ArrowDown'?-.1:.1;
    p=engine.settings(Object.assign({},p,{spacing:p.spacing+delta}));
    sync();schedule();
  });
  setupInk();
  setupPaper();
  sync();
  changeOutput();
  if(lang!=='zh')reword();syncLang();
  initialized=true;status('Ready / 可以讀取圖層');try{buttons();}catch(e){error(e);}
  }catch(e){initialized=false;error(e);}
}

setup();
if(!$('load'))document.addEventListener('DOMContentLoaded',setup);
})();
