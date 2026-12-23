const fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{const {b,pg}=await require('./browser.cjs')([1360,900]);try{
 let bad=[];pg.on('pageerror',e=>bad.push(e.message));pg.on('requestfailed',req=>{if(!/ABORTED/.test(req.failure().errorText))bad.push(req.failure().errorText)});
 let file=p=>require('url').pathToFileURL(p).href;
 await pg.goto(file(process.env.SKYART+'/第二架_分镜板.html'));await pg.waitForFunction('document.querySelector("video").duration===20',{timeout:6000});
 for(let W of [390,1360]){await pg.setViewport({width:W,height:900});let test=await pg.evaluate(async()=>{
 let links=[...document.links].filter(a=>!a.getAttribute('href').startsWith('#')&&a.hasAttribute("href")).map(z=>z.getAttribute('href'));
 let ok=Array.from(document.images).filter(x=>x.hasAttribute('src')).every(x=>x.naturalWidth>0);
 document.querySelector('[data-go="16"]')?.click();
 document.querySelector('[data-go="13.8"]').click();
 await new Promise(r=>setTimeout(r,400));let playback=sample.currentTime;sample.pause();
 document.querySelector('[data-index="0"]').click();for(let i=0;i<12;i++)$('next').click();let last=$('bTitle').textContent;
 let modalOver=$('zoom').scrollWidth-$('zoom').clientWidth;$('bye').click();document.querySelector('[data-cue="3"]').click();let title=$('cueTitle').textContent;document.querySelector('[data-index="13"]').click();let ref=$('bTitle').textContent;$('bye').click();
 return {ok,last,modalOver,title,ref,playback,over:document.documentElement.scrollWidth-innerWidth,links}});
 test.broken=test.links.filter(x=>!fs.existsSync(path.join(process.env.SKYART,x)));delete test.links;console.log(test);
 assert(test.broken.length===0&&test.playback>13.8&&test.over<=0&&test.ok&&test.modalOver<=0&&test.title==='云后还有网'&&test.last==='第二架')
 }
 await pg.goto(file(process.env.SKY3+'/第二架_实时视窗.html')); await pg.waitForFunction('window.ready===true',{timeout:7000});await pg.click("#run");await new Promise(r=>setTimeout(r,900));
 console.log(await pg.evaluate(()=>[document.getElementById('amb').duration,document.getElementById('time').textContent,window.stat()]));
 await pg.click("#run");await pg.evaluate(()=>window.showTime(16.45));await pg.keyboard.press("ArrowRight");console.log(await pg.evaluate(()=>[document.getElementById('time').textContent,window.stat(),document.documentElement.scrollWidth-innerWidth]));console.log("Faults:",bad)
}finally{await b.close()}})()