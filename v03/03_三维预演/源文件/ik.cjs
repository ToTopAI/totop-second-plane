(async()=>{let {b,pg}=await require('./browser.cjs')();try{await pg.goto(require('url').pathToFileURL(__dirname+'/view.html').href);await pg.waitForFunction('window.ready===true',{timeout:13000});
 for(let t of [8.3,9.02,9.46,10.13,11.24,11.89,12.58,13.1,13.84,14.53,14.91,15.3,15.73,16.42,17.2,18.45,19.31,20.45]){
 let r=await pg.evaluate((t)=>window.reportPose(t),t);
 console.log(t,r.time,r.leg[1].join(' '),r.ik[1].map(p=>p.map((x,i)=>i<3?Math.round(x):x).join(',')).join(' | '));
 if([13.1,14.91].includes(t))console.log(r.ik[3].map(p=>p.map((x,i)=>i<3?Math.round(x):x).join(',')).join(' | '));
 }
}finally{await b.close()}})()