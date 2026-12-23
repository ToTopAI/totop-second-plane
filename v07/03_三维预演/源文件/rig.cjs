const {pathToFileURL}=require('url'),fs=require('fs');
(async()=>{let {b,pg}=await require('./browser.cjs')();try{
 await pg.goto(pathToFileURL(__dirname+'/view.html').href);
 await pg.waitForFunction('window.ready===true',{timeout:20000});
 const d=await pg.evaluate(()=>window.testLimbs());fs.writeFileSync('limbs.json',JSON.stringify(d,null,2));
 console.log(d.map(({err,step,at,top,when,joint},i)=>[i,err.toPrecision(2),Math.round(step),at,joint,Math.round(top),when]));
 if(!d.every(x=>x.err<.00001))throw Error('Distance exceeded');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=5})
