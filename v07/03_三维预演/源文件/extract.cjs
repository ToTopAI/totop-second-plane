const fs=require("fs"),es=require("esbuild"),path=require("path");
let source=fs.readFileSync("flight.js","utf8")+"\n"+fs.readFileSync("export_layout.js","utf8");
let code=es.buildSync({nodePaths:[path.resolve(path.dirname(require.resolve('three')),'..','..')],stdin:{contents:source,resolveDir:__dirname},bundle:true,minify:true,format:'iife',write:false,target:"chrome118"}).outputFiles[0].text;
let html=fs.readFileSync('view.html','utf8'),from=html.indexOf("');",html.indexOf('window.plate='))+3;
if(from<8)throw Error('No plate declaration');
fs.writeFileSync('dataonly.html',html.slice(0,from)+code.replaceAll('</script','<\\/script')+'</script></body></html>');
(async()=>{let {b,pg}=await require('./browser.cjs')();try{
 await pg.goto(require('url').pathToFileURL(__dirname+'/dataonly.html').href);await pg.waitForFunction('window.ready===true',{timeout:40000});
 let z=await pg.evaluate(async()=>{let r=await window.collectLayout();r[5]=r[5].map(q=>q.name);return r});
 console.log(z);let src='';for(let i=0;i<z[3];i+=524288)src+=await pg.evaluate(n=>window.X_data.slice(n,n+524288),i);
 let d=JSON.parse(src);console.log(d.curves.map(q=>[q.name,q.count,q.keys[0][2].length]));fs.writeFileSync('layout.json',src);
}finally{await b.close()}})()