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
 function carve(t,a,flap=0){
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
    return [p,mid,end,r3(.0271,.073),light,r3(-.81,.81)]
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
 let g=group("C • leg "+(i+1)+(s>0?" R":" L"),stage),r=(i===0?9.7:7.29)*(1-i*.075);
 let bits=[spar(g,'Femur',r,r*.87,i?500:1800),spar(g,'Tibia',r*.818,r*.528,i?480:1400),spar(g,'Metatarsus',r*.577,r*.246,i?280:800)];
 let pin=[stone("Patella",g,beetle,[0,0,0],[r*.852,r*.951,r*.813]),stone("Ankle",g,beetle,[0,0,0],[r*.592,r*.636,r*.561])];
 let end=group('Single inward hook',g);
 let off=i===0&&s===1?.747:.681;let pts=[[s*2.4,10.6,0],[s*1,8,.3],[-s*.6,5.1,.7],[-s*1.05,1.9,.9],[-s*.6,.38,.68],[s*.3,-.05,.3],[s*1.47,.1,.01]];
 coneCurve("Tarsal hook",end,clawMat,pts,[3.28,2.97,2.17,1.42,.755,.35,.015],103,86,.0048);
 let knuckle=stone("Guard",end,beetle,[s*2.58,11.4,-.1],[3.48,3.03,3.32]);
 let wrist=coneCurve('Overlapping tarsal hood',end,beetle,[[s*2.4,11.92,.04],[s*2.17,10.44,.11],[s*1.6,9.02,.29],[s*1.36,8.61,.37]],[3.38,3.51,3.406,3.29],36,50,.025);
 atlasUV(wrist,(a,k,uv)=>[uv.getX(k),.68-uv.getY(k)*.214]);
 edgeFibers(end,'Tarsal cilia',79,()=>{let a=rnd()*TAU,x=3.26*cos(a),z=3.26*sin(a),p=v(x+s*1.61,9.45+r3(-.53,1.31),z+.33);
 return [p,p.clone().add(v(.288*x-.5*s,-.84,.28*z)),p.clone().add(v(x*.22-s*1.03,r3(-3.1,-1.5),z*.24)),.31-.1*x]},.63);
 if(!i){
 let estate=seed;
 edgeFibers(end,'Guard hairs • lower lip',290,()=>{
   let q=TAU*rnd(),x=3.28*cos(q),z=3.28*sin(q),g=v(x+s*1.82,9.59+r3(-.47,1.78),z+.29);
   let l=r3(.37,1.16),rz=sin(q);
   return [g,g.clone().add(v(.143*x,-.48,.121*z)),g.clone().add(v(x*.325-s*1.236,-2.835*l,z*.16+rz*.27)),.36-.097*x+.069*z]
 },.68);seed=estate;
 }
 end.scale.setScalar(off);let toe=group('Contact',end,[0,.34,.33]);
 limbs.push({i,s,g,bits,pin,end,toe})
}
let fore=limbs[1],frontTip=fore.toe;

