'use strict';
const assert=require('node:assert/strict');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,output,html}=require('./fixtures/panel');
const patterns=['bayer','blue','riemersma','knoll'];
const names=['Bayer','Blue Noise','Riemersma','Knoll'];
const setup=(pattern,extra)=>({screen:'dither',ditherPattern:pattern,contrast:0,...extra});
const picture=(width,height,luma)=>({width,height,mode:'layer',
  luma:Uint8Array.from({length:width*height},(_,i)=>luma===undefined?(i*73+(i>>3)*11)%256:luma),
  alpha:Uint8Array.from({length:width*height},(_,i)=>luma!==undefined?255:i%19?(i*59)%256:0)});
const mask=(src,pattern,extra)=>e.renderMask(src,setup(pattern,extra)).data;

// Independent reference: decode each Hilbert distance from its low bits
// up and take the explicit dot product of the last 16 errors at every step.
function reference(src,cell,shift){
  const {width,height,luma,alpha}=src,w=Math.ceil(width/cell),h=Math.ceil(height/cell);
  const weights=Array.from({length:16},(_,j)=>16**(-j/15)),total=weights.reduce((a,b)=>a+b);
  const errors=Array(16).fill(0),out=new Uint8Array(width*height);
  let side=1;while(side<Math.max(w,h))side*=2;
  for(let d=0;d<side*side;d++){
    let x=0,y=0;
    for(let s=1,t=d;s<side;s*=2,t>>=2){
      const rx=(t>>1)&1,ry=(t^rx)&1;
      if(!ry){
        if(rx){x=s-1-x;y=s-1-y;}
        [x,y]=[y,x];
      }
      x+=s*rx;y+=s*ry;
    }
    if(x>=w||y>=h)continue;
    if(shift&1)x=w-x-1;
    if(shift&2)y=h-y-1;
    const left=x*cell,top=y*cell;
    const i=Math.min(height-1,top+(cell>>1))*width+Math.min(width-1,left+(cell>>1));
    if(!alpha[i]){errors.fill(0);continue;}
    const v=Math.fround(1-luma[i]/255)+errors.reduce((s,err,j)=>s+err*weights[j],0)/total;
    const bit=+(v>=.5);
    errors.pop();errors.unshift(v-bit);
    if(bit)for(let row=top;row<Math.min(height,top+cell);row++)
      for(let col=left;col<Math.min(width,left+cell);col++)out[row*width+col]=alpha[row*width+col];
  }
  return out;
}
for(const [w,h] of [[1,1],[1,65],[93,1],[32,32],[73,29],[17,43]]){
  const src=picture(w,h);
  for(const cell of [1,3,8])for(const shift of [0,1,2,3])
    assert.deepEqual(mask(src,'riemersma',{ditherCell:cell,ditherShift:shift}),reference(src,cell,shift),[w,h,cell,shift].join());
}
const stripe=picture(1,65537,0);
assert(mask(stripe,'riemersma').every(v=>v===255));
for(const l of [0,16,64,128,179,235,255]){
  const bits=mask(picture(128,128,l),'riemersma');
  assert(Math.abs(bits.reduce((s,v)=>s+v,0)/bits.length-(255-l))<.1);
}
console.log('PASS Riemersma follows the Hilbert reference, resets across holes, preserves tones and skips empty quadrants on thin strips');

// For Knoll build and sort the actual list of nearest black/white samples.
// Compare every tone against the independent reference at all 64 positions.
const ranks=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
  3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
const steps=picture(8,8*256,0);
for(let l=0;l<256;l++)steps.luma.fill(l,l*64,l*64+64);
const ordered=mask(steps,'knoll');
for(let l=0;l<256;l++){
  let error=0;
  const plan=Array.from({length:64},()=>{
    const pixel=l+error*.09<=127.5?0:255;
    error+=l-pixel;return pixel;
  }).sort((a,b)=>a-b);
  assert.deepEqual(ordered.slice(l*64,l*64+64),Uint8Array.from(ranks,r=>255-plan[r]),'tone '+l);
}
assert.notDeepEqual(ordered,mask(steps,'bayer'));
console.log('PASS Knoll matches a sorted 64-candidate feedback plan at all 256 levels and differs from Bayer');

