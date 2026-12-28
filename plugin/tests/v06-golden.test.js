'use strict';
// The v0.6.2-v0.6.10 looks must stay byte-identical to where they were
// captured: Misprint two-colour proofs, Vivid CMYK separations, and the fold
// in every layout on four screens and two plates (v0.6.8), plus the CMYK and
// Gradient Map folds (v0.6.11), the torn edge on every mode (v0.6.14), and
// the Poster torn edge and CMYK mottle and dropout (v0.6.22), and the
// Gradient Map mottle, dropout and sheet Poster (v0.6.25), and the torn
// paper and coarse Two Color overview (v0.6.29), and Fold Shift (v0.6.32), and Sun Fade (v0.6.38), and the Two Color sheet seed (v0.6.43), and Water Stain (v0.6.44), and Pin Holes (v0.6.47), and Crumple (v0.6.50), and the CMYK and Gradient Map sheet seed (v0.6.55), and Dog Ear (v0.6.60), and Tape Pull (v0.6.62), and Proof Marks (v0.6.66, Gradient Map v0.6.67), and Thumbprint (v0.6.71).
// Regenerate only on purpose: node tests/v06-golden.test.js --write
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const e=require('../engine/halftone');
const w=211,h=157;
const src={mode:'layer',width:w,height:h,
  luma:Uint8Array.from({length:w*h},(_,i)=>((i%w)*4+(i/w|0)*3)%256),
  alpha:Uint8Array.from({length:w*h},(_,i)=>i%w<8?0:i%w<14?(i%w)*18:255),
  color:{left:0,top:0,width:w,height:h,data:Uint8Array.from({length:w*h*3},(_,i)=>(i*61+(i>>5))%256)}};
