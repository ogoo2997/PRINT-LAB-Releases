'use strict';
const assert = require('node:assert/strict');

// Model Action Manager indices, including background 0 and both group boundaries.
// A suspended history snapshot covers the layer stack, selection and target layer.
module.exports = function photoshop(options={}) {
  const width=options.width||20, height=options.height||16;
  const first=options.background?0:1;
  const original=options.background?[{layerID:4,name:'Background',layerKind:12,background:true,layerSection:'layerSectionContent'}]:[
    {layerID:1,layerSection:'layerSectionEnd'}, {layerID:2,name:'inside',layerKind:1,layerSection:'layerSectionContent'},
    {layerID:3,layerSection:'layerSectionStart',name:'Original'}
  ];
  const stats={calls:[],commits:[],active:0,allocated:0,disposed:0,encodes:0,reads:0,writes:0,checks:0};
  const state={id:42,history:7,layers:structuredClone(original),selected:options.selected|| (options.background?[4]:[2]),
    selection:options.selection?{left:1,top:2,right:3,bottom:4}:null};
  const initial=structuredClone(state);
  const sample=new Uint8Array([0,127,255,64]);
  let ctx,next=100,snapshot,peak=state.history;
  const last=()=>state.layers.at(-1);
  const byID=id=>state.layers.find(l=>l.layerID===id);
  const active=()=>byID(state.selected.at(-1));
  const processNames=['C · Cyan','M · Magenta','Y · Yellow','K · Black'];
  // v0.6.174: a plate may carry its dot shape, gradient and organic share.
  const bare=name=>typeof name==='string'?name.replace(/(?: (?:Square|Diamond|Ellipse|Cross|Euclid|Ring|Hex|Star|Triangle|Woven|G\d+\/\d+|Or\d+))*$/,''):name;
  function step(key) {
    assert.equal(stats.active,1);
    stats.calls.push(key);
    const at=!options.at||stats.calls.filter(call=>call===key).length===options.at;
    if(at&&options.cancel===key)ctx.isCancelled=true;
    if(at&&options.fail===key)throw Error('mock '+key);
  }
  function image(data,w,h,components) {
    let disposed=false;
    stats.allocated++;
    return {width:w,height:h,components,data,async getData(){
      assert(!disposed);
      return data;
    },dispose(){
      assert(!disposed);
      disposed=true;
      stats.disposed++;
    }};
  }
  const hostControl={
    async suspendHistory({documentID}){
      assert.equal(documentID,state.id);
      assert(!snapshot);
      step('suspend');
      snapshot=structuredClone(state);
      return {id:99};
    },
    async resumeHistory(sid,ok){
      assert.equal(sid.id,99);
      stats.commits.push(ok);
      if(!ok)Object.assign(state,snapshot);
      // Photoshop never hands out a history ID twice, also after an Undo.
      else if(!options.staticHistory)state.history=peak=Math.max(peak,state.history)+1;
      snapshot=null;
      step('resume');
    }
  };
  async function descriptor(d){
    assert.equal(d._options.dialogOptions,'dontDisplay');
    const ref=d._target?.at(-1),prop=d._target?.[0]._property;
    if(d._obj==='get'){
      if(ref._ref==='document'){
        if(prop==='targetLayersIDs'){
          if(options.indicesOnly)return {_obj:'error',result:-25920};
          return {targetLayersIDs:state.selected.map(id=>({_ref:'layer',_id:id}))};
        }
        if(prop==='targetLayers')return {targetLayers:state.selected.map(id=>({_ref:'layer',_index:state.layers.indexOf(byID(id))}))};
        if(prop==='numberOfLayers')return {numberOfLayers:state.layers.length-1+first};
        if(prop==='selection')return state.selection?{selection:state.selection}:{_obj:'error',result:-25920};
        return {documentID:state.id,title:'Test.psd',width,height,mode:{_value:'RGBColor'},depth:8,...(options.resolution?{resolution:{_unit:'densityUnit',_value:options.resolution}}:{})};
      }
      if(ref._ref==='historyState')return options.noHistory?{}:{ID:state.history};
      assert.equal(ref._ref,'layer');
      const layer=ref._index!==undefined?state.layers[ref._index-first]:ref._id!==undefined?byID(ref._id):active();
      assert(layer,'invalid layer reference');
      if(prop==='itemIndex')return {itemIndex:state.layers.indexOf(layer)+1};
      if(!prop&&layer.name==='Paper'&&layer.color){
        const [red,grain,blue]=layer.color;
        return {...layer,adjustment:[{_obj:'solidColorLayer',color:{_obj:'RGBColor',red,grain,blue}}]};
      }
      return prop?{[prop]:layer[prop]}:{...layer};
    }
    assert(snapshot,'mutating action outside history');
    if(d._obj==='selectNoLayers'){
      assert.equal(ref._ref,'layer');
      assert.equal(ref._value,'targetEnum');
      step('selectNoLayers');
      if(!options.ignoreSelectNone)state.selected=[];
      return {};
    }
    if(d._obj==='select'){
      assert.equal(d.makeVisible,false);
      assert(byID(ref._id));
      if(options.ignoreSelectID===ref._id)return {};
      if(d.selectionModifier){
        assert.equal(d.selectionModifier._value,'addToSelection');
        state.selected.push(ref._id);
      }else state.selected=[ref._id];
      return {};
    }
    if(d._obj==='set' && ref._ref==='contentLayer'){
      assert.equal(ref._value,'targetEnum');
      assert.equal(active().name,'Paper');
      assert.equal(active().layerKind,11);
      assert.equal(d.to._obj,'solidColorLayer');
      step('recolor');
      const c=d.to.color;
      if(!options.ignoreRecolor)active().color=[c.red,c.grain,c.blue];
      return {};
    }
    if(d._obj==='set' && ref._ref==='channel'){
      assert.equal(ref._property,'selection');
      assert.equal(d.to._value,'none');
      step('deselect');
      state.selection=null;
      return {};
    }
    if(d._obj==='groupEvent'){
      assert.equal(ref._value,'targetEnum');
      assert.equal(active().name,'Paper Texture');
      assert.equal(state.layers[state.layers.indexOf(active())-1].name,'Paper');
      step('clipTexture');
      if(!options.ignoreClip)active().group=true;
      return {};
    }
    if(d._obj==='set' && ref._ref==='layer'){
      if(d.to.mode&&active().name==='Paper Texture'){
        assert.equal(ref._id,active().layerID);
        assert.equal(d.to.mode._value,'linearLight');
        assert.equal(d.to.opacity._unit,'percentUnit');
        step('textureMode');
        if(!options.ignoreBlend)active().mode={...d.to.mode};
        if(!options.ignoreOpacity)active().opacity=options.percentOpacity?{...d.to.opacity}:Math.round(d.to.opacity._value*255/100);
        return {};
      }
      if(d.to.mode){
        assert.equal(ref._id,active().layerID);
        assert.equal(d.to._obj,'layer');
        assert.deepEqual({...d.to.mode},{_enum:'blendMode',_value:'multiply'});
        if(active().name!=='Colors · 三色'&&!processNames.includes(bare(active().name)))assert.match(bare(active().name),/^Ink( [0-9]{2,} — #[0-9A-F]{6})?$/);
        step('multiply');
        if(!options.ignoreBlend)active().mode={...d.to.mode};
        return {};
      }
      assert.equal(ref._id,last().layerID);
      step('name');
      last().name=d.to.name;
      return {};
    }
    if(d._obj==='delete'){
      assert.equal(active().name,'Paper');
      assert.equal(ref._value,'mask');
      assert.equal(d.apply,false);
      step('removeMask');
      active().hasUserMask=false;
      return {};
    }
    if(d._obj==='mergeLayersNew'){
      // Merge Layers to a new layer: a flat pixel copy above the topmost
      // selected layer, or above a selected group's header.
      assert.equal(d.duplicate,true);
      step('merge');
      // As Photoshop 27.11 answered in the device test (GS3): Merge Layers is
      // not available for one layer alone, only for a group or several.
      if(state.selected.length===1&&(active().layerSection?._value||active().layerSection)!=='layerSectionStart')throw Error('The command "Merge Layers" is not currently available.');
      const top=Math.max(...state.selected.map(id=>state.layers.indexOf(byID(id))));
      const layer={layerID:next++,name:'Merged',layerKind:1,layerSection:'layerSectionContent'};
      state.layers.splice(top+1,0,layer);
      state.selected=[layer.layerID];
      return {};
    }
    if(d._obj==='move'){
      const target=ref._id!==undefined?byID(ref._id):active();
      const i=state.layers.indexOf(target);
      assert(i>=0);
      step('move');
      if(d.to._enum==='ordinal'){
        // Bring Forward: one slot up. From a group's first child this leaves
        // the group, above its header, as in Photoshop.
        assert.equal(d.to._value,'next');
        stats.forward=(stats.forward||0)+1;
        if(!options.ignoreForward&&i<state.layers.length-1)state.layers.splice(i+1,0,...state.layers.splice(i,1));
        return {};
      }
      const to=d.to._index-first;
      assert(to>=0&&to<state.layers.length);
      // Some hosts resolve an index move to the top as the top of the open
      // group, which leaves a first child under the header.
      const header=state.layers[to];
      const stuck=options.stuckInGroup&&to===state.layers.length-1&&i===to-1&&
        (header.layerSection?._value||header.layerSection)==='layerSectionStart';
      if(!options.ignoreMove&&!stuck)state.layers.splice(to,0,...state.layers.splice(i,1));
      return {};
    }
    assert.equal(d._obj,'make');
    const layerID=next++;
    if(ref._ref==='contentLayer'){
      const {name,type}=d.using;
      assert.equal(d.using._obj,'contentLayer');
      assert.equal(type._obj,'solidColorLayer');
      assert.equal(type.color._obj,'RGBColor');
      const append=active()!==last();
      if(append){
        assert.match(active().name,/^(Paper( Texture)?$|Ink [0-9]{2,} — #)/);
        assert.match(name,/^(Paper$|Ink [0-9]{2,} — #)/);
      }
      assert.equal(state.selection,null);
      step(append?'append':name);
      const layer={layerID,name,layerKind:11,layerSection:'layerSectionContent',
        mode:{_value:'normal'},visible:true,
        hasUserMask:!options.noDefaultMask,color:[type.color.red,type.color.grain,type.color.blue]};
      if(options.badType===name)layer.layerKind=1;
      if(append && !options.misplace)state.layers.splice(state.layers.indexOf(active())+1,0,layer);
      else if(!append && options.nested && (active().layerSection?._value||active().layerSection)==='layerSectionStart')state.layers.splice(-1,0,layer);
      else state.layers.push(layer);
      state.selected=[layerID];
      return {layerID:options.wrongID===name?0:layerID};
    }
    if(ref._ref==='layerSection'&&d.using.name==='PRINT LAB — Read'){
      // One layer put into a group of its own, to be merged and rolled back.
      step('wrap');
      assert.equal(d.from._value,'targetEnum');assert.equal(state.selected.length,1);
      const i=state.layers.indexOf(active());
      state.layers.splice(i,1,{layerID:next++,layerSection:{_value:'layerSectionEnd'}},active(),{layerID,layerSection:{_value:'layerSectionStart'},name:d.using.name});
      state.selected=[layerID];
      return {layerSectionStart:layerID};
    }
    if(ref._ref==='layerSection'){
      step('group');
      assert.equal(d.from._value,'targetEnum');
      const count=state.selected.length;
      const cmyk=/^PRINT LAB — CMYK (Classic|Vintage|Graphic|Newsprint|Vivid|Custom)$/.test(d.using.name);
      const labels=state.selected.map(id=>byID(id).name);
      const outer=labels.at(-1)==='Colors · 三色';
      const gradient=d.using.name==='PRINT LAB — Gradient Map'||d.using.name==='Colors · 三色';
      if(d.using.name==='PRINT LAB'){
        assert.equal(count,1);
        assert.match(bare(labels[0]),/^(Paper|Ink [0-9]{2,} — #[0-9A-F]{6})$/);
      }else{
        if(labels[0]==='Paper'){
          labels.shift();
          if(labels[0]==='Paper Texture')labels.shift();
        }
        if(cmyk)assert.deepEqual(labels.map(bare),processNames);
        else if(gradient){
          if(outer){
            assert.equal(d.using.name,'PRINT LAB — Gradient Map');
            assert(count===2||count===3);
          }
          assert.deepEqual(labels,outer?['Colors · 三色']:['Shadows · 暗部','Midtones · 中間調','Highlights · 亮部']);
        }else if(d.using.name==='PRINT LAB — Two Color Riso'){
          assert.equal(labels.length,2);
          for(const [i,label] of labels.entries())assert(label.startsWith('Ink 0'+(i+1)+' — #'));
        }else assert.deepEqual(labels,['Ink']);
      }
      // An inner group is selected by its header. Its end and three
      // color stops also move into the outer group with the paper.
      const size=count+(outer?4:0);
      const members=state.layers.slice(-size);
      const chosen=outer?[...members.slice(0,count-1),members.at(-1)]:members;
      assert.deepEqual(chosen.map(l=>l.layerID),state.selected);
      if(outer&&options.lostStop)members.at(-2).hasUserMask=false;
      if(outer&&options.swapStops)[members[size-2],members[size-3]]=[members[size-3],members[size-2]];
      if(options.wrongOrder)members.reverse();
      state.layers.splice(-size,size,{layerID:next++,layerSection:{_value:'layerSectionEnd'}},...members,
        {layerID,layerSection:{_value:'layerSectionStart'},name:options.rename?'Group 1':d.using.name});
      state.selected=[layerID];
      if(options.missingMask)members.at(-1).hasUserMask=false;
      if(options.lostClip&&members.some(l=>l.name==='Paper Texture'))members.find(l=>l.name==='Paper Texture').group=false;
      return {layerSectionStart:layerID};
    }
    assert.equal(ref._ref,'layer');
    step('pixel');
    const layer={layerID,name:d.using.name,layerKind:1,layerSection:'layerSectionContent'};
    if(options.misplace||!state.selected.length)state.layers.push(layer);
    else if(options.nested && (active().layerSection?._value||active().layerSection)==='layerSectionStart')state.layers.splice(-1,0,layer);
    else state.layers.splice(state.layers.indexOf(active())+1,0,layer);
    state.selected=[layerID];
    return {layerID};
  }
  const imaging={
    async getPixels(o){
      step('read');
      stats.reads++;
      stats.lastRead=o;
      assert.equal(o.applyAlpha,false);
      assert.equal(o.layerID,active().layerID);
      assert.equal(o.documentID,state.id);
      const {data,w,h,n,bounds}=options.pixels||{
        w:width,h:height,n:3,data:new Uint8Array(width*height*3).fill(options.tone??128)
      };
      if(options.afterRead)options.afterRead(state);
      return {level:0,sourceBounds:bounds,imageData:image(data,w,h,n)};
    },
    async getSelection(){
      step('save');
      return {sourceBounds:state.selection,imageData:image(sample,2,2,1)};
    },
    async putSelection(o){
      assert.equal(o.documentID,state.id);
      assert(o.replace);
      assert.equal(o.targetBounds.left,1);
      assert.equal(o.targetBounds.top,2);
      assert.deepEqual(o.imageData.data,sample);
      step('restore');
      state.selection=initial.selection;
    },
    async createImageDataFromBuffer(data,o){
      assert.equal(data.length,o.width*o.height*o.components);
      if(o.components===1){
        assert.equal(o.colorProfile,'Gray Gamma 2.2');
        assert.equal(o.colorSpace,'Grayscale');
        assert.equal(o.chunky,false);
        step('gray');
      }else{
        assert.equal(o.colorSpace,'RGB');
        if(o.components===4){
          assert.equal(o.chunky,true);
          step('rgba');
        }
      }
      return image(data,o.width,o.height,o.components);
    },
    async putLayerMask(o){
      assert(snapshot);
      assert.equal(o.documentID,state.id);
      assert.equal(o.kind,'user');
      assert.equal(o.replace,true);
      assert.equal(o.targetBounds.left,0);
      assert.equal(o.targetBounds.top,0);
      const ink=byID(o.layerID);
      if(!processNames.includes(bare(ink.name))&&!['Shadows · 暗部','Midtones · 中間調','Highlights · 亮部','Paper'].includes(ink.name))assert.match(bare(ink.name),/^Ink( [0-9]{2,} — #[0-9A-F]{6})?$/);
      if(options.unlinked)ink.userMaskLinked=false;
      assert.equal(o.imageData.components,1);
      ink.hasUserMask=true;
      ink.mask=o.imageData.data.slice();
      step('write');
    },
    async getLayerMask(o){
      step('verify');
      assert.equal(o.documentID,state.id);
      assert.equal(o.kind,'user');
      const {left,top,right,bottom}=o.sourceBounds;
      assert.equal(left,0);
      assert.equal(right,width);
      const data=byID(o.layerID).mask.slice(top*width,bottom*width);
      if(options.corrupt)data[0]^=255;
      stats.checks++;
      return {sourceBounds:o.sourceBounds,imageData:image(data,width,bottom-top,1)};
    },
    async putPixels(o){
      assert(snapshot);
      assert.equal(o.layerID,active().layerID);
      if(o.imageData.components===4){
        assert.equal(state.selection,null);
        assert.equal(o.replace,true);
        const {left,top}=o.targetBounds,{width:w,height:h,data}=o.imageData;
        assert(left>=0&&top>=0&&left+w<=width&&top+h<=height);
        assert.equal(data.length,w*h*4);
        step('putRGBA');
        active().rgba=data.slice();
        active().bounds={left:{_value:left},top:{_value:top},right:{_value:left+w},bottom:{_value:top+h}};
        if(options.badBounds)active().bounds.left._value++;
        stats.writes++;
        return;
      }
      assert.equal(o.imageData.components,3);
      stats.writes++;
      if(active().name==='Paper Texture'){
        assert.equal(o.documentID,state.id);
        assert.equal(state.selection,null);
        const {left,top}=o.targetBounds,{width:w,height:h,data}=o.imageData;
        const area=options.textureRect||{left:0,top:0,width,height};
        assert.equal(left,area.left);
        assert.equal(w,area.width);
        assert(top>=area.top&&top+h<=area.top+area.height);
        assert.equal(o.replace,top===area.top);
        if(o.replace)active().texture=new Uint8Array(w*area.height*3);
        else assert.equal(active().bounds.bottom._value,top);
        active().texture.set(data,(top-area.top)*w*3);
        active().bounds={left:{_value:left},top:{_value:area.top},right:{_value:left+w},bottom:{_value:top+h}};
        if(options.badBounds)active().bounds.left._value++;
        step(o.replace?'textureStart':'textureContinue');
        return;
      }
      stats.lastRGB=o.imageData.data;
      step('putPixels');
    },
    async encodeImageData({imageData}){
      step('encode');
      stats.before=stats.preview;stats.preview=imageData.data.slice();
      stats.encodes++;
      (stats.sizes||(stats.sizes=[])).push(imageData.width);
      return 'JPEG';
    }
  };
  const ps={action:{async batchPlay(ds){
    const rows=[];
    for(const d of ds)rows.push(await descriptor(d));
    return rows;
  }},imaging,
    core:{async executeAsModal(fn){
      assert.equal(stats.active++,0,'overlapping modal');
      ctx={isCancelled:false,hostControl};
      try{await fn(ctx);}finally{stats.active--;}
    }}};
  for(const key of ['app','constants'])Object.defineProperty(ps,key,{get(){throw Error('NAPI forbidden');}});
  // The fixture stores rows from bottom to top, including group boundaries.
  function aboveSource(){
    const i=state.layers.indexOf(byID(stats.lastRead.layerID));
    assert(i>=0,'missing source');
    return state.layers[i+1];
  }
  return {ps,stats,state,initial,options,aboveSource};
};
