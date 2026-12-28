'use strict';
const assert=require('assert');
const e=require('../engine/halftone.js');
const tests=[];
function test(name,fn){fn();tests.push(name);console.log('PASS '+name);}
const src=(w,h,fn)=>({width:w,height:h,luma:Uint8Array.from({length:w*h},(_,i)=>fn(i%w,Math.floor(i/w)))});
const base={contrast:0,gamma:100,density:100,ink:'#000000',paper:'#FFFFFF',spacing:10,angle:0};
const mean=r=>r.data.reduce((a,b)=>a+b,0)/r.data.length;
test('white and black endpoints',()=>{assert.equal(mean(e.render(src(80,80,()=>255),base)),255);assert.equal(mean(e.render(src(80,80,()=>0),base)),0);});
test('coverage of uniform tones',()=>{for(const v of [32,64,96,128,160,192,224]){const r=e.render(src(200,200,()=>v),base);assert.ok(Math.abs(mean(r)-v)<7,`${v}: ${mean(r)}`);}});
test('rotated coverage',()=>{for(const angle of [15,45,75,90,135]){const r=e.render(src(240,240,()=>128),{...base,angle});assert.ok(Math.abs(mean(r)-128)<7);}});
test('density zero = exact paper',()=>{const r=e.render(src(25,27,()=>0),{...base,density:0,paper:'#F5E9D1'});assert.deepEqual([...r.data.slice(0,3)],[245,233,209]);assert.ok(r.data.every((v,i)=>v===[245,233,209][i%3]));});
test('black ink color',()=>{const r=e.render(src(25,27,()=>0),{...base,ink:'#123456'});assert.ok(r.data.every((v,i)=>v===[18,52,86][i%3]));});
test('local preview exactly matches full render',()=>{const s=src(131,117,(x,y)=>(x*7+y*3)%256),p={...base,angle:45,spacing:9};const full=e.render(s,p);const v={left:19,top:23,width:61,height:55,outWidth:61,outHeight:55};const crop=e.render(s,p,v);for(let y=0;y<v.height;y++){const start=((y+v.top)*s.width+v.left)*3;assert.deepEqual(crop.data.slice(y*v.width*3,(y+1)*v.width*3),full.data.slice(start,start+v.width*3));}});
test('angle and spacing affect actual output',()=>{const s=src(60,60,()=>128);const a=e.render(s,base).data;assert.notDeepEqual(a,e.render(s,{...base,angle:45}).data);assert.notDeepEqual(a,e.render(s,{...base,spacing:20}).data);});
test('scaled preview shape and range',()=>{const s=src(311,223,(x,y)=>(x+y)%256);for(const [w,h] of [[100,72],[19,14],[1,1]]){const r=e.render(s,base,{outWidth:w,outHeight:h});assert.equal(r.data.length,w*h*3);assert.equal(r.width,w);assert.equal(r.height,h);}});
test('parameter sanitization',()=>{const p=e.settings({spacing:-4,angle:900,ink:'invalid',gamma:NaN});assert.equal(p.spacing,2);assert.equal(p.angle,180);assert.equal(p.ink,e.DEFAULTS.ink);assert.equal(p.gamma,100);});
console.log(`${tests.length} tests passed`);
