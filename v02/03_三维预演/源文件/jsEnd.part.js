let origin=0;
let music=el('amb');
const playBtn=el("run"),seek=el('seek');
function step(ms){if(paused)return;let t=music.src&&music.readyState>=2 ? music.currentTime:(ms-origin)*.001;if(t>=LEN-.003||music.ended){hold();draw(LEN-.001);return}draw(t);requestAnimationFrame(step)}
function hold(){paused=true;playBtn.innerText="播放";music.pause()}
function play(){if(!paused){hold();return}if(now>=LEN-.02)draw(0);
 origin=performance.now()-now*1000;paused=false;playBtn.innerText="暂停";if(music.src){music.currentTime=now;music.play().catch(()=>{})}requestAnimationFrame(step)}
playBtn.onclick=canvas.onclick=play;
seek.oninput=()=>{hold();draw(+seek.value)};
el("home").onclick=()=>{hold();draw(0);play()};
el('big').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('playbox').requestFullscreen()};
window.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();play()}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hold();draw(cl(now+(e.key==='ArrowRight'?1:-1)/FPS,0,LEN))}};
window.showTime=t=>{hold();draw(t)};window.stat=()=>{let g=G.getContext();return [g.getError(),G.info.memory.geometries,G.info.memory.textures]};
async function init(){await Promise.all(loadedMaps.map(tex=>tex.image.decode()));draw(0);window.ready=true}
if(loadedMaps.every(z=>z.image))init();else {const waiter=setInterval(()=>{if(loadedMaps.every(z=>z.image)){clearInterval(waiter);init()}},30)}
