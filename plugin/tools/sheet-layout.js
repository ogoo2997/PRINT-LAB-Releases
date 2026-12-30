'use strict';

// Only captions use SVG. Each RGB proof is copied unchanged when it already
// has the requested size. Keep the entire picture visible for unusual crops.
const bg='#101115', gold='#ffb744', white='#f7f6f1';
const sans='Arial, Liberation Sans, sans-serif';
const tc='Noto Sans CJK TC, PingFang TC, Microsoft JhengHei, sans-serif';
const mono='DejaVu Sans Mono, Consolas, monospace';

function text(value,x,cy,limit,size,font,colour=white,anchor='start'){
  const str=String(value).replace(/[\x00-\x1f]/g,' ').trim();
  const escaped=str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  // Reserve a little breathing room for different system fonts.
  const em=[...str].reduce((sum,ch)=>sum+(/[A-Z]/.test(ch)?0.8:/[ -~]/.test(ch)?0.6:1.06),0);
  const px=Math.min(size,limit/Math.max(1,em));
  return `<text x="${x}" y="${cy+px*.35}" font-weight="700" font-family="${font}" font-size="${px}"
    fill="${colour}" text-anchor="${anchor}">${escaped}</text>`;
}

function masthead(width,title,font,compact){
  let mark='';
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
    const r=[12,10.7,8.1,5,2.3][Math.abs(x)+Math.abs(y)];
    mark+=`<circle cx="${54+x*24}" cy="${y*24}" r="${r}" fill="${gold}"/>`;
  }
  const logo=`<g transform="translate(63 112) scale(${compact?0.68:1})">${mark}${text('PRINT LAB',148,0,768,118,sans)}</g>`;
  return logo+text(title,width-63,112,width-(compact?815:1100),compact?76:88,font,white,'end');
}

function layout(w,aspect,columns,rows){
  const scaled=n=>Math.max(1,Math.round(n*w/1122));
  const h=Math.max(1,Math.round(w*aspect)),margin=scaled(63),gap=scaled(36),label=scaled(159),top=scaled(225);
  return {w,h,margin,gap,label,top,width:margin*2+w*columns+gap*(columns-1),height:top+rows*(h+label)};
}

async function composeSheet({sharp,tiles,columns=3,tileWidth=480,language='zh',title}){
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  if(!Array.isArray(tiles)||!tiles.length||!positive(columns)||!positive(tileWidth))
    throw Error('宮格需要至少一張圖片，欄數和單格寬度須為正整數。');
  for(const {width,height,data} of tiles){
    if(!positive(width)||!positive(height)||!(data instanceof Uint8Array)||data.length!==width*height*3)
      throw Error('宮格內容須為尺寸正確的 RGB 圖片。');
  }
  columns=Math.min(columns,tiles.length);
  const rows=Math.ceil(tiles.length/columns),english=language==='en',font=english?sans:tc;
  const aspect=Math.min(3,tiles[0].height/tiles[0].width);
  // Bound the raster before allocating it, even for a whole-catalogue sheet.
  let spec=layout(tileWidth,aspect,columns,rows);
  while(spec.width*spec.height>64000000||Math.max(spec.width,spec.height)>32000){
    const ratio=Math.min(32000/spec.width,32000/spec.height,Math.sqrt(64000000/(spec.width*spec.height)));
    spec=layout(Math.floor(spec.w*ratio),aspect,columns,rows);
    if(spec.w<1)throw Error('宮格過大，請減少圖片或欄數。');
  }
  const {w,h,margin,gap,label,top,width,height}=spec;
  const canvas=Buffer.alloc(width*height*3,Buffer.from(bg.slice(1),'hex'));
  function place(data,x,y,tw,th){
    const stride=tw*3;
    for(let r=0;r<th;r++)canvas.set(data.subarray(r*stride,(r+1)*stride),3*((y+r)*width+x));
  }
  // Rasterize one small strip at a time instead of stacking 98 full-size layers.
  async function strip(y,ph,content){
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${ph}"
      viewBox="0 0 ${width*1122/w} ${ph*1122/w}">${content}</svg>`;
    const rgb=await sharp(Buffer.from(svg)).flatten({background:bg}).raw().toBuffer();
    place(rgb,0,y,width,ph);
  }
  await strip(0,top,masthead(width*1122/w,title||(english?'Styles':'風格比較'),font,columns===1));
  let captions='';
  for(const [i,tile] of tiles.entries()){
    const col=i%columns,x=margin+col*(w+gap),y=top+Math.floor(i/columns)*(h+label);
    const raw={width:tile.width,height:tile.height,channels:3};
    const rgb=w===raw.width&&h===raw.height ? tile.data :
      await sharp(tile.data,{raw}).resize(w,h,{fit:'contain',background:bg}).raw().toBuffer();
    place(rgb,x,y,w,h);
    const n=i+(tiles[0].id==='original'?0:1);
    const name=(english?tile.en:tile.name)||tile.id;
    captions+=`<g transform="translate(${x*1122/w} 0)">`+
      text(String(n).padStart(2,'0'),0,74,120,82,mono,n?gold:'#b0b5bf')+
      '<rect x="141" y="40" width="4" height="65" fill="#54565d"/>'+
      text(name,190,74,922,81,font)+'</g>';
    if(col===columns-1||i===tiles.length-1){
      await strip(y+h,label,captions);
      captions='';
    }
  }
  const data=await sharp(canvas,{raw:{width,height,channels:3}}).png().toBuffer();
  return {data,width,height,rows};
}

module.exports={composeSheet};
