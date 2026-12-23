const fs=require('fs'),path=require('path');
(async()=>{const {b,pg}=await require('./browser.cjs')();try{await pg.goto(require('url').pathToFileURL(__dirname+'/view.html').href);await pg.waitForFunction('window.ready===true',{timeout:65000});console.log(await pg.evaluate(()=>window.stat()));let a=Date.now();for(let f of process.argv.slice(2)){
let r=await pg.evaluate(f=>{showTime(+f);return document.querySelector('canvas').toDataURL("image/jpeg",.94).split(',')[1]},f);fs.writeFileSync('q'+f+'.jpg',Buffer.from(r,'base64'))}
console.log('ms',Date.now()-a)}finally{await b.close()}})()