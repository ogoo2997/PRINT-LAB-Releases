// Build assets/paper/canvas.bin from the engine's own weave (program-made, no outside material).
// Usage: node tools/make-canvas.js  -> prints the FNV-1a hash for engine.stocks.
const fs=require('fs'),path=require('path'),repo=path.join(__dirname,'..'),e=require(repo+'/engine/halftone');
const W=1120,H=1120,h=new Float64Array(W*H);let sum=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=e.weaveHeight(x+7,y+9);h[y*W+x]=v;sum+=v;}
const mean=sum/(W*H);
// Fine fibre noise: hashed value noise at 2 px, wrapped to the tile.
function hash(x,y){let t=Math.imul(x,0x27d4eb2d)^Math.imul(y,0x165667b1)^0x5bd1e995;t=Math.imul(t^(t>>>15),0x85ebca6b);t=Math.imul(t^(t>>>13),0xc2b2ae35);return ((t^(t>>>16))>>>0)/4294967296;}
const out=new Uint8Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const gx=x/2,gy=y/2,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy,P=W/2;
  const n=(a,b)=>hash(((a%P)+P)%P,((b%P)+P)%P);
  const noise=(n(ix,iy)*(1-fx)+n(ix+1,iy)*fx)*(1-fy)+(n(ix,iy+1)*(1-fx)+n(ix+1,iy+1)*fx)*fy;
  out[y*W+x]=Math.max(0,Math.min(255,Math.round(128+(h[y*W+x]-mean)*34+(noise-.5)*8)));
}
let s=0;for(const v of out)s+=v;const m=s/out.length;
for(let i=0;i<out.length;i++)out[i]=Math.max(0,Math.min(255,Math.round(out[i]-m+128)));
fs.writeFileSync(repo+'/assets/paper/canvas.bin',out);
let hsh=2166136261;for(const v of out)hsh=Math.imul(hsh^v,16777619);
let s2=0,q=0;for(const v of out){s2+=v;q+=v*v;}const mu=s2/out.length;
console.log('hash',hsh>>>0,'mean',mu.toFixed(2),'std',Math.sqrt(q/out.length-mu*mu).toFixed(2));
