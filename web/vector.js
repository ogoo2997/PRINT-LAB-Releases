// Trace the original, registered ink masks. No bitmap, font, CSS resource
// or external image is needed to open the resulting SVG.
const nextEdge=[
  [],[3,,,0],[1,0],[,3,,1],       // TL=1, TR=2, BR=4, BL=8
  [,2,1],[3,2,1,0],[2,,0],[,,3,2],
  [,,3,2],[2,,0],[1,0,3,2],[,2,1],
  [,3,,1],[1,0],[3,,,0],[]
];
const dx=[0,1,0,-1],dy=[-1,0,1,0];

// March around every boundary, including holes. The exterior of the sheet
// has zero ink. In diagonal cases, keep corner-touching dots separate.
// A closed loop always has a left-to-right crossing into ink on some row.
function trace(data,w,h,threshold,pixel,seen,path){
  seen.fill(0);
  const sample=(x,y)=>x<0||x>=w||y<0||y>=h?0:data[y*w+x];
  const intersect=(position,a,b,max)=>position===0||position===max
    ?position:position-.5+(threshold-a)/(b-a);
  for(let row=0;row<h;row++){
    for(let col=0,i=row*w;col<w;col++,i++){
      if(data[i]<threshold || (col && data[i-1]>=threshold) || seen[i])continue;
      let x=col,y=row,edge=2;
      do {
        if(edge===2)seen[y*w+x]=1;
        const a=sample(x-1,y-1),b=sample(x,y-1),c=sample(x,y),d=sample(x-1,y);
        const code=(a>=threshold?1:0)|(b>=threshold?2:0)|(c>=threshold?4:0)|(d>=threshold?8:0);
        const exit=nextEdge[code][edge];
        if(exit===undefined)throw Error('contour');
        if(pixel){
          // Dithers and pixel art have square corners, even for one-pixel dots.
          if(exit!==(edge^2))path.point(x,y);
        }else{
          if(edge===0)path.point(intersect(x,a,b,w),y-.5);
          if(edge===1)path.point(x+.5,intersect(y,b,c,h));
          if(edge===2)path.point(intersect(x,d,c,w),y+.5);
          if(edge===3)path.point(x-.5,intersect(y,a,d,h));
          if((!x||x===w)&&(!y||y===h))path.point(x,y);
        }
        x+=dx[exit];y+=dy[exit];edge=exit^2;
      }while(x!==col || y!==row || edge!==2);
      path.close();
    }
  }
}

// Write one compound path per density step. Keep only two pending vertices
// while coalescing collinear segments, even on very long contours.
function writer(parts,opacity,budget){
  let chunk='',started=false,count=0,ax,ay,bx,by;
  function emit(command){
    if(--budget.remaining<0)throw Error('svg-complex');
    chunk+=command;
    if(chunk.length>=32768){parts.push(chunk);chunk=''}
  }
  function last(){
    if(ax===bx)emit('V'+by/10);
    else if(ay===by)emit('H'+bx/10);
    else emit('L'+bx/10+' '+by/10);
  }
  return {
    point(x,y){
      const u=Math.round(x*10),v=Math.round(y*10);
      if(!count){ax=u;ay=v;count=1;return}
      if(count===1){
        if(ax===u && ay===v)return;
        bx=u;by=v;count=2;return;
      }
      if((bx-ax)*(v-by)===(by-ay)*(u-bx)){bx=u;by=v;return}
      if(count===2){
        if(!started){
          parts.push('<path fill-opacity="'+opacity+'" d="');
          started=true;
        }
        emit('M'+ax/10+' '+ay/10);
        count++;
      }
      last();ax=bx;ay=by;bx=u;by=v;
    },
    close(){if(count>=3){last();emit('Z')}count=0},
    finish(){if(started)parts.push(chunk+'"/>\n')}
  };
}

function steps(data,kind,detail){
  // Binary masks need only one path even in tonal mode. Use a single
  // interpolated edge for regular screens and steps for continuous tones.
  if(detail==='mono')return 1;
  if(detail==='auto' && !['tone','solid','gradient'].includes(kind) && data.some(v=>v>=128))return 1;
  if(!data.some(v=>v>0 && v<255))return 1;
  return detail==='fine'?16:8;
}

export function vectorFile(plates,item,width,height,paper,detail='auto'){
  const color=value=>{
    if(!/^#[0-9a-f]{6}$/i.test(value))throw Error('ink');
    return value.toUpperCase();
  };
  const parts=['<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" '+
    'width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" style="isolation:isolate">\n'];
  if(paper)parts.push('<rect id="Paper" width="'+width+'" height="'+height+'" fill="'+color(item.paper.hex)+'"/>\n');
  const gradient=item.mode==='gradient';
  // Composite gradient stops normally before printing them on colored stock.
  const tint=gradient && paper && item.paper.hex.toUpperCase()!=='#FFFFFF';
  if(tint)parts.push('<g style="mix-blend-mode:multiply">\n');
  const screens=item.mode==='cmyk'?item.state.inks:item.mode==='pair'?item.state:[item.state];
  const fx=item.mode==='cmyk'?item.state.fold.fx:screens[0].fx;
  const seen=new Uint8Array(width*height);
  // Bound the work handed to the SVG viewer, never truncate a plate.
  const limit=2500000,budget={remaining:limit};
  for(const [i,{ink,result}] of plates.entries()){
    if(result.width!==width||result.height!==height||result.data.length!==width*height)throw Error('mask');
    const kind=gradient?'gradient':screens[i].screen;
    const pixel=!!(fx?.pixel && fx.pixel!=='none') || kind==='dither'||kind==='thermal';
    const name=gradient?['Shadows','Midtones','Highlights'][i]:'Ink-'+(i+1);
    const n=steps(result.data,kind,detail);
    parts.push('<g id="'+name+'" inkscape:groupmode="layer" inkscape:label="'+name+' '+color(ink)+'" fill="'+color(ink)+'" fill-rule="evenodd"'+
      (gradient?'':' style="mix-blend-mode:multiply"')+(pixel?' shape-rendering="crispEdges"':'')+'>\n');
    for(let k=0;k<n;k++){
      // Nested fills combine by source-over. After step k, coverage is
      // (k+1)/n: the new fill covers 1/(n-k) of the remaining blank area.
      const path=writer(parts,Number((1/(n-k)).toFixed(6)),budget);
      trace(result.data,width,height,(k+.5)*255/n,pixel,seen,path);
      path.finish();
    }
    parts.push('</g>\n');
  }
  if(budget.remaining===limit)throw Error('svg-empty');
  if(tint)parts.push('</g>\n');
  parts.push('</svg>\n');
  return new Blob(parts,{type:'image/svg+xml'});
}
