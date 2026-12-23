let shiver=(t,at,f=62,fall=5)=>t<at?0:sin((t-at)*f)*Math.exp((at-t)*fall);
const performanceTime=[[0,0],[0.74,0.938],[2.125,1.887],[4.125,3.42],[5.619,5.03],[8.333,7.378],[9,7.995],[10.25,9.42],[11.58,10.465],[12.91,11.124],[14.125,11.64],[14.375,11.89],[16.22,13.5],[16.5,13.78],[18.25,15.48],[19.25,16.46],[20.25,17.49],[20.5,17.76],[21.52,18.613],[22.25,19.07],[23.7916666667,19.802],[24,20]];
const isInsert=()=>false;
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
 const heel=1.07*sin(.749*clock+.4)-.57*cos(1.46*clock)-1.8*ss(2.13,3.545,clock)+2.19*ss(5.04,7.43,clock)+.73*ss(16.92,17.945,clock)+.61*shiver(clock,17.411,13.9,3.1)+ss(17.781,18.53,t)*9.6+ss(18.36,19.844,t)*13.8+6.67*ss(19.44,19.78,t)+1.48*shiver(t,17.81,18.83,3.44)-.95*shiver(t,18.62,11.,3.9);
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
 // Actual distant path independent of focal length. The first snag checks the
 // right tip while the fuselage swings through. A second bridle lets go.
 if(clock<12.76){
   const fly=kv(clock,[[-1.,103.,-23.1,-424.],[0.,55.37,-28.7,-385.],[.817,22.18,-31.69,-358.],[1.389,-3.98,-35.3,-334.35],[1.632,-14.876,-36.643,-323.643],[1.79,-21.88,-37.77,-317.37],[1.879,-23.877,-39.02,-315.5],[2.159,-22.273,-44.79,-316.548],[2.697,-20.47,-48.37,-318.61],[3.291,-18.843,-47.136,-321.128],[3.861,-18.12,-48.187,-324.],[4.261,-18.97,-47.23,-326.49],[4.565,-19.602,-46.717,-327.29],[4.737,-19.43,-48.771,-327.765],[4.92,-17.13,-60.242,-328.548],[5.157,-14.075,-68.819,-330.21],[5.721,-10.528,-64.811,-333.846],[6.654,-8.885,-60.228,-336.831],[7.45,-4.32,-57.981,-338.251],[8.52,3.72,-55.781,-341.218],[9.387,5.281,-56.532,-343.872],[10.25,5.611,-58.428,-348.013],[11.78,-1.319,-63.845,-374.993],[12.76,-4.371,-66.596,-404.]]);
   const slip=ss(1.537,1.952,clock)*(1.-ss(2.445,3.589,clock));
   B.rotation.z+=.159*slip+.082*shiver(clock,2.063,7.28,1.156)-.076*shiver(clock,2.638,4.116,1.412)+.389*ss(4.661,4.997,clock)*(1.-ss(5.09,6.964,clock))+.086*shiver(clock,4.916,9.057,2.);
   B.rotation.x+=.093*slip+.231*ss(4.623,5.123,clock)*(1.-ss(5.445,7.24,clock));
   B.rotation.y+=-.137*slip+.138*shiver(clock,4.734,5.74,1.731);
   Bwing[1].rotation.z+=.037*shiver(clock,2.147,24.82,3.13)+.083*shiver(clock,4.71,20.,3.3);
   B.updateMatrixWorld(true);
   const base=airfoil(1,1166,-.32,.046).add(sockets[1]).applyEuler(new T.Euler(.032,.132,-.18,'YXZ'));
   const anchor=world(bTip).sub(B.position);
   fly.addScaledVector(base.sub(anchor),.893*ss(1.565,1.816,clock)*(1.-ss(2.217,3.641,clock)));
   B.position.lerp(fly,1.-ss(10.815,12.76,clock));
 }
  const breeze=shiver(clock,16.941,28.,5.91),nick=shiver(clock,17.289,18.9,3.991),tear=shiver(clock,18.348,25,7.26);
 const braced=ss(17.23,17.87,clock)*.012+.022*ss(18.61,19.56,clock)+.011*ss(19.72,20.28,clock);
 wingA.rotation.z=.0028*sin(clock*5.25)+.0011*cos(clock*9.57)+.0016*sin(clock*2.78)-.003+.0081*breeze+.019*nick+.012*tear+braced+.0093*shiver(clock,19.278,41.,5.38)+ss(20.457,20.656,clock)*.135-.064*ss(20.644,21.546,clock)+.065*ss(23.483,23.767,clock)+.009*shiver(t,19.625,37,3.2)+snap*.019+.023*shiver(t,17.823,19.84,2.1);
 wingA.position.y=-3.89+.014*sin(t*2.84)+.014*sin(t*1.51)+.028*nick-.11*push;
 // The uppermost guide is a real junction in the arriving sheet, not a marker attached in advance.
 aTip.position.copy(snarlLocal(clock));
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

 // A phone held close to a cabin port, with a single rectilinear lens.
 // At first the phone is recording a distant airliner across the valley.
 // Two separate drag gestures change the angle of view. A small nudge,
 // hesitation and a slight back-off survive both, followed by focus lag.
 const f=clock;
 const zoom=k(f,[[0,1],[2.276,1],[2.324,1.073],[2.436,1.479],[2.63,2.42],[2.758,2.766],[2.837,2.705],[3.105,2.705],[3.211,3.098],[3.398,4.892],[3.609,6.436],[3.707,6.61],[3.839,6.391],[4.024,6.433],[4.98,6.433],[5.238,5.891],[5.446,3.169],[5.621,1.693],[5.77,1.079],[5.82,1.],[24.,1.]]);
 const zinv=1/zoom,mag=ss(1,4.835,zoom);
 const fov=Math.atan(Math.tan(74.85*R*.5)*zinv)*2./R;
 const down=k(f,[[0,0],[4.977,0],[5.214,.183],[5.473,.777],[5.766,1],[5.948,.91],[6.132,.936],[6.456,.55],[6.789,.147],[7.071,.036],[7.293,0]]);
 const touch0=shiver(f,2.268,25.14,7.11)-.54*shiver(f,2.78,27.33,7.29);
 const touch1=shiver(f,3.078,29.14,6.384)-.536*shiver(f,3.636,31.77,7.44);
 const gesture=touch0+.854*touch1;
 const tilt=k(f,[[0,-4.16],[.786,-5.17],[1.735,-6.74],[2.121,-7.26],[2.338,-7.13],[2.68,-8.93],[2.91,-9.386],[3.173,-9.33],[3.55,-8.796],[3.813,-9.231],[4.098,-8.778],[4.567,-8.442],[4.854,-9.22],[5.039,-10.15],[5.144,-16.1],[5.321,-31.31],[5.511,-33.48],[5.686,-29.832],[5.96,-24.09],[6.099,-26.32],[6.251,-21.71],[6.51,-16.83],[6.722,-6.327],[7.178,1.32],[7.461,-.882],[7.97,-5.83],[8.428,-6.11],[8.984,-5.27],[9.419,-1.22]]);
 const pan=k(f,[[0,-2.44],[.462,-2.71],[1.201,.31],[1.824,3.66],[2.173,6.17],[2.628,5.172],[2.88,3.912],[3.428,3.277],[3.814,3.227],[4.13,3.191],[4.564,3.53],[4.947,3.176],[5.144,-.521],[5.44,-7.63],[5.673,-3.29],[5.819,-9.21],[6.128,-9.77],[6.52,-3.261],[6.828,-.992],[7.287,5.367],[7.735,2.412],[8.249,-2.67],[8.864,-4.758],[9.3,-5.72]]);
 const cant=k(f,[[0,-3.81],[1.533,-1.731],[2.178,-.733],[2.596,-2.802],[3.001,-1.14],[3.291,.323],[3.872,1.93],[4.303,.873],[4.907,2.466],[5.187,7.44],[5.584,26.38],[5.893,23.67],[6.17,24.56],[6.621,6.56],[6.968,-3.619],[7.201,-5.014],[7.83,-.391],[8.683,-2.331],[9.4,.21]]);
 const early=1.-ss(8.756,9.51,f);
 paneZoom.value=zoom;paneDown.value=down;
 
 const pitch=k(clock,[[0,-7.12],[.83,-8.28],[1.635,-9.6],[1.985,-9.88],[2.506,-16.9],[2.79,-16.37],[3.1,-14.87],[3.91,-13.33],[4.36,-12.32],[4.71,-11.41],[5.34,-5.13],[6.4,5.38],[6.71,4.55],[7.54,3.52],[8.181,-1.9],[8.45,-5.61],[8.94,-4.59],[9.419,-1.22],[10.189,12.36],[10.807,18.45],[11.287,17.1],[12.513,14.17],[13.25,14.7],[14.28,13.29],[14.75,11.36],[15.143,10.02],[15.99,15.77],[16.281,15.28],[16.49,11.17],[16.785,-3.46],[17.165,-20.82],[17.421,-22.86],[17.85,-21.31],[18.41,-20.88],[18.82,-20.75],[19.49,-13.23],[19.88,-11.65],[20.31,-14.78],[20.51,-16.73],[20.812,-24.53],[21.012,-16.81],[21.357,4.12],[21.87,14.52],[22.45,12.49],[23.37,10.12],[23.67,7.14],[23.979,10.78]]);
 const yaw=k(clock,[[0,-4.74],[.52,-4.69],[1.28,-1.91],[1.897,6.18],[2.314,9.22],[2.85,3.74],[3.47,1.92],[4.22,-1.73],[5.16,-1.52],[6.31,-2.16],[8.09,-4.22],[8.85,-6.56],[9.3,-5.72],[10.41,1.97],[10.83,1.5],[11.83,-2.39],[12.8,-.52],[13.92,-1.37],[14.923,-.41],[16.425,1.28],[16.838,-6.98],[17.23,-9.07],[17.849,-6.17],[18.66,-4.28],[19.13,-1.89],[19.89,-3.93],[20.36,-5.72],[20.65,1.92],[20.843,5.28],[21.35,-2.82],[21.69,-4.93],[22.28,-3.32],[23.16,-6.88],[23.777,-6.53],[24,-8.31]]);
 const bank=k(clock,[[0,-3.27],[.881,-2.11],[1.768,-.64],[2.284,1.87],[2.58,1.41],[3.83,-.76],[4.34,-.55],[5.65,-1.62],[7.36,.21],[8.757,-2.22],[9.491,.31],[10.838,3.68],[11.86,2.901],[13.82,.963],[14.684,-1.72],[15.62,.08],[16.78,3.365],[17.14,-.14],[18.16,-1.91],[19.792,-.26],[20.29,-1.13],[20.67,-6.24],[21.08,-3.1],[21.55,2.41],[22.128,1.8],[23.411,-1.971],[23.819,-3.64],[24,-1.73]]);
 let noise=(1.-.54*mag+.749*down)*(.74+.24*cos(f*2.85)+.25*sin(f*6.79)+.71*bell(f,2.375,.46)+1.05*bell(f,17.136,.319)+1.78*bell(f,20.746,.461));
 let swayR=noise*(.118*sin(4.78*f+1.21)+.067*sin(10.19*f)+.026*sin(15.64*f+.141)+.017*sin(25.2*f));
 let swayP=noise*(.129*cos(2.08*f+.72)+.088*sin(7.13*f)+.042*cos(15.8*f)+.015*sin(26.71*f))+.068*sin(.87*f);
 let swayY=noise*(.183*sin(1.57*f-.97)+.099*sin(5.11*f+.7)+.046*sin(13.43*f)+.023*sin(22.72*f));
 cam.fov=fov;
 const yank=bell(f,20.613,.112),recede=bell(f,16.954,.074),trem=1.26*shiver(f,17.275,21.,8.)+.17*shiver(f,17.881,24.,8.)+.33*shiver(f,19.297,29.,6.);
 const jerk=1.77*shiver(f,20.523,28.111,4.77)+.993*shiver(f,20.712,43.3,6.271)+.604*shiver(f,21.121,14.7,4.23)+1.782*shiver(f,23.593,19.83,3.57);
 const cx=lerp(pitch,tilt,early)+.673*gesture+.39*shiver(f,4.983,32.,6.8)+.52*shiver(f,5.827,14.2,4.44)+swayP+.15*wave-1.36*recede-2.37*yank+.62*trem+jerk;
 const cy=lerp(yaw,pan,early)+.61*gesture-1.36*shiver(f,5.167,19.12,3.262)+swayY+.39*wave-.38*trem+.74*jerk;
 const cz=lerp(bank,cant,early)+1.34*gesture+1.347*shiver(f,5.48,23.2,4.2)+swayR+.38*wave+trem+.741*jerk;
 cam.rotation.set(R*cx,R*cy,R*cz,'YXZ');
 const tipBack=bell(f,20.801,.221);
 cam.position.set(.023*sin(t*1.7)-.027*cos(f*.897)-.036*tipBack-.044*bell(f,17.11,.43),.012*cos(t*1.64)-.024*recede+.017*sin(3.1*f)+.009*jerk,-.016*sin(t*1.17)-.023*ss(9.484,12.204,f)+.032*ss(16.92,18.71,f)+.048*tipBack+.031*bell(f,20.541,.139));
 paneRot.value.setFromMatrix4(cam.matrix.makeRotationFromQuaternion(cam.quaternion));
 cam.position.x=cam.position.x*.298+.0087;
 cam.position.y=cam.position.y*.351+.001*cl(-cx,-15,16);
 cam.position.z=-.010+cam.position.z*.532;
 cam.position.z+=.227*down+.021*shiver(f,5.648,21.,4.2);
 cam.position.x-=.063*down+.019*shiver(f,5.647,14.69,3.75);
 cam.position.y-=.147*down+.031*shiver(f,5.578,17.28,4.799);
 paneEye.value.copy(cam.position);
 cam.quaternion.premultiply(A.quaternion);
 cam.position.applyQuaternion(A.quaternion);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 snagField.update(clock);swarmPose(clock);
 back.position.x=M*(-25.81+6.53*clock+9.61*Math.sin(.227*clock)-8.74*ss(20.41,23.87,clock));
 back.position.y=M*(15.7+2.231*cos(t*.35)+3.12*ss(20.41,23.9,clock));
 let power=(.26+.64*ss(2.06,5.66,t))*(1-.66*ss(6.34,8.71,t))*(1-.9*ss(15.8,18.42,t));
 let dark=.245*ss(6.06,9.3,t)+.554*ss(9.34,10.58,t)*(1.-ss(13.82,15.23,t))+.522*ss(15.24,17.27,t)-.117*ss(18.69,19.5,t);
 key.intensity=3.58+.44*power-.92*dark;fill.intensity=.77-.4*dark;hemi.intensity=1.3-.58*dark;
 mistU.value=dark;threadU.time.value=t;P.time.value=t;
 P.power.value=.687*power*(1.-.971*ss(9.18,10.568,t));P.shade.value=dark;P.push.value=abs(snap)*.28;
 P.blackout.value=clock>=571/24?1:0;
 let sun=sunV.clone().multiplyScalar(1011).project(cam);P.sun.value.set(sun.x*.5+.5,sun.y*.5+.5);
 let pulse=(at,d,w=1)=>w*Math.exp(-Math.pow((t-at)/d,2)),place=(val,pos,energy)=>{pos.project(cam);val.value.set(pos.x*.5+.5,pos.y*.5+.5,energy)};
 let glintPos=world(bTip),en=pulse(storyTime(1.7),.056,.095)+pulse(storyTime(1.999),.108,.193)+pulse(3.19,.133,.082)+pulse(4.66,.19,.087)+pulse(11.76,.158,.19);
 place(P.sheen,glintPos,en);
 P.spark.value.set(-5,-5,0);P.shine.value.set(-5,-5,0);
  P.fly.value=ss(2.63,5.7,t)*(1-ss(6.42,8.56,t));
 P.tail.value=ss(18.26,19.79,t)*.26;
 eyeUniform.glint.value=ss(17.9,19.13,t);eyeUniform.dark.value=dark;
}
function draw(t){
 now=t;pose(t);viewport();G.setRenderTarget(null);G.render(cinema,flatCam);
 el('seek').value=t;el('time').textContent=t.toFixed(2).padStart(5,'0')+' / 24.00';
}

