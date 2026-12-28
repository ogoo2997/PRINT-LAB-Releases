'use strict';
// Development only. Time what the user waits for, in the real panel code with
// a stand-in for Photoshop (v0.6.179). The calculation is real; reading and
// writing the document costs nothing here and must be timed in Photoshop.
//   node tools/speed-bench.js [--root ../old] [--styles neonGlow,oil|all]
//     [--mp 24] [--runs 3] [--do style,slide,zoom,tune,apply] [--json out.json]
// --root times another checkout with the same picture and the same clicks.
//
// style  click a style            -> first picture on screen, final overview
// slide  move a slider one step   -> the same two
// zoom   go to 66 %               -> first and last picture of the part in view
// tune   move a slider there      -> the same two
// apply  Apply, in the style's own output -> first pixels handed to Photoshop
//        --idle 4000 waits that long before the press, as a hand would
const fs=require('node:fs'),path=require('node:path');
const args=process.argv.slice(2),opt=(name,fallback)=>{const i=args.indexOf('--'+name);return i>=0?args[i+1]:fallback;};
const root=path.resolve(opt('root',path.join(__dirname,'..'))),mp=Number(opt('mp',24)),runs=Math.max(1,Number(opt('runs',1))),todo=opt('do','style,slide,zoom,tune,apply').split(',');
const idle=Number(opt('idle',0));
// The sailboat test picture enlarged, with grain and fine grass so that no
// smooth area makes a loop look faster than a photograph would.
function picture(megapixels){
  const w=320,h=213,s=fs.readFileSync(path.join(__dirname,'../docs/style-thumb-source.rgb')),W=Math.round(Math.sqrt(megapixels*1.5e6)),H=Math.round(W/1.5),d=new Uint8Array(3*W*H);
  let r=1;
  for(let y=0,k=0;y<H;y++){
    const v=Math.min(h-1.001,y*(h-1)/(H-1)),j=v|0,g=v-j;
    for(let x=0;x<W;x++,k+=3){
      const u=Math.min(w-1.001,x*(w-1)/(W-1)),i=u|0,f=u-i,o=3*(j*w+i);
      r=Math.imul(r,1103515245)+12345|0;
      const n=((r>>>16&31)-15.5)*.6+6*Math.sin(x*.21+Math.sin(y*.037)*3)*Math.sin(y*.17);
      for(let q=0;q<3;q++){const c=(s[o+q]*(1-f)+s[o+3+q]*f)*(1-g)+(s[o+3*w+q]*(1-f)+s[o+3*w+3+q]*f)*g+n;d[k+q]=c<0?0:c>255?255:c+.5;}
    }
  }
  return {w:W,h:H,n:3,data:d,bounds:{left:0,top:0,right:W,bottom:H}};
}
const {fixture}=require(path.join(root,'tests/fixtures/panel.js'));
const engine=require(path.join(root,'engine/halftone.js')),roll=require(path.join(root,'engine/random.js'))(engine),list=roll.recipeList();
const entry=dir=>({getEntry:async name=>entry(path.join(dir,name)),read:async()=>fs.readFileSync(dir)});
const storage={formats:{binary:1},localFileSystem:{getPluginFolder:async()=>entry(root)}};
const now=()=>Number(process.hrtime.bigint())/1e6,wait=ms=>new Promise(done=>setTimeout(done,ms));
const median=a=>{const s=a.filter(Number.isFinite).sort((p,q)=>p-q);return s.length?s[s.length>>1]:NaN;};
async function main(){
  const pixels=picture(mp),shown=[];
  const f=fixture({storage,width:pixels.w,height:pixels.h,pixels,window:{devicePixelRatio:Number(opt('dpr',1.5))},onImage:el=>setTimeout(()=>{shown.push([now(),el.id]);el.fire('load');},1)}),u=f.els;
  for(const id in u)u[id].id=id;
  // Lightweight stand-ins: a copy of 72 MB per preview would drown the times.
  f.ps.imaging.encodeImageData=async({imageData})=>{f.stats.encodes++;f.stats.preview=imageData.data;return 'J'+f.stats.encodes;};
  u.previewBox.clientWidth=Number(opt('vw',340));u.previewBox.clientHeight=Number(opt('vh',240));
  const state=()=>u.previewState.textContent,ready=()=>state()===''&&/Preview ready|Applied/.test(u.status.textContent);
  async function settled(limit=60000){const t=now();let calm=0;for(;;){await wait(3);if(ready()){if(++calm>=3)return;}else calm=0;if(now()-t>limit)throw Error('no preview: '+u.status.textContent);}}
  const quiet=async()=>{for(let n=shown.length,c=0;c<130;c++){await wait(3);if(shown.length!==n){n=shown.length;c=0;}}};
  // Clock an action: first picture shown after it, and the settled state.
  async function clock(act,kind){
    shown.length=0;const t=now();act();
    if(kind==='detail'){
      for(;;){await wait(1);const hit=shown.find(([,id])=>/^detail/.test(id));if(hit){const first=hit[0]-t;await settled();await quiet();return [first,shown.filter(([,id])=>/^detail/.test(id)).at(-1)[0]-t];}if(now()-t>60000)throw Error('no detail');}
    }
    while(!shown.length){await wait(1);if(now()-t>60000)throw Error('nothing shown: '+u.status.textContent);}
    const first=shown[0][0]-t;await settled();
    const last=shown.filter(([,id])=>/^image/.test(id)).at(-1)[0]-t;
    return [first,last];
  }
  let t=now();await u.load.fire();await settled();
  const out={root:path.basename(root),mp,read:Math.round(now()-t),styles:{}};
  const pick=opt('styles','all'),shard=opt('shard','0/1').split('/').map(Number),wanted=pick==='all'?list.filter((_,i)=>i%shard[1]===shard[0]):list.filter(q=>pick.split(',').includes(q.recipe));
  // One control the style itself uses, so the step is one people make.
  function control(item){
    const fx=roll.fxOf(item.mode,item.state)||{};
    for(const key of Object.keys(fx)){const c=u['fx_'+key];if(typeof fx[key]==='number'&&key!=='size'&&key!=='seed'&&c&&!/^neon$/.test(key))return {key:'fx_'+key,value:fx[key]};}
    return item.mode==='single'||item.mode==='pair'?{key:'contrast'}:item.mode==='cmyk'?{key:'blackGen'}:{key:'mapContrast'};
  }

  for(const q of wanted){
    const i=list.indexOf(q),row={name:q.name},acc={};const add=(k,v)=>(acc[k]||(acc[k]=[])).push(v);
    const c=control(roll.recipeItem(q.recipe));
    const slide=()=>{const el=u[c.key]||u.contrastN;const v=Number(el.value)||0,step=v>50?-3:3;el.value=String(Math.max(1,v+step));el.fire('input');el.fire('change');};
    for(let r=0;r<runs;r++){
      if(todo.includes('style')||r===0){
        // Leave the style first, so a click on it is always a change.
        const other=(i+7)%list.length;if(todo.includes('style')){u['recipe'+other].fire();await settled();await quiet();}
        const [a,b]=await clock(()=>u['recipe'+i].fire());add('style1',a);add('style2',b);await quiet();
      }
      if(todo.includes('slide')){try{const [a,b]=await clock(slide);add('slide1',a);add('slide2',b);await quiet();}catch(e){row.slideNote=e.message.slice(0,60);}}
      if(todo.includes('zoom')||todo.includes('tune')){
        try{
          const [z,z2]=await clock(()=>{u.zoomSlider.value='66';u.zoomSlider.fire('input');},'detail');add('zoom',z);add('zoom2',z2);await quiet();
          if(todo.includes('tune')){const [a,b]=await clock(slide,'detail');add('tune',a);add('tune2',b);await quiet();}
        }catch(e){row.zoomNote=e.message.slice(0,60);}
        u.zoomSlider.value='0';u.zoomSlider.fire('input');await quiet();
      }
      if(todo.includes('apply')){if(idle)await wait(idle);let at=0;const own={};for(const name of ['putPixels','putLayerMask']){own[name]=f.ps.imaging[name];f.ps.imaging[name]=async o=>{at=at||now();return own[name].call(f.ps.imaging,o);};}t=now();await u.apply.fire();Object.assign(f.ps.imaging,own);add('apply',(at||now())-t);add('applyAll',now()-t);if(!/Applied/.test(u.status.textContent))row.applyNote=u.status.textContent.slice(0,80);await settled();}
    }
    for(const k in acc)row[k]=Math.round(median(acc[k]));
    out.styles[q.recipe]=row;
    console.error(q.recipe.padEnd(12),JSON.stringify(row));
  }
  const file=opt('json',null);if(file)fs.writeFileSync(file,JSON.stringify(out,null,1));
  process.exit(0);
}
main().catch(e=>{console.error(e);process.exit(1);});
