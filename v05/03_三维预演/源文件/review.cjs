const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const pub=process.env.SKYART||path.resolve(__dirname,'../..');
const stem=path.join(pub,'第二架_24秒');
const script=fs.readFileSync(stem+'剧本.md','utf8').split(/\r?\n---/)[0].replace(/\r/g,'');
const starts=[0,37,68,108,201,339,396,486,576],favs=[27,56,74,144,313,375,465,558];
const preview=(f,w)=>'data:image/jpeg;base64,'+execFileSync('ffmpeg',['-loglevel','error','-ss',String((f+.002)/24),'-i',stem+'_修订版.mp4','-an','-frames:v','1','-filter:v','scale='+w+':-2:flags=lanczos','-q:v','3','-c:v','mjpeg','-f','image2pipe','pipe:1'],{windowsHide:true}).toString('base64');
let data=script.split(/\n### /).slice(1).map((line,j)=>{
 let [head,...p]=line.trim().split(/\n\n+/);
 let [id,title,range]=head.split('　');
 return {id,title,range,text:p.map(s=>'<p>'+s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')+'</p>').join(''),first:starts[j],last:starts[j+1],thumb:preview(favs[j],144)}
});
if(data.length!=8||data[7].last!==576)throw Error('Chapter layout invalid');
const html=fs.readFileSync(path.join(__dirname,'review.template.html'),'utf8').replace('__SHOTS__',()=>JSON.stringify(data));
fs.writeFileSync(path.join(pub,'第二架_分镜剧本.html'),html,'utf8');
console.log(data.map(s=>s.title).join(' / '),html.length);