let shiver=(t,at,f=62,fall=5)=>t<at?0:sin((t-at)*f)*Math.exp((at-t)*fall);
const performanceTime=[[0,0],[0.74,0.938],[2.125,1.887],[4.125,3.42],[5.619,5.03],[8.333,7.378],[9,7.995],[10.25,9.42],[11.58,10.465],[12.91,11.124],[14.125,11.64],[14.375,11.89],[16.22,13.5],[16.5,13.78],[18.25,15.48],[19.25,16.46],[20.25,17.49],[20.5,17.76],[21.52,18.613],[22.25,19.07],[23.7916666667,19.802],[24,20]];
const isInsert=(s)=>s>=68/24&&s<108/24;
const storyTime=(s)=>spline(s,performanceTime);
const bell=(s,a,b)=>Math.exp(-1*((s-a)/b)**2);
let events=[0,37/24,68/24,108/24,6.2,8.33,11.58,14.125,16.5,19.25,20.5,23.79];
// Free nose flight before the pick. With the hook seated we solve the depth of
// both bodies on constant-length arcs. A small spring excursion is applied at the jerk.

const liftTrajectory=[
 [15.25,-37,20,-479],[15.625,-39,63,-492],[16.0,-43,98,-507],[16.32,-45,116,-518],
 [16.85,-61,135,-534],[17.43,-87,139,-554],[17.91,-89,126,-571],[18.65,-26,53,-587],
 [19.25,44,13,-585],[19.616,86,21,-575],[20.18,119,50,-553],[20.50,116,54,-537],
 [20.96,88,21,-547],[21.73,14,-59,-537],[22.48,-21,-96,-533],[23.03,-12,-100,-527],[23.53,12,-81,-537],[23.97,34,-36,-541]
];
const pickTrajectory=[
 [18.65,-97,-38,318],[19.,-46,-35,314],[19.25,9.01,-18.52,313.14],[19.41,16,-13,313.56],[19.72,11,0,315.1],[20.12,-1,3,316.43],
 [20.25,0,4,316.8],[20.50,12,34,327.6],[20.72,36,57,319.7],[20.966,61,62,323.08],
 [21.57,84,52,321.75],[22.28,84,43,321.14],[23.28,81,47,320.64],[23.46,82,51,321.5],
 [23.74,89,75,328.03],[24.,96,89,323.6]
];
const pickTarget=v();
function weightRig(clock){
 A.updateMatrixWorld(true);
 let root=world(aTip),N=kv(clock,liftTrajectory),H=kv(clock,pickTrajectory),d=H.z;
 H.z=root.z-qrt(Math.max(1.,d*d-(root.x-H.x)**2-(root.y-H.y)**2));
 const span=k(clock,[[18.91,270.01],[19.25,270.17],[19.71,271.7],[20.25,273.94],[20.55,278.38],[20.87,274.14],[21.19,275.78],[21.77,275.25],[23.3,275.09],[23.8,279.31],[24.,277.]]);
 let xn=H.z-qrt(Math.max(1.,span*span-(N.x-H.x)**2-(N.y-H.y)**2));
 N.z=lerp(N.z,xn,ss(19.08,19.25,clock));
 pickTarget.copy(H);
 return N
}

