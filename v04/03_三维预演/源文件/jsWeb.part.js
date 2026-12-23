seed=3672095734;
const nets=group("D | Layered aerial silk",stage);nets.scale.setScalar(.282);
let threadU={time:{value:0},flick:{value:fibre}},threadGeo=[],droplets=[];
let webvert=`attribute float showAt;attribute float strength;attribute float seed;uniform float time;uniform float flick;varying float a;varying float warm;
void main(){
 vec3 p=position;float z=max(0.,time-showAt);float on=smoothstep(.0,1.16,z);
 float thin=.58+.32*sin(seed+z*.9)+.12*sin(seed*2.);
 float s=smoothstep(6.18,8.1,time);float e=length(p.xy-vec2(18.,-9.))*.024;
 float pulse=exp(-pow((time-6.35-e*.37)*3.,2.));
 float pull=smoothstep(11.4,13.48,time);
 p.y-=s*4.27*exp(-e)+pulse*3.84;
 p.y+=pull*13.*exp(-e*.75);
 p.y+=sin(time*.95+p.x*.037+.013*p.y)*(.13+.2*seed*.024)+(1.-s)*.06;
 float rim=smoothstep(.068,.29,abs(p.x)/abs(p.z))*(1.-smoothstep(.47,.68,p.y/abs(p.z)));
 float g=1.-(.937-.35*rim)*smoothstep(6.39,8.93+rim*1.17,time)-(.052+.28*rim)*smoothstep(12.,15.4,time);
 g*=1.-.83*smoothstep(7.37,10.16,time)*smoothstep(.12,.31,p.y/abs(p.z));
 float spec=pow(max(0.,cos(p.x*.048-p.y*.035-time*1.44+seed*.13)),15.);
 float ribbon=exp(-pow((z-.818)*2.817,2.))*(.5+.5*sin(p.y*.112+p.x*.371+time*4.95+seed*3.)); spec+=.65*ribbon;
 a=flick*on*(.242+thin*.478+spec*.526)*strength*clamp(g,.017,1.)*(1.-.8*smoothstep(17.,19.,time));warm=spec;
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=flick*(1.6+spec*3.8+sin(seed))*(1.-.34*s);
}`;
let webfrag=`varying float a;varying float warm; void main(){
#ifdef DEW
float x=length(gl_PointCoord-.5);if(x>.5)discard;float m=smoothstep(.5,.04,x);
gl_FragColor=vec4(mix(vec3(.91,.95,1.),vec3(2.5,2.0,1.42),warm),a*m*1.22);
#else
gl_FragColor=vec4(mix(vec3(.76,.89,.99),vec3(1.53,1.34,1.03),warm),a);
#endif
}`;
function webpoint(x,y,d){return [(.5-x)*-.756*d,(.5-y)*1.333*d,-d]}
function gossamer(data,idx){
 let arr=idx?droplets:threadGeo,geo=new T.BufferGeometry();
 let nm=['position','showAt','strength','seed'];for(let i=0;i<4;i++)geo.setAttribute(nm[i],new T.Float32BufferAttribute(arr.flatMap(q=>i===0?q.slice(0,3):[q[i+2]]),i===0?3:1));
 let ma=new T.ShaderMaterial({uniforms:threadU,vertexShader:webvert,fragmentShader:webfrag,defines:idx?{DEW:1}:{},transparent:true,depthWrite:false});
 let o=idx?new T.Points(geo,ma):new T.LineSegments(geo,ma);o.name=idx?"Aerosol glints":"Main catenaries";o.renderOrder=idx?3:2;nets.add(o)
}
function weave(n,fn,phase,alpha,drift=.2,dew=.26){
 let prev,offset=r3(0,23);
 for(let j=0;j<=n;j++){
  let u=j/n,[x,y,d]=fn(u),k=phase+drift*(.81*x+.438*(1-y))+.1*sin(x*4+y*8+phase);
  let a=alpha*(.75+.23*sin(x*23+y*6+offset)+.13*sin(u*33));
  let fade=n===53?1.-ss(.805,1.,u):n<10?1:ss(0.,.14,u)*(1.-ss(.834,1.,u));
  a*=fade;
  a*=.908+.207*sin(x*64.+y*51.+offset)+.146*cos(191.*x+147.*y+u*.2);
  let P=[...webpoint(x,y,d),k,a,offset+u*5.7];
  if(j)threadGeo.push(prev,P);
  if(rnd()<dew)droplets.push([...P.slice(0,4),a*1.5,P[5]]);
  prev=P
 }
}
function orb(cx,cy,rad,ry,angle,d,N,M,start,alp,slant,delay){
 const ang=Array.from({length:N},(_,i)=>TAU*(i+r3(-.21,.18))/N+.22),reach=ang.map((u,i)=>1+.086*sin(6*u)+.046*sin(3*u+2));
 function uv(i,r){i%=N;let a=ang[i]+.026*sin(r*8+i*.75)+.023*sin(r*14.+i*.19);let x=r*reach[i]*cos(a)*rad,z=r*reach[i]*sin(a)*ry;
 return [cx+x*cos(angle)-z*sin(angle),cy+(x*sin(angle)+z*cos(angle))*.561,d*(1+slant*x+.099*z+.017*cos(12*r+i*.4))]}
 for(let i=0;i<N;i++){
  weave(53,u=>uv(i,.012+u*1.14),start+.15*sin(i*7),alp*(i%3?.93:1.15),delay,.25);
  for(let j=1;j<=M;j++){
   let f=(j+.24*sin(i*.84+j*.42))/M;
   let A=uv(i,f),B=uv((i+1)%N,(j+.24*sin((i+1)*.84+j*.42))/M);
   let sag=.0093*f*r3(.37,1.68);
   weave(8,u=>[lerp(A[0],B[0],u),lerp(A[1],B[1],u)+sin(u*pi)*sag,lerp(A[2],B[2],u)],start+.29+r3(-.221,.36),alp*(j%4?.71:.92),delay,.14)
  }
 }
}
for(let i=0;i<15;i++){
 let x0=-.19,x1=r3(.8,1.69),y=r3(-.23,.29),drop=r3(.20,.40),depth=r3(65,195);
 weave(125,u=>[lerp(x0,x1,u),y+drop*sin(u*pi)+.045*sin(1.3+u*7+i)*sin(pi*u),depth*(1+.12*sin(2*u+i)+u*.12)],2.67+i*.104,.794,1.23,.389);
}
orb(-.032,.374,.696,.489,-.29,162,21,11,2.94,.64,.4,1.03);
orb(.738,.23,.735,.509,.21,233,23,14,3.55,.914,-.33,1.41);
orb(.282,.279,.325,.19,-.48,408,23,10,4.93,.435,.27,.91);
orb(.856,.957,.85,.34,-.20,315,18,10,4.47,.31,.45,.97);
for(let i=0;i<16;i++){let x=r3(.34,.66),y=r3(.635,.735),a=i%2?-.19:1.2,b=r3(-.16,.64),d=r3(155,311);
 weave(60,u=>[lerp(x,a,u),lerp(y,b,u)+sin(pi*u)*r3(.023,.026),lerp(113,d,u)],2.61+r3(0,1.48),.672,1.02,.32)}
