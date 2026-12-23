const fs=require('fs'),path=require('path');
(async()=>{const {b,pg}=await require('./browser.cjs')();
try{
 let errors=[];pg.on('pageerror',e=>errors.push(e.message));pg.on('console',s=>{if(s.type()==='error')errors.push(s.text().slice(0,200))});
 let [file,mode,...times]=process.argv.slice(2);
 await pg.goto(require('url').pathToFileURL(__dirname+'/view.html').href+'?mode='+mode);
 await pg.waitForFunction('window.ready===true',{timeout:40000});console.log(await pg.evaluate(()=>window.stat()));
 let started=Date.now(),report=[];
 for (let i=0;i<times.length;i++){
  let ts=Number(times[i]);
  let {record,image,flag}=await pg.evaluate(async({ts,mode})=>{
    let record=surveyColony(ts);
    if(mode==='review')await shutter(Math.round(ts*24));else showTime(ts);
    return {record,image:document.querySelector('canvas').toDataURL('image/jpeg',.961).split(',')[1],flag:window.stat()[0]}
  },{ts,mode});
  if(flag||errors.length)throw Error(JSON.stringify([flag,errors]));
  fs.writeFileSync(file+i+'.jpg',Buffer.from(image,'base64'));
  report.push(record);await new Promise(ok=>setTimeout(ok,mode==='review'?980:148))
 }
 fs.writeFileSync(file+'.json',JSON.stringify(report));
 console.log('ms',Date.now()-started,'max length deviation',report.at(-1).maxError,await pg.evaluate(()=>window.stat()))
} finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});