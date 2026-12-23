const {pathToFileURL}=require('url'),path=require('path'),fs=require('fs');
(async()=>{
let {b,pg}=await require('./browser.cjs')();
try{
 const e=[];pg.on('pageerror',m=>e.push(m.message));pg.on('console',m=>{if(m.type()==='error')e.push(m.text())});
 const file=path.resolve(process.env.SKY3,'第二架_实时预演.html');
 await pg.goto(pathToFileURL(file).href);await pg.waitForFunction(()=>window.ready===true&&document.querySelector('#amb').readyState>=2,{timeout:20000});
 let q=await pg.evaluate(async()=>{
  let d={clock:document.querySelector('#amb').duration,wh:[document.querySelector('#pv').width,document.querySelector('#pv').height],status:window.stat(),tests:[]};
  for(let i of [1,37,47,55,68,83,102,121,124,131,137,146,156,162,181,202,233,312,346,378,407,415,427,438,455,463,486,492,532,558,568]){
    showTime(i/24);let r=reportPose(i/24),vec=r.ik[1][3];await new Promise(f=>setTimeout(f,460));
    d.tests.push({index:i,eye:r.eye.slice(0,3),near:r.ag.slice(0,3),gl:window.stat()[0]});
  }
  showTime(22.77);return d
 });
 await pg.keyboard.press('ArrowRight');q.afterKey=await pg.evaluate(()=>+document.querySelector('#seek').value);
 await pg.evaluate(()=>document.querySelector('#run').click());
 await pg.waitForFunction(()=>document.querySelector('#amb').currentTime>23.04,{timeout:12000});q.playTo=await pg.evaluate(()=>{document.querySelector('#run').click();return document.querySelector('#amb').currentTime});
 q.errors=e;console.log(JSON.stringify(q));
 fs.writeFileSync(path.resolve(process.env.SKYART,'04_制作记录','交互预演复核.json'),JSON.stringify(q,null,2));
 if(e.length||q.tests.some(v=>v.gl!==0)||Math.abs(q.clock-24)>.02||q.afterKey<=22.77||q.playTo<23)throw Error('Standalone test failed');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})