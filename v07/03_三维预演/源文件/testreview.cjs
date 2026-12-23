const p=require('puppeteer-core'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--mute-audio','--disable-background-networking','--disable-extensions','--disable-sync','--disable-background-timer-throttling','--disable-component-update','--no-first-run'],protocolTimeout:120000,defaultViewport:{width:1344,height:820,deviceScaleFactor:1}});
 try{
 const [pg]=await b.pages();const errors=[];
 pg.on('pageerror',e=>errors.push(e.message));pg.on('console',s=>{if(s.type()==='error')errors.push(s.text().slice(0,124))});
 await pg.goto(pathToFileURL(path.join(process.env.SKYART,'第二架_分镜剧本.html')).href);
 await pg.waitForFunction(()=>v.readyState>=2&&document.querySelectorAll('nav img').length===10&&Array.from(document.querySelectorAll('nav img')).every(n=>n.complete&&n.naturalWidth>50),{timeout:15000});
 let data=await pg.evaluate(()=>({length:v.duration,ratio:v.videoWidth/v.videoHeight,initial:scene}));
 let timeline=[];
 for(let i=0;i<10;i++){
  await pg.click('nav button:nth-child('+(i+1)+')');
  await pg.waitForFunction(i=>!v.seeking&&scene===i&&Math.abs(v.currentTime-shots[i].first/24)<.01,{},i);
  timeline.push(await pg.evaluate(()=>({index:scene,frame:Math.round(v.currentTime*24),title:get('h2 span').textContent,length:get('#copy').innerText.length})));
 }
 await pg.keyboard.press('0');await pg.waitForFunction(()=>scene===9&&!v.seeking);await pg.keyboard.press('ArrowRight');await pg.waitForFunction(()=>!v.seeking&&Math.abs(v.currentTime*24-487)<.04);data.step=await pg.evaluate(()=>Math.round(v.currentTime*24));
 await pg.click('#pace');data.speed=await pg.evaluate(()=>v.playbackRate);
 await pg.click('#pace');await pg.click('#pace');await pg.keyboard.press('2');
 await pg.evaluate(()=>{window.eventsSeen=[];v.addEventListener('seeked',()=>window.eventsSeen.push(v.currentTime))});
 await pg.click('#solo');
 await pg.waitForFunction(()=>window.eventsSeen.filter(n=>Math.abs(n-37/24)<.03).length>=2,{timeout:8000});
 data.loop=await pg.evaluate(()=>[scene,repeat,eventsSeen.length]);
 await pg.click('#solo');await pg.click('#play');
 await pg.waitForFunction(()=>v.paused&&repeat===-1);
 await pg.evaluate(()=>{position(465);get('#solo').blur();get('#play').blur()});
 await pg.waitForFunction(()=>!v.seeking&&v.readyState>=2&&scene===8);
 const measure=()=>pg.evaluate(()=>{let f=get('video').getBoundingClientRect(),body=document.documentElement;return {w:innerWidth,h:innerHeight,ow:body.scrollWidth,oh:body.scrollHeight,vw:f.width,vh:f.height,visible:get('#problem').hidden,titles:tiles.length}});
 data.desktop=await measure();
 await pg.screenshot({path:'look.jpg',quality:89,type:'jpeg',fullPage:true});
 await pg.setViewport({width:390,height:844,deviceScaleFactor:1});data.mobile=await measure();
 await pg.screenshot({path:'look2.jpg',quality:89,type:'jpeg',fullPage:true});
 data.stills=await pg.evaluate(()=>Promise.all(shots.map(s=>new Promise((done,bad)=>{
   const still=new Image();still.onload=()=>done([still.naturalWidth,still.naturalHeight]);still.onerror=bad;still.src=s.still;
 }))));
 if(data.stills.some(d=>d[0]!==1080||d[1]!==1920))throw Error("Wrong chapter resolution");
 data.chapters=timeline;data.errors=errors;
 fs.writeFileSync(path.join(process.env.SKYART,'04_制作记录','分镜剧本复核.json'),JSON.stringify(data,null,2));
 console.log(data);if(errors.length||data.mobile.ow>390||data.desktop.ow>1344||data.step!==487||data.speed!==.5||data.loop[1]!==1||Math.abs(data.length-24)>.006||!data.desktop.visible||timeline.some(s=>s.length<40))throw Error('Review test failed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=2})