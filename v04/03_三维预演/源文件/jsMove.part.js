let shiver=(t,at,f=62,fall=5)=>t<at?0:sin((t-at)*f)*Math.exp((at-t)*fall);
const performanceTime=[[0,0],[0.74,0.938],[2.125,1.887],[4.125,3.42],[5.619,5.03],[8.333,7.378],[9,7.995],[10.25,9.42],[11.58,10.465],[12.91,11.124],[14.125,11.64],[14.375,11.89],[16.22,13.5],[16.5,13.78],[18.25,15.48],[19.25,16.46],[20.25,17.49],[20.5,17.76],[21.52,18.613],[22.25,19.07],[23.7916666667,19.802],[24,20]];
const isInsert=(s)=>s>=51/24&&s<99/24;
const storyTime=(s)=>spline(s,performanceTime);
const bell=(s,a,b)=>Math.exp(-1*((s-a)/b)**2);
let events=[0,51/24,99/24,6.2,8.33,11.58,14.125,16.5,19.25,20.5,23.79];
function pose(clock){
 let t=storyTime(clock),insert=isInsert(clock),entry=clock<51/24;
 P.macro.value=insert?1.:0.;P.tstamp.value=clock;
 
 cueU.value=t;threadU.time.value=t;let lift=ss(11.7,13.61,t),wingLift=ss(11.64,12.16,t),roll=ss(11.89,13.75,t);
 let shock=shiver(t,11.89),wave=shiver(t,13.78,69,4.1),snap=shiver(t,17.76,58,3.65),push=ss(17.74,19.22,t);
 B.position.copy(kv(t,[[0,-3.84,-14.78,-87.4],[3.35,-.54,-12.95,-85.1],[7.22,.74,-5.65,-81.7],[8.31,1.49,-7.2,-81],[11.85,2.4,-6.95,-80.1],[12.181,2.12,-4.031,-80.6],[13.28,-1.94,12.76,-82.16],[13.91,-3.5,14.75,-82.7],[14.98,-8.4,20.19,-84],[16.4,-14.4,35.68,-88],[19.97,-35,66,-94]]));
 let pendulum=ss(7.44,8.11,t)*(1.-ss(11.41,12.34,t));
 let bankPull=.113*pendulum*sin((t-7.94)*2.05)*Math.exp(-Math.max(0,t-8.051)*.22);
 B.position.x+=pendulum*(.939*sin((t-8.62)*2.13)-.49)+bankPull*1.34;
 B.position.y+=pendulum*(-.55*cos((t-8.36)*2.07))-bankPull*7.39;
 B.rotation.order="YXZ";B.rotation.set(.042*roll+.009*sin(1.43*t),-.023+.099*roll+.009*sin(1.2*t),.048+.019*sin(1.02*t)+.071*ss(4.,10.8,t)+roll*.552+.019*shock+bankPull+.044*ss(7.87,8.44,t)-.028*ss(8.4,9.72,t));
 Bwing[1].rotation.z=.003*cos(3.7*t)+.02*shiver(t,3.1,22.3,5.)+.023*shiver(t,7.937,27.4,4.6)+.056*ss(11.21,11.64,t)+.059*wingLift-.084*lift+.018*shiver(t,11.905,25,3);
 Bwing[0].rotation.z=-.024*wingLift+.018*shiver(t,12.38,17,2.2);
 wingA.rotation.z=.002*sin(t*5.3)-.002+wave*.011+ss(13.7,14.38,t)*.045+.008*shiver(t,16.47,63,6)+.037*ss(16.63,17.43,t)+ss(17.47,17.81,t)*.139+.121*ss(17.93,18.89,t)+snap*.022;
 wingA.position.y=-3.92+.014*sin(t*2.84)+.011*sin(t*1.52)+.048*wave-.22*push;
 walk(t);stage.updateMatrixWorld(true);
 // Enforce the measured free span of the loaded strands. The root follows last.
 if(t>11.68&&t<14.42){
   let q=world(frontTip).sub(world(bTip));
   let loaded=ss(11.68,11.955,t)*(1-ss(13.49,14.42,t));
   let dist=22.42+.24*Math.sin((t-11.77)*13.4)*Math.exp(-Math.max(.0,t-12.)*2.75);
   let vert=qrt(Math.max(46.,dist*dist-q.x*q.x-q.z*q.z));
   let pressure=(q.y-vert);
   B.position.y+=(.5*pressure+.5*qrt(.4+pressure*pressure))*loaded;
   B.updateMatrixWorld(true);
 }
 spiderLinks(t);placeOptics(t);wind(t);

 let fov=k(t,[[0,48.5],[.78,48.72],[1.89,49.17],[3.41,54.54],[5.81,64.76],[6.15,64.45],[7.3,60.17],[8.05,56.5],[8.45,58],[9.6,63.4],[10.98,67.7],[11.68,65.88],[12.81,63.81],[13.72,61.05],[15.53,56.5],[16.41,56.1],[17.4,58.98],[17.94,65.2],[18.6,64.8],[20,61.35]]);
 let pitch=k(t,[[0,-12.91],[.77,-9.95],[1.93,-7.86],[3.4,-4.27],[5.11,2.57],[6.29,5.71],[6.7,4.5],[7.36,.21],[7.99,-5.94],[8.37,-6.64],[9.36,3.92],[10.29,3.18],[11.7,-.336],[12.48,-.47],[13.65,7.5],[13.85,7.26],[14.18,2.47],[14.92,-13.72],[15.46,-18.44],[15.94,-17.01],[16.33,-16.21],[17.45,-14.22],[17.77,-17.69],[18.04,-17.03],[18.7,4.29],[19.27,5.46],[20,3.83]]);
 let yaw=k(t,[[0,1.3],[1.87,2.26],[3.41,-2.32],[5.56,-1.69],[7.24,-3.76],[8.31,-5.69],[8.78,-5.16],[9.89,-1.76],[10.62,-.37],[11.48,-.31],[12.26,-1.76],[13.67,1.02],[14.48,.28],[15.61,-5.05],[16.3,-3.94],[17.1,-4.61],[17.73,-7.85],[19.52,-3.55],[20,-4.11]]);
 let bank=k(t,[[0,-4.2],[.81,-3.68],[1.94,-2.34],[3.41,-1.56],[5.29,-.48],[6.52,-.017],[7.8,-1.43],[8.4,-1.97],[10.51,.248],[12,.45],[13.65,3.26],[14.66,1.61],[15.4,-1.91],[16.73,-.32],[17.52,-1.836],[18.59,8.92],[19.33,3.39],[20,1.61]]);
 let swayR=.076*sin(4.92*clock+1.24)+.041*sin(10.33*clock)+.034*sin(15.64*clock+.141);
 let swayP=.129*cos(2.04*clock+.72)+.041*sin(7.13*clock)+.016*cos(15.8*clock)+.007*cos(26.71*clock);
 let swayY=.161*sin(1.56*clock-.97)+.046*sin(5.13*clock+.7)+.021*sin(13.4*clock)+.014*sin(22.7*clock);
 if(insert){
  fov=k(clock,[[2.125,24.3],[2.97,22.15],[4.125,22.97]]);
  pitch=k(clock,[[2.125,-14.83],[2.72,-13.83],[3.18,-12.16],[4.125,-8.25]]);
  yaw=k(clock,[[2.125,7.41],[2.91,6.69],[3.23,4.98],[4.125,-2.84]]);
  bank=k(clock,[[2.125,1.01],[3.38,.18],[4.125,-1.58]]);
  swayP*=.74;swayY*=.8;
 }
 cam.fov=fov;
 let recede=bell(t,13.88,.085),yank=bell(t,17.77,.08);
 let trem=.138*shiver(t,7.97,27.4,5.1)+.081*shiver(t,3.01,34.6,4.7)+.12*shiver(t,11.92,26.,5.7);
 cam.rotation.set(R*(pitch+swayP+.27*shock+.45*wave+1.06*snap-.43*recede-1.24*yank+trem),R*(yaw+swayY+.113*wave-.55*snap-.18*recede),R*(bank+swayR+.26*shock+.41*wave+snap*1.53),'YXZ');
 cam.position.set(.032*sin(t*1.67)+.034*wave+.12*snap-.06*sin(t*.71),.027*cos(t*1.69)+.08*snap-.034*recede,.075*sin(t*1.3)-.105*ss(9.1,11.78,t)+.119*ss(13.75,14.35,t)-.22*yank);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 back.position.x=-1.92*t;back.position.y=16+cos(t*.35)*2.12;
 let power=(.26+.64*ss(2.06,5.66,t))*(1-.66*ss(6.34,8.71,t))*(1-.9*ss(15.8,18.42,t));
 let dark=.245*ss(6.06,9.3,t)+.522*ss(15.24,17.27,t)-.117*ss(18.69,19.5,t);
 key.intensity=3.58+.44*power-.92*dark;fill.intensity=.77-.4*dark;hemi.intensity=1.3-.58*dark;
 knotMat.color.setScalar(1.15-.48*dark);mistU.value=dark;
 threadU.time.value=t;P.time.value=t;
 let hide=1.-ss(12.47,14.29,t);
 knotMat.opacity=.127-.103*hide;knotFine.opacity=.094-.084*hide;knotLight.opacity=.187-.168*hide;knotDark.opacity=.11-.105*hide;
 if(studio){knotMat.opacity*=1.30;knotFine.opacity*=fibre;knotLight.opacity*=1.18;knotDark.opacity*=1.28;}
 P.windowShift.value=-.028*sin(t*.83)+.017*cos(t*1.66)+.086*yank;P.power.value=power;P.shade.value=dark;P.push.value=abs(snap)*.44;
 P.blackout.value=clock>=571/24?1:0;
 let sun=sunV.clone().multiplyScalar(1011).project(cam);P.sun.value.set(sun.x*.5+.5,sun.y*.5+.5);
 let pulse=(at,d,w=1)=>w*Math.exp(-Math.pow((t-at)/d,2)),place=(val,pos,energy)=>{pos.project(cam);val.value.set(pos.x*.5+.5,pos.y*.5+.5,energy)};
 let blink=pulse(1.26,.18,.09)+pulse(5.17,.3,.13)+pulse(13.81,.13,1.7)+pulse(17.51,.078,.68);
 place(P.spark,world(aTip),blink);
 let glintPos=world(bTip),en=pulse(3.19,.133,.63)+pulse(4.66,.19,.47)+pulse(11.76,.158,1.04);
 if(t>12.69&&t<13.91){en+=pulse(13.28,.46,1.3);glintPos=world(bNose).lerp(world(aTip),cl((t-12.69)/1.12))}
 place(P.sheen,glintPos,en);
 let nexus=vec(webpoint(.738,.23,233.));
 nexus.y-=ss(6.18,8.1,t)*4.27*Math.exp(-Math.hypot(nexus.x-18,nexus.y+9)*.024);
 place(P.shine,nexus,pulse(5.53,.221,.683)+pulse(6.14,.306,.219));
 P.fly.value=ss(2.63,5.7,t)*(1-ss(6.42,8.56,t));
 P.tail.value=ss(18.26,19.79,t);
 eyeUniform.glint.value=ss(17.9,19.13,t);eyeUniform.dark.value=dark;
}
function draw(t){
 now=t;pose(t);viewport();G.setRenderTarget(null);G.render(cinema,flatCam);
 el('seek').value=t;el('time').textContent=t.toFixed(2).padStart(5,'0')+' / 24.00';
}
