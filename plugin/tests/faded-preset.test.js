'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
// Faded (v0.6.39): a poster left in a shop window. Single screens get it as
// a texture preset; CMYK and Gradient Map as a sheet preset beside Poster.
(async()=>{
  assert.match(html,/id="texturePoster"[^]*?id="textureFaded"[^]*?id="dropout"/);
  for(const pre of ['cmyk','map'])assert.match(html,new RegExp(`id="${pre}Poster"[^<]*</div><div id="${pre}Faded"`));
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  const read=(pre,keys)=>keys.map(k=>u[pre+k+'N'].value).join();
  // FD1: the texture preset sets sun 70, mottle 30, dropout 10 and clears the rest.
  u.texturePoster.fire();u.textureFaded.fire();
  assert.equal(read('',['sun','mottle','dropout','fold','torn','scratch']),'70,30,10,0,0,0');
  assert.equal(u.textureFaded.textContent,'✓ 日曬');assert.doesNotMatch(u.texturePoster.textContent,/✓/);
  u.sunN.value='69';u.sunN.fire('change');assert.doesNotMatch(u.textureFaded.textContent,/✓/);
  u.transferClear.fire();assert.equal(u.sunN.value,'0');
  console.log('PASS Faded sets sun fade 70, mottle 30 and dropout 10, clears the other textures and unmarks when edited');
  // FD2: CMYK and Gradient Map sheet presets set every sheet effect and
  // switch between each other; a second press clears their own.
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  const sheet=pre=>pre==='cmyk'?read('cmyk',['Fold','Torn','Sun','Mottle','Dropout']):read('map',['fold','torn','sun','mottle','dropout']);
  for(const [index,pre] of [[7,'cmyk'],[6,'map']]){
    u.screenMode.selectedIndex=index;u.screenMode.fire('change');
    u[pre+'Faded'].fire();assert.equal(sheet(pre),'0,0,70,30,10');
    assert.equal(u[pre+'Faded'].textContent,'✓ 日曬');assert.equal(u[pre+'Faded'].attributes['aria-pressed'],'true');
    assert.equal(u.sheetToggle.textContent,'紙張 •');
    u[pre+'Poster'].fire();assert.equal(sheet(pre),'60,40,0,25,15');
    assert.doesNotMatch(u[pre+'Faded'].textContent,/✓/);assert.match(u[pre+'Poster'].textContent,/^✓ /);
    u[pre+'Poster'].fire();assert.equal(sheet(pre),'0,0,0,0,0');
    u[pre+'Faded'].fire();u[pre+'Faded'].fire();assert.equal(sheet(pre),'0,0,0,0,0');
  }
  console.log('PASS CMYK and Gradient Map Faded and Poster set every sheet effect, switch between each other and clear on a second press');
})().catch(err=>{console.error(err);process.exitCode=1;});