function pose(clock){
 let t=storyTime(clock),insert=isInsert(clock),entry=clock<68/24; filmSecond.value=clock;
 P.macro.value=insert?1.:0.;P.tstamp.value=clock;
 
 cueU.value=t;threadU.time.value=t;let lift=ss(11.7,13.61,t),wingLift=ss(11.64,12.16,t),roll=ss(11.89,13.75,t);
 // Both airframes roll about the same viewing axis. Aircraft A carries the lens;
 // so the world banks behind the cabin sill, while the near wing stays attached.
 const heel=ss(17.781,18.53,t)*9.6+ss(18.36,19.844,t)*13.8+6.67*ss(19.44,19.78,t)+1.48*shiver(t,17.81,18.83,3.44)-.95*shiver(t,18.62,11.,3.9);
 A.rotation.z=heel*R;
 let shock=shiver(t,11.89),wave=shiver(t,13.78,69,4.1),snap=shiver(t,17.76,58,3.65),push=ss(17.74,19.22,t);
 B.position.copy(kv(t,[[0,-3.84,-14.78,-87.4],[3.35,-.54,-12.95,-85.1],[4.36,-.24,-10.9,-89],[5.69,.7,-10.8,-117],[6.49,2.1,-11.8,-150],[7.4,5.33,-14.1,-204],[8.31,7.3,-31,-273],[9.81,4.4,-59.4,-426],[10.84,2.4,-86,-551],[11.85,-19,-104,-655],[12.18,-29,-89,-677],[13.34,-56,96,-750],[13.91,-66,168,-779],[14.98,-137,207,-792],[15.72,-90,97,-789],[16.43,4,21,-766],[17.12,61,43,-731],[17.81,53,88,-768],[18.51,8,-12,-521],[18.91,-6,-46,-430],[19.19,1,-57,-407],[19.48,20,-49,-394],[19.84,41,3,-437],[20,52,17,-471]]));
 // B stays readable while the rig loads, then falls away on the long line.
 let separation=1.-.309*ss(7.56,11.204,t)*(1.-ss(14.09,16.35,t));
 B.position.multiplyScalar(separation);
 // As the cinch travels to the nearer wing, the pendulum carries the far plane clear of the claw.
 const sail=ss(14.32,16.04,t)*(1.-ss(17.76,18.91,t));
 B.position.x+=sail*(44+58*ss(16.28,17.74,t));
 B.position.y+=sail*(9+17*ss(16.45,17.71,t));
 let pendulum=ss(7.44,8.11,t)*(1.-ss(11.41,12.34,t));
 let bankPull=.113*pendulum*sin((t-7.94)*2.05)*Math.exp(-Math.max(0,t-8.051)*.22);
 B.position.x+=pendulum*(.939*sin((t-8.62)*2.13)-.49)+bankPull*1.34;
 B.position.y+=pendulum*(-.55*cos((t-8.36)*2.07))-bankPull*7.39;
 B.rotation.order="YXZ";B.rotation.set(.042*roll+.009*sin(1.43*t),-.023+.099*roll+.009*sin(1.2*t),.048+.019*sin(1.02*t)+.071*ss(4.,10.8,t)+(.352*ss(11.89,12.473,t)+.33*roll)+.019*shock+bankPull+.044*ss(7.87,8.44,t)-.028*ss(8.4,9.72,t));
 let fall=ss(13.79,18.18,t),drop=ss(18.12,19.86,t);
 B.rotation.y+=.009*fall+.10*drop;
 B.rotation.z+=.097*fall-.276*drop+.105*sin((t-15.43)*3.21)*fall;
 B.rotation.x+=.159*fall+.184*drop+.182*ss(9.8,11.89,t)*(1.-ss(14.7,16.25,t));
 Bwing[1].rotation.z=.003*cos(3.7*t)+.02*shiver(t,3.1,22.3,5.)+.023*shiver(t,7.937,27.4,4.6)+.028*ss(11.21,11.64,t)+.035*ss(14.278,14.423,clock)+.052*wingLift-.084*lift+.018*shiver(t,11.905,25,3);
 Bwing[0].rotation.z=-.024*wingLift+.018*shiver(t,12.38,17,2.2);
 // The near wing loads before the fuselage stops. The viewer coasts past the catch.
 if(clock<4.72){
   let when=37/24,c0=clock,ease=1-ss(3.874,4.719,c0);
   let endPos=kv(c0,[[-.9,36.15,-17.19,-197.8],[0,21.74,-15.44,-161.3],[.721,8.9,-13.71,-130.52],[1.27,-1.81,-12.82,-105.08],[when,-7.16,-12.16,-92.3],[1.72,-10.97,-11.74,-83.14],[1.799,-12.27,-11.43,-80.25],[1.844,-12.51,-11.34,-79.44],[1.94,-12.22,-11.37,-80.21],[2.14,-10.71,-11.79,-81.3],[2.48,-8.31,-12.59,-82.25],[2.903,-6.58,-13.92,-83.31],[3.62,-3.78,-14.48,-85.69],[4.23,-1.376,-13.04,-86.79],[4.72,-.43,-12.13,-87.37]]);
   let wig=shiver(c0,1.814,24.9,4.41);
   let dx=k(c0,[[0,.026],[when,.032],[1.816,.055],[2.252,.181],[2.928,.104],[3.813,.033],[4.529,0.]]);
   let dy=k(c0,[[0,.143],[when,.132],[1.797,.097],[2.142,- .085],[2.739,-.13],[3.418,-.067],[4.656,-.011]]);
   let dz=k(c0,[[0,-.235],[when,-.18],[1.701,-.106],[1.828,.087],[2.083,.376],[2.442,.464],[2.889,.402],[3.39,.269],[4.25,.11],[4.731,.043]]);
   B.rotation.x=lerp(B.rotation.x,dx+.004*wig,ease);
   B.rotation.y=lerp(B.rotation.y,dy+.014*wig,ease);
   B.rotation.z=lerp(B.rotation.z,dz+.023*wig,ease);
   Bwing[1].rotation.z+=.051*shiver(c0,when,28.4,4.49)+.102*ss(when,1.811,c0)*(1.-ss(2.211,3.74,c0))+.134*shiver(c0,1.815,23.5,3.63);
   Bwing[0].rotation.z-=.079*shiver(c0,1.843,18.7,3.48);
   // Keep the actual animated contact patch in the elastic cradle of the web.
   B.updateMatrixWorld(true);
   let anchor=world(bTip).sub(B.position);
   const rest=airfoil(1,1166,-.32,.046).add(sockets[1]).applyEuler(new T.Euler(.032,.132,-.18,'YXZ'));
   endPos.addScaledVector(rest.sub(anchor),.747*ss(when,1.839,c0)*(1.-ss(2.332,3.746,c0)));
   B.position.lerp(endPos,ease);
 }
 wingA.rotation.z=.002*sin(t*5.3)-.002+wave*.011+ss(13.7,14.38,t)*.045+.008*shiver(t,16.47,63,6)+.037*ss(16.63,17.43,t)+ss(20.457,20.676,clock)*.151-.078*ss(20.669,21.535,clock)+.064*ss(23.485,23.773,clock)+.008*shiver(t,19.625,37,3.2)+snap*.029+.021*shiver(t,17.83,19.84,2.1);
 wingA.rotation.z+=.034*shiver(clock,2.128,25.04,3.76)+.0087*bell(clock,2.322,.452);
 wingA.position.y=-3.92+.014*sin(t*2.84)+.011*sin(t*1.52)+.048*wave-.22*push-.053*shiver(clock,2.178,13.72,4.27);
 // Inboard slip on the skin of the wing. The socket and the knot travel together.
 let xSlip=.595*(1.-ss(17.59,18.91,clock))+.142*(1.-ss(18.998,19.39,clock));
 xSlip-=.061*shiver(clock,19.178,26.,4.37);
 xSlip*=ss(14.913,16.854,clock);
 knotAG.position.copy(wingPt(5.16+xSlip,.185)).sub(wingPt(5.16,.185));
 aTip.position.copy(wingPt(5.16+xSlip,.185,.083));
 let freeNose=clock>15.62?weightRig(clock):null;
 walk(t);stage.updateMatrixWorld(true);
 // Enforce the measured free span of the loaded strands. The root follows last.
 if(t>11.68&&t<14.42){
   let q=world(frontTip).sub(world(bTip));
   let loaded=ss(11.68,11.955,t)*(1-ss(13.49,14.42,t));
   let dist=238.5+.86*Math.sin((t-11.77)*13.4)*Math.exp(-Math.max(.0,t-12.)*2.75);
   let vert=qrt(Math.max(1600.,dist*dist-q.x*q.x-q.z*q.z));
   let pressure=(q.y-vert);
   B.position.y+=(.5*pressure+.5*qrt(.4+pressure*pressure))*loaded;
   B.updateMatrixWorld(true);
 }
 if(freeNose){
   const tether=world(bNose);
   B.position.addScaledVector(freeNose.sub(tether),ss(15.62,16.31,clock));
   B.updateMatrixWorld(true);
 }
 spiderLinks(t);placeOptics(t);wind(t);

 let fov=k(t,[[0,48.5],[.78,48.72],[1.89,49.17],[3.41,54.54],[5.81,64.76],[6.15,64.45],[7.3,61.7],[8.05,59.35],[8.45,62.57],[9.6,83.49],[10.98,84.41],[11.68,79.05],[12.81,78.84],[13.72,75.89],[15.53,56.5],[16.41,56.1],[17.4,58.98],[17.94,67.52],[18.57,89.23],[19.38,93.33],[20,93.72]]);
 let pitch=k(t,[[0,-12.91],[.77,-9.95],[1.93,-7.86],[3.4,-4.27],[5.11,2.57],[6.29,5.71],[6.7,4.5],[7.36,.21],[7.99,-4.94],[8.37,-6.24],[9.57,16.38],[10.22,18.54],[11.7,12.87],[12.48,13.26],[13.65,15.89],[13.85,15.11],[14.18,9.77],[14.92,-13.72],[15.46,-18.44],[15.94,-13.97],[16.33,-10.4],[17.45,-13.22],[17.77,-18.13],[17.963,-21.6],[18.143,-12.07],[18.451,7.62],[18.76,14.76],[19.18,12.84],[19.46,11.96],[19.68,9.61],[19.839,10.1],[20,13.7]]);
 let yaw=k(t,[[0,1.3],[1.87,2.26],[3.41,-2.32],[5.56,-1.69],[7.24,-3.76],[8.31,-5.69],[8.78,-5.16],[9.82,3.01],[10.62,1.36],[11.48,-1.17],[12.26,-.44],[13.67,.35],[14.48,.28],[15.61,-5.05],[16.3,-3.94],[17.1,-4.61],[17.73,-7.85],[17.99,2.45],[18.43,-1.14],[18.91,-2.68],[19.59,-6.81],[20,-7.83]]);
 let bank=k(t,[[0,-4.2],[.81,-3.68],[1.94,-2.34],[3.41,-1.56],[5.29,-.48],[6.52,-.017],[7.8,-1.43],[8.4,-1.97],[9.69,2.98],[10.51,1.27],[12,.45],[13.65,3.26],[14.66,1.61],[15.4,-1.91],[16.73,-.32],[17.52,-1.836],[17.86,-7.1],[18.196,-3.09],[18.56,1.68],[19.17,-1.54],[19.525,-2.92],[19.699,-4.1],[19.861,-1.93],[20,1.11]]);
 let swayR=.076*sin(4.92*clock+1.24)+.041*sin(10.33*clock)+.034*sin(15.64*clock+.141);
 let swayP=.129*cos(2.04*clock+.72)+.041*sin(7.13*clock)+.016*cos(15.8*clock)+.007*cos(26.71*clock);
 let swayY=.161*sin(1.56*clock-.97)+.046*sin(5.13*clock+.7)+.021*sin(13.4*clock)+.014*sin(22.7*clock);
 if(entry){
  fov=k(clock,[[0,51.73],[1.38,52.89],[1.82,53.21],[2.764,54.47]]);
  pitch=k(clock,[[0,-7.86],[1.58,-8.46],[1.874,-8.82],[2.149,-12.43],[2.633,-15.18],[2.831,-15.15]]);
  yaw=k(clock,[[-.56,-1.33],[0,-.86],[1.,.29],[1.55,2.89],[1.916,6.02],[2.24,7.55],[2.779,4.827]]);
  bank=k(clock,[[0,-2.43],[1.49,-1.526],[1.85,-1.24],[2.203,1.97],[2.72,-.94]]);
  yaw+=.185*shiver(clock,1.958,17.55,6.16);
  pitch+=.275*shiver(clock,1.971,22.4,6.727)+.223*shiver(clock,2.193,17.32,5.45);
 }
 if(insert){
  const head=jetPose.localToWorld(tubeLoc(.229,-.016));
  const wing=stay(1,951,-.127);
  let aim=head.lerp(wing,ss(3.134,4.448,clock));
  aim.x+=1.15;
  aim.y+=1.109+.47*cos(clock*4.51);
  fov=k(clock,[[68/24,21.98],[3.325,20.35],[4.5,21.89]]);
  pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))/R;
  yaw=-Math.atan2(aim.x,-aim.z)/R;
  bank=k(clock,[[68/24,1.01],[3.46,.18],[4.5,-1.58]]);
  swayP*=.74;swayY*=.8;
 }
 cam.fov=fov;
 let recede=bell(t,13.88,.085),yank=bell(t,17.77,.08);
 let trem=.138*shiver(t,7.97,27.4,5.1)+.081*shiver(t,3.01,34.6,4.7)+.12*shiver(t,11.92,26.,5.7);
 cam.rotation.set(R*(pitch+swayP+.27*shock+.45*wave+1.06*snap-.43*recede-1.24*yank+trem),R*(yaw+swayY+.113*wave-.55*snap-.18*recede),R*(bank+swayR+.26*shock+.41*wave+snap*1.53),'YXZ');
 cam.position.set(.032*sin(t*1.67)+.034*wave+.12*snap-.06*sin(t*.71),.027*cos(t*1.69)+.08*snap-.034*recede,.075*sin(t*1.3)-.105*ss(9.1,11.78,t)+.119*ss(13.75,14.35,t)-.22*yank);
 cam.quaternion.premultiply(A.quaternion);
 cam.position.applyQuaternion(A.quaternion);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 snagField.update(clock);
 back.position.x=M*(-1.92*t-86*Math.pow(cl((3.34-clock)/3.34),1.36)+72*ss(1.02,4.28,clock)*(1.-ss(4.28,9.31,clock)));back.position.y=M*(16+cos(t*.35)*2.12);
 let power=(.26+.64*ss(2.06,5.66,t))*(1-.66*ss(6.34,8.71,t))*(1-.9*ss(15.8,18.42,t));
 let dark=.245*ss(6.06,9.3,t)+.554*ss(9.34,10.58,t)*(1.-ss(13.82,15.23,t))+.522*ss(15.24,17.27,t)-.117*ss(18.69,19.5,t);
 key.intensity=3.58+.44*power-.92*dark;fill.intensity=.77-.4*dark;hemi.intensity=1.3-.58*dark;
 knotMat.color.setScalar(1.15-.48*dark);mistU.value=dark;
 threadU.time.value=t;P.time.value=t;
 let hide=1.-ss(12.47,14.29,t);
 knotMat.opacity=.127-.103*hide;knotFine.opacity=.094-.084*hide;knotLight.opacity=.187-.168*hide;knotDark.opacity=.11-.105*hide;
 const landed=ss(3.06,7.13,clock)*(.552+.448*ss(18.03,19.29,clock));
 for(let w of [knotMat,knotFine,knotLight,knotDark])w.opacity*=landed;
 if(studio){knotMat.opacity*=1.30;knotFine.opacity*=fibre;knotLight.opacity*=1.18;knotDark.opacity*=1.28;}
 P.windowShift.value=-.028*sin(t*.83)+.017*cos(t*1.66)+.071*yank+.186*bell(t,17.992,.209)+.031*ss(17.9,19.03,t);P.power.value=power*(1.-.973*ss(9.39,10.368,t));P.shade.value=dark;P.push.value=abs(snap)*.44;
 P.blackout.value=clock>=571/24?1:0;
 let sun=sunV.clone().multiplyScalar(1011).project(cam);P.sun.value.set(sun.x*.5+.5,sun.y*.5+.5);
 let pulse=(at,d,w=1)=>w*Math.exp(-Math.pow((t-at)/d,2)),place=(val,pos,energy)=>{pos.project(cam);val.value.set(pos.x*.5+.5,pos.y*.5+.5,energy)};
 let blink=pulse(1.26,.18,.014)+pulse(5.17,.3,.13)+pulse(13.81,.13,1.7)+pulse(17.51,.078,.68);
 let atKnot=clock>1.81&&clock<2.82;
 let first=wingPt(3.638+1.41*ss(2.052,2.663,clock),.17,.057).applyMatrix4(wingA.matrixWorld);
 place(P.spark,atKnot?first:world(aTip),blink+.397*bell(clock,2.214,.083));
 let glintPos=world(bTip),en=pulse(storyTime(1.7),.056,.245)+pulse(storyTime(1.999),.108,.793)+pulse(3.19,.133,.63)+pulse(4.66,.19,.47)+pulse(11.76,.158,1.04);
 if(clock>1.91&&clock<2.43){let leg=ss(1.953,2.43,clock);glintPos.add(v(14*leg,16.3*leg,-5.1*leg));en+=.516*bell(clock,2.174,.13)}
 if(t>12.69&&t<13.91){en+=pulse(13.28,.46,1.3);let a=world(aTip),b=world(bNose),u=cl((t-12.69)/1.12);glintPos=b.lerp(a,u*b.z/(u*b.z+(1-u)*a.z))}
 place(P.sheen,glintPos,en);
 let nexus=vec(webpoint(.738,.23,233.));
 nexus.y-=ss(6.18,8.1,t)*4.27*Math.exp(-Math.hypot(nexus.x-18,nexus.y+9)*.024);
 place(P.shine,nexus,pulse(5.53,.221,.683)+pulse(6.14,.306,.219));
 P.fly.value=ss(2.63,5.7,t)*(1-ss(6.42,8.56,t));
 P.tail.value=ss(18.26,19.79,t)*.26;
 eyeUniform.glint.value=ss(17.9,19.13,t);eyeUniform.dark.value=dark;
}
function draw(t){
 now=t;pose(t);viewport();G.setRenderTarget(null);G.render(cinema,flatCam);
 el('seek').value=t;el('time').textContent=t.toFixed(2).padStart(5,'0')+' / 24.00';
}
