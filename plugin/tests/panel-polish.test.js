'use strict';
// What the first Photoshop screenshot of the panel taught (v0.6.181): rows in
// a full column shrink to nothing, a border has one colour, and opacity does
// not dim text. The style sheet keeps clear of all three.
const assert=require('node:assert/strict');
const {fixture,load,html,read}=require('./fixtures/panel');
const css=read('styles.css').replace(/\/\*[^]*?\*\//g,'');
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(r=>[r[1].trim(),r[2]]);
(async()=>{
  assert(rules.some(([name,body])=>name==='div,span,sp-dropdown,sp-textfield,sp-button'&&/^flex-shrink:0;$/.test(body)));
  // The rows of a page never get a share of the height that could shrink.
  const page=html.slice(html.indexOf('id="adjustPage"'),html.indexOf('id="savedDetail"'));
  for(const id of ['screenLine','pairControls','processControls','mapControls','detailBar','solidHint','screenDetail','toneDetail','colorDetail','transferControls','effectDetail','sheetDetail','randomDetail']){
    assert(page.includes('id="'+id+'"'),id);
    for(const [name,body] of rules)if(name.split(',').some(n=>n.trim()==='#'+id))assert(!/(^|;)flex:|flex-shrink:[^0]/.test(body),id);
  }
  console.log('PASS no row on a page can shrink under the buttons it holds');

  for(const [name,body] of rules)assert(!/border-(top|right|bottom|left)/.test(body),name);
  assert.deepEqual(rules.filter(([,body])=>/(^|;)opacity:/.test(body)).map(r=>r[0]),['.styleChip[aria-disabled="true"]']);
  assert(rules.some(([name,body])=>name==='#pageBar .fold[aria-expanded="true"]'&&/background:#/.test(body)));
  console.log('PASS open tabs are filled, borders keep one colour and quiet text has a colour of its own');

  const fields=[...html.matchAll(/<sp-textfield\b[^>]*>/g)].map(m=>m[0]);
  assert(fields.length>200);assert(fields.every(tag=>/ size="s"/.test(tag)));
  const f=fixture({selection:true}),u=f.els;
  assert.match(html,/<div id="fit" class="platePick preset"[^>]*aria-disabled="true"[^>]*>全景</);
  await load(f);
  assert.equal(u.fit.attributes['aria-disabled'],'false');
  u.zoomSlider.value='80';u.zoomSlider.fire('input');assert.notEqual(Number(u.zoomSlider.value),0);
  u.fit.fire('keydown',{key:'Enter'});assert.equal(Number(u.zoomSlider.value),0);
  console.log('PASS number fields are the small size, and Fit works from the mouse and the keyboard');
})().catch(e=>{console.error(e);process.exitCode=1;});
