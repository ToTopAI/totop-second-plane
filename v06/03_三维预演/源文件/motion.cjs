const path=require('path'),url=require('url'),fs=require('fs');
(async()=>{
 const {b,pg}=await require('./browser.cjs')();
 try{
  const errors=[];
  pg.on('pageerror',a=>errors.push(a.message));
  pg.on('console',a=>{if(a.type()==='error')errors.push(a.text().slice(0,150))});
  await pg.goto(url.pathToFileURL(path.join(__dirname,'view.html')).href+'?mode=review');
  await pg.waitForFunction('window.ready===true',{timeout:20000});
  const r=await pg.evaluate(()=>window.motionAudit());if(errors.length)throw Error('webGL: '+errors.join('\n'));
  if(r.data.length!==576)throw Error('audit missing frames');
  const stats=(a,b,key)=>{
    const d=r.data.slice(a,b+1).map(x=>x[key]);return {frames:[a,b],min:Math.min(...d),max:Math.max(...d),spread:Math.max(...d)/Math.min(...d)-1}
  };
  const gap=(a,b)=>Math.min(...r.data.slice(a,b+1).map(z=>Math.hypot(z.p[0]-z.q[0],z.p[1]-z.q[1])));
  const summary={frames:r.data.length,count:r.maxCount,geometries:r.geometries,firstPull:stats(201,392,'hb'),near:stats(462,570,'ha'),far:stats(462,570,'hn'),seated:stats(462,570,'rclose').max,screenGap:gap(449,484)};
  console.log(JSON.stringify(summary,null,1));
  fs.writeFileSync('motion-proof.json',JSON.stringify({summary,...r}));
  if(summary.seated>.006||summary.near.spread>.06||summary.firstPull.spread>.115||summary.far.spread>.06||summary.screenGap<99)throw Error('Timing/contact regression');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2})