// The two contact points are constrained. Guide poses choose which side each joint folds to.
// Length correction runs forwards and backwards from the fixed ends. Hidden reach is
// shared by the upper segments during entry from beyond the cloud bank.
function reach(a,b,c,e,s,t){
 const warm=ss(5.36,7.24,t)*(1.-ss(18.5,19.98,t)),a0=b.clone(),b0=c.clone();
 if(!warm)return;
 let len=s===1?[66.1,56.4,37.45]:[58.8,59.3,62.8],D=e.distanceTo(a);
 let over=Math.max(0.,D+1.6-len[0]-len[1]-len[2]);
 len[0]+=over*.72;len[1]+=over*.28;
 if(s===1){
  let rise=ss(11.69,13.36,t)*(1.-ss(15.2,16.9,t));
  b.add(v(7*rise,5.4*rise,-2.5*rise));c.add(v(10.82*rise,-6.46*rise,3.46*rise));
  let pick=ss(13.74,15.91,t);
  c.add(v(13.*pick,12.35*pick,-7.5*pick));b.add(v(10.25*pick,3.21*pick,-12.3*pick));
 }
 let put=(P,Q,r)=>P.sub(Q).setLength(r).add(Q);
 for(let j=0;j<11;j++){
 put(c,e,len[2]);put(b,c,len[1]);
 put(b,a,len[0]);put(c,b,len[1])
 }
 let g=s===1?.968:.87;
 b.lerp(a0,1.-warm*g);c.lerp(b0,1.-warm*g)
}
function walk(t){
 let drop=ss(5.5,9.5,t),raise=ss(11.56,13.46,t),emerge=ss(6.6,10.1,t);
 let p=kv(t,[[0,36,111,-214],[6.7,31,106,-211],[8.65,29,101.4,-206],[10.39,26.75,98.43,-204],[11.79,22.57,92.02,-195],[12.98,18.97,82,-174],[15.2,7,63,-106],[17.31,8,47.8,-76],[18.08,7.43,31,-62.7],[18.84,4.14,16.7,-52.8],[19.11,3.23,11.35,-43.1],[19.57,6.41,3.12,-19.72],[19.82,6.75,2.57,-16.84],[20,6.89,2.05,-16.04]]);
 let contact=ss(18.98,19.602,t);
 p.addScaledVector(v(-.818,-1.605,10.55),contact);
 let settle=ss(19.293,19.646,t);
 let closeStop=kv(t,[[19.24,2.98,5.94,-19.34],[19.56,5.722,1.278,-7.319],[19.764,5.796,1.136,-6.877],[20,5.851,1.225,-6.71]]);
 p.lerp(closeStop,settle);
 face.position.copy(p);face.position.y+=.62*sin(t*1.9);
 face.rotation.set( .192+.05*ss(10,12.82,t)-.176*ss(15,19.83,t),-.096-.042*sin(1+t*.83)-.051*ss(18.94,19.76,t),.037*sin(.83*t)-.139*ss(9.69,10.75,t)+.099*ss(12.8,14.68,t)+.143*ss(18.11,19.84,t));
 let find=ss(6.97,8.49,t)*(1.-ss(10.29,12.08,t));
 cara.rotation.x=-.202*find+.063*ss(10,11.9,t)*(1.-ss(12.1,13.77,t));
 cara.rotation.y=.285*find-.031*ss(10.38,11.68,t)*(1.-ss(11.82,13.46,t))+.045*ss(11.98,12.4,t)-.017*ss(14,16.5,t);
 for(let j=0;j<2;j++){let s=j*2-1;fangs[j].rotation.z=s*(-.053*(1.-ss(12.2,15.87,t))+.039*ss(10.52,11.43,t)*(1.-ss(11.79,12.88,t))+.009+.013*sin(2.76*t+j)-.016*ss(10,11,t)+.014*ss(17.63,18.65,t)-.079*ss(18.53,19.76,t));fangs[j].rotation.x=-.036-.121*ss(15,19,t)+.022*cos(t*3+j)}
 floorJaw.rotation.x=-.09*ss(17.78,19.47,t)-.046*cos(2.1*t);
 floorJaw.rotation.z=.034*sin(t*2.84);
 face.updateMatrixWorld(true);
 for(let {i,s,g,bits,pin,end} of limbs){
  let a=face.localToWorld(v(s*25,-6-i*3,-27-14*i)),b,c,d;
  if(i===0&&s===1){
   b=kv(t,[[0,69,104,-181],[5.52,66,91,-171],[8,57,87,-165],[10,51,78,-159],[11.63,50.9,77,-154],[13.6,44,87,-122],[15.17,51,71,-77],[16.92,53,57,-54],[19.6,72,50,-9]]);
   c=kv(t,[[0,60,58,-134],[5.28,54,56,-128],[7.43,44,45,-118],[9,38,37,-114],[11.6,38.23,34.04,-109],[13.38,39,63,-97],[15.4,29,45,-37],[16.7,14,28,-22],[17.4,12,27,-21],[18.23,22,34,-15],[20,44,66,8]]);
   d=kv(t,[[0,46.8,27.11,-117],[5.7,41.7,58.18,-112],[6.48,39.1,54.3,-110],[6.92,34.1,37.9,-103],[7.2,28.53,21.8,-101],[7.421,22.62,12.96,-100.95],[7.99,19.8,6.2,-94],[8.73,19.27,4.13,-93],[9.89,20.44,5.27,-92.6],[10.68,21.82,6.56,-92],[11.4,21.37,7.07,-91],[11.62,20.44,7.61,-90],[11.899,20.3,9.16,-89.2],[13.48,13.2,40.3,-82.5],[14.36,8,36.3,-62],[15.1,7,19,-40],[15.9,4,6,-26],[16.6,2.2,-1.8,-20],[17.4,2,-2.27,-19.3],[17.76,2.72,.04,-18.8],[18.74,10,21,-16],[19.99,37,44,-3]]);
   end.rotation.z=lerp(-.227+.121*sin(t*1.71+.6)-.432*ss(6.2,6.95,t)*(1.-ss(7.14,7.73,t))-.493*ss(11.26,12.98,t),.162*sin(t*.78),ss(13.79,15.5,t))+.115*ss(15,16.09,t)-.753*ss(16.24,16.99,t)+.32*ss(17.16,17.8,t);
  }else if(!i){
   b=kv(t,[[0,-19,105,-184],[7,-18,97,-175],[8.9,-21,93,-174],[10.6,-15,91,-170],[11.91,-17.76,93.26,-167],[13,-40,87,-156],[18,-48,69,-78],[20,-43,37,-46]]);
   c=kv(t,[[0,-46,68,-158],[6.84,-39,60,-152],[8.85,-38,53,-146],[10.31,-34,46,-141],[11.96,-33.9,45,-143],[13,-46,33,-127],[16,-56,15,-89],[20,-52,-6,-42]]);
   d=kv(t,[[0,-56,18,-131],[7.16,-50,9,-127],[8.92,-41,-2,-118],[10.32,-39.5,-15,-113],[11.53,-37.5,-21.2,-113],[13,-46,-38,-116],[16,-45,-42,-89],[20,-54,-40,-42]]);
  }else{
   let delay=.78+.22*ss(7+i*.21,10.3+i*.17,t),step=ss(10.2+i*.73,12.8+i*.85,t),sweep=sin(t*.64+i*4+s)*7;
   b=p.clone().add(v(s*(54+21*i+sweep),22-16*i+6*sin(t*.51+i),1-29*i));c=p.clone().add(v(s*(89+18*i+sweep),-19-23*i,6-27*i));
   d=p.clone().add(v(s*(79+19*i+sweep),-83-16*i+step*13,-12-24*i));c.x*=1.31-.37*delay;d.x*=1.63-.72*delay;d.y+=22*(1.-ss(6.8+i*.24,9.14+i*.57,t));d.x+=s*(27+11*i)*ss(12.8,16.45,t);
  }
  if(i>0){
   let w=1.-ss(13.8,17.61,t);
   let up=(41+19*i)*w;
   let scuttle=ss(8.12,10.35,t)*(1-ss(11.43,13.36,t));
   if((i===1&&s===-1)||(i===2&&s===1)){
    let h=scuttle*(i===1?1:.64);
    b.y-=36*h;c.y-=41*h;d.y-=27*h;
    b.z+=34*h;c.z+=29*h;d.z+=16*h;
    b.x-=s*59*h;c.x-=s*43*h;
   }
   b.x+=s*(74+24*i)*w;c.x+=s*(61+14*i)*w;d.x+=s*(42+22*i)*w;
   b.z-=(7+9*i)*w;c.z-=(29+13*i)*w;d.z-=(53+17*i)*w;
   b.y+=up;c.y+=up+12*w;d.y+=up+15*w;
   if(s===1||i>1){
     let ang=ss(8.71,10.1,t)*(1.-ss(14.16,16.36,t));
     a.y+=(7+5*i)*ang;a.z-=(5*i+2)*ang;
     b.y+=(32*i+14)*ang;b.z-=(25+7*i)*ang;
     c.y+=(41*i+21)*ang;c.z-=(16+9*i)*ang;
   }
   if(s===-1&&i===1){
     let catchLeft=ss(8.25,10.31,t)*(1.-ss(11.79,13.931,t));
     b.lerp(v(-35.16-6.7*sin(t*2.248),73.7+7.2*sin(t*2.17),-211.5+7.8*cos(t*1.79)),catchLeft);
     c.lerp(v(-98.21,-1.77-9.16*sin(t*2.71),-217),catchLeft);
     d.lerp(v(-125.58,-68.89+8.9*sin(t*2.16),-197),catchLeft);
   }
  }
  if(!i&&s===1){
    let sag=ss(6.1,8.3,t)*(1-ss(11.58,13.31,t));
    b.add(v(-4.1,-11.4,-8.1).multiplyScalar(sag));c.add(v(-1.3,-2.7,-4.74).multiplyScalar(sag));
  }
  end.position.copy(d);
  if(!i&&s===1&&t>15.21&&t<17.34){
   let hit=world(aTip).lerp(world(bNose),.116);
   let s0=end.children.find(o=>o.name==='Contact').position.clone().multiply(end.scale).applyQuaternion(end.quaternion);
   hit.sub(s0);
   end.position.lerp(hit,ss(15.27,16.46,t)*(1-ss(16.46,17.23,t)));
  }
  end.updateMatrixWorld(true);let e=end.localToWorld(v(2.48*s,11,0));
  if(!i)reach(a,b,c,e,s,t);
  setSpar(bits[0],a,b);setSpar(bits[1],b,c);setSpar(bits[2],c,e);pin[0].position.copy(b);pin[1].position.copy(c);
 }
}
