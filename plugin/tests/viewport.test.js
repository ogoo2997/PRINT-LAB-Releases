'use strict';
const assert=require('assert'),vm=require('vm'),fs=require('fs');
const source=fs.readFileSync(require('path').join(__dirname,'../main.js'),'utf8');
const s=source.slice(source.indexOf('function viewport('),source.indexOf('function boxSize()'));
const {viewport,stepZoom}=vm.runInNewContext(s+'\n;({viewport,stepZoom})');
const src={width:1000,height:800};
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
test('fit shows full source, no crop',()=>{const v=viewport(src,300,220,null,500,400,1280);assert.equal(v.width,1000);assert.equal(v.height,800);assert.equal(v.left,0);assert.equal(v.top,0);assert.equal(v.displayW,275);assert.equal(v.displayH,220);});
test('100% native crop uses integer coordinates',()=>{const v=viewport(src,300,220,1,500,400,1280);assert.equal(v.left,350);assert.equal(v.top,290);assert.equal(v.width,300);assert.equal(v.outWidth,300);assert.equal(v.displayW,300);});
test('400% zoom samples only visible region',()=>{const v=viewport(src,300,220,4,500,400,1280);assert.equal(v.width,75);assert.equal(v.height,55);assert.equal(v.displayW,300);assert.equal(v.displayH,220);assert.equal(v.outWidth,75);});
test('pan clamps all edges',()=>{for(const x of [-500,1500])for(const y of [-500,1500]){const v=viewport(src,300,220,1,x,y,1280);assert.equal(v.left,x<0?0:700);assert.equal(v.top,y<0?0:580);}});
test('small image remains centered and not distorted',()=>{const v=viewport({width:50,height:25},300,220,2,100,100,1280);assert.equal(v.left,0);assert.equal(v.top,0);assert.equal(v.displayW,100);assert.equal(v.displayH,50);});
test('draft and final preserve viewport geometry',()=>{const a=viewport(src,300,220,null,500,400,512),b=viewport(src,300,220,null,500,400,1280);for(const k of ['left','top','width','height','displayW','displayH','scale'])assert.equal(a[k],b[k]);assert.equal(a.outWidth,512);assert.equal(b.outWidth,1000);});
test('zoom ladder and limits',()=>{assert.equal(stepZoom(.22,1),.25);assert.equal(stepZoom(.22,-1),.125);assert.equal(stepZoom(1,1),1.5);assert.equal(stepZoom(1,-1),.667);assert.equal(stepZoom(4,1),4);assert.equal(stepZoom(.02,-1),.02);});
test('resize refits or keeps manual zoom',()=>{const a=viewport(src,200,200,null,500,400,1280),b=viewport(src,400,360,null,500,400,1280);assert.equal(a.scale,.2);assert.equal(b.scale,.4);assert.equal(viewport(src,400,360,2,500,400,1280).scale,2);});
console.log(count+' viewport tests passed');

const scaleFns=vm.runInNewContext(source.slice(source.indexOf('function sliderScale('),source.indexOf('function updateZoom('))+'\n;({sliderScale,scaleSlider})');
for(const f of [.001,.2,.5,1]){assert.equal(scaleFns.sliderScale(f,0),f);assert(Math.abs(scaleFns.sliderScale(f,100)-4)<1e-10);for(let n=0;n<=100;n++)assert.equal(scaleFns.scaleSlider(f,scaleFns.sliderScale(f,n)),n);}
console.log('PASS slider endpoints and round trip over four fit scales');
