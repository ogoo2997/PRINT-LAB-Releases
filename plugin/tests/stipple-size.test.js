'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone');
const {fixture,output,load,html,wait}=require('./fixtures/panel');
assert.equal(e.DEFAULTS.stippleSize,100);
assert.deepEqual([50,'x',149.6,250].map(v=>e.settings({stippleSize:v}).stippleSize),[100,100,150,200]);
const flat=(w,l)=>({width:w,height:w,luma:new Uint8Array(w*w).fill(l)});
const mask=(src,p)=>e.renderMask(src,{screen:'stipple',contrast:0,...p}).data;
const mean=m=>m.reduce((a,b)=>a+b,0)/(255*m.length);
// Every size keeps paper, solid ink and the target coverage within 2%.
for(const stippleSize of [100,130,170,200]){
  assert(mask(flat(40,255),{stippleSize}).every(v=>v===0));
  assert(mask(flat(40,0),{stippleSize}).every(v=>v===255));
  for(const l of [40,110,180,230]){
    const target=e.tone(l/255,e.settings({contrast:0}));
    assert(Math.abs(mean(mask(flat(320,l),{spacing:5,stippleSize}))-target)<.02,stippleSize+' '+l);
  }
}
console.log('PASS stipple dot size clamps to 100-200%, keeps paper and solid, and holds coverage within 2% of tone');

// Bigger dots print fewer, larger marks: count connected ink blobs on a light tone.
function blobs(m,w){
  const seen=new Uint8Array(m.length);let count=0;const stack=[];
  for(let i=0;i<m.length;i++){
    if(m[i]<128||seen[i])continue;
    count++;seen[i]=1;stack.push(i);
    while(stack.length){const k=stack.pop(),x=k%w,y=(k-x)/w;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,j=Y*w+X;
        if(X>=0&&Y>=0&&X<w&&Y<w&&!seen[j]&&m[j]>=128){seen[j]=1;stack.push(j);}}}
  }
  return count;
}
const light=flat(200,215),small=blobs(mask(light,{spacing:6}),200),big=blobs(mask(light,{spacing:6,stippleSize:200}),200);
assert(big<small*.5,small+' '+big);
// Size 100 is the original path.
assert.deepEqual(mask(light,{spacing:6,stippleSize:100}),mask(light,{spacing:6}));
const layer={mode:'layer',width:203,height:61};
layer.luma=Uint8Array.from({length:layer.width*layer.height},(_,i)=>(i*37)%256);
layer.alpha=layer.luma.map((v,i)=>i<300||i%13===0?0:(i*41)%256);
const view={left:71,top:9,width:88,height:41},opts={screen:'stipple',spacing:4,stippleSize:180,mottle:30};
const full=e.render(layer,opts),crop=e.renderPreview(layer,opts,view);
for(let y=0;y<view.height;y++){
  const i=3*((view.top+y)*layer.width+view.left),j=3*y*view.width;
  assert.deepEqual(crop.data.subarray(j,j+3*view.width),full.data.subarray(i,i+3*view.width));
}
console.log('PASS larger stipple dots print under half as many marks on a light tone, size 100 keeps the old path, and crops match');

(async()=>{
  assert.match(html,/id="stippleSeed"[^]*id="stippleSize" min="100" max="200"/);
  const src={width:20,height:16,luma:new Uint8Array(320).fill(128),alpha:new Uint8Array(320).fill(255),mode:'layer'};
  const f=fixture({selection:true}),u=f.els;
  u.screenMode.selectedIndex=15;u.screenMode.fire('change');
  u.stippleSizeN.value='160';u.stippleSizeN.fire('change');
  assert.equal(u.stippleSize.value,160);
  await load(f);
  assert.deepEqual([...f.stats.preview],[...e.render(src,{screen:'stipple',stippleSize:160}).data]);
  await u.apply.fire();
  assert.equal(f.aboveSource().name,'PRINT LAB — Stipple 5px S1 D160');
  output(u,1);await u.apply.fire();
  assert.deepEqual([...f.state.layers.at(-2).mask],[...e.renderMask(src,{screen:'stipple',stippleSize:160}).data]);
  u.reset.fire();assert.equal(u.stippleSizeN.value,'100');
  // Stipple plates keep their own size and mark the preset Custom.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  u.process1.fire();u.plateScreen.selectedIndex=3;u.plateScreen.fire('change');
  u.stippleSizeN.value='140';u.stippleSizeN.fire('change');
  assert.match(u.presetCustom.textContent,/✓/);
  u.process0.fire();assert.equal(u.stippleSizeN.value,'100');
  u.process1.fire();assert.equal(u.stippleSizeN.value,'140');
  console.log('PASS the Dot Size slider drives stipple proofs, names and masks, follows stipple plates, marks Custom and resets');
})().catch(e=>{console.error(e);process.exitCode=1;});
