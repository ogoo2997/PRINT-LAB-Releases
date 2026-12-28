'use strict';
// v0.6.133 Fit to Picture, Texture Size, Simplify and the style pictures.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone'),roll=require('../engine/random')(e);
const {fixture,load,html}=require('./fixtures/panel');
const picture=(width,height,light,color=false)=>{
  const n=width*height,luma=Uint8Array.from({length:n},(_,i)=>Math.max(0,Math.min(255,Math.round(light(i%width,Math.floor(i/width))))));
  const data=color?Uint8Array.from({length:n*3},(_,i)=>(luma[Math.floor(i/3)]+[40,0,215][i%3])%256):null;
  return {mode:'layer',width,height,luma,alpha:new Uint8Array(n).fill(255),...(color?{color:{left:0,top:0,width,height,data}}:{})};
};
const fake=(short,light)=>({short,...(({low,mid,high,level,plateLevel})=>({low,mid,high,level,plateLevel}))(roll.pictureStats(picture(64,64,light)))});
const ramp=(x,y)=>(x+y)*2;

// SF1: sizes follow the picture's short side; small pictures keep the recipe.
{
  const base=roll.recipeItem('comic'),small=roll.fitItem(base,fake(480,ramp)),big=roll.fitItem(base,fake(1920,ramp)),huge=roll.fitItem(base,fake(12000,ramp));
  assert.equal(small.zoom,1);assert.equal(small.state.inks[0].spacing,9.5);assert.equal(small.state.fold.wearSize,100);assert.equal(small.paper.scale,100);
  assert.equal(big.zoom,3);assert.equal(big.state.inks[0].spacing,28.5);assert.equal(big.state.fold.wearSize,300);assert.equal(big.paper.scale,200);
  assert.equal(huge.zoom,6);assert.equal(huge.state.inks[0].spacing,40);assert.equal(huge.state.fold.wearSize,600);
  const off=roll.fitItem(roll.recipeItem('misprint'),fake(1280,ramp));
  assert.deepEqual(off.state.inks.map(q=>[q.offsetX,q.offsetY]),[[10,-2],[-8,6],[4,-8],[0,0]]);
  for(const {recipe} of roll.recipeList())for(const short of [300,900,3000,9000]){
    const item=roll.fitItem(roll.recipeItem(recipe),fake(short,ramp));
    assert(roll.validState(item.mode,item.state),recipe);
    assert(item.paper.scale>=50&&item.paper.scale<=200&&Number.isInteger(item.paper.scale),recipe);
    const plates=item.mode==='cmyk'?item.state.inks:item.mode==='pair'?item.state:[item.state];
    for(const q of plates)assert.deepEqual(q,e.settings(q),recipe);
  }
  assert.equal(roll.fitItem(base,null),base);
  // The recipe itself is never changed.
  assert.deepEqual(roll.recipeItem('comic'),base);
  console.log('PASS a style keeps its size on a small picture and grows with a larger one, up to each control\'s limit');
}
// SF2: a one-level plate keeps its share of ink on dark and pale pictures.
{
  const share=(item,src)=>{const d=e.renderMask(src,item.state).data;return d.reduce((s,v)=>s+(v>0),0)/d.length;};
  for(const id of ['letterpress','stamp','canvas']){
    for(const [name,light] of [['dark',(x,y)=>ramp(x,y)*.45],['pale',(x,y)=>110+ramp(x,y)*.55]]){
      const src=picture(64,64,light),plain=share(roll.recipeItem(id),src),fit=share(roll.fitItem(roll.recipeItem(id),roll.pictureStats(src)),src);
      assert(fit>.2&&fit<.72,id+' '+name+' '+fit);
      assert(Math.abs(fit-.45)<Math.abs(plain-.45),id+' '+name+' '+plain+' '+fit);
    }
  }
  const dark=roll.fitItem(roll.recipeItem('bwfilm'),fake(480,(x,y)=>ramp(x,y)*.35)),pale=roll.fitItem(roll.recipeItem('bwfilm'),fake(480,(x,y)=>150+ramp(x,y)*.4));
  assert(dark.state.gamma>95&&pale.state.gamma<95);
  assert(dark.state.gamma<=95*1.45+1&&pale.state.gamma>=95*.78-1);
  console.log('PASS dark and pale pictures both land near the ink a style intends, within bounds');
}
// SF3: Simplify flattens texture, keeps an edge, leaves transparency alone,
// and every crop reads the same pixels as the full plate.
{
  const noisy=picture(120,90,(x,y)=>(x<60?60:190)+((x*37+y*61)%23-11)*2,true);
  noisy.alpha.fill(0,0,120*10);
  const flat=e.simplified(noisy,50);
  const spread=(src,x0,x1)=>{let s=0,q=0,n=0;for(let y=20;y<80;y++)for(let x=x0;x<x1;x++){const v=src.luma[y*120+x];s+=v;q+=v*v;n++;}return Math.sqrt(q/n-(s/n)**2);};
  assert(spread(flat,10,50)<spread(noisy,10,50)*.35);
  assert(flat.luma[45*120+52]<100&&flat.luma[45*120+67]>150,'edge kept');
  assert.deepEqual([...flat.luma.slice(0,1200)],[...noisy.luma.slice(0,1200)]);
  assert.equal(flat.alpha,noisy.alpha);assert.equal(flat.color.data.length,noisy.color.data.length);
  assert.equal(e.simplified(noisy,50),flat,'cached per source');
  console.log('PASS Simplify flattens fine texture, keeps edges and transparent pixels, and is cached');
}
// SF4: enlarged textures and Simplify are anchored to the document, in one
// ink, Two Color and Four Color; 100 % is the plate drawn before v0.6.133.
{
  const src=picture(200,150,(x,y)=>ramp(x*.6,y*.5),true);
  const wear={dropout:20,mottle:30,bleed:40,hickey:60,scum:20,hollow:40,edgeLoss:40,fabric:50,slur:30,fold:70,torn:40,film:30,simplify:40};
  const cut=(d,w,v,n)=>{const out=[];for(let y=0;y<v.height;y++)for(let x=0;x<v.width*n;x++)out.push(d[(v.top+y)*w*n+v.left*n+x]);return Buffer.from(out);};
  const view={left:47,top:33,width:71,height:58};
  for(const wearSize of [100,170,250,400])for(const extra of [{},{foldLayout:'crumple'},{screen:'threshold'},{screen:'line',engrave:100,spacing:6}]){
    const q={...wear,...extra,wearSize},full=e.render(src,q),part=e.render(src,q,view);
    assert(cut(full.data,200,view,3).equals(Buffer.from(part.data)),wearSize+JSON.stringify(extra));
  }
  const inks=e.cmykPreset('Vintage').inks.map(ink=>({...ink,...wear,wearSize:250}));
  const plates=e.processMasks(src,inks,80),parts=e.processMasks(src,inks,80,view);
  plates.forEach(({result},i)=>assert(cut(result.data,200,view,1).equals(Buffer.from(parts[i].result.data)),'plate '+i));
  const same=e.renderMask(src,{...wear}).data,hundred=e.renderMask(src,{...wear,wearSize:100}).data,large=e.renderMask(src,{...wear,wearSize:300}).data;
  assert(Buffer.from(same).equals(Buffer.from(hundred)));assert(!Buffer.from(same).equals(Buffer.from(large)));
  // The torn paper follows the torn ink at every size.
  const mask=e.paperTear(src,{torn:60,wearSize:300}),ink=e.renderMask(picture(200,150,()=>0),{screen:'solid',torn:60,wearSize:300}).data;
  for(let i=0;i<mask.length;i++)assert(Math.abs(mask[i]-ink[i])<=1);
  console.log('PASS Texture Size and Simplify match in crops, plates and torn paper, and 100 % leaves the plate as it was');
}
// SF5: a picture for every style, the right size, and no strays.
{
  const dir=path.join(__dirname,'../assets/styles'),files=fs.readdirSync(dir).sort();
  assert.deepEqual(files,roll.recipeList().map(r=>r.recipe+'.png').sort());
  let total=0;
  for(const f of files){const b=fs.readFileSync(path.join(dir,f));assert.equal(b.toString('latin1',1,4),'PNG');assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[160,120]);total+=b.length;}
  assert(total<18*1024*roll.recipes.length);
  console.log('PASS every style has its own 160 x 120 picture, under 18 KB each on average');
}
// SF7 (v0.6.134): process plates cut at their own share of the picture, and
// a plate with a share runs from solid to bare paper within its own range.
{
  const src=picture(96,64,(x,y)=>90+x,true),stats=roll.pictureStats(src);
  for(let k=0;k<4;k++)assert(stats.plateLevel(k,.2)<=stats.plateLevel(k,.8));
  const pop=roll.fitItem(roll.recipeItem('popart'),stats).state.inks,own=roll.recipeItem('popart').state.inks;
  assert(pop[1].blackPoint>=40&&pop[1].whitePoint>=pop[1].blackPoint+40);
  for(const i of [0,2,3])assert(Math.abs(pop[i].threshold-own[i].threshold)<=80);
  assert(pop.every(q=>!('share' in q)));
  console.log('PASS Pop Art plates follow each channel of the picture, within bounds');
}
(async()=>{
  // SF6: a style picked before Read settles on the picture once it is read;
  // hand changes are never overwritten, and the switch is remembered.
  const slots=new Map(),localStorage={getItem:k=>slots.has(k)?slots.get(k):null,setItem:(k,v)=>slots.set(k,String(v)),removeItem:k=>slots.delete(k)};
  const w=1400,h=1300,data=Uint8Array.from({length:w*h*3},(_,i)=>(Math.floor(i/3)%w)/w*150);
  const names=roll.recipeList().map(r=>r.recipe),zine=names.indexOf('zine');
  const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
  const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(path.join(__dirname,'..'))}};
  const f=fixture({width:w,height:h,localStorage,storage,pixels:{w,h,n:3,data}}),u=f.els;
  u['recipe'+zine].fire();assert.equal(u.spacingN.value,'8');
  await load(f);
  assert.equal(u.spacingN.value,'16.4');assert.equal(u.wearSizeN.value,'205');assert.equal(u.wearSizeRow.style.display,'flex');
  assert.match(u.styleState.textContent,/影印小誌 · 網點放大 2\.1 倍$/);
  u.lookUndo.fire();assert.equal(u.spacingN.value,'8');u.lookRedo.fire();assert.equal(u.spacingN.value,'16.4');
  u.spacingN.value='12';u.spacingN.fire('change');
  await u.load.fire();assert.equal(u.spacingN.value,'12');
  u['recipe'+zine].fire();u.styleFit.fire();assert.equal(u.spacingN.value,'8');assert.equal(u.styleFit.textContent,'配合圖片');
  assert.equal(slots.get('printlab.styleFit'),'0');
  const again=fixture({localStorage}).els;assert.equal(again.styleFit.attributes['aria-pressed'],'false');
  // Clear Texture puts the size back with the rest, and the row hides.
  u.transferClear.fire();assert.equal(u.wearSizeN.value,'100');assert.equal(u.wearSizeRow.style.display,'none');
  assert.match(html,/id="styleFit"[^>]*aria-label="Fit to Picture \/ 配合圖片"/);
  console.log('PASS a style settles on the picture when it is read, keeps hand changes, and the switch is remembered');
  // SF8 (v0.6.134): defaults, presets and Reset follow the picture too; a
  // hand-set value stays, and the switch puts the written sizes back.
  {
    const f=fixture({width:w,height:h,pixels:{w,h,n:3,data}}),u=f.els;
    u.angleN.value='30';u.angleN.fire('change');u.localRadiusN.value='9';u.localRadiusN.fire('change');
    await load(f);
    assert.equal(u.spacingN.value,'10.3');assert.equal(u.localRadiusN.value,'9');assert.equal(u.angleN.value,'30');assert.equal(u.wearSizeN.value,'205');
    u.spacingN.value='4';u.spacingN.fire('change');u.reset.fire();assert.equal(u.spacingN.value,'10.3');
    u.screenMode.selectedIndex=7;u.screenMode.fire('change');
    assert.equal(u.spacingN.value,'10.3');assert.equal(u.presetClassic.attributes['aria-pressed'],'true');
    u.presetVintage.fire();assert.equal(u.spacingN.value,'13.1');assert.equal(u.presetVintage.attributes['aria-pressed'],'true');
    u.screenMode.selectedIndex=5;u.screenMode.fire('change');u.pairMisprint.fire();
    u.plateB.fire();assert.deepEqual([u.offsetX.value,u.offsetY.value],['8','6']);assert.equal(u.pairMisprint.attributes['aria-pressed'],'true');
    // Both plates of one sheet share the texture size: their tears meet.
    u.wearSizeN.value='300';u.wearSizeN.fire('change');u.plateA.fire();assert.equal(u.wearSizeN.value,'300');
    // Random draws for a small picture and brings the size to this one.
    u.screenMode.selectedIndex=0;u.screenMode.fire('change');
    for(let k=0;k<30;k++){u.lookRandom.fire();const s=Number(u.spacingN.value);assert(s>=4*2.05-.1&&s<=14*2.05+.1,String(s));assert.equal(u.localRadiusN.value,'9');assert.equal(u.engraveN.value,'0');}
    u.reset.fire();u.styleFit.fire();
    u.screenMode.selectedIndex=7;u.screenMode.fire('change');assert.equal(u.spacingN.value,'6.4');assert.equal(u.presetVintage.attributes['aria-pressed'],'true');
  }
  console.log('PASS defaults, presets, Reset and Random follow the picture, keep hand-set values, and both plates share one Texture Size');
})().catch(err=>{console.error(err);process.exit(1);});