const src=picture(137,95),view={left:59,top:33,width:64,height:37};
function matchesCrop(full,crop){
  for(let y=0;y<view.height;y++){
    const i=3*((y+view.top)*src.width+view.left),j=3*y*view.width;
    assert.deepEqual(crop.data.slice(j,j+3*view.width),full.data.slice(i,i+3*view.width));
  }
}
for(const pattern of ['riemersma','knoll']){
  const p=setup(pattern,{ditherCell:2,blackPoint:20,gamma:110,ink:'#254E89'});
  assert.equal(e.reach(src,p)===Infinity,pattern==='riemersma');
  for(const q of [p,{...p,screen:'thermal',fade:20,streaks:31}]){
    matchesCrop(e.render(src,q),e.renderPreview(src,q,view));
    const plate=e.renderPixelInk(src,q),alpha=new Uint8Array(src.luma.length);
    for(let y=0;y<plate.height;y++)for(let x=0;x<plate.width;x++)
      alpha[(y+plate.top)*src.width+x+plate.left]=plate.data[4*(y*plate.width+x)+3];
    assert.deepEqual(alpha,e.renderMask(src,q).data);
  }
  const pair=e.pairDefaults().map(ink=>({...ink,...p})),inks=e.cmykDefaults().map(ink=>({...ink,...p}));
  const plates=e.renderPairPlates(src,pair,false);
  for(const [k,plate] of plates.entries())assert.deepEqual(plate.result.data,e.renderMask(src,{...pair[k],ditherShift:k}).data);
  assert.notDeepEqual(plates[0].result.data,plates[1].result.data);
  matchesCrop(e.renderPair(src,pair),e.renderPair(src,pair,view));
  assert.deepEqual(e.processMasks(src,inks,100)[3].result.data,e.renderMask(src,{...inks[3],ditherShift:3}).data);
  const color={...src,color:{left:0,top:0,width:src.width,height:src.height,data:Uint8Array.from({length:src.width*src.height*3},(_,i)=>i*17%256)}};
  matchesCrop(e.renderCmyk(color,inks,65),e.renderCmyk(color,inks,65,view));
}
console.log('PASS both new patterns match crops, thermal wear, independent alpha, pair and CMYK separations');

const ids=patterns.map(id=>'dither-'+id);
assert.deepEqual(roll.findStyles('dither'),ids);
assert.deepEqual(roll.findStyles('all','黑白抖色'),ids);
const items=ids.map(id=>roll.recipeItem(id));
assert.equal(new Set(items.map(item=>Buffer.from(e.render(src,item.state).data).toString('base64'))).size,4);
const menu=html.match(/id="ditherPattern"[^]*?<\/sp-dropdown>/)[0].match(/<sp-menu-item[^>]*>[^<]+/g);
assert.equal(menu.length,e.ditherPatterns.length);
for(const [i,item] of items.entries()){
  assert(roll.findStyles('dither',names[i]).includes(ids[i]));
  assert(menu[e.ditherPatterns.indexOf(patterns[i])].includes(names[i]));
  assert.equal(item.state.ditherPattern,patterns[i]);
  assert.deepEqual({...item.state,ditherPattern:'bayer'},items[0].state);
  assert.deepEqual(item.paper,items[0].paper);
}
console.log('PASS the four searchable style chips share one paper, ink, tone and scale and produce four different prints');
(async()=>{
  const f=fixture({selection:true}),u=f.els;
  await load(f);u.styleFit.fire();
  u.styleGroup.selectedIndex=roll.styleGroups.findIndex(([id])=>id==='dither');u.styleGroup.fire('change');
  for(const [i,id] of ids.entries()){
    const chip=u['recipe'+roll.recipes.findIndex(r=>r.id===id)];
    assert.notEqual(chip.style.display,'none');chip.fire();
    assert.equal(u.screenMode.selectedIndex,8);
    assert.equal(u.ditherPattern.selectedIndex,e.ditherPatterns.indexOf(patterns[i]));
    assert.equal(u.ink.value,'#000000');
  }
  for(const [i,name] of [[7,'Riemersma'],[8,'Knoll']]){
    const panel=fixture({selection:true}),ui=panel.els;
    ui.screenMode.selectedIndex=8;ui.screenMode.fire('change');
    ui.ditherPattern.selectedIndex=i;ui.ditherPattern.fire('change');
    await load(panel);
    const grey=picture(20,16,128),p={screen:'dither',ditherPattern:name.toLowerCase()};
    assert.deepEqual([...panel.stats.preview],[...e.render(grey,p).data]);
    output(ui,1);await ui.apply.fire();
    assert.equal(panel.state.layers.at(-1).name,'PRINT LAB — Dither 1px '+name);
    assert.deepEqual([...panel.state.layers.at(-2).mask],[...e.renderMask(grey,p).data]);
    ui.screenMode.selectedIndex=9;ui.screenMode.fire('change');output(ui,0);await ui.apply.fire();
    assert(panel.aboveSource().name.startsWith('PRINT LAB — Thermal 1px '+name+' '));
    ui.reset.fire();assert.equal(ui.ditherPattern.selectedIndex,0);
  }
  console.log('PASS style chips, pattern menu, previews, editable masks, thermal layer names and Reset agree in the panel');
})().catch(err=>{console.error(err);process.exitCode=1;});
