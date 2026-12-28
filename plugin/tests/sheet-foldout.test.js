'use strict';
const assert=require('node:assert/strict');
const {fixture,load,html}=require('./fixtures/panel');
// Old Sheet (v0.6.102): one ＋ 舊紙 section in the detail bar serves every
// mode. It is closed by default, shows the current mode's sheet only and
// carries a dot while any of that sheet's effects is on.
(async()=>{
  assert.match(html,/id="detailBar"[^]*?id="transferRow"[^]*?id="sheetToggle"/);
  assert.match(html,/<div id="sheetDetail" class="detailPanel">\s*<div id="paperRow"[^]*?id="paperSwatch"[^]*?id="paperPalette"[^]*?<div id="singleSheet"[^]*?id="fold"[^]*?id="foldShift"[^]*?id="torn"[^]*?id="sun"[^]*?<div id="cmykSheet"[^]*?id="cmykPoster"[^]*?id="cmykFold"[^]*?<div id="mapSheet"[^]*?id="mapPoster"[^]*?id="mapfold"/);
  // No old sheet is left inside the Screen or Ink Texture panels.
  for(const panel of ['screenDetail','transferControls']){
    const start=html.indexOf(`id="${panel}"`),end=html.indexOf('id="sheetDetail"');
    assert(start>=0&&start<end);
    assert.doesNotMatch(html.slice(start,end),/id="(single|cmyk|map)Sheet(Toggle)?"|id="(fold|cmykFold|mapfold)"/);
  }
  const f=fixture({selection:true,pixels:{w:20,h:16,n:3,data:Uint8Array.from({length:960},(_,i)=>i*41%256)}}),u=f.els;
  await load(f);
  const shown=()=>['single','cmyk','map'].filter(pre=>u[pre+'Sheet'].style.display==='block').join();
  u.screenMode.selectedIndex=7;u.screenMode.fire('change');
  assert.equal(u.sheetDetail.style.display,'none');assert.equal(u.sheetToggle.textContent,'紙張');
  u.sheetToggle.fire('keydown',{key:'Enter'});
  assert.equal(u.sheetDetail.style.display,'flex');assert.equal(shown(),'cmyk');assert.equal(u.sheetToggle.textContent,'紙張');
  assert.equal(u.sheetToggle.attributes['aria-expanded'],'true');
  assert.equal(u.screenDetail.style.display,'none');
  u.cmykPoster.fire();assert.equal(u.sheetToggle.textContent,'紙張 •');
  // A second press leaves the group open: a page is never empty (v0.6.178).
  u.sheetToggle.fire();assert.equal(u.sheetDetail.style.display,'flex');assert.equal(u.sheetToggle.textContent,'紙張 •');
  // Styles keep the sheet, and the dot with it.
  u.presetVintage.fire();assert.equal(u.sheetToggle.textContent,'紙張 •');
  // Opening another section closes Old Sheet.
  u.screenToggle.fire();
  assert.equal(u.sheetDetail.style.display,'none');assert.equal(u.screenDetail.style.display,'flex');
  u.screenMode.selectedIndex=6;u.screenMode.fire('change');
  assert.equal(u.sheetToggle.textContent,'紙張');
  u.mapdropoutN.value='10';u.mapdropoutN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.sheetToggle.fire();assert.equal(shown(),'map');
  u.mapdropoutN.value='0';u.mapdropoutN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張');
  console.log('PASS CMYK and Gradient Map keep their sheet in the shared Old Sheet section, with a dot while any is on');
  // Single screens use the same section; mottle alone lights no dot.
  u.sheetToggle.fire();
  u.screenMode.selectedIndex=0;u.screenMode.fire('change');
  assert.equal(u.sheetDetail.style.display,'flex');assert.equal(u.sheetToggle.textContent,'紙張');
  u.mottleN.value='20';u.mottleN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張');
  u.texturePoster.fire();assert.equal(u.sheetToggle.textContent,'紙張 •');
  u.sheetToggle.fire();assert.equal(shown(),'single');assert.equal(u.sheetToggle.attributes['aria-expanded'],'true');
  u.transferClear.fire();assert.equal(u.sheetToggle.textContent,'紙張');
  u.sunN.value='5';u.sunN.fire('change');assert.equal(u.sheetToggle.textContent,'紙張 •');
  // Solid ink still has its Old Sheet.
  assert.equal(u.sheetToggle.style.display,'flex');
  console.log('PASS single screens use the same Old Sheet section, with a dot only for sheet effects');
  // Short labels fit one line on a 270 px panel.
  for(const pre of ['cmyk','map']){
    assert.equal(u[pre+'Poster'].textContent.replace('✓ ',''),'舊海報');
    assert.equal(u[pre+'Faded'].textContent.replace('✓ ',''),'日曬');
  }
  assert.match(html,/id="plateCopy"[^>]*>網版套用全部<\/div>/);assert.match(html,/id="plateSolo"[^>]*>單版預覽<\/div>/);
  console.log('PASS sheet presets, Copy Screen and Solo use short labels');
})().catch(err=>{console.error(err);process.exitCode=1;});
