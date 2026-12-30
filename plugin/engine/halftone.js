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

module.exports={ditherPatterns,reach,allSolid,enlargeInto,proofScale,proofPlate,proofSource,proofTexture,simplified,contourField,impressTexture,weaveHeight,layerPaper,paperPixels,paperProof,trimPlate,autoLevels,stretch,renderClearColor,cmykDefaults,cmykPreset,processMasks,sheetWear,paperTear,tearFrame,coarsePlate,renderCmyk,gradientDefaults,gradientSettings,gradientMasks,renderGradient,offset,pairDefaults,pairPreset,renderPair,renderPairPlates,renderClearPair,stocks,paperTile,paperTexture,DEFAULTS,settings,hasTransfer,render,renderPreview,renderMask,renderPixelInk,original,area,tone};
