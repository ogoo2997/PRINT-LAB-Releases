// Run from the repository root with a local HTTP server, Playwright and
// Chromium. Pass a URL to test a staged Pages tree on a different port.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const engine = require('../plugin/engine/halftone');
const roll = require('../plugin/engine/random')(engine);
const proof = require('../plugin/tools/recipe-proof');
const url = process.argv[2] || 'http://127.0.0.1:8017/';
async function compare(page) {
  // Exercise actual network paths and all installed stocks in the browser.
  const {results, styles, paper} = await page.evaluate(async () => {
    const {print} = await import('./web/print.js');
    const {source,roll,engine,styleFile,effects,fx} = await import('./web/core.js');
    const width=132,height=94,data=new Uint8ClampedArray(width*height*4);
    for(let i=0;i<data.length;i+=4) {
      data[i]=i%251; data[i+1]=(i>>4)%255; data[i+2]=255-i%219; data[i+3]=i%17?255:0;
    }
    const src=source({width,height,data}),stats=roll.pictureStats(src);
    const digest=async pixels=>{
      const bytes=await crypto.subtle.digest('SHA-256',pixels);
      return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
    };
    const results=[];
    for(const {id} of roll.recipes){
      const item=roll.fitItem(roll.recipeItem(id),stats);
      styleFile(item,1);
      const pixels=await print(src,item);
      const rgb=pixels.filter((_,i)=>i%4!==3);
      results.push([id,await digest(rgb)]);
      if((await print(src,item,'clear')).length!==data.length)throw Error(id);
      const high=roll.styleVariant(id,()=>.9999);
      high.state=roll.withFx(high.mode,high.state,effects.compact(fx(high)));
      styleFile(high,1);
    }
    const paper=[];
    for(const stock of engine.stocks){
      const item=roll.recipeItem('comic');
      item.paper={hex:'#FFFFFF',scale:100,strength:65,stock};
      paper.push(await digest(await print(src,item)));
    }
    const styles=await fetch('./plugin/styles.json').then(r=>r.json());
    return {results, styles:styles.styles.map(q=>q.id),paper};
  });
  assert.deepEqual(styles,roll.recipes.map(s=>s.id));
  assert.equal(new Set(paper).size,engine.stocks.length);
  const width=132,height=94,n=width*height,data=new Uint8Array(n*3),luma=new Uint8Array(n),alpha=new Uint8Array(n);
  for(let j=0;j<n;j++){
    const i=j*4,k=j*3;
    if(!(i%17))continue;
    data[k]=i%251;data[k+1]=(i>>4)%255;data[k+2]=255-i%219;alpha[j]=255;
    luma[j]=Math.round(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2]);
  }
  const src={mode:'layer',width,height,luma,alpha,color:{left:0,top:0,width,height,data}};
  for (const [id,sha] of results){
    const item=roll.fitItem(roll.recipeItem(id),roll.pictureStats(src));
    assert.equal(createHash('sha256').update(proof(engine,item,src).data).digest('hex'),sha,id);
  }
  console.log('Matched',styles.length,'styles and checked',paper.length,'paper textures');
}
async function checkSvg(page){
  // Isolated 3 x 3 tiles exhaust all binary patterns, including holes and
  // touching corners. Rasterizing pixel paths must exactly recover the mask.
  const matches=await page.evaluate(async()=>{
    const {vectorFile}=await import('./web/vector.js');
    const width=128,height=64,data=new Uint8Array(width*height);
    for(let mask=0;mask<512;mask++){
      for(let bit=0;bit<9;bit++){
        const x=(mask%32)*4+bit%3,y=Math.floor(mask/32)*4+Math.floor(bit/3);
        if(mask&(1<<bit))data[y*width+x]=255;
      }
    }
    data[data.length-1]=255;
    const item={mode:'single',state:{screen:'dither'}};
    const encode=detail=>vectorFile([{ink:'#123ABC',result:{width,height,data}}],item,width,height,false,detail);
    const image=new Image();
    image.src=URL.createObjectURL(encode('auto'));
    try{
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      const rgba=ctx.getImageData(0,0,width,height).data;
      if(!data.every((v,i)=>v===rgba[i*4+3]))return false;
    }finally{URL.revokeObjectURL(image.src)}
    data.fill(64);
    if(!(await encode('auto').text()).includes('<path'))return false;
    try{encode('mono');return false}catch(e){return e.message==='svg-empty'}
  });
  assert(matches,'pixel contours and low-opacity ink');
  await page.click('#tabs [data-tab="adjust"]');
  for(const [mode,count,detail] of [['cmyk',4,'auto'],['pair',2,'mono'],['gradient',3,'fine'],['single',1,'auto']]){
    await page.selectOption('#settings > label:first-of-type select',mode);
    await page.waitForSelector('#export:enabled');
    for(const type of ['paper','clear']){
      await page.click('#export');
      await page.selectOption('#body select:first-of-type',type);
      await page.selectOption('#body select:nth-of-type(2)','svg');
      await page.selectOption('#body select:nth-of-type(3)',detail);
      const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#body .lime')]);
      assert.match(dl.suggestedFilename(),/\.svg$/);
      const svg=require('node:fs').readFileSync(await dl.path(),'utf8');
      const summary=await page.evaluate(text=>{
        const doc=new DOMParser().parseFromString(text,'image/svg+xml');
        return {viewBox:doc.documentElement.getAttribute('viewBox'),paper:!!doc.getElementById('Paper'),
          inks:doc.querySelectorAll('g[fill]').length,hasPaths:!!doc.querySelector('g path'),
          invalid:!!doc.querySelector('parsererror, image, foreignObject, script')};
      },svg);
      assert.deepEqual(summary,{viewBox:'0 0 160 120',paper:type==='paper',inks:count,hasPaths:true,invalid:false},mode);
    }
  }
  console.log('SVG contours and eight layered downloads OK');
}
async function check(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1300,height:830}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',req=>{
      if(req.method()!=='GET' || new URL(req.url()).origin!==new URL(url).origin)errors.push(req.url());
    });
    await page.goto(url+'?lang=zh');
    assert.equal(await page.innerText('nav .studio-link'),'線上編輯器');
    assert.equal(await page.locator('header a[href="#gallery"]').count(),0);
    assert.equal(await page.locator('#gallery').count(),1);
    await page.click('nav .studio-link');
    await page.waitForURL(url+'editor.html?lang=zh');
    const ready=()=>page.waitForSelector('#export:enabled');
    await ready();
    const checkPlugin=async selector=>{
      const entry=page.locator(selector);
      assert(await entry.isVisible());
      assert.equal(await entry.innerText(),'Photoshop 外掛');
      assert.equal(await entry.evaluate(el=>getComputedStyle(el).color),
        await page.locator('#export').evaluate(el=>getComputedStyle(el).backgroundColor));
      await entry.click();
      assert.match(await page.locator('#body a.lime').getAttribute('href'),/\.ccx$/);
      await page.click('#close');
    };
    await checkPlugin('#plugin');
    await compare(page);
    await page.setInputFiles('#imageFile','plugin/assets/styles/comic.png');
    await page.waitForFunction(()=>document.querySelector('#filename').textContent==='comic.png');
    await ready();
    await checkSvg(page);
    for(const lang of ['en','ja','ko','zh']){
      await page.selectOption('#lang',lang);
      assert.equal(await page.innerText('#filename'),'comic.png');
      assert.equal(await page.locator('#grid .card').count(),roll.recipes.length);
    }
    await page.selectOption('#category','pixel');
    const names=new Set();
    for(let i=0;i<5;i++){
      await page.click('#random');await ready();
      names.add(await page.innerText('#name'));
    }
    assert.equal(names.size,5);
    await page.fill('#search','__no_match__');
    assert(await page.isDisabled('#random'));
    await page.fill('#search','');
    await page.click('#undo');await ready();await page.click('#redo');await ready();
    await page.setViewportSize({width:390,height:844});
    await page.click('#more');
    await checkPlugin('#body .pluginLink');
    await page.click('#tabs [data-tab="paper"]');
    assert.equal(await page.locator('.stocks button').count(),engine.stocks.length+1);
    await page.click('.stocks button:nth-child(7)');await ready();
    await page.click('#export');
    await page.selectOption('#body select:first-of-type','separate');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#body .lime')]);
    assert.match(download.suggestedFilename(),/\.zip$/);
    assert.equal(await download.failure(),null);
    await page.goto(url+'gallery.html?lang=ja#gallery');
    await page.waitForURL(url+'?lang=ja#gallery');
    await page.waitForSelector('nav a[href="editor.html?lang=ja"]');
    assert.deepEqual(errors,[]);
    console.log('Editor and gallery OK');
  }finally{await browser.close()}
}
check().catch(err=>{console.error(err);process.exitCode=1});
