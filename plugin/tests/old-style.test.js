'use strict';
// Styles saved by v0.6.166, before the tidier panel and the faster styles,
// open today and print as that version printed them (FS2, TD5). The files
// came out of that version's own export button; the hashes out of its own
// engine.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const e=require('../engine/halftone'),roll=require('../engine/random')(e),stage=require('../engine/effects')(),proof=require('./fixtures/recipe-proof');
const dir=path.join(__dirname,'../docs');
// The test picture, an 8-bit RGB PNG, without a decoder from outside.
function picture(file){
  const b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20),parts=[];assert.deepEqual([b[24],b[25],b[28]],[8,2,0],'8-bit RGB');
  for(let i=8;i<b.length;){const n=b.readUInt32BE(i);if(b.toString('latin1',i+4,i+8)==='IDAT')parts.push(b.subarray(i+8,i+8+n));i+=n+12;}
  const raw=zlib.inflateSync(Buffer.concat(parts)),row=3*w,data=new Uint8Array(row*h);
  for(let y=0;y<h;y++){const f=raw[y*(row+1)];for(let x=0;x<row;x++){const a=x>2?data[y*row+x-3]:0,u=y?data[(y-1)*row+x]:0,c=x>2&&y?data[(y-1)*row+x-3]:0,p=a+u-c,pa=Math.abs(p-a),pb=Math.abs(p-u),pc=Math.abs(p-c);
    data[y*row+x]=raw[y*(row+1)+1+x]+[0,a,u,(a+u)>>1,pa<=pb&&pa<=pc?a:pb<=pc?u:c][f];}}
  return {w,h,data};
}
const {w,h,data}=picture(path.join(dir,'color-source.png')),luma=Uint8Array.from({length:w*h},(_,i)=>Math.round(.2126*data[3*i]+.7152*data[3*i+1]+.0722*data[3*i+2]));
const want={watercolor:'2489c864fa2fd63e',postage:'55d8dd4b91fc9182',batik:'9e17a9c196dbd404'};
for(const [id,hash] of Object.entries(want)){
  const text=fs.readFileSync(path.join(dir,'compat/v0.6.166-'+id+'.json'),'utf8'),item=roll.readStyle(text,stage);
  assert.equal(JSON.parse(text).plugin,'0.6.166');
  const frame=proof(e,item,{mode:'layer',width:w,height:h,luma,alpha:new Uint8Array(w*h).fill(255),color:{left:0,top:0,width:w,height:h,data}});
  assert.equal(crypto.createHash('sha256').update(frame.data).digest('hex').slice(0,16),hash,id);
}
console.log('PASS three styles saved by v0.6.166 open and print byte for byte as that version printed them');
