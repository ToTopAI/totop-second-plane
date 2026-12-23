// Record the film-quality WebGL viewport directly to FFmpeg. Frame data never leaves the machine.
const fs=require('fs'),path=require('path'),url=require('url'),{spawn}=require('child_process'),{once}=require('events');
const {WebSocketServer}=require('ws');
const {randomUUID}=require('crypto');
process.chdir(__dirname);
let lastHeat=0,heatDelay=200,heatPeak=0;
const coolRate=process.env.VIEWPORT_PACE!=='off';
const sampleHeat=()=>new Promise(resolve=>{
 require('child_process').execFile('nvidia-smi',['--query-gpu=temperature.gpu','--format=csv,noheader,nounits'],{windowsHide:true,timeout:3500},
  (err,out)=>resolve(err?null:parseInt(out,10)))});
function nextFrame(sock,frames,count){
 if(!coolRate||frames===count){sock.send('next');return}
 const proceed=async()=>{
   if(Date.now()-lastHeat>1250){
    const t=await sampleHeat();lastHeat=Date.now();
    if(Number.isFinite(t)){
     heatPeak=Math.max(heatPeak,t);
     heatDelay=t>=78?1790:t>=76?1200:t>=74?730:t>=71?552:404;
     if(t>=80){
      lastHeat=0;setTimeout(proceed,4000);return;
     }
    }else heatDelay=445;
   }
   setTimeout(()=>{if(sock.readyState===1)sock.send('next')},heatDelay);
 };
 proceed();
}

(async()=>{
 const name=process.argv[2]||'Window24';
 if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Use a simple take name.');
 const token=randomUUID(),wss=new WebSocketServer({host:'127.0.0.1',port:0,path:'/'+token,maxPayload:1080*1920*4+4,perMessageDeflate:false});
 await once(wss,'listening');
 const endpoint='ws://127.0.0.1:'+wss.address().port+'/'+token;
 const {b,pg}=await require('./browser.cjs')();let pipe,sink,frames=0;
 try{
  await pg.goto(url.pathToFileURL(path.resolve('view.html')).href+'?mode=review');
  await pg.waitForFunction('window.ready===true',{timeout:30000});
  const w=1080,h=1920,count=Number(process.argv[3]||576),start=Number(process.argv[4]||0);
  let argv=['-y','-v','warning','-nostdin','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','24','-i','pipe:0','-ss',String(start/24),'-i','amb.m4a','-map','0:v:0','-map','1:a:0','-t',String(count/24),'-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=limited','-c:v','libx264','-threads','6','-preset','medium','-tune','film','-crf','14.5','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709','-profile:v','high','-level','4.2','-maxrate','40M','-bufsize','70M','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-pix_fmt','yuv420p','-g','48','-force_key_frames',[37/24,55/24,75/24,89/24,113/24,123/24,137/24,156/24,168/24,201/24,240/24,278/24,339/24,396/24,407/24,415/24,432/24,462/24,486/24,492/24,525/24,561/24].map(t=>t-start/24).filter(t=>t>0&&t<count/24).join(',')||'0','-r','24','-fps_mode','cfr','-c:a',...(start?['aac','-b:a','256k','-af','afade=t=in:d=0.064']:['copy']),'-video_track_timescale','24000','-metadata','title=第二架 · 云层之上的蛛网','-movflags','+faststart',name+'.mp4'];
  pipe=spawn('ffmpeg',argv,{stdio:['pipe','ignore','pipe'],windowsHide:true});
  pipe.stderr.on('data',x=>process.stderr.write(x));
  let exited=once(pipe,'close');
  pipe.stdin.on('error',e=>{console.log(e.message);sink?.close()});
  wss.once('connection',sock=>{
   sink=sock;sock.on('error',e=>console.log(e.message));sock.on('message',(bytes,isBinary)=>{
    if(!isBinary||bytes.length!==w*h*4||frames>=count){sock.close();return}
    pipe.stdin.write(bytes,()=>{frames++;nextFrame(sock,frames,count);if(frames%24===0)console.log('Frame',frames,'/',count)})
   })
  });
  let t0=Date.now();
  await pg.exposeFunction('pauseInShutter',async()=>{
   if(!coolRate)return;
   const sleep=delay=>new Promise(done=>setTimeout(done,delay));
   let t=await sampleHeat();
   if(Number.isFinite(t))heatPeak=Math.max(heatPeak,t);
   while(Number.isFinite(t)&&t>=79){
    await sleep(2100);t=await sampleHeat();
    if(Number.isFinite(t))heatPeak=Math.max(heatPeak,t);
   }
   await sleep(t>=76?1220:t>=73?730:t>=71?520:390);
  });
  let report=await pg.evaluate(({endpoint,count,start,w,h})=>new Promise((resolve,reject)=>{
   let socket=new WebSocket(endpoint);socket.binaryType='arraybuffer';
   let cs=document.getElementById('pv'),g=cs.getContext('webgl2',{preserveDrawingBuffer:true});
   let n=0,sub=0,dist={},buf=new Uint8Array(w*h*4),t0=performance.now();
   async function frame(){
    try{
     if(n===count){
      resolve({frameCount:n,phases:sub,samples:dist,gl:window.stat(),source:cs.width+'x'+cs.height,elapsed:+((performance.now()-t0)/1000).toFixed(3)});
      socket.close();return
     }
     let hits=await window.shutter(start+n);sub+=hits;dist[hits]=(dist[hits]||0)+1;
     g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,buf);
     if(g.getError())throw Error('GL readback error on frame '+n);
     socket.send(buf);n++;
    }catch(e){reject(e);socket.close()}
   }
   socket.onerror=()=>reject(Error('Local transfer failed'));socket.onclose=()=>{if(n<count)reject(Error('Stream ended at '+n))};
   socket.onopen=frame;socket.onmessage=frame
  }),{endpoint,count,start,w,h});
  pipe.stdin.end();let [code]=await exited;
  report.ffmpeg=code;if(coolRate)report.paced=true;report.written=frames;report.totalSeconds=(Date.now()-t0)/1000;
  if(code!==0||frames!==count||report.frameCount!==count||report.gl[0])throw Error('Capture check failed '+JSON.stringify(report));
  report.peakSampleC=heatPeak;report.args=argv;console.log(JSON.stringify(report).slice(0,370));
  fs.writeFileSync(name+'-capture.json',JSON.stringify(report,null,2));
 }finally{if(pipe?.exitCode===null)pipe.stdin.end();sink?.terminate();wss.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


