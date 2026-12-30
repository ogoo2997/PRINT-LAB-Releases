'use strict';
// Render a recipe item the way the panel preview does for its mode: the
// plates on the recipe's paper and stock, then the torn edge through the
// paper. Used by the recipe tests and the proof images.
const fs=require('node:fs'),path=require('node:path');
const stage=require('../engine/effects.js')(),fxOf=(mode,state)=>mode==='pair'?state[0].fx:mode==='cmyk'?state.fold.fx:state.fx;
module.exports=function recipeProof(e,item,src,view={}){
  const stock=item.paper.stock;
  // v0.6.135: the picture effects come first, at the proof's own scale.
  const full=view.width||src.width;
  src=stage.apply(src,fxOf(item.mode,item.state),{tinted:item.mode==='cmyk',scale:Math.max(1,full/(view.outWidth||full))});
  const tile=stock&&item.paper.strength?e.paperTile(stock,fs.readFileSync(path.join(__dirname,'../assets/paper',stock.id+'.bin'))):null;
  const texture=tile?e.paperTexture(tile,item.paper.scale,item.paper.strength):null,hex=item.paper.hex;
  let frame,tear;
  if(item.mode==='cmyk'){
    const inks=item.state.inks.map(ink=>({...ink,...item.state.fold}));
    frame=e.renderCmyk(src,inks,item.state.black,view,{hex,clear:false,texture});
    tear=e.settings(inks[0]);
  }else if(item.mode==='gradient'){
    frame=e.renderGradient(src,item.state,view,{hex,clear:false,texture});
    tear=e.gradientSettings(item.state);
  }else if(item.mode==='pair'){
    frame=e.renderPair(src,item.state,view,hex,texture);
    const [a,b]=item.state.map(q=>e.settings(q));tear=b.torn>a.torn?b:a;
  }else{
    // The panel reliefs the paper from a single plate (v0.6.119 Impression).
    const pressed=e.impressTexture(texture,src,item.state);
    // On a coloured sheet without a stock the panel prints the plate as a
    // Multiply layer does, so the ink takes the colour of the sheet too.
    const byte=(q,i)=>parseInt(q.slice(i,i+2),16),ink=!pressed&&hex!=='#FFFFFF'?'#'+[1,3,5].map(i=>Math.round(byte(item.state.ink,i)*byte(hex,i)/255).toString(16).padStart(2,'0')).join(''):item.state.ink;
    frame=e.renderPreview(src,{...item.state,ink,paper:hex},view,pressed);
    tear=e.settings(item.state);
  }
  if(tear.torn>0||tear.pins>0||tear.punch>0||tear.dogEar>0)
    e.tearFrame(frame,src,view,{torn:tear.torn,pins:tear.pins,punch:tear.punch,dogEar:tear.dogEar,inkSeed:tear.inkSeed,sheetSeed:tear.sheetSeed,wearSize:tear.wearSize,paper:hex});
  return frame;
};
