const UP=v(0,1,0);let limbs=[];
const coat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false});
coat.name='Setae • cut ends';
function spines(g,fn,total){
 const phase=seed,p=[],co=[],idx=[];
 let shaft=new T.Color(.034,.049,.079),tips=new T.Color(.613,.541,.437);
 for(let j=0;j<total;j++){
   let [x,y,z,ra,colour,wind]=fn(),b=shaft.clone().lerp(tips,colour),off=p.length/3;
   for(let i=0;i<=5;i++){
    let t=i*.2,c=x.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(y,2*t*(1-t)).addScaledVector(z,t*t);
    let r=ra*Math.pow(1.-t,.83);
    p.push(c.x-r,c.y,c.z+r*wind,c.x+r,c.y,c.z-r*wind);
    let start=b.clone().multiplyScalar(.469+.489*ss(.0,.77,t));
    co.push(...start.toArray(),...start.toArray());
    let u=off+i*2;if(i<5)idx.push(u,u+1,u+3,u+3,u+2,u);
   }
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(co,3));geo.setIndex(idx);geo.computeVertexNormals();
 mesh('Flight hairs • tapers',geo,coat,g);seed=phase;
}
function spar(group0,name,ra,rb,hairnum){
 const g=group(name,group0),hero=hairnum>700,m=hero?94:37,n=hero?88:36;
 let phase=r3(0,TAU),squeezed=name==='Metatarsus',up=name==='Femur',sense=up?1:-1;
 let offset=r3(.02,.117),pat=hero?hairPlate:rearLeg;
 if(squeezed&&hero&&rb<50)pat=painted("Foreground chitin",tibia,7,.564);
 function carve(t,a,flap=0){
   if(squeezed) t=Math.min(t,1.003);
   let x=cos(a),z=sin(a);
   let su=ss(0,.16,t),tip=ss(.53,.982,t);
   let arc=sin(t*pi),base=lerp(ra,rb,squeezed?(.95*t+.05*tip):(.36*tip+.64*t));
   let rim=.126+.024*cos(a*2.1+phase)+.016*cos(3*a+.41)+.013*sin(7*a+1.7)+.007*sin(a*13.+2.);
   let up0=up?.814:.792;
   let lumps=.031*cos(4*a+phase-2*t)+.024*cos(7*a+phase-3.*t)+.014*sin(12*a+6*t)+.011*cos(23*a+19*t)+.006*sin(t*148+a*3);
   let bulge=((squeezed?.06:up?.115:.085)+.042*z)*sin(pi*(.07+.88*cl(t)))**1.9-.054*sin(pi*t*2.8);
   let ridge=.114*Math.exp(-((t-rim+.005)**2)/.0021)-.087*Math.exp(-((t-rim-.033)**2)/.00066);
   let r=(up0+.127*su+bulge+lumps+ridge*.65+.026*sin(9*a+7*t+sin(phase)))*base;
   let el=t+(.014*cos(3*a+phase)+.013*sin(5*a+1.3)+.005*cos(9*a+1.6))*arc;
   let bend=sin(t*pi*.94),turn=(up?-.117:squeezed?.238:.199)*ra;
   let dx=turn*bend+.072*ra*sin(t*6.2+.2)*bend,dz=(up?.317:.195)*ra*bend;
   if(flap){r*=flap}
   return v(r*x+dx,el,r*(.923+.052*sin(t*7.45))*z+dz);
 }
 function custom(u,a){
   let side=sense*cos(a+.053*sin(phase+5*u)),sc=side<0?.194:.181;
   return [.48+side*(sc-.029*u)-.046*u+.016*cos(7*u+phase)+.019*sin(phase),1.-(up?.23+u*.654: .024+u*(.894-offset*.4))];
 }
 let m1=lattice(name+' • longitudinal scales',g,pat,m,n,(t,h)=>carve(t,TAU*h),false,true);
 atlasUV(m1,(p,j,uv)=>custom(uv.getY(j),uv.getX(j)*TAU));
 // Shield from the previous segment overlaps the hair root along a ragged seam.
 if(!up){
 let lip=lattice(name+' • patellar saddle',g,pat,24,n,(t,h)=>{
   let a=h*TAU,r=.112+.021*cos(a*2+phase)+.013*cos(3*a+.41)+.019*sin(5*a)+.017*sin(7*a+1.7)+.004*cos(a*19.);
   let u=-.043+t*(r+.056)+.053*t*(.5+.5*sin(a));
   let sc=.873+.189*ss(0.,.54,t)+.084*t+.036*cos(5*a)-.077*ss(.939,1.,t);
   return carve(u,a,sc)
 },false,true);
 atlasUV(lip,(p,j,uv)=>[.487-.184*cos(uv.getX(j)*TAU)+.01*sin(uv.getX(j)*TAU*4.0),.994-.114*uv.getY(j)]);
 }
 edgeFibers(g,name+' • swept setae',Math.floor(hairnum*1.4),()=>{
   let a=rnd()*TAU,u=rnd(),x=cos(a),z=sin(a),rr=lerp(ra,rb,u),p=carve(u,a);
   let taper=1.-.42*u,l=rr*r3(.061,.297)*taper*(rnd()>.85?1.4:1),d=r3(.033,.126)*(rnd()>.87?1.43:1);
   let shift=r3(-.09,.067)+.147*cos(a*2.2+phase)*u;
   let mid=carve(u+d*.389,a+shift*.59).add(v(x*l*.86,0,z*l*.84));let b=carve(u+d,a+shift).add(v(x*l,0,z*l));
   return [p,mid,b,.231-.267*sense*x+.087*z+r3(-.106,.19)]},hero?.728:.313);
 if(hero){
  spines(g,()=>{
    let a=rnd()<.52?r3(-.751,.781):r3(2.33,3.97),u=.027+.922*rnd()**1.29,x=cos(a),z=sin(a),rr=lerp(ra,rb,u);
    let p=carve(u,a,.966),l=rr*(.114+.64*rnd()**1.93)*(1.-u*.41),d=.061+.16*rnd()**1.23,wind=.237*cos(3.*a+7.3*u)+r3(-.211,.166);
    let mid=carve(u+d*.274,a+wind*.429).add(v(l*x*.741,0,l*z*.53)),end=carve(u+d,a+wind).add(v(l*x*.934,.01,l*z+.5*cos(2.*a)));
    let light=cl(-cos(a)*sense-.152,0,1)*rnd()**2*(.42+.46*sin(22.*u+a*2.4)**2);
    return [p,mid,end,r3(.0271,.073)*(ra/23.5),light,r3(-.81,.81)]
  },squeezed?514:839);
  edgeFibers(g,name+' • asymmetric guard hairs',552,()=>{
    let a=rnd()<.49?r3(-.63,.59):r3(2.51,3.77),u=rnd()**1.43,x=cos(a),z=sin(a),rr=lerp(ra,rb,u),p=carve(u,a);
    let l=(1.-u*.32)*r3(.146,.48)*rr,d=r3(.043,.178),st=r3(.74,1.56);
    let vibr=.114*sin(3.*a+12*u)+r3(-.16,.16);
    let mid=carve(u+d*.39,a+vibr*.92).add(v(l*x*.85,0,l*z*.735));
    let end=carve(u+d,a+vibr).add(v(l*x*st+.29*sin(4.*a+d),0,l*z+sin(10.*a)*.39));
    return [p,mid,end,.41-.366*sense*x+.139*z+.115*cos(phase+11*u*1.83)]
  },up?.93:1.177)
 }
 return g
}
function setSpar(o,p,q){
 let d=q.clone().sub(p),len=d.length(),y=d.normalize(),x=y.clone().cross(v(.01,.04,1.)).normalize(),z=x.clone().cross(y).normalize();
 o.position.copy(p);o.scale.y=len;o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
for(let i=0;i<4;i++)for(let s of [-1,1]){
 let g=group("C • leg "+(i+1)+(s>0?" R":" L"),stage),r=(i===0?35.98:26.83)*(1-i*.067)*M;
 let bits=[spar(g,'Femur',r,r*.87,i?500:1800),spar(g,'Tibia',r*.818,r*(!i&&s>0?.137:.528),i?480:1400),spar(g,'Metatarsus',r*(!i&&s>0?.147:.577),r*(!i&&s>0?.033:.246),i?280:800)];
 let pin=[stone("Patella",g,beetle,[0,0,0],[r*.852,r*.951,r*.813]),stone("Ankle",g,beetle,[0,0,0],!i&&s>0?[r*.149,r*.163,r*.144]:[r*.592,r*.636,r*.561])];
 let end=group('Single inward hook',g);
 let off=(i===0&&s===1?2.12*8:2.327*M);let pts=[[s*2.4,10.6,0],[s*1,8,.3],[-s*.6,5.1,.7],[-s*1.05,1.9,.9],[-s*.6,.38,.68],[s*.3,-.05,.3],[s*1.47,.1,.01]];
 const foreHook=!i&&s===1;
 coneCurve("Tarsal hook",end,foreHook?fangTip:clawMat,pts,foreHook?[3.11,2.36,1.66,1.01,.59,.226,.016]:[3.28,2.97,2.17,1.42,.755,.35,.015],103,86,foreHook?.017:.0048);
 let knuckle=stone("Guard",end,beetle,[s*2.58,11.4,-.1],foreHook?[3.07,3.16,2.98]:[3.48,3.03,3.32]);
 let wrist=coneCurve('Overlapping tarsal hood',end,foreHook?hairPlate:beetle,[[s*2.4,11.92,.04],[s*2.17,10.44,.11],[s*1.6,9.02,.29],[s*1.36,8.61,.37]],foreHook?[2.861,3.128,2.896,2.619]:[3.38,3.51,3.406,3.29],36,50,.025);
 atlasUV(wrist,(a,k,uv)=>[uv.getX(k),.68-uv.getY(k)*.214]);
 edgeFibers(end,'Tarsal cilia',79,()=>{let a=rnd()*TAU,x=(foreHook?2.75:3.26)*cos(a),z=(foreHook?2.75:3.26)*sin(a),p=v(x+s*1.61,9.45+r3(-.53,1.31),z+.33);
 return [p,p.clone().add(v(.288*x-.5*s,-.84,.28*z)),p.clone().add(v(x*.22-s*1.03,r3(-3.1,-1.5),z*.24)),.31-.1*x]},.63);
 if(!i){
 let estate=seed;
 edgeFibers(end,'Guard hairs • lower lip',290,()=>{
   let q=TAU*rnd(),x=(foreHook?2.87:3.28)*cos(q),z=(foreHook?2.87:3.28)*sin(q),g=v(x+s*1.82,9.59+r3(-.47,1.78),z+.29);
   let l=r3(.37,1.16),rz=sin(q);
   return [g,g.clone().add(v(.143*x,-.48,.121*z)),g.clone().add(v(x*.325-s*1.236,-2.835*l,z*.16+rz*.27)),.36-.097*x+.069*z]
 },.68);seed=estate;
 }
 if(foreHook){
  const holdSeed=seed;seed=547323;
  edgeFibers(end,'Bristles • joint ruff',840,()=>{
   const a=TAU*rnd(),t=rnd(),w=r3(-.23,.16),x=cos(a),z=sin(a),r=2.714+.118*cos(3*a)+.25*t;
   const p=v(x*r+1.32+t*1.12,8.93+2.44*t,.186+r*z);
   const l=r3(.56,1.88)*(.6+.63*t),d=cos(a+w),h=sin(a+w);
   return [p,p.clone().add(v(d*(l*.42)-.43,-l*.56,h*(l*.4))),p.clone().add(v(d*l*.55-.64*l,-1.57*l,h*l*.6-.21)),.22-.152*x+.08*z+r3(-.12,.23)]
  },.51);seed=holdSeed
 }
 end.scale.setScalar(off);let toe=group('Contact',end,[0,.34,.33]);
 limbs.push({i,s,g,bits,pin,end,toe})
}
let fore=limbs[1],frontTip=fore.toe;

// Rig in scene units. Each hard segment has a fixed length in all poses.
// The foot is the end effector. Project the preferred ankle direction into
// its feasible cone, then solve a sphere intersection for the middle joint.
const legSpan=[
 [6090,5860,4940], [8010,9120,1620],
 [7880,6410,6530],[7880,6410,6530],
 [9390,8320,7040],[9390,8320,7040],
 [10720,9720,7390],[10720,9720,7390]
];
function rigidLeg(i,s,a,b,c,e,t){
  const id=i*2+(s>0?1:0);
  const [L,U,V]=legSpan[id],toe=e.clone(),toward=a.clone().sub(toe),d=toward.length();toward.normalize();
  const guide = c.clone().sub(toe);
  if(i===0&&s>0){
    const f=filmSecond.value;
    const hand=kv(f,[[0,.25,.89,-.41],[6.67,.36,.82,-.51],[8.4,.68,.644,-.387],[11.26,.544,.734,-.43],[13.85,.555,.708,-.483],[15.51,.605,.72,-.386],[16.34,.507,.78,-.338],[17.751,-.416,.806,-.478],[18.81,-.664,.677,-.27],[19.352,-.565,.702,-.404],[19.98,-.329,.822,-.527],[20.72,.2,.884,-.44],[21.49,.357,.75,-.58],[23.79,.352,.79,-.529]]);
    guide.copy(hand);
  }
  guide.normalize();
  const dot=cl(guide.dot(toward),-1,1);
  const maxReach=L+U-24,minReach=abs(L-U)+24;
  const lower=(d*d+V*V-maxReach*maxReach)/(2*d*V),upper=(d*d+V*V-minReach*minReach)/(2*d*V);
  if(lower>=1.||upper<=-1.)throw Error('Leg range '+id+' '+d+' '+t);
  const proj=cl(dot,Math.max(-1,lower),Math.min(1,upper));
  const side=guide.clone().addScaledVector(toward,-dot);
  if(side.lengthSq()<1.e-8)side.set(s,.11,0).cross(toward);
  c.copy(toe).addScaledVector(toward,V*proj).addScaledVector(side.normalize(),V*qrt(Math.max(0,1-proj*proj)));
  const axis=c.clone().sub(a),reach=axis.length();axis.normalize();
  const along=(reach*reach+L*L-U*U)/(2*reach);
  const height=qrt(Math.max(1.e-6,L*L-along*along));
  const pole=b.clone().sub(a).normalize();
  const hint = new T.Vector3(s,.416+.14*i,.06).normalize();
  pole.lerp(hint,i===0? (s>0?.53:.59):.772);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  b.copy(a).addScaledVector(axis,along).addScaledVector(pole,height);
}
// The unloaded line has a downwind belly. The hook seats in its low point.
// A hook picks an existing line. Until it slips free, positions lie on a sphere
// around the loaded wing. This keeps the 3-D span bounded while the camera tracks.
function arcEnd(wing,vector,radius) {
 const ray=vector.clone().normalize(),u=ray.dot(wing);
 const dx=radius*radius-wing.lengthSq()+u*u;
 return dx>0?ray.multiplyScalar(u+Math.sqrt(dx)):wing.clone().addScaledVector(vector.clone().sub(wing).normalize(),radius)
}
function preLoad(clock){return 218.+3.8*ss(8.5,13.96,clock)+1.22*shiver(clock,8.455,13.6,3.44)}

const biteAt=.54;
function cableBelly(t){
 let w=ss(14.04,15.984,t)*(1-ss(16.46,17.21,t));
 return v(-15.24*w,-24.1*w,0)
}
function gatheringPoint(a,n,t){return a.clone().lerp(n,biteAt).add(cableBelly(t))}
function walk(t){
 const p=kv(t,[
   [0,54,359,-357],[5.8,46,351,-344],[7.49,35,314,-331],[8.69,24,277,-315],[9.64,17,240,-293],[10.71,20,213,-277],[11.65,12.4,190.6,-247],[12.42,10,181,-239],[13.37,3,175.3,-232],[14.02,1.6,178,-232],[15.42,4.9,215,-262],[16.91,-3.6,242,-284],[17.91,-16,259,-323],[18.51,-28,258.5,-321],[19.16,-43,250.5,-302],[20,-51,237,-287]]);
 face.position.copy(p).multiplyScalar(M);face.position.y+=.79*M*sin(t*1.52);
 face.rotation.set(.306+.046*ss(9.84,11.3,t)+.089*ss(15.,19.7,t),
  -.12-.087*sin(.821*t+1.54)+.154*ss(16.61,19.48,t),
  .051*sin(.83*t)-.143*ss(9.62,10.98,t)+.147*ss(11.91,14.19,t)+.062*ss(18.01,19.62,t));
 let find=ss(6.84,8.58,t)*(1.-ss(9.51,11.56,t));
 cara.rotation.x=-.194*find+.026*ss(10,11.9,t)*(1.-ss(12.1,13.77,t));
 cara.rotation.y=.314*find-.031*ss(10.38,11.68,t)*(1.-ss(11.82,13.46,t))+.045*ss(11.98,12.4,t)-.017*ss(14,16.5,t);
 for(let j=0;j<2;j++){
   let s=j*2-1;
   let open=ss(11.47+j*.211,12.69+j*.127,t)*(1.-ss(13.17,14.54,t));
   fangs[j].rotation.z=s*(-.056+.017*sin(2.6*t+j)+.051*ss(9.4,10.93,t)+.216*open+.078*ss(17.18,18.45,t)-.143*ss(18.45,19.56,t));
   fangs[j].rotation.x=-.051-.113*ss(15,19,t)+.026*cos(t*3+j)-.083*open
 }
 floorJaw.rotation.x=-.13*ss(17.92,19.49,t)-.058*cos(2.1*t);
 floorJaw.rotation.z=.034*sin(t*2.84);
 face.updateMatrixWorld(true);
 for(let {i,s,g,bits,pin,end} of limbs){
  let a=face.localToWorld(v(s*25,-6-i*3,-27-14*i)).divideScalar(M),b,c,d;
  if(i===0&&s===1){
   b=kv(t,[[0,244,391,-253],[6.3,226,366,-239],[7.95,193,317,-216],[9.31,171,276,-221],[10.6,149,224,-221],[11.7,139,201,-205],[13.3,165,204,-158],[16,148,221,-177],[18.33,133,404,-243],[20,92,462,-243]]);
   c=kv(t,[[0,163,262,-193],[5.28,157,260,-179],[6.92,106,193,-164],[7.43,93,151,-157],[8.22,91,116,-143],[9,96,99,-154],[10.57,89,84,-153],[11.69,96,82,-145],[13.38,113,116,-120],[15.4,102,113,-64],[16.7,54,116,-33],[17.4,44,102,-27],[18.23,104,177,-180],[19.1,71,178,-195],[20,50,191,-194]]);
   d=kv(t,[[0,950,1360,-939],[5.7,617,1111,-542],[6.44,328,561,-323],[6.85,190,276,-263],[7.23,109,107,-245],[7.421,77,63,-239],[8,65,22,-277],[8.73,75,7,-347],[9.89,97,0,-446],[10.68,102,-6,-539],[11.4,92,-9,-610],[11.62,72,.8,-633],[11.90,57,14,-667],[13.25,41,232,-700],[13.61,34,271,-702],[14.36,30,265,-630],[15.1,23,153,-432],[15.9,4,57,-307],[16.6,-1,4,-243],[17.4,2,-2,-232],[17.76,17,20,-252],[18.09,61,72,-327],[18.65,186,70,-633],[19.34,216,86,-832],[19.52,222,89,-858],[19.73,231,183,-946],[20,268,209,-992]]).divideScalar(M);
   end.rotation.z=lerp(-.421+.077*sin(t*1.71+.6)-.276*ss(6.2,6.95,t)*(1.-ss(7.14,7.73,t))-.395*ss(11.26,12.98,t),.102*sin(t*.78),ss(13.79,15.5,t))+.115*ss(15,16.09,t)-.723*ss(16.24,16.99,t)+.32*ss(17.16,17.8,t);
  }else if(!i){
   b=kv(t,[[0,-207,387,-261],[6.2,-62,348,-234],[8.43,14,285,-183],[9.45,19,217,-163],[10.34,-27,204,-191],[11.54,-90,199,-218],[12.84,-167,178,-228],[15,-204,201,-191],[16.65,-195,271,-241],[18.27,-161,269,-289],[19.4,-159,261,-271],[20,-178,251,-267]]);
   c=kv(t,[[0,-264,187,-198],[6.43,-223,180,-179],[8.64,-78,176,-124],[9.51,-49.3,113,-113],[10.41,-67.3,83,-158],[11.62,-93.91,41,-195],[12.8,-162,12,-166],[15,-199,21,-174],[16.65,-167,66,-229],[18.27,-136,126,-255],[19.4,-138,112,-250],[20,-122,99,-231]]);
   d=kv(t,[[0,-313,58,-197],[6.86,-247,49,-194],[8.19,-152,87,-156],[9.16,-80.11,27,-131],[9.79,-55.91,-18.41,-133],[10.53,-48.73,-53.21,-146],[11.53,-86.5,-91.2,-167],[13,-163,-126,-145],[15,-191,-134,-165],[16.65,-145,-102,-257],[18.27,-87,-9,-210],[19.4,-53,-31,-183],[20,-26,-28,-173]]);
   end.rotation.z=.205*sin(1.3*t+.8)+.14;
  }else{
    let stride=t*.69+i*1.93+s*.8;
    let dist=1-ss(13.42,17.7,t);
    let lift=ss(8.+i*.74,9.91+i*.43,t)*(1.-ss(11.88+i*.25,14.02+i*.48,t));
    let high=36.*cos(stride);
    b=p.clone().add(v(s*(172+62*i+high),86-66*i+47*sin(stride),-77-43*i));
    c=p.clone().add(v(s*(283+61*i+high),-43-74*i+high,-120-53*i));
    d=p.clone().add(v(s*(242+73*i+high),-303-48*i,-108-61*i));
    if(s===-1&&i===1){
     b.lerp(v(-166+18*sin(t*1.65),174+20*cos(stride),-343),lift);
     c.lerp(v(-215,-33,-323),lift);d.lerp(v(-131,-222,-286),lift)
    }
    if(s===1&&i===1){
     b.lerp(v(181-26*cos(t),141+21*sin(t*1.42),-314),lift);
     c.lerp(v(248,-61,-257),lift);d.lerp(v(126,-235,-302),lift)
    }
  }
  if(i>0){
    const u=ss(13.09+i*.17,17.38+i*.23,t);
    let arch;
    if(i===1)arch=[v(s*149,139+s*5,-371),v(s*139,21+s*7,-338),v(s*129,-164,-309)];
    if(i===2)arch=[v(s*184,254+s*7,-461),v(s*223,74+s*19,-413),v(s*245,-194,-390)];
    if(i===3)arch=[v(s*126,101+s*27,-511),v(s*159,-22+s*18,-498),v(s*151,-221,-460)];
    let x=12.6*sin(t*1.312+i*.96+s*1.2),y=15*cos(t*1.4+i*2.-s);
    b.lerp(arch[0].add(v(x,y,.8*x)),u);
    c.lerp(arch[1].add(v(.84*x,-y,x)),u);
    d.lerp(arch[2].add(v(x*1.7,-y,y*.5)),u);
  }
  a.multiplyScalar(M);b.multiplyScalar(M);c.multiplyScalar(M);d.multiplyScalar(M);
  if(!i&&s===1){
   end.rotation.z+=.614*ss(15.29,16.81,t)*(1.-ss(17.24,18.4,t))+.149*ss(20.30,21.88,filmSecond.value);
   end.rotation.x=-.306*ss(20.326,21.872,filmSecond.value);
   end.rotation.y=-.319*ss(20.341,21.867,filmSecond.value);
  }
  end.position.copy(d);
  if(!i&&s===1&&t>15.16){
   let hit=pickTarget.clone();
   let s0=end.children.find(o=>o.name==='Contact').position.clone().multiply(end.scale).applyQuaternion(end.quaternion);
   hit.sub(s0);
   end.position.lerp(hit,ss(15.16,15.89,t));
  }
  if(!i&&s===1){
   const cr=ss(14.58,15.31,t)*(1.-ss(15.31,15.96,t));
   end.position.x-=cr*69.;
   end.position.y+=51*ss(14.73,15.31,t)*(1.-ss(15.31,15.96,t));
  }
  if(!i&&s===1&&filmSecond.value>6.58&&filmSecond.value<14.114){
   const at=filmSecond.value;
   const seat=end.children.find(o=>o.name==='Contact').position.clone().multiply(end.scale).applyQuaternion(end.quaternion);
   const aim=end.position.clone().add(seat);
   const held=arcEnd(world(bTip),aim,preLoad(at));
   end.position.lerp(held.sub(seat),ss(6.58,8.094,at)*(1.-ss(13.811,14.114,at)));
  }
  end.updateMatrixWorld(true);let e=end.localToWorld(v(2.48*s,11,0));
  rigidLeg(i,s,a,b,c,e,t);
  setSpar(bits[0],a,b);setSpar(bits[1],b,c);setSpar(bits[2],c,e);pin[0].position.copy(b);pin[1].position.copy(c);
 }
}

