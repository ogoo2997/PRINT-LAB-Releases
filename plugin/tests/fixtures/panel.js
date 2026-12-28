'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const photoshop=require('./photoshop');
const read=file=>fs.readFileSync(path.join(__dirname,'../..',file),'utf8');
const main=read('main.js'),html=read('index.html');
// A vm context looks every global up through an interceptor, which made pixel
// loops some fifty times slower than in a host. Hand the panel the same
// context's own Math and typed arrays as locals instead (v0.6.134).
const locals='Math,Number,Object,Array,Map,Set,WeakMap,JSON,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int32Array,Float32Array,Float64Array';
const script=new vm.Script('(function('+locals+'){'+main+'\n})('+locals+');',{filename:'main.js'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function fixture(options={}){
  const f=photoshop(options),els={};
  for(const [,id] of html.matchAll(/id="([^"]+)"/g)){
    const handlers={};
    els[id]={style:{},value:'',textContent:'',selectedIndex:0,attributes:{},
      setAttribute(key,value){this.attributes[key]=value;},
      focus(){this.focused=true;},
      addEventListener(event,fn){handlers[event]=fn;},
      removeEventListener(event,fn){if(handlers[event]===fn)delete handlers[event];},
      fire(event='click',payload){return handlers[event]?.(payload);}};
  }
  for(const id of ['image','imageBack','detailImage','detailBack']){
    let src='';
    Object.defineProperty(els[id],'src',{get(){return src;},set(url){
      src=url;
      if(options.onImage)options.onImage(els[id],url);
      else setTimeout(()=>els[id].fire('load'),1);
    }});
  }
  const log=[];
  const context={console:{log:(_,message)=>log.push(message),error(){}},...(options.localStorage?{localStorage:options.localStorage}:{}),...(options.window?{window:options.window}:{}),
    document:{getElementById:id=>els[id]},setTimeout,clearTimeout,
    require(id){
      if(id==='uxp'&&(options.storage||options.uiLocale))return {storage:options.storage,host:{uiLocale:options.uiLocale}};
      assert.equal(id,'photoshop');return f.ps;
    }};
  script.runInNewContext(context);
  return {...f,els,log};
}
function output(ui,index){
  ui.outputMode.selectedIndex=index;
  ui.outputMode.fire('change');
}
async function load(f){
  const encodes=f.stats.encodes;
  await f.els.load.fire();
  for(let i=0;i<100&&!/^06 \/ /.test(f.els.status.textContent);i++)await wait(5);
  assert.match(f.els.status.textContent,/^06 \/ /);
  // A large picture shows a live view first (v0.6.179).
  const drawn=f.stats.encodes-encodes,large=Math.max(f.options.width||20,f.options.height||16)>=640;
  assert(large?drawn>=1&&drawn<=4:drawn===1,'previews drawn on Read: '+drawn);
  assert.equal(f.els.apply.disabled,false);
}
module.exports={fixture,output,load,wait,read,main,html};
