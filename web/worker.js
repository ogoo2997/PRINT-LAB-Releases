// Register the handler synchronously. Otherwise the first job can arrive
// while the engines are still awaiting their imports.
const ready=Promise.all([import('./print.js'),import('./core.js')]);

let proof;
self.onmessage=async ({data:job})=>{
  try {
    const [{print,maskColor},{roll,source}]=await ready;
    if(job.preview) proof=job.preview;
    const src=job.full ? source(job.full) : proof;
    const item=job.ratio===1 ? job.item : roll.rescale(job.item,job.ratio);
    if(job.vector){
      const {vectorFile}=await import('./vector.js');
      const plates=await print(src,item,'separate');
      const svg=vectorFile(plates,item,src.width,src.height,job.output==='paper',job.vector);
      postMessage({svg});
      return;
    }
    const result=await print(src,item,job.output);
    if(job.output==='separate') {
      // Transfer masks one at a time to limit the number of live RGBA buffers.
      for(let i=0;i<result.length;i++) {
        const pixels=maskColor(result[i]);
        postMessage({index:i,ink:result[i].ink,pixels,last:i===result.length-1},[pixels.buffer]);
      }
    } else postMessage({pixels:result},[result.buffer]);
  } catch(error) {
    postMessage({error:error.message || String(error)});
  }
};
