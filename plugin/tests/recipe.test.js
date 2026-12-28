'use strict';
// v0.6.107 cross-section recipes: built-in, read-only favourites. The
// Aged Postcard values are PRINT LAB's own derivations.
// Regenerate the proof hashes only on purpose: node tests/recipe.test.js --write
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const e=require('../engine/halftone');
const roll=require('../engine/random')(e);

// R1: the list, the item shape and its derived values.
// One button per recipe: paper stocks are changed in PAPER like any look.
// Styles added from v0.6.135 on are checked in effect-recipes.test.js.
assert.deepEqual(roll.recipeList().slice(0,22).map(({recipe,name})=>({recipe,name})),[{recipe:'postcard',name:'老明信片'},{recipe:'vivid',name:'鮮豔平版'},
  {recipe:'misprint',name:'復古套印'},{recipe:'comic',name:'漫畫網點'},{recipe:'zine',name:'影印小誌'},
  {recipe:'riso',name:'孔版雙色'},{recipe:'poster',name:'摺疊海報'},{recipe:'mezzotint',name:'凹版網點'},{recipe:'gradient',name:'漸變網點'},{recipe:'overprint',name:'雙墨套印'},{recipe:'letterpress',name:'凸版壓印'},{recipe:'stamp',name:'手工印章'},{recipe:'canvas',name:'帆布印刷'},{recipe:'expired',name:'過期底片'},{recipe:'bwfilm',name:'黑白底片'},{recipe:'woodcut',name:'版畫線條'},{recipe:'embroidery',name:'刺繡'},{recipe:'screenprint',name:'網版平塗'},{recipe:'contour',name:'輪廓線刻'},{recipe:'cyanotype',name:'藍曬'},{recipe:'etching',name:'銅版蝕刻'},{recipe:'popart',name:'普普色塊'}]);
assert.equal(roll.recipeItem('nope'),null);
const flute=roll.recipeItem('postcard');
assert.equal(flute.name,'老明信片');
assert.deepEqual(roll.recipeItem('postcard'),flute);
// Kraft is the same look with the stock changed in PAPER.
const kraft={...flute,variant:'kraft',paper:{...flute.paper,stock:e.stocks.find(s=>s.id==='kraft')}};
flute.variant='flute';
assert.equal(flute.mode,'cmyk');assert(roll.validState('cmyk',flute.state));
assert.equal(flute.state.base,'Vintage');assert.equal(flute.state.black,76);
const vintage=e.cmykPreset('Vintage');
flute.state.inks.forEach((ink,i)=>{
  assert.deepEqual(ink,e.settings(ink));
  for(const k of ['ink','angle','screen','spacing','density','contrast','gamma'])assert.equal(ink[k],vintage.inks[i][k],k);
  assert.equal(ink.blackPoint,23);assert.equal(ink.whitePoint,237);
  assert.equal(ink.dotShape,'woven');
});
assert.deepEqual(flute.state.inks.map(q=>q.density),[86,88,90,92]);
assert.deepEqual(flute.state.inks.map(q=>q.spacing),[6.4,6.4,6.4,6.4]);
const f=flute.state.fold;
assert.deepEqual([f.fold,f.foldLayout,f.torn,f.sun,f.mottle,f.dropout,f.scum,f.hickey,f.pins],[22,'vertical',35,15,25,12,12,4,0]);
for(const k of ['punch','dogEar','tape','marks','thumb','stain','bleed','ghost','slur','scratch','hollow'])assert.equal(f[k],0,k);
assert.equal(f.pressDown,false);
assert.equal(flute.paper.hex,'#E8DCC3');assert.equal(flute.paper.stock.id,'flute');
assert.equal(flute.paper.scale,100);assert.equal(flute.paper.strength,38);
assert(!('clear' in flute.paper));
console.log('PASS the Aged Postcard recipe is the Vintage plates with derived levels, woven dots, the vertical fold, torn edge, sun fade and speckle on the flute stock');

// R2: a recipe is a favourite: it survives the stored format, and a
// stored item resolves the stock ID against the installed catalog.
const text=roll.writeFavorites([{name:flute.name,mode:flute.mode,state:flute.state,paper:{...flute.paper,stock:flute.paper.stock.id,clear:false}}]);
const [back]=roll.readFavorites(text);
assert.deepEqual(back.state,JSON.parse(JSON.stringify(flute.state)));
assert.equal(back.paper.stock,e.stocks.find(s=>s.id==='flute'));assert.equal(back.paper.hex,'#E8DCC3');
assert(Object.isFrozen(roll.recipes)&&Object.isFrozen(roll.recipes[0]));
console.log('PASS a recipe round-trips through the favourite format and the recipe list is read-only');

