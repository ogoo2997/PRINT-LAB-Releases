'use strict';
// Development only. Draw the plug-in icons from scratch (v0.6.180): a solid
// disc of ink that breaks into halftone dots. No outside artwork is used.
//   node tools/make-icons.js [listing folder]
// Writes icons/ (shipped). With a folder it also writes the 48, 96 and 192 px
// icons and the 250 px publisher logo that the Marketplace listing asks for.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.join(__dirname,'..'),listing=process.argv[2];
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=buf=>{let c=~0;for(const v of buf)c=crcTable[(c^v)&255]^(c>>>8);return ~c>>>0;};
function chunk(type,body){
  const head=Buffer.alloc(8),tail=Buffer.alloc(4),name=Buffer.from(type);
  head.writeUInt32BE(body.length);name.copy(head,4);tail.writeUInt32BE(crc(Buffer.concat([name,body])));
  return Buffer.concat([head,body,tail]);
}
// paint(x,y) takes a point in the unit square and returns [r,g,b,a], 0-1.
function draw(size,paint,samples=8){
  const rows=Buffer.alloc((size*4+1)*size);
  for(let y=0,o=0;y<size;y++){
    o++;
    for(let x=0;x<size;x++){
      const sum=[0,0,0,0];
      for(let j=0;j<samples;j++)for(let i=0;i<samples;i++){
        const c=paint((x+(i+.5)/samples)/size,(y+(j+.5)/samples)/size);
        for(let k=0;k<3;k++)sum[k]+=c[k]*c[3];
        sum[3]+=c[3];
      }
      for(let k=0;k<3;k++)rows[o++]=sum[3]?Math.round(255*sum[k]/sum[3]):0;
      rows[o++]=Math.round(255*sum[3]/(samples*samples));
    }
  }
  const head=Buffer.alloc(13);head.writeUInt32BE(size,0);head.writeUInt32BE(size,4);head[8]=8;head[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
// The mark: solid on the left, dots that shrink to the right, in one disc.
function mark(x,y,cx,cy,r,cells,edge=-.15){
  const dx=(x-cx)/r,dy=(y-cy)/r,step=2/cells;
  if(dx<=edge)return dx*dx+dy*dy<=1;
  const column=Math.floor((dx-edge)/step),row=Math.round(dy/step);
  const px=edge+(column+.5)*step,py=row*step;
  if(px*px+py*py>1.06)return false;
  const dot=step*(.56-.36*(px-edge)/(1-edge));
  return (dx-px)**2+(dy-py)**2<=dot*dot;
}
const hex=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
const CLEAR=[0,0,0,0];
const solid=color=>{const c=[...hex(color),1];return (x,y)=>mark(x,y,.5,.5,.44,5)?c:CLEAR;};
const paper=hex('#F4ECDD'),red=hex('#EF4B32'),blue=hex('#1F5FA8');
// Two inks a little out of register, multiplied on cream paper.
function color(corner){
  return (x,y)=>{
    const qx=Math.max(Math.abs(x-.5)-(.5-corner),0),qy=Math.max(Math.abs(y-.5)-(.5-corner),0);
    if(qx*qx+qy*qy>corner*corner)return CLEAR;
    const a=mark(x,y,.46,.47,.335,7),b=mark(x,y,.55,.545,.335,7);
    return [...paper.map((v,k)=>v*(a?red[k]:1)*(b?blue[k]:1)),1];
  };
}
const out=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);console.log(file,data.length);};
for(const scale of [1,2]){
  const size=23*scale,at='@'+scale+'x.png';
  out(path.join(root,'icons','dark'+at),draw(size,solid('#D8D8D8')));
  out(path.join(root,'icons','light'+at),draw(size,solid('#484848')));
  out(path.join(root,'icons','plugin'+at),draw(size,color(.16)));
}
if(listing){
  for(const size of [48,96,192])out(path.join(listing,'icon-'+size+'.png'),draw(size,color(.16)));
  out(path.join(listing,'publisher-logo-250.png'),draw(250,color(0)));
}
