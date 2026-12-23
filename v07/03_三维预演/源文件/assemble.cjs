const fs=require('fs'),path=require('path'),es=require('esbuild');
const a=process.env.SKY3||__dirname;
const src=["jsInit","jsMaps","jsPlane","jsProxy","jsSpider1","jsSpider2","jsWeb","jsCloud","jsColony","jsStorm","jsImprove","jsMove","jsEnd"].map(k=>fs.readFileSync(k+'.part.js','utf8')).join('\n');fs.writeFileSync('flight.js',src);
const res=es.buildSync({nodePaths:[process.env.NODE_PATH],entryPoints:['flight.js'],bundle:true,minify:true,format:'iife',write:false,target:'chrome118'});
const code=res.outputFiles[0].text;
let amb=fs.existsSync('amb.m4a')?'src="data:audio/mp4;base64,'+fs.readFileSync('amb.m4a').toString('base64')+'"':'';
const maps={env:'云海纵深',face:'头胸与眼群',jet:'双发客机',skin:'前足黑甲',foil:'银翼蒙皮',brow:'主眼周围甲片',limb:'足节反光与刚毛'};
const plate=Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,'data:image/png;base64,'+fs.readFileSync(path.join(a,'材质',v+'.png')).toString('base64')]))
const view=`<!doctype html><html lang="zh"><head><title>第二架 / 群蛛 / 07</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#060b10;display:grid;place-items:center;min-height:100dvh;color:#f1f5f9;font-family:"Segoe UI","Microsoft YaHei UI",sans-serif}
#all{display:flex;flex-direction:column;align-items:center}#playbox{display:grid;place-items:center}canvas{display:block;height:min(85dvh,171vw);width:auto;aspect-ratio:9/16;cursor:pointer}#playbox:fullscreen canvas{height:min(100dvh,177.77vw)}
#tools{width:min(96vw,610px);padding:13px 8px;display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}input{accent-color:#f0cb89;width:98%}output{font:13px Consolas,monospace;letter-spacing:.06em;color:#abc6de}button{font:14px 'Microsoft YaHei UI';border:1px solid #4c6274;color:white;background:#1a2d40;padding:7px 15px;border-radius:4px;cursor:pointer}
#run{background:#c6e3fb;color:#11273a;font-weight:600}button:hover{border-color:white}footer{font-size:12px;display:flex;gap:9px;align-items:center;color:#aac4d4}b{font-weight:400}#big{justify-self:end}@media(max-width:450px){b{display:none}canvas{height:min(84dvh,177vw)}}</style></head>
<body><div id="all"><div id="playbox"><canvas id="pv"></canvas></div><div id="tools"><input type="range" min="0" max="24" step="0.001" id="seek" aria-label="时间"><output id="time"></output>
<footer><button id="run">播放</button><button id="home">重播</button><b>空格暂停　← → 逐帧　·　实时 3D</b></footer><button id="big">全屏</button></div></div><audio preload="auto" id="amb" ${amb}></audio><script>window.plate=JSON.parse(\'${JSON.stringify(plate)}\');${code.replaceAll('</script','<\\/script')}</script></body></html>`;
fs.writeFileSync('view.html',view)
