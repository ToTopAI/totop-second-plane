// Capture browser viewport at display refresh. No video generator or offline scene renderer.
const fs=require('fs'),path=require('path');
(async()=>{const stem=process.argv[2]||'take1';
const {b,pg}=await require('./browser.cjs')();
try{await pg.goto(require('url').pathToFileURL(__dirname+'/view.html').href);await pg.waitForFunction('window.ready===true',{timeout:15000});
let report=await pg.evaluate(async()=>{
 const cs=document.getElementById('pv'),fps=24,frames=576,encoded=[],errors=[];
 const enc=new VideoEncoder({output:cc=>{let ab=new Uint8Array(cc.byteLength);cc.copyTo(ab);encoded.push(ab)},error:e=>{errors.push(String(e))}});
 enc.configure({codec:'avc1.4d401f',width:cs.width,height:cs.height,bitrate:12200000,framerate:fps,latencyMode:'realtime',avc:{format:'annexb'}});
 showTime(0); await new Promise(resolve=>setTimeout(resolve,180));
 let wstart=performance.now(),f=0,peak=0,dt=0;
 await new Promise((resolve,reject)=>{
 function record(ms){try{
 if(f===0||ms+1>=wstart+1000*f/fps){
 showTime(f/fps);
 let buf=new VideoFrame(cs,{timestamp:Math.round(f*1000000/fps),duration:Math.round(1e6/fps)});
 enc.encode(buf,{keyFrame:f%48===0});buf.close();peak=Math.max(peak,enc.encodeQueueSize);f++;
 }
 if(f===frames){dt=performance.now()-wstart;return resolve()}
 if(errors.length)reject(errors[0]);else requestAnimationFrame(record)
 }catch(e){reject(e)}}
 requestAnimationFrame(record)});
 await enc.flush();enc.close();
 let blob=new Blob(encoded),bytes=new Uint8Array(await blob.arrayBuffer());window.output=bytes;
 return {frames:f,expected:frames,rate:fps,codec:'AVC1 (WebCodecs canvas)',bytes:bytes.length,packets:encoded.length,seconds:dt/1000,peak,errors,gl:window.stat()}
});console.log(report);if(report.errors.length||report.packets!==576||report.gl[0])throw Error('capture incomplete');
let out=[];for(let s=0;s<report.bytes;s+=1024*512){
 let block=await pg.evaluate(start=>{let n=window.output.slice(start,start+1024*512),z='';for(let k=0;k<n.length;k+=32768)z+=String.fromCharCode(...n.subarray(k,k+32768));return btoa(z)},s);
 out.push(Buffer.from(block,'base64'))
}fs.writeFileSync(stem+'.h264',Buffer.concat(out));fs.writeFileSync(stem+'-log.json',JSON.stringify(report,null,2))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})