let webSaved=seed;
for(let w=0;w<35;w++){
 let x1=r3(-.45,.68),x2=x1+r3(.76,1.32),y0=r3(-.17,.43),yf=y0+r3(-.54,.16),fall=r3(.11,.328),d=r3(118.,408.);
 weave(81,u=>[lerp(x1,x2,u),lerp(y0,yf,u)+sin(pi*u)*fall,d*(1.+.21*sin(u*pi+w))],2.76+r3(.3,2.38),r3(.16,.49),1.4,.284);
}
seed=webSaved;
gossamer(null,0);gossamer(null,1);
function dynamic(n,count,w,opacity,ma,lineCount=37,wingIndex=-1){
 let xy=new Float32Array((lineCount-1)*2*3*count),g=new T.BufferGeometry(),pos=new T.BufferAttribute(xy,3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);
 let m=new T.LineBasicMaterial({color:ma,transparent:true,depthWrite:false,opacity});let z=new T.LineSegments(g,m);z.name=n;z.frustumCulled=false;z.renderOrder=4;z.userData.fibres=count;stage.add(z);
 let offs=Array.from({length:count},(_,i)=>[w*(i/Math.max(1,count-1)-.5),r3(-.23,.23)*w,r3(.15,.64)*w]);
 let N=lineCount-1;
 // Vary the silver response along a filament to break up the linear specular.
 const colour=new Float32Array(xy.length);let cur=0;
 function spectral(j,u){
  let response=.522+.24*cos(1.37*j+4.15*u)+.142*sin(23.46*u+j*1.12)+.137*cos(j*7.63+38.1*u);
  if(wingIndex===0)response=.595+.381*sin(2.*j+10.*u)+.131*cos(1.34*j+27.*u);
  if(n.includes('picked'))response+=.177;
  if(n.includes('primary'))response+=.091;
  if(n.includes('ridge'))response-=.152;
  response=cl(response,.136,1.12);
  colour[cur++]=response;colour[cur++]=response;colour[cur++]=response;
 }
 for(let j=0;j<count;j++)for(let i=1;i<=N;i++){spectral(j,(i-1)/N);spectral(j,i/N)}
 g.setAttribute('color',new T.BufferAttribute(colour,3));m.vertexColors=true;
 return (A,B,vis=1,sag=0,pulse=-1,displace=0,randAmp=0)=>{
 m.opacity=opacity*vis*fibre;z.visible=vis>.0005;let idx=0;
 if(!z.visible)return;
 for(let j=0;j<count;j++){
 let [ox,oy,oz]=offs[j],x1,y1,z1;
 let kind=wingIndex>=0?1:n.includes('picked')?2:n.includes('same')?3:0;
 let torn=.3+.7*sin(j*.873+2)*sin(j*.873+2),of=j%4===3;
 let start=A.clone();if(wingIndex>=0){
 let xx=(wingIndex?1160:234)+ox*(wingIndex?48:44);
 start=stay(wingIndex,xx,-.19+oy*.19);
 ox*=.008;oz*=.46
 }
 for(let i=0;i<=N;i++){let u=i/N,s=sin(u*pi),D=(u-pulse)*21,wave=displace*Math.exp(-D*D*.5)*sin(2.13*D);
  wave*=ss(0,.064,u)*(1.-ss(.936,1.,u));
  let x=lerp(start.x,B.x,u)+ox*(1-u)+s*oy+.51*wave,y=lerp(start.y,B.y,u)-s*(sag+oz)+wave+randAmp*s*sin(i*.36+ox*4),d=lerp(start.z,B.z,u)+s*ox*.35;
  if(kind===1){
    let energy=(of?.98:.29)*(1.-.845*ss(11.53,12.62,threadU.time.value));
    let leaf=energy*sin(u*pi);
    x+=leaf*(sin(j*1.67+3.8*u)+.179*sin(17.31*u-j)+.07*sin(6.*u+threadU.time.value));
    y+=leaf*(.013*cos(11.7*u)+.387*sin(j*.773+5.23*u)-.23)+s*oy*(wingIndex?.18:1.29);
    d+=leaf*(.33*cos(7.*u-j)+.16*sin(4.3*u+threadU.time.value));
  }
  if(kind===0){x+=s*(.42*sin(u*6.76+j)+.715*cos(u*1.76+j*2.37));y+=s*.583*cos(j*.72+u*4.8)}
  if(kind===2||kind===3){
    let vel=sin(pi*u),spr=sin(5.*pi*u),r=kind===2?1:1.27;
    let looseness=(of?.277:.059)*r*(1.+.51*ss(17.5,19.7,threadU.time.value));
    let mV=looseness*(.74+.47*sin(u*8.+j*4.6))*sin(u*7.12+j*.57+threadU.time.value*2.61);
    x+=vel*mV+sin(j*7.36)*looseness*.34*(1-u)+vel*.7*looseness*cos(j*.8+u*20.)*.36;
    if(wingIndex<0&&kind===2){
     let rapid=ss(16.56,18.37,threadU.time.value);
     x+=s*rapid*sin(j*.74+u*11.21)*.036*(.15+torn);
    }
    y+=vel*(looseness*(.54*torn+sin(u*8+j*.533+threadU.time.value*.872)*.41));
    d+=mV*vel*1.7;
    if(kind===3){x+=.102*cos(j*.62)*u*u;y+=(.16*sin(j*3.41)-.036)*u;}
  }
  if(i){pos.setXYZ(idx++,x1,y1,z1);pos.setXYZ(idx++,x,y,d)}x1=x;y1=y;z1=d
 }}pos.needsUpdate=true}
}
let anchorSeed=seed;
let toB=dynamic("D • primary tie",23,6.84,.412,0xf8eddb,37,1),BA=dynamic('D • same cable',11,.071,.427,0xfbf3e3,106),pickA=dynamic("D • picked strands",44,.243,.216,0xfff4e3),outA=dynamic("D • to arch",9,.079,.33,0xfff6df),catchB=dynamic("D • ceiling stays",4,6.2,.412,0xe1f2ff,37,1),Bleft=dynamic("D • outer hedge",6,7.61,.304,0xe7f6ff,37,0);
seed=anchorSeed;for(let j=0;j<(14+8+44+9+4+3)*2;j++)rnd();let stock=seed;
let ridge=dynamic('D • raised ridge',6,.135,.137,0xeae2d5,48),fanOutside=dynamic('D • outer arch',3,.089,.211,0xedf7ff,33);
seed=stock;
function spiderLinks(t){
 let a=world(aTip),b=world(bTip),h=world(frontTip),n=world(bNose);
 let p=ss(7.409,7.534,t),r=ss(11.34,11.83,t),u=ss(13.655,14.34,t),m=ss(16.44,16.47,t),hook=ss(16.79,17.51,t);
 let slack=v(22.9,13.23,-101.35).lerp(h,p);
 let gT=.19+.79*ss(1.65,4.24,t)-.321*ss(7.17,9.51,t)+.286*ss(11.57,12.49,t);
 bCover.material.opacity=(.086+.077*gT)*fibre;bHalo.material.opacity=(.19+.134*gT)*fibre;
 toB(b,slack,(1-u)*(.027+.62*ss(2.59,5.07,t)+.26*ss(7.12,7.9,t)),  .685*(1-p)+.75*(1-r),1-(t-11.58)*3,.68);
 let farNode=v(150,191,-324);
 ridge(slack,farNode,(1.-u)*(.061+.671*ss(2.15,4.53,t)),1.69*(1.-r)+1.63*p);
 fanOutside(slack,v(122,68,-234),(1.-u)*(.07+.782*ss(2.46,4.53,t)),3.81*(1.-r)+.346,0,.14);
 let left=stay(0,215,-.16);
 catchB(b,v(135,185,-329),(.04+.405*ss(2.29,4.84,t))*(1.-ss(14.,16.9,t)),4.85-4.51*r);
 Bleft(left,v(-94,39,-164),(.084+.547*ss(2,4,t))*(1.-ss(14.,16.9,t)),6.2*(1-r)+1.4);
 BA(a,n,(1-ss(13.75,14.6,t))*( .031+.126*ss(.45,2.87,t)+.266*ss(11.48,13.37,t)),.423*(1-r),1-(t-12.68)/1.17,.257);
 let mid=a.clone().lerp(n,.116);mid.lerp(h,m);
 pickA(a,mid,ss(13.69,14.59,t),.004*(1-hook),1-(t-17.34)*3.1,.085);
 outA(mid,n,ss(13.67,14.63,t),.32*hook);
}
