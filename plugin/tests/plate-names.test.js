'use strict';
// v0.6.174: the layer names of single plates say which dots they carry
// (device test WV4, GH4, OD4), and PRINT LAB still knows them as its own.
const assert=require('node:assert/strict');
const {fixture,output,load,wait}=require('./fixtures/panel');
const names=f=>f.state.layers.map(l=>l.name).filter(Boolean);
async function submit(f){await f.els.apply.fire();for(let i=0;i<400&&!/Applied|Error/.test(f.els.status.textContent);i++)await wait(5);assert.match(f.els.status.textContent,/Applied/);}
const num=(f,id,v)=>{f.els[id].value=String(v);f.els[id].fire('change');};
const mode=(f,i)=>{f.els.screenMode.selectedIndex=i;f.els.screenMode.fire('change');};
const {html}=require('./fixtures/panel');
const screens=[...html.match(/id="screenMode"[\s\S]*?<\/sp-dropdown>/)[0].matchAll(/<sp-menu-item[^>]*>([^<]*)</g)].map(m=>m[1]);
const PAIR=screens.findIndex(s=>/Riso/.test(s)),CMYK=screens.findIndex(s=>/CMYK/.test(s));
(async()=>{
  // WV4: Independent and Masked Ink plates end in the shape's name.
  const f=fixture({selection:true});await load(f);
  f.els.dotShape.selectedIndex=10;f.els.dotShape.fire('change');
  output(f.els,2);await submit(f);
  output(f.els,3);await submit(f);
  const inks=names(f).filter(n=>/^Ink /.test(n));
  assert.equal(inks.length,2);inks.forEach((n,i)=>assert.match(n,new RegExp('^Ink 0'+(i+1)+' — #[0-9A-F]{6} Woven$')));
  // A third plate still finds the group and takes the next number.
  f.els.dotShape.selectedIndex=0;f.els.dotShape.fire('change');num(f,'gradientN',50);num(f,'organicN',60);
  await submit(f);
  assert.match(names(f).filter(n=>/^Ink 03/.test(n))[0],/^Ink 03 — #[0-9A-F]{6} G50\/0 Or60$/);
  assert.equal(names(f).filter(n=>n==='PRINT LAB').length,1);
  console.log('PASS shared plates are named after their shape, gradient and organic share, and more plates still join them');

  // They are outputs, never sources.
  const plate=f.state.layers.find(l=>/Woven$/.test(l.name));
  f.state.selected=[plate.layerID];await f.els.load.fire();
  assert.match(f.els.status.textContent+f.els.sourceInfo.textContent,/PRINT LAB 輸出的圖層|避免再次製版|讀取失敗/);
  console.log('PASS a named plate is still refused as a source');

  // OD4 and GH4: editable groups, plate by plate.
  const g=fixture({selection:true});await load(g);mode(g,PAIR);
  num(g,'organicN',60);g.els.plateB.fire();num(g,'organicN',60);
  output(g.els,1);await submit(g);
  assert.deepEqual(names(g).filter(n=>/^Ink /.test(n)).map(n=>/ Or60$/.test(n)),[true,true]);
  const h=fixture({selection:true});await load(h);mode(h,CMYK);
  num(h,'gradientN',50);h.els.plateCopy.fire();
  h.els.processOutput.selectedIndex=[...html.match(/id="processOutput"[\s\S]*?<\/sp-dropdown>/)[0].matchAll(/<sp-menu-item[^>]*>([^<]*)</g)].findIndex(m=>/Editable/.test(m[1]));h.els.processOutput.fire('change');
  await submit(h);
  const plates=names(h).filter(n=>/^[CMYK] · /.test(n));
  assert.equal(plates.length,4);for(const n of plates)assert.match(n,/ G50\/0$/);
  console.log('PASS Two Color and CMYK plates each name their own gradient and organic share');
})().catch(e=>{console.error(e);process.exitCode=1;});
