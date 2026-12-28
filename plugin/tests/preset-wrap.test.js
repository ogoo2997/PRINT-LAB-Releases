'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'),css=read('styles.css');
// Each preset row holds its own buttons: five Two Color and six CMYK styles.
const row=id=>{const lines=html.slice(html.indexOf('id="'+id+'"')).split('\n');return lines.slice(0,lines.findIndex(l=>/^\s*<\/div>\s*$/.test(l))).join('\n');};
const ids=id=>[...row(id).matchAll(/<div id="([A-Za-z]+)" class="platePick preset"/g)].map(m=>m[1]);
assert.deepEqual(ids('pairPresets'),['pairClassic','pairPop','pairSunset','pairMint','pairMisprint']);
assert.deepEqual(ids('cmykPresets'),['presetClassic','presetVintage','presetGraphic','presetNewsprint','presetVivid','presetCustom']);
// The rows wrap, and each button keeps 50 px for a checked label, so a
// 270 px panel shows two rows instead of clipping "✓ Vintage".
const rule=selector=>{const m=css.match(new RegExp(selector.replace(/[.#]/g,'\\$&')+'\\{([^}]*)\\}'));return m?m[1]:'';};
assert.match(rule('#pairPresets,#cmykPresets'),/flex-wrap:wrap/);
const button=rule('#pairPresets .preset,#cmykPresets .preset');
assert.match(button,/flex:1 0 auto/);assert.match(button,/min-width:50px/);
// It comes after the older single-row rules, so it wins at equal specificity.
assert(css.indexOf('#pairPresets .preset,#cmykPresets .preset')>css.indexOf('#processSettings .preset{'));
assert(css.indexOf('#pairPresets .preset,#cmykPresets .preset')>css.indexOf('#pairPresets .platePick{'));
console.log('PASS five Two Color and six CMYK style buttons sit in wrapping rows with room for a checked label');