const H=d=>crypto.createHash('sha256').update(d).digest('hex').slice(0,16);
const out={};
// Two Color Misprint: full proof, a crop and the registered plates.
const misprint=e.pairPreset('Misprint');
out['pair misprint']=H(e.renderPair(src,misprint).data);
out['pair misprint crop']=H(e.renderPair(src,misprint,{left:60,top:40,width:70,height:50}).data);
out['pair misprint paper']=H(e.renderPair(src,misprint,{},'#F4EBD8').data);
// CMYK Vivid at three black generations, plus a reduced proof.
for(const black of [0,70,100])e.processMasks(src,e.cmykPreset('Vivid').inks,black).forEach((m,i)=>out[`cmyk vivid ${black} ${i}`]=H(m.result.data));
const vivid=e.cmykPreset('Vivid');
out['cmyk vivid proof']=H(e.renderCmyk(src,vivid.inks,vivid.black).data);
out['cmyk vivid tiny']=H(e.renderCmyk(src,vivid.inks,vivid.black,{outWidth:53,outHeight:39}).data);
// Fold: four layouts on four screens, with mask, crop and overview.
const screens=[{},{screen:'line',spacing:4},{screen:'grain'},{screen:'solid'}];
for(const [i,s] of screens.entries())for(const foldLayout of ['cross','vertical','horizontal','thirds']){
  const opts={...s,fold:75,foldLayout,inkSeed:3};
  out[`fold ${i} ${foldLayout}`]=H(e.renderMask(src,opts).data);
  out[`fold ${i} ${foldLayout} crop`]=H(e.renderPreview(src,opts,{left:90,top:60,width:40,height:40,displayW:160,displayH:160}).data);
  out[`fold ${i} ${foldLayout} overview`]=H(e.renderPreview(src,opts,{outWidth:105,outHeight:78}).data);
}
// Poster texture amounts on the default screen.
out['poster']=H(e.renderMask(src,{fold:60,mottle:25,dropout:15,scratch:15,inkSeed:1}).data);
// Two Color plates share one fold.
const folded=e.pairPreset('Pop').map(p=>({...p,fold:80,foldLayout:'thirds'}));
out['pair fold']=H(e.renderPair(src,folded).data);
// v0.6.9-v0.6.10: CMYK and Gradient Map folds, full and cropped.
for(const foldLayout of ['cross','thirds']){
  const inks=e.cmykPreset('Newsprint').inks.map(q=>({...q,fold:85,foldLayout}));
  e.processMasks(src,inks,100).forEach((m,i)=>out[`cmyk fold ${foldLayout} ${i}`]=H(m.result.data));
  out[`cmyk fold ${foldLayout} proof`]=H(e.renderCmyk(src,inks,100).data);
  out[`gradient fold ${foldLayout}`]=H(e.renderGradient(src,{fold:85,foldLayout,grain:30}).data);
  e.gradientMasks(src,{fold:85,foldLayout,levels:5},{left:70,top:50,width:80,height:60}).forEach((m,i)=>out[`gradient fold ${foldLayout} crop ${i}`]=H(m.result.data));
}
// v0.6.12-v0.6.13: torn edge alone and with the fold, on four screens, a
// corner crop, Two Color, CMYK and Gradient Map.
for(const [i,s] of screens.entries()){
  out[`torn ${i}`]=H(e.renderMask(src,{...s,torn:85,inkSeed:4}).data);
  out[`torn ${i} fold`]=H(e.renderMask(src,{...s,torn:60,fold:70,foldLayout:'thirds',inkSeed:4}).data);
  out[`torn ${i} corner`]=H(e.renderPreview(src,{...s,torn:85,inkSeed:4},{left:171,top:117,width:40,height:40,displayW:160,displayH:160}).data);
}
out['torn pair']=H(e.renderPair(src,e.pairPreset('Misprint').map(p=>({...p,torn:70}))).data);
e.processMasks(src,e.cmykPreset('Vivid').inks.map(q=>({...q,torn:75,fold:40})),70).forEach((m,i)=>out[`torn cmyk ${i}`]=H(m.result.data));
out['torn gradient']=H(e.renderGradient(src,{torn:75,fold:40,foldLayout:'vertical'}).data);
// v0.6.16 and v0.6.21: the Poster preset with its torn edge, and CMYK
// mottle and dropout shared by the sheet, alone, cropped and with the fold
// and torn edge.
out['poster torn']=H(e.renderMask(src,{fold:60,mottle:25,dropout:15,scratch:15,torn:40,inkSeed:1}).data);
const worn=e.cmykPreset('Newsprint').inks.map(q=>({...q,mottle:60,dropout:30,inkSeed:2}));
e.processMasks(src,worn,100).forEach((m,i)=>out[`wear cmyk ${i}`]=H(m.result.data));
out['wear cmyk proof']=H(e.renderCmyk(src,worn,100).data);
e.processMasks(src,worn,100,{left:70,top:50,width:80,height:60}).forEach((m,i)=>out[`wear cmyk crop ${i}`]=H(m.result.data));
e.processMasks(src,e.cmykPreset('Vivid').inks.map(q=>({...q,mottle:40,dropout:20,fold:50,foldLayout:'thirds',torn:60,inkSeed:5})),70).forEach((m,i)=>out[`wear cmyk fold torn ${i}`]=H(m.result.data));
// v0.6.23-v0.6.24: Gradient Map mottle and dropout, alone and as the
// sheet Poster (fold, torn edge, mottle and dropout), full and cropped.
out['wear gradient']=H(e.renderGradient(src,{mottle:60,dropout:30,grain:20}).data);
e.gradientMasks(src,{mottle:60,dropout:30,levels:256}).forEach((m,i)=>out[`wear gradient ${i}`]=H(m.result.data));
const sheetPoster={fold:60,torn:40,mottle:25,dropout:15};
out['poster gradient']=H(e.renderGradient(src,{...sheetPoster,foldLayout:'thirds'}).data);
e.gradientMasks(src,{...sheetPoster,levels:5},{left:70,top:50,width:80,height:60}).forEach((m,i)=>out[`poster gradient crop ${i}`]=H(m.result.data));
out['poster cmyk proof']=H(e.renderCmyk(src,e.cmykPreset('Vintage').inks.map(q=>({...q,...sheetPoster,inkSeed:1})),e.cmykPreset('Vintage').black).data);
// v0.6.26-v0.6.28: the torn paper mask, torn proofs on cream and white
// paper, and the coarse Two Color overview.
for(const [torn,inkSeed] of [[40,1],[85,4]])out[`paper tear ${torn} ${inkSeed}`]=H(e.paperTear(src,{torn,inkSeed}));
out['paper tear proof cmyk']=H(e.tearFrame(e.renderCmyk(src,e.cmykPreset('Vintage').inks.map(q=>({...q,torn:70,inkSeed:1})),e.cmykPreset('Vintage').black,{},{hex:'#E8D5AE'}),src,{},{torn:70,inkSeed:1,paper:'#E8D5AE'}).data);
out['paper tear proof crop']=H(e.tearFrame(e.renderPreview(src,{torn:60,inkSeed:2,paper:'#F3E9CC'},{left:150,top:100,width:61,height:57,displayW:244,displayH:228}),src,{left:150,top:100,width:61,height:57},{torn:60,inkSeed:2,paper:'#F3E9CC'}).data);
out['coarse pair']=H(e.renderPair(src,e.pairPreset('Misprint'),{outWidth:70,outHeight:52,coarse:true}).data);
// v0.6.30: Fold Shift on the single screen, CMYK and Gradient Map.
for(const [layout,shift] of [['cross',-18],['thirds',12]])out[`fold shift ${layout} ${shift}`]=H(e.renderMask(src,{fold:80,foldLayout:layout,foldShift:shift,inkSeed:2}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,fold:70,foldShift:20,foldLayout:'vertical'})),100).forEach((m,i)=>out[`fold shift cmyk ${i}`]=H(m.result.data));
out['fold shift gradient']=H(e.renderGradient(src,{fold:75,foldShift:-25,foldLayout:'horizontal'}).data);
// v0.6.38: Sun Fade on the single screen, CMYK and Gradient Map.
for(const [sun,inkSeed] of [[45,1],[100,6]])out[`sun ${sun} ${inkSeed}`]=H(e.renderMask(src,{sun,inkSeed}).data);
e.processMasks(src,e.cmykPreset('Vintage').inks.map(q=>({...q,sun:80,mottle:20})),100).forEach((m,i)=>out[`sun cmyk ${i}`]=H(m.result.data));
out['sun gradient']=H(e.renderGradient(src,{sun:90,torn:30}).data);
// v0.6.43: Two Color shares one sheet seed for the fold, torn edge and sun fade.
out['sheet seed pair']=H(e.renderPair(src,e.pairPreset('Misprint').map((p,i)=>({...p,fold:70,torn:50,sun:60,mottle:30,inkSeed:i?8:3,sheetSeed:3}))).data);
out['sheet seed mask']=H(e.renderMask(src,{fold:65,foldLayout:'thirds',torn:55,sun:75,dropout:20,inkSeed:4,sheetSeed:11}).data);
// v0.6.44: Water Stain alone and with sun fade, on all three modes. These
// eight were recaptured on purpose in v0.6.53, when the rim became a tide line.
for(const [stain,inkSeed] of [[50,2],[100,7]])out[`stain ${stain} ${inkSeed}`]=H(e.renderMask(src,{stain,inkSeed}).data);
out['stain sun']=H(e.renderMask(src,{stain:80,sun:60,inkSeed:5}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,stain:90,fold:30})),100).forEach((m,i)=>out[`stain cmyk ${i}`]=H(m.result.data));
out['stain gradient']=H(e.renderGradient(src,{stain:85,mottle:20}).data);
// v0.6.47: Pin Holes in the ink, the paper mask and the proof.
for(const [pins,inkSeed] of [[40,1],[100,6]])out[`pins ${pins} ${inkSeed}`]=H(e.renderMask(src,{pins,inkSeed}).data);
out['pins paper']=H(e.paperTear(src,{pins:90,torn:40,inkSeed:3}));
out['pins proof']=H(e.tearFrame(e.render(src,{pins:90,inkSeed:3,paper:'#E8D5AE'}),src,{},{pins:90,inkSeed:3,paper:'#E8D5AE'}).data);
e.processMasks(src,e.cmykPreset('Vintage').inks.map(q=>({...q,pins:70})),100).forEach((m,i)=>out[`pins cmyk ${i}`]=H(m.result.data));
out['pins gradient']=H(e.renderGradient(src,{pins:70,fold:30}).data);
// v0.6.50: the crumpled fold layout.
for(const [fold,inkSeed] of [[50,1],[100,9]])out[`crumple ${fold} ${inkSeed}`]=H(e.renderMask(src,{fold,foldLayout:'crumple',inkSeed}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,fold:80,foldLayout:'crumple',foldShift:-10})),100).forEach((m,i)=>out[`crumple cmyk ${i}`]=H(m.result.data));
out['crumple gradient']=H(e.renderGradient(src,{fold:75,foldLayout:'crumple',torn:30}).data);
// v0.6.55: a sheet seed on Gradient Map and CMYK.
out['sheet seed gradient']=H(e.renderGradient(src,{fold:70,torn:40,pins:60,stain:50,sheetSeed:77}).data);
e.processMasks(src,e.cmykPreset('Vintage').inks.map(q=>({...q,fold:60,foldLayout:'crumple',sun:50,sheetSeed:313})),100).forEach((m,i)=>out[`sheet seed cmyk ${i}`]=H(m.result.data));
// v0.6.60: Dog Ear, one corner and two.
for(const [dogEar,inkSeed] of [[50,1],[90,7]])out[`dog ear ${dogEar} ${inkSeed}`]=H(e.renderMask(src,{dogEar,inkSeed}).data);
out['dog ear paper']=H(e.paperTear(src,{dogEar:85,pins:40,torn:30,inkSeed:4}));
out['dog ear proof']=H(e.tearFrame(e.render(src,{dogEar:85,inkSeed:4,paper:'#E8D5AE'}),src,{},{dogEar:85,inkSeed:4,paper:'#E8D5AE'}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,dogEar:75})),100).forEach((m,i)=>out[`dog ear cmyk ${i}`]=H(m.result.data));
out['dog ear gradient']=H(e.renderGradient(src,{dogEar:80,fold:40}).data);
// v0.6.62: Tape Pull, two corners and four.
for(const [tape,inkSeed] of [[40,1],[80,7]])out[`tape ${tape} ${inkSeed}`]=H(e.renderMask(src,{tape,inkSeed}).data);
out['tape fold']=H(e.renderMask(src,{tape:90,fold:60,foldLayout:'crumple',dogEar:50,inkSeed:4}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,tape:75})),100).forEach((m,i)=>out[`tape cmyk ${i}`]=H(m.result.data));
out['tape gradient']=H(e.renderGradient(src,{tape:80,sheetSeed:21}).data);
// v0.6.66: Proof Marks, single, worn and CMYK off register.
for(const [marks,screen] of [[40,'dot'],[90,'solid']])out[`marks ${marks} ${screen}`]=H(e.renderMask(src,{marks,screen}).data);
out['marks worn']=H(e.renderMask(src,{marks:70,tape:60,torn:30,mottle:40,inkSeed:3}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map((q,i)=>({...q,marks:70,offsetX:i===1?3:0})),100).forEach((m,i)=>out[`marks cmyk ${i}`]=H(m.result.data));
// v0.6.67: Proof Marks on Gradient Map.
out['marks gradient']=H(e.renderGradient(src,{marks:70}).data);
out['marks gradient worn']=H(e.renderGradient(src,{marks:50,tape:60,grain:30,sheetSeed:9}).data);
// v0.6.71: Thumbprint, single, CMYK black plate and Gradient Map.
for(const [thumb,inkSeed] of [[40,1],[85,6]])out[`thumb ${thumb} ${inkSeed}`]=H(e.renderMask(src,{thumb,inkSeed}).data);
e.processMasks(src,e.cmykPreset('Classic').inks.map(q=>({...q,thumb:70,marks:40})),100).forEach((m,i)=>out[`thumb cmyk ${i}`]=H(m.result.data));
out['thumb gradient']=H(e.renderGradient(src,{thumb:75,sheetSeed:3}).data);
// v0.6.73: Punch Holes, round and ripped out, through the paper.
for(const [punch,inkSeed] of [[40,1],[100,6]])out[`punch ${punch} ${inkSeed}`]=H(e.renderMask(src,{punch,inkSeed}).data);
out['punch paper']=H(e.paperTear(src,{punch:100,pins:60,torn:30,inkSeed:3}));
out['punch proof']=H(e.tearFrame(e.render(src,{punch:90,inkSeed:3,paper:'#E8D5AE'}),src,{},{punch:90,inkSeed:3,paper:'#E8D5AE'}).data);
e.processMasks(src,e.cmykPreset('Vintage').inks.map(q=>({...q,punch:85})),100).forEach((m,i)=>out[`punch cmyk ${i}`]=H(m.result.data));
out['punch gradient']=H(e.renderGradient(src,{punch:95,dogEar:40,sheetSeed:11}).data);
const file=__dirname+'/fixtures/v06-golden.json';
if(process.argv[2]==='--write'){require('node:fs').writeFileSync(file,JSON.stringify(out,null,1)+'\n');process.exit(0);}
const golden=require(file);
assert.equal(Object.keys(golden).length,Object.keys(out).length);
assert.equal(Object.keys(out).length,218);
assert.deepEqual(out,golden);
console.log('PASS 218 Punch Holes, Thumbprint, Proof Marks, Tape Pull, Dog Ear, Sheet Seed Dice, Crumple, Pin Holes, Water Stain, Sheet Seed, Sun Fade, Fold Shift, Torn Paper, coarse Two Color, Misprint, Vivid, Fold, Torn Edge, Poster, CMYK and Gradient Wear, CMYK and Gradient masks, crops and proofs match their captured hashes byte for byte');
