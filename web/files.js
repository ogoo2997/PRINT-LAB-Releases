import {source,roll,engine} from './core.js';

export const formats={png:'image/png',jpeg:'image/jpeg',webp:'image/webp'};
function read(bitmap,width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  try{
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(bitmap,0,0,width,height);
    return ctx.getImageData(0,0,width,height);
  }finally{canvas.width=0}
}
export async function loadImage(file){
  if(!Object.values(formats).includes(file.type))throw Error('format');
  const bitmap=await createImageBitmap(file);
  try{
    const {width,height}=bitmap;
    if(width*height>24000000 || Math.max(width,height)>16384)throw Error('size');
    const k=Math.min(1,1440/Math.max(width,height),Math.sqrt(1250000/(width*height)));
    const w=Math.max(1,Math.round(width*k)),h=Math.max(1,Math.round(height*k));
    const image=read(bitmap,w,h),proof=source(image);
    const stats=roll.pictureStats(proof);
    if(stats)stats.short=Math.round(stats.short/k);
    return {bitmap,width,height,image,proof,stats,ratio:k,zoom:roll.pictureZoom(stats),
      name:file.name||'PRINT LAB',levels:engine.autoLevels(proof),readFull:()=>read(bitmap,width,height)};
  }catch(error){bitmap.close();throw error}
}
export function paint(canvas,width,height,pixels){
  canvas.width=width;canvas.height=height;
  canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
}
async function encode(width,height,pixels,format){
  const canvas=document.createElement('canvas');
  try{
    paint(canvas,width,height,pixels);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,formats[format],.96));
    if(!blob || blob.type!==formats[format])throw Error('encode');
    return blob;
  }finally{canvas.width=0}
}
export function download(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

// Store already-compressed PNGs in a standard ZIP without a remote dependency.
const crcTable=Uint32Array.from({length:256},(_,v)=>{
  for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});
async function archive(files){
  const local=[],central=[];
  let offset=0,dirSize=0;
  for(const [name,blob] of files){
    const label=new TextEncoder().encode(name);
    let crc=0xffffffff;
    for(const b of new Uint8Array(await blob.arrayBuffer()))crc=(crc>>>8)^crcTable[(crc^b)&255];
    const header=new Uint8Array(30),view=new DataView(header.buffer);
    view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint16(6,2048,true);
    view.setUint16(12,33,true);view.setUint32(14,~crc,true);
    view.setUint32(18,blob.size,true);view.setUint32(22,blob.size,true);view.setUint16(26,label.length,true);
    local.push(header,label,blob);
    const record=new Uint8Array(46),dir=new DataView(record.buffer);
    dir.setUint32(0,0x02014b50,true);dir.setUint16(4,20,true);
    record.set(header.subarray(4),6);dir.setUint32(42,offset,true);
    central.push(record,label);dirSize+=46+label.length;
    offset+=30+label.length+blob.size;
  }
  const tail=new DataView(new ArrayBuffer(22));
  tail.setUint32(0,0x06054b50,true);tail.setUint16(8,files.length,true);tail.setUint16(10,files.length,true);
  tail.setUint32(12,dirSize,true);tail.setUint32(16,offset,true);
  return new Blob([...local,...central,tail],{type:'application/zip'});
}

export function printer(){
  return new Worker(new URL('./worker.js?v=svg1',import.meta.url),{type:'module'});
}
export async function savePrint(doc,item,format,output,style,signal,detail='auto'){
  const worker=printer();
  const {width,height}=doc;
  const abort=()=>worker.terminate();
  signal.addEventListener('abort',abort,{once:true});
  try{
    const jobs=await new Promise((resolve,reject)=>{
      const files=[];
      signal.addEventListener('abort',()=>reject(Error('cancel')),{once:true});
      worker.onerror=()=>reject(Error('render'));
      worker.onmessage=({data})=>{
        if(data.error)return reject(Error(data.error));
        if(data.svg)return resolve(data.svg);
        const blob=encode(width,height,data.pixels,output==='separate'?'png':format);
        if(output!=='separate')return resolve(blob);
        const name='Ink-'+(data.index+1)+'-'+data.ink.slice(1)+'.png';
        files.push(blob.then(b=>[name,b]));
        if(data.last)resolve(Promise.all(files));
      };
      const full=doc.readFull();
      const vector=format==='svg' && output!=='separate' ? detail : null;
      worker.postMessage({full,item,output,vector,ratio:1},[full.data.buffer]);
    });
    if(output!=='separate')return jobs;
    return await archive([...jobs,['PRINT-LAB.json',new Blob([style])]]);
  }finally{
    worker.terminate();
    signal.removeEventListener('abort',abort);
  }
}
