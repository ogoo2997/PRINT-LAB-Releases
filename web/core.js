// Load the public plugin's unmodified, dependency-free CommonJS engines as
// separate modules. The same adapter runs in the editor and in the worker.
async function load(path) {
  globalThis.module = {exports: {}};
  try {
    await import('../plugin/engine/' + path + '.js?v=0.6.188');
    return globalThis.module.exports;
  } finally {
    delete globalThis.module;
  }
}
export const engine = await load('halftone');
export const roll = (await load('random'))(engine);
export const effects = (await load('effects'))();
export const plain = () => ({hex:'#FFFFFF', stock:null, scale:100, strength:0});
export const inks = item => item.mode==='cmyk' ? item.state.inks : item.mode==='pair' ? item.state : [item.state];
export const fx = item => roll.fxOf(item.mode,item.state);
export function styleFile(item, zoom) {
  const file = roll.writeStyle(item, {zoom,plugin:'0.6.188'});
  roll.readStyle(file,effects);
  return file;
}

// Equivalent to tools/render-core.js. Ignore invisible RGB when fitting
// the tone curve and keep the original alpha for separations.
export function source({data:rgba,width,height}) {
  const n=width*height, luma=new Uint8Array(n), alpha=new Uint8Array(n), data=new Uint8Array(3*n);
  let visible=false, color=false;
  for (let i=0,j=0,k=0; i<n; i++,j+=3,k+=4) {
    alpha[i]=rgba[k+3];
    if (!alpha[i]) continue;
    visible=true;
    const r=data[j]=rgba[k], g=data[j+1]=rgba[k+1], b=data[j+2]=rgba[k+2];
    if (r!==g || g!==b) color=true;
    luma[i]=Math.round(.2126*r+.7152*g+.0722*b);
  }
  if (!visible) throw Error('empty');
  const result={mode:'layer',width,height,luma,alpha};
  if (color) result.color={left:0,top:0,width,height,data};
  return result;
}
