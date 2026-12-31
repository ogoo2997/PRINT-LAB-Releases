import {engine as e, effects, fx} from './core.js';

const tiles=new Map();
async function texture({stock,scale,strength}) {
  if (!stock || !strength) return null;
  const s=e.stocks.find(s=>s.id===stock.id);
  if (!s) throw Error('paper');
  if (!tiles.has(s.id)) {
    const response=await fetch(new URL('../plugin/assets/paper/'+s.id+'.bin',import.meta.url));
    if (!response.ok) throw Error('paper');
    const tile=e.paperTile(s,await response.arrayBuffer());
    if (tiles.size>=3) tiles.delete(tiles.keys().next().value);
    tiles.set(s.id,tile);
  }
  return e.paperTexture(tiles.get(s.id),scale,strength);
}
function rgba(rgb) {
  const data=new Uint8ClampedArray(rgb.length/3*4);
  for (let i=0,j=0;i<rgb.length;i+=3,j+=4) {
    data[j]=rgb[i]; data[j+1]=rgb[i+1]; data[j+2]=rgb[i+2]; data[j+3]=255;
  }
  return data;
}
const channel=(hex,k)=>parseInt(hex.slice(k,k+2),16);
function multiply(ink,hex) {
  return '#'+[1,3,5].map(i=>Math.round(channel(ink,i)*channel(hex,i)/255).toString(16).padStart(2,'0')).join('');
}
function maskColor({ink,result}) {
  const data=new Uint8ClampedArray(result.data.length*4);
  const r=channel(ink,1), g=channel(ink,3), b=channel(ink,5);
  for(let i=0,k=0;i<result.data.length;i++,k+=4) {
    data[k]=r; data[k+1]=g; data[k+2]=b; data[k+3]=result.data[i];
  }
  return data;
}
// The Photoshop host crops transparent layers to the ink bounds. Restore
// document coordinates so exported PNGs can be stacked without realigning.
function expand(frame,width,height) {
  const data=new Uint8ClampedArray(width*height*4);
  for (let y=0;y<frame.height;y++) {
    data.set(frame.data.subarray(y*frame.width*4,(y+1)*frame.width*4),
      ((y+frame.top)*width+frame.left)*4);
  }
  return data;
}

export async function print(input,item,output='paper') {
  const {mode,state:s,paper}=item;
  const art=effects.apply(input,fx(item),{tinted:mode==='cmyk',scale:1});
  const {width,height}=art;
  const inks=mode==='cmyk' ? s.inks.map(ink=>({...ink,...s.fold})) : null;
  if (output!=='paper') {
    const plates=()=>inks ? e.processMasks(art,inks,s.black) :
      mode==='gradient' ? e.gradientMasks(art,s) :
      mode==='pair' ? e.renderPairPlates(art,s,false) : [{ink:s.ink,result:e.renderMask(art,s)}];
    if (output==='separate') return plates();
    if (mode==='single') return maskColor(plates()[0]);
    try {
      return expand(mode==='pair' ? e.renderClearPair(art,s) : e.renderClearColor(art,plates()),width,height);
    } catch (error) {
      if (error.message.includes('沒有可輸出的油墨')) return new Uint8ClampedArray(width*height*4);
      throw error;
    }
  }
  // Match plugin/tools/recipe-proof.js including relief, paper tint and worn edges.
  const tex=await texture(paper), hex=paper.hex, sheet={hex,clear:false,texture:tex};
  let frame, tear;
  if (inks) {
    frame=e.renderCmyk(art,inks,s.black,{},sheet); tear=e.settings(inks[0]);
  } else if (mode==='gradient') {
    frame=e.renderGradient(art,s,{},sheet); tear=e.gradientSettings(s);
  } else if (mode==='pair') {
    frame=e.renderPair(art,s,{},hex,tex);
    const [a,b]=s.map(q=>e.settings(q)); tear=b.torn>a.torn?b:a;
  } else {
    const pressed=e.impressTexture(tex,art,s);
    const ink=!pressed && hex!=='#FFFFFF' ? multiply(s.ink,hex) : s.ink;
    frame=e.renderPreview(art,{...s,ink,paper:hex},{},pressed); tear=e.settings(s);
  }
  if (tear.torn || tear.pins || tear.punch || tear.dogEar)
    e.tearFrame(frame,art,{}, {...tear,paper:hex});
  return rgba(frame.data);
}
export {maskColor};
