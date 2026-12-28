'use strict';
// Development only. Pass the original textures directory. ImageMagick handles
// PNG input and chip encoding. The plug-in only needs the files under assets/.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=process.argv[2],out=path.join(__dirname,'../assets/paper');
if(!root)throw Error('Usage: node tools/prepare-paper.js <textures directory>');
fs.mkdirSync(out,{recursive:true});
for(const [id,name,w,h,width,height] of [
  ['offset','uncoated offset paper',1536,1024,1408,896],
  ['news','newsprint paper',1536,1024,1408,896],
  ['cold','cold press watercolor paper',1254,1254,1120,1120],
  ['woodfree','uncoated woodfree paper, matte',1536,1024,1408,896],
  ['ivory','ivory cardstock',1254,1254,1120,1120],
  ['handmade','handmade paper',1536,1024,1408,896],
  ['fine','drawing paper, fine tooth',1536,1024,1408,896],
  ['school','school drawing paper',1536,1024,1408,896],
  ['hot','hot press watercolor paper',1536,1024,1408,896],
  ['rough','rough watercolor paper',1536,1024,1408,896],
  ['honeycomb','pastel paper, honeycomb texture',1536,1024,1408,896],
  // Fifteen full flutes, with a multiple of 32 for the five mip levels.
  ['flute','Exposed Flute',1254,1254,1184,1120],
  ['kraft','Kraft Board',1254,1254,1120,1120],
  ['worn','Worn Box',1254,1254,1120,1120]
]){
  const input=path.resolve(root,name+'.png');
  const raw=execFileSync('convert',[input,'-depth','8','rgb:-'],{maxBuffer:8<<20});
  if(raw.length!==w*h*3)throw Error('Unexpected size: '+name);
  const gray=new Float32Array(w*h),means=[0,0,0];
  let sum=0;
  for(let i=0;i<gray.length;i++){
    const r=raw[i*3],g=raw[i*3+1],b=raw[i*3+2];
    means[0]+=r;means[1]+=g;means[2]+=b;
    gray[i]=.2126*r+.7152*g+.0722*b;
    sum+=gray[i];
  }
  const rgb=means.map(v=>Math.round(v/gray.length)),center=sum/gray.length;
  // Flutes repeat down the sheet. Blend their common shading separately
  // so overlapping two bright ridges will not amplify a whole seam.
  const ridges=new Float32Array(w);
  if(id==='flute'){
    for(let i=0;i<gray.length;i++)ridges[i%w]+=(gray[i]-center)/h;
    for(let i=0;i<gray.length;i++)gray[i]-=ridges[i%w];
  }
  // Wrap the excess over the leading edges. Sine/cosine weights preserve
  // variance for independent paper fibres, including the overlapping corner.
  function mix(a,b,n,count){
    if(n>=count)return a;
    const t=n/(count-1)*Math.PI/2;
    return Math.sin(t)*a+Math.cos(t)*b;
  }
  // Start the overlap on the side of a flute, away from the deep trough.
  const start=id==='flute'?18:0,overlap=w-width-start;
  function row(x,y){
    const i=y*w+x+start;
    if(x>=overlap)return gray[i]-center;
    return mix(gray[i]-center,gray[i+width]-center,x,overlap);
  }
  const data=Buffer.alloc(width*height);
  for(let x=0;x<overlap;x++){
    const t=x/(overlap-1),i=x+start;
    ridges[i]=t*ridges[i]+(1-t)*ridges[i+width];
  }
  const bias=ridges.subarray(start,start+width).reduce((a,b)=>a+b,0)/width;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=row(x,y),b=y<h-height?row(x,y+height):0;
    // Leave highlight headroom for Linear Light on kraft. Keep the fibres
    // at their original contrast and soften only the periodic ridge lighting.
    const sample=mix(a,b,y,h-height)+.8*(ridges[x+start]-bias);
    data[y*width+x]=Math.max(0,Math.min(255,Math.round(128+sample)));
  }
  fs.writeFileSync(path.join(out,id+'.bin'),data);
  // Use a close-up of the stock with exaggerated relief on the small chip.
  const chip=Buffer.alloc(96*48*3);
  // Show several ridges on the flute chip and a crease on the worn chip.
  const [left,top,step]=id==='flute'?[320,320,3]:id==='worn'?[864,400,1]:[320,320,1];
  for(let y=0,i=0;y<48;y++)for(let x=0;x<96;x++){
    const relief=data[(y*step+top)*width+x*step+left]-128;
    for(const v of rgb)chip[i++]=Math.max(0,Math.min(255,v+relief*2));
  }
  execFileSync('convert',['-size','96x48','-depth','8','rgb:-','-strip','png24:'+path.join(out,id+'.png')],{input:chip});
  let hash=2166136261;
  for(const sample of data)hash=Math.imul(hash^sample,16777619);
  console.log(id,width,height,'#'+Buffer.from(rgb).toString('hex').toUpperCase(),hash>>>0);
}