// R3: proofs on flute, and on kraft picked afterwards, stay byte-identical,
// including the fold and the torn edge drawn through the paper.
const w=211,h=157;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*4+(i/w|0)*3)%256),
  alpha:new Uint8Array(w*h).fill(255),
  color:{left:0,top:0,width:w,height:h,data:Uint8Array.from({length:w*h*3},(_,i)=>(i*61+(i>>5))%256)}};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const out={};
for(const item of [flute,kraft]){
  const inks=item.state.inks.map(ink=>({...ink,...item.state.fold}));
  e.processMasks(src,inks,item.state.black).forEach((m,i)=>out[`${item.variant} plate ${i}`]=H(m.result.data));
  const tile=e.paperTile(item.paper.stock,fs.readFileSync(path.join(__dirname,'../assets/paper',item.paper.stock.id+'.bin')));
  const frame=e.renderCmyk(src,inks,item.state.black,{},{hex:item.paper.hex,clear:false,texture:e.paperTexture(tile,item.paper.scale,item.paper.strength)});
  const q=e.settings(inks[0]);
  e.tearFrame(frame,src,{},{torn:q.torn,pins:q.pins,punch:q.punch,dogEar:q.dogEar,inkSeed:q.inkSeed,sheetSeed:q.sheetSeed,paper:item.paper.hex});
  out[`${item.variant} proof`]=H(frame.data);
  out[`${item.variant} crop`]=H(e.renderCmyk(src,inks,item.state.black,{left:60,top:40,width:70,height:50},{hex:item.paper.hex,clear:false,texture:e.paperTexture(tile,100,50)}).data);
}
// R4 (v0.6.108): the style library recipes in their own modes.
const item=id=>roll.recipeItem(id);
const allSheet=['fold','torn','pins','punch','dogEar','tape','marks','thumb','sun','stain','mottle','dropout','bleed','ghost','slur','hickey','scratch','scum','hollow','edgeLoss','fabric','impress'];
const on=q=>allSheet.filter(k=>q[k]>0).sort().join();
const vivid=item('vivid'),vp=e.cmykPreset('Vivid');
assert.equal(vivid.mode,'cmyk');assert.equal(vivid.state.black,70);
vivid.state.inks.forEach((q,i)=>{for(const k of ['spacing','contrast','gamma','density','ink','angle'])assert.equal(q[k],vp.inks[i][k]);});
assert.deepEqual([vivid.state.inks[0].spacing,vivid.state.inks[0].contrast,vivid.state.inks[0].gamma],[4.5,18,96]);
assert.equal(on(vivid.state.fold),'mottle');assert.equal(vivid.paper.stock.id,'ivory');
const misprint=item('misprint');
assert.deepEqual(misprint.state.inks.map(q=>[q.angle,q.offsetX,q.offsetY]),[[19,5,-1],[71,-4,3],[4,2,-4],[45,0,0]]);
assert.equal(on(misprint.state.fold),'dropout,mottle');assert.equal(misprint.paper.stock.id,'news');
const comic=item('comic');
assert(comic.state.inks.every(q=>q.spacing===9.5));assert.equal(comic.state.inks[3].density,125);assert.equal(comic.state.fold.simplify,45);assert.equal(comic.paper.stock.id,'news');
const zine=item('zine');
assert.equal(zine.mode,'single');assert.equal(zine.state.screen,'dot');assert.equal(zine.state.spacing,8);assert.equal(zine.state.contrast,55);
assert.equal(on(zine.state),'dropout,fold,hickey,scum');assert.equal(zine.state.foldLayout,'cross');assert.equal(zine.paper.stock.id,'news');
const riso=item('riso');
assert.equal(riso.mode,'pair');assert(roll.validState('pair',riso.state));
assert.deepEqual(riso.state.map(q=>[q.screen,q.ink,q.offsetX,q.offsetY]),[['grain','#FF4F9A',0,0],['grain','#109A9A',2,1]]);
assert(riso.state.every(q=>on(q)==='mottle'));
// v0.6.133: pink carries the picture, teal only its shadows.
assert.deepEqual(riso.state.map(q=>q.whitePoint),[255,150]);assert.equal(riso.paper.stock.id,'handmade');
const poster=item('poster');
assert(poster.state.inks.every(q=>q.spacing===5));
assert.deepEqual([poster.state.fold.fold,poster.state.fold.foldLayout,poster.state.fold.torn,poster.state.fold.sun],[70,'vertical',15,30]);
assert.equal(on(poster.state.fold),'fold,sun,torn');assert.equal(poster.paper.stock.id,'ivory');
const mezzotint=item('mezzotint');
assert.equal(mezzotint.mode,'single');assert.equal(mezzotint.state.screen,'grain');
assert.deepEqual([mezzotint.state.grainSize,mezzotint.state.contrast,mezzotint.state.gamma,mezzotint.state.density,mezzotint.state.ink],[1.2,26,96,106,'#141210']);
assert.equal(on(mezzotint.state),'');assert.equal(mezzotint.paper.stock.id,'ivory');
// The Grain screen is a random-density screen: on a flat tone the share of
// inked pixels follows the tone, without a fixed cell.
const flat=v=>({mode:'layer',width:96,height:96,luma:new Uint8Array(96*96).fill(v),alpha:new Uint8Array(96*96).fill(255)});
const share=v=>{const d=e.renderMask(flat(v),{screen:'grain',grainSize:1.2,contrast:0}).data;return d.reduce((s,x)=>s+x,0)/(255*d.length);};
const shares=[230,180,128,76,26].map(share);
for(let i=1;i<shares.length;i++)assert(shares[i]>shares[i-1]+.05,shares.join());
const grad=item('gradient');
assert.equal(grad.mode,'single');assert.deepEqual([grad.state.screen,grad.state.spacing,grad.state.gradient,grad.state.gradientAngle,grad.state.ink],['dot',9,40,90,'#22324A']);
assert.equal(on(grad.state),'');assert.equal(grad.paper.stock.id,'woodfree');
const over=item('overprint');
assert.equal(over.mode,'pair');assert.deepEqual(over.state.map(q=>[q.screen,q.spacing,q.ink,q.offsetX,q.offsetY]),[['dot',9,'#F0642A',0,0],['dot',9,'#1F3A68',3,2]]);
assert.equal(over.paper.stock.id,'offset');assert.deepEqual(over.state.map(q=>q.whitePoint),[255,150]);
// The overprint rule: where both plates print solid the inks multiply on
// the paper, byte for byte.
{const n=64,dark={mode:'layer',width:8,height:8,luma:new Uint8Array(n),alpha:new Uint8Array(n).fill(255)};
  const solid=over.state.map(q=>({...q,screen:'solid',density:100,gamma:100,contrast:0,offsetX:0,offsetY:0,mottle:0,whitePoint:255}));
  const m=(a,b)=>Math.round(a*b/255),hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),[A,B,P]=[solid[0].ink,solid[1].ink,over.paper.hex].map(hex);
  assert.deepEqual([...e.renderPair(dark,solid,{},over.paper.hex).data.slice(0,3)],P.map((p,i)=>m(m(p,A[i]),B[i])));}
