let shiver=(t,at,f=62,fall=5)=>t<at?0:sin((t-at)*f)*Math.exp((at-t)*fall);
let events=[0,2.2,6.3,8.15,11.55,13.5,15.4,17.46,19.78];
function pose(t){
 cueU.value=t;let lift=ss(11.7,13.61,t),wingLift=ss(11.64,12.16,t),roll=ss(11.89,13.75,t);
 let shock=shiver(t,11.89),wave=shiver(t,13.78,69,4.1),snap=shiver(t,17.76,58,3.65),push=ss(17.74,19.22,t);
 B.position.copy(kv(t,[[0,-.45,-25.4,-105],[3.35,0,-25,-104],[7.2,.22,-24.81,-104],[8.18,.54,-25.96,-104],[11.85,.7,-26,-104],[13.55,-4.6,2.8,-83],[14.94,-10.4,13.9,-87],[16.35,-14.4,36.7,-89],[19.91,-36,62,-104]]));
 B.rotation.order="YXZ";B.rotation.set(.31+roll*.234+.016*sin(1.6*t),-.54+.34*roll+.022*sin(1.32*t),.025+.018*sin(t*1.38)+roll*.637+.014*shock);
 Bwing[1].rotation.z=.003*cos(3.7*t)+.143*wingLift-.071*lift+.018*shiver(t,11.905,25,3);
 Bwing[0].rotation.z=-.024*wingLift+.018*shiver(t,12.38,17,2.2);
 wingA.rotation.z=.002*sin(t*5.3)-.002+wave*.011+ss(13.7,14.38,t)*.019+.008*shiver(t,16.47,63,6)+.037*ss(16.63,17.43,t)+ss(17.47,17.81,t)*.139+.121*ss(17.93,18.89,t)+snap*.022;
 wingA.position.y=-3.55+.014*sin(t*2.84)+.011*sin(t*1.52)+.048*wave-.22*push;
 walk(t);stage.updateMatrixWorld(true);spiderLinks(t);wind(t);
 cam.fov=k(t,[[0,56],[2.28,54],[5.69,67],[10.6,67.4],[11.7,66.2],[13.92,64],[15.67,59.7],[17.52,61.8],[18.9,64.3],[20,61.2]]);
 let pitch=k(t,[[0,-10.2],[2.36,-8.1],[5.97,-1.1],[10.6,-.28],[11.7,-1],[13.76,4.15],[15.63,-17.5],[16.32,-16.9],[17.45,-14.8],[17.86,-18.7],[19.22,.92],[20,2.06]]);
 let yaw=k(t,[[0,-2.5],[3,0],[8,0],[11,-.6],[13.57,1.77],[15.56,-6.22],[16.74,-6.55],[17.7,-7.7],[19.6,-5.9]]);
 let bank=k(t,[[0,-2.2],[3,-.68],[5,0],[12,.22],[13.92,2],[15.64,-1],[17.52,-1.83],[18.62,10.5],[19.92,5.2]]);
 let micro=.035*sin(8.8*t)+.017*sin(17.3*t)+.117*sin(1.26*t)+.024*sin(3.04*t);
 cam.rotation.set(R*(pitch+micro+.34*shock+.66*wave+1.26*snap),R*(yaw+.4*micro+.14*wave),R*(bank+.07*sin(2.29*t)+.54*wave+snap*1.9),'YXZ');
 cam.position.set(.036*sin(t*2.31)+.043*wave+.19*snap,.043*cos(t*1.69)+.11*snap,.065*sin(t*1.3));
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 back.position.x=-1.92*t;back.position.y=16+cos(t*.35)*2.12;
 let power=(.26+.64*ss(2.06,5.66,t))*(1-.66*ss(6.34,8.71,t))*(1-.9*ss(15.8,18.42,t));
 let dark=.245*ss(6.06,9.3,t)+.522*ss(15.24,17.27,t)-.117*ss(18.69,19.5,t);
 key.intensity=3.58+.44*power-.92*dark;fill.intensity=.77-.4*dark;hemi.intensity=1.3-.58*dark;
 knotMat.color.setScalar(.80-.64*dark);alu.color.setRGB(.46,.568,.676).multiplyScalar(1-.54*dark);
 threadU.time.value=t;P.time.value=t;P.power.value=power;P.shade.value=dark;P.push.value=abs(snap)*.44;
 P.blackout.value=t>=19.792?1:0;
 let sun=sunV.clone().multiplyScalar(1011).project(cam);P.sun.value.set(sun.x*.5+.5,sun.y*.5+.5);
 let pulse=(at,d,w=1)=>w*Math.exp(-Math.pow((t-at)/d,2)),place=(val,pos,energy)=>{pos.project(cam);val.value.set(pos.x*.5+.5,pos.y*.5+.5,energy)};
 let blink=pulse(1.26,.18,.41)+pulse(5.17,.3,.13)+pulse(13.81,.13,1.7)+pulse(17.51,.078,.68);
 place(P.spark,world(aTip),blink);
 let glintPos=world(bTip),en=pulse(2.32,.17,.63)+pulse(4.66,.19,.47)+pulse(11.76,.158,1.04);
 if(t>12.69&&t<13.91){en+=pulse(13.28,.46,1.3);glintPos=world(bNose).lerp(world(aTip),cl((t-12.69)/1.12))}
 place(P.sheen,glintPos,en);
 eyeUniform.glint.value=ss(17.9,19.13,t);eyeUniform.dark.value=dark;
}
function draw(t){
 now=t;pose(t);G.setRenderTarget(RT);G.render(sc,cam);G.setRenderTarget(null);G.render(cinema,flatCam);
 el('seek').value=t;el('time').textContent=t.toFixed(2).padStart(5,'0')+' / 20.00';
}
