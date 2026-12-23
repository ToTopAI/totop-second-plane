const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const pub=process.env.SKYART||path.resolve(__dirname,'../..');
const stem=path.join(pub,'第二架_24秒');
const script=fs.readFileSync(stem+'剧本.md','utf8').split(/\r?\n---/)[0].replace(/\r/g,'');
const starts=[0,37,55,122,162,201,339,396,452,486,576],favs=[18,49,99,142,182,318,377,435,465,541];
const movie=path.join(pub,'第二架_舷窗版.mp4');
const stills='04_制作记录/镜头定帧';
fs.mkdirSync(path.join(pub,stills),{recursive:true});
const names=['远机','失衡','变焦','舱内','天网','巨蛛','第一架','粘住','挑丝','第二架'];
const pos=f=>String(Math.floor(f*1e6/24)/1e6);
function frameLink(j,id){
 const file=stills+'/'+id+'_'+names[j]+'.jpg';
 execFileSync('ffmpeg',['-v','error','-y','-ss',pos(favs[j]),'-i',movie,'-an','-frames:v','1','-c:v','mjpeg','-q:v','1','-pix_fmt','yuvj444p','-update','1',path.join(pub,file)],{windowsHide:true});
 return './'+file;
}
const preview=(f,w)=>'data:image/jpeg;base64,'+execFileSync('ffmpeg',['-loglevel','error','-ss',pos(f),'-i',path.join(pub,'第二架_舷窗版.mp4'),'-an','-frames:v','1','-filter:v','scale='+w+':-2:flags=lanczos','-q:v','3','-c:v','mjpeg','-f','image2pipe','pipe:1'],{windowsHide:true}).toString('base64');
let data=script.split(/\n### /).slice(1).map((line,j)=>{
 let [head,...p]=line.trim().split(/\n\n+/);
 let [id,title,range]=head.split('　');
 return {id,title,range,text:p.map(s=>'<p>'+s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')+'</p>').join(''),still:frameLink(j,id),first:starts[j],last:starts[j+1],thumb:preview(favs[j],144)}
});
if(data.length!=10||data[9].last!==576)throw Error('Chapter layout invalid');
const html=fs.readFileSync(path.join(__dirname,'review.template.html'),'utf8').replace('__SHOTS__',()=>JSON.stringify(data));
fs.writeFileSync(path.join(pub,'第二架_分镜剧本.html'),html,'utf8');
console.log(data.map(s=>s.title).join(' / '),html.length);