const press=item('letterpress'),stamp=item('stamp');
assert.deepEqual([press.mode,press.state.screen,press.state.threshold,press.state.ink,press.state.hollow,press.state.bleed],['single','threshold',120,'#A3262A',35,15]);
assert.equal(on(press.state),'bleed,hollow,impress,mottle');assert.equal(press.state.impress,60);assert.equal(press.paper.stock.id,'cold');
assert.deepEqual([stamp.state.screen,stamp.state.threshold,stamp.state.ink],['threshold',125,'#C8352B']);
assert.equal(on(stamp.state),'bleed,dropout,edgeLoss,mottle');assert.deepEqual([stamp.state.edgeLoss,stamp.state.dropout],[50,10]);assert.equal(stamp.paper.stock.id,'handmade');
const canvas=item('canvas');
assert.deepEqual([canvas.mode,canvas.state.screen,canvas.state.threshold,canvas.state.ink,canvas.state.fabric],['single','threshold',128,'#26324D',75]);
assert.equal(on(canvas.state),'edgeLoss,fabric,mottle');assert.equal(canvas.paper.stock.id,'canvas');assert.equal(canvas.paper.hex,'#E6DDCB');
const expired=item('expired'),bw=item('bwfilm');
assert.deepEqual([expired.mode,expired.state.base,expired.state.black,expired.state.fold.film,expired.state.fold.sun,expired.paper.stock.id],['cmyk','Vintage',80,70,25,'ivory']);
assert.deepEqual([bw.mode,bw.state.screen,bw.state.spacing,bw.state.film,bw.state.ink,bw.paper.stock.id],['single','dot',4.5,75,'#1B1B1B','woodfree']);
assert.equal(on(bw.state),'');
const wood=item('woodcut');
assert.deepEqual([wood.mode,wood.state.screen,wood.state.engrave,wood.state.lineEdge,wood.paper.stock.id],['single','line',100,40,'handmade']);
const emb=item('embroidery');
assert.deepEqual([emb.mode,...emb.state.map(q=>[q.screen,q.engrave,q.dash,q.thread,q.ink].join()),emb.paper.stock.id],['pair','line,100,30,80,#E39A2E','line,100,30,80,#6E1A2A','canvas']);
const sp=item('screenprint');
assert.deepEqual([sp.mode,...sp.state.map(q=>q.screen+q.threshold+q.ink),sp.state[1].offsetX,on(sp.state[0]),sp.paper.stock.id],['pair','threshold80#23324A','threshold190#E8653A',2,'edgeLoss,mottle','rough']);
const ct=item('contour');
assert.deepEqual([ct.mode,ct.state.screen,ct.state.spacing,ct.state.angle,ct.state.contour,ct.state.ink,on(ct.state),ct.paper.stock.id],['single','line',5.8,0,30,'#1F2A44','','woodfree']);
const cy=item('cyanotype'),et=item('etching'),pop=item('popart');
assert.deepEqual([cy.mode,cy.state.screen,cy.state.grainSize,cy.state.ink,on(cy.state),cy.paper.stock.id],['single','grain',1.4,'#1F4E8C','edgeLoss,mottle','cold']);
assert.deepEqual([et.mode,...et.state.map(q=>[q.screen,q.spacing,q.engrave,q.angle,q.ink].join()),on(et.state[0]),et.paper.stock.id],['pair','line,4.6,100,30,#2A221C','line,4.6,0,120,#2A221C','mottle,scum','hot']);
assert.deepEqual([pop.mode,pop.state.base,pop.state.black,...pop.state.inks.map(q=>q.screen+q.threshold),pop.paper.stock.id],['cmyk','Vivid',100,'threshold90','dot128','threshold170','threshold75','woodfree']);
assert(pop.state.inks.every(q=>!('share' in q)),'a share is a rule of the recipe, not a setting');
assert(roll.recipeList().length>=22);
for(const {recipe} of roll.recipeList()){const it=item(recipe);assert(!('clear' in it.paper));assert.deepEqual(item(recipe),it);}
console.log('PASS twenty-one style recipes, with Cyanotype, Etching, Pop Art, Contour Engraving, Screen Print cut at two levels, Embroidery, Woodcut, Expired Film and B&W Film, Canvas Print on the canvas stock, Letterpress and Hand Stamp, Overprint multiplying its two inks, Gradient Halftone, with Mezzotint on the random-density Grain screen, set Vivid Offset, Retro Misprint, Comic Pop, Zine, Riso Duotone and Folded Poster in their own modes with every other texture off');

const recipeProof=require('./fixtures/recipe-proof');
for(const id of ['vivid','misprint','comic','zine','riso','poster','mezzotint','gradient','overprint','letterpress','stamp','canvas','expired','bwfilm','woodcut','embroidery','screenprint','contour','cyanotype','etching','popart']){
  out[`${id} proof`]=H(recipeProof(e,item(id),src).data);
  out[`${id} crop`]=H(recipeProof(e,item(id),src,{left:60,top:40,width:70,height:50}).data);
}
const file=path.join(__dirname,'fixtures/recipe-golden.json');
if(process.argv[2]==='--write'){fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
assert.deepEqual(out,require(file));
assert.equal(Object.keys(out).length,54);
console.log('PASS 54 recipe plates, proofs and crops, Aged Postcard on flute and kraft and the twenty-one style recipes, match their captured hashes byte for byte');
