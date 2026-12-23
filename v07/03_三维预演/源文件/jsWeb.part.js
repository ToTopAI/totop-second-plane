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
 float glance=smoothstep(17.56,18.81,time);
 g+=glance*(.117+.134*rim)*(1.-.871*smoothstep(.15,.49,p.y/abs(p.z)))*(.43+.57*pow(max(.0,cos(2.77*time-.031*p.x+.036*p.y)),4.));
 float spec=pow(max(0.,cos(p.x*.048-p.y*.035-time*1.44+seed*.13)),15.);
 float ribbon=exp(-pow((z-.818)*2.817,2.))*(.5+.5*sin(p.y*.112+p.x*.371+time*4.95+seed*3.)); spec+=.65*ribbon;
 a=flick*on*(.137+thin*.368+spec*.543)*strength*clamp(g,.017,1.)*(1.-.03*smoothstep(17.,19.,time));warm=spec;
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
  a*=.834+.25*sin(x*64.+y*51.+offset)+.172*cos(191.*x+147.*y+u*.2)+.18*sin(u*3.8+x*12.+offset);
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
   let sag=.0123*f*r3(.37,1.74);if((i*137+j*997+N*139)%63<7 && j>3)continue;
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
 const bend=n==='D • picked strands'?biteAt/(1-biteAt):n==='D • to arch'?(1-biteAt)/biteAt:0;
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
 const bow=bend?cableBelly(threadU.time.value).multiplyScalar(bend):null;
 vis*=ss(1.566,2.046,filmSecond.value);
 if(n.includes('primary'))vis*=.23+.77*ss(2.216,4.32,filmSecond.value);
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
  if(bow){x+=bow.x*u*(1-u);y+=bow.y*u*(1-u)}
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
    let looseness=(of?.331:.059)*r*(1.+.51*ss(17.5,19.7,threadU.time.value));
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
let toB=dynamic("D • primary tie",23,4.56,.263,0xf8eddb,37,1),BA=dynamic('D • same cable',11,.071,.427,0xfbf3e3,106),pickA=dynamic("D • picked strands",44,.078,.064,0xfff4e3),outA=dynamic("D • to arch",9,.088,.271,0xfff6df),catchB=dynamic("D • ceiling stays",4,6.2,.412,0xe1f2ff,37,1),Bleft=dynamic("D • outer hedge",6,7.61,.304,0xe7f6ff,37,0);
seed=anchorSeed;for(let j=0;j<(14+8+44+9+4+3)*2;j++)rnd();let stock=seed;
let ridge=dynamic('D • raised ridge',6,.135,.137,0xeae2d5,48),fanOutside=dynamic('D • outer arch',3,.089,.211,0xedf7ff,33);
seed=stock;
let catchFinal=dynamic('D • canted sling',7,4.41,.252,0xdee7ed,39,1);
let hitch=dynamic("D • shear",3,1.88,.141,0xddd7c9,39,0);
let drag=dynamic("D • leeward",3,2.31,.117,0xc7e7ff,39,0);
let aft=dynamic("D • yaw",2,1.91,.122,0xffefdd,29);
let meshLine=Array.from({length:7},(_,i)=>dynamic('D • short bridles '+i,2,.447,.093,0xf1f7fd,31));
seed=stock;
const snareNode=v();
function spiderLinks(t){
 let a=world(aTip),b=world(bTip),h=world(frontTip),n=world(bNose);
 let p=ss(7.345,7.42,t),r=ss(11.34,11.83,t),u=ss(13.655,14.34,t),m=ss(16.429,16.46,t),hook=ss(16.79,17.51,t);
 const at=filmSecond.value;
 let slack=b.clone().add(v(67,77,-25));
 if(at>6.58&&p<1){
    let s=ss(6.58,8.154,at);
    let dock=b.clone().add(v(65.31,80.55,-34.59));
    slack.lerp(arcEnd(b,dock,preLoad(at)),s)
 }
 slack.lerp(h,p);
 if(at>=16.34&&at<17.18){
   const release=ss(16.34,17.18,at);
   slack.lerp(b.clone().add(v(91.+38.*release,146.+26.*release,-155.)),release);
 }
 let thin=(1.-.862*ss(5.9,10.98,t))*ss(2.642,4.39,filmSecond.value);
 for(let [q,base] of bindMats)q.opacity=thin*base;
 extra.opacity=.214*thin;
 let gT=.19+.79*ss(1.65,4.24,t)-.321*ss(7.17,9.51,t)+.286*ss(11.57,12.49,t);
 bCover.material.opacity=(.086+.077*gT)*fibre*thin;bHalo.material.opacity=(.19+.134*gT)*fibre*thin;
 toB(b,slack,(1-u)*(.002+.323*ss(1.65,2.08,t)*(1.-ss(2.79,3.49,t))+.62*ss(2.59,5.07,t)+.26*ss(7.12,7.9,t)),  .685*(1-p)+.75*(1-r)+4.29*(1-r)*ss(6.96,8.571,at)+.868*shiver(at,8.559,23.02,3.61),filmSecond.value<3?(filmSecond.value-1.594)*2.32:1-(t-11.58)*3,filmSecond.value<3?.99:.68);
 let farNode=v(150,191,-324).multiplyScalar(M);
 ridge(slack,farNode,(1.-u)*(.061+.671*ss(2.15,4.53,t)),1.69*(1.-r)+1.63*p);
 fanOutside(slack,v(122,68,-234).multiplyScalar(M),(1.-u)*(.07+.782*ss(2.46,4.53,t)),3.81*(1.-r)+.346,0,.14);
 let left=stay(0,215,-.16);
 catchB(b,v(135,185,-329).multiplyScalar(M),(.04+.405*ss(2.29,4.84,t))*(1.-ss(14.,16.9,t)),4.85-4.51*r);
 Bleft(left,v(-94,39,-164).multiplyScalar(M),(.084+.547*ss(2,4,t))*(1.-ss(14.,16.9,t)),6.2*(1-r)+1.4);
 // A different loose edge of the same net trails beyond B. It reaches this wing in view.
 const entered=ss(15.73,16.649,at);
 let mid=gatheringPoint(a,n,t);mid.lerp(h,m);snareNode.copy(mid);
 pickA(a,mid,entered*(.084+.107*ss(17.67,19.5,at)),.216*(1-hook),1-(t-17.34)*3.1,.049);
 outA(mid,n,entered*(1-.158*ss(17.74,19.15,t)),4.2*hook);
  let tension=ss(13.25,16.18,t),line1=v(242,1912,-3810),line2=v(-1694,1047,-3141);
 let line3=v(-514,-1387,-2060);
 catchFinal(b,line1,tension*(.253+.115*ss(18.21,19.57,t)),5.2*(1.-ss(17.71,19.13,t)));
 hitch(left,line2,tension*.518,21-16*ss(18.21,19.78,t));
 drag(left,line3,tension*.473,12.37+6.31*cos(t*3));
 aft(n,line1,tension*.72,25.+16.*sin(2.*t));
 let joint=b.clone().lerp(line1,.15);
 let pnt=left.clone().lerp(line2,.241);pnt.y-=.69*(21-16*ss(18.21,19.78,t));
 meshLine[0](n,joint,tension,15.);
 meshLine[1](joint,pnt,tension*.54,21.8);
 meshLine[2](b,pnt,tension*.67,8.73);
 meshLine[3](left,joint,tension*.3,8.5);
 meshLine[4](pnt,n,tension*.76,10.);
 meshLine[5](left.clone().lerp(line3,.239),joint,tension*.4,31.);
 meshLine[6](left.clone().lerp(line3,.179),n,tension*.713,12.);
}

// Real filaments follow the contact patches on the moving wing, nacelles and hull.
// A 3-D hammered net is advected toward the windows and then pulled tight.
const snagField=(()=>{
 const saved=seed;seed=7195009;
 const geom=new T.BufferGeometry(),capacity=62500;
 const buffer=(key,width)=>{
    const data=new T.Float32BufferAttribute(new Float32Array(capacity*2*width),width);
    data.setUsage(T.DynamicDrawUsage);geom.setAttribute(key,data);return data.array
 };
 const xyz=buffer('position',3),side=buffer('hor',1),absorb=buffer('shine',1),warm=buffer('heat',1);
 const links=new T.BufferAttribute(new Uint32Array(capacity*6),1);links.setUsage(T.DynamicDrawUsage);geom.setIndex(links);
 const yarn=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{coverage:{value:1},flight:filmSecond},
  vertexShader:`
    attribute float hor,shine,heat;
    varying float q,a,h;
    void main(){q=hor;a=shine;h=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying float q,a,h;
    uniform float coverage;uniform float flight;
    void main(){
      float x=abs(q);
      float cov=1.-smoothstep(.18,1.,x);
      vec3 c=mix(vec3(.504,.622,.796),vec3(1.47,1.313,1.069),clamp(h,0.,1.));
      c+=.54*max(0.,h-.897)*vec3(1.1,1.,.89);
      if(flight>15.5){ c=mix(vec3(.311,.395,.517),vec3(1.49,1.469,1.4),smoothstep(-.021,1.,h));c+=.54*max(0.,h-.811)*vec3(1.,.98,.91);c*=.71+.33*cov*.96; }
       c=mix(c,vec3(.004,.009,.014),1.-step(-.01,h));
      gl_FragColor=vec4(c,min(.944,cov*a*coverage));
    }`
 });
 const net=new T.Mesh(geom,yarn);net.name='D • impact shroud';net.layers.set(1);net.frustumCulled=false;net.renderOrder=3;sc.add(net);
 const Q=links.array;let n=0,j=0,sec=0;const knots=[];
 const xy=v(),ab=v();
 function filament(points,r,alpha,heat,id,exportName=null){
    if(alpha<.0008)return;
    const last=points.length-1;
    if(exportName)knots.push({name:exportName,points,alpha,r});
    let pk=false;
    for(let i=0;i<=last;i++){
      const p=points[i],pr=points[i?i-1:0],nx=points[i<last?i+1:last];
      let u=i/last;
      const softness=Math.min(1.,9.8*u+.42,9.8*(1.-u)+.54);
      let rad=(p.rr??1.)*r*softness*(.89+.16*sin(23.*u+id*7.509)+.104*sin(60.*u+id*2.4431));
      let rr=Math.max(1.21*Math.abs(p.z)*(.5/H)*Math.tan(.5*cam.fov*R)*2,rad);
      ab.subVectors(nx,pr);xy.crossVectors(p,ab).normalize().multiplyScalar(rr);
      const k=n*6;
      xyz[k]=p.x-xy.x;xyz[k+1]=p.y-xy.y;xyz[k+2]=p.z-xy.z;
      xyz[k+3]=p.x+xy.x;xyz[k+4]=p.y+xy.y;xyz[k+5]=p.z+xy.z;
      const g=.5+.5*cos(.12*p.y-.239*p.x+.122*p.z+sec*2.13+id*.7);
      let h=heat<0?-1:heat+.636*g**6+.127*cos(u*9.+id*.38);
      const m=n*2;side[m]=-1;side[m+1]=1;
      absorb[m]=absorb[m+1]=alpha*(p.intensity??1.)*Math.min(1.,rad/rr)*(.636+.416*g+.083*sin(39.*u+id*4.9));
      warm[m]=warm[m+1]=h;
      if(pk){Q[j++]=m-2;Q[j++]=m-1;Q[j++]=m;Q[j++]=m;Q[j++]=m-1;Q[j++]=m+1}
      pk=true;n++
    }
 }
 const rngs=Array.from({length:910},()=>Array.from({length:12},()=>rnd()));
 const Y=(k,b=0)=>{const x=rngs[k%910][b]; if(!Number.isFinite(x))throw Error("Invalid fibre seed "+k+" / "+b);return x};
 function chain(a,b,seg,sag,bow,wind=0,phase=0){
   let ps=[];
   for(let i=0;i<=seg;i++){
     let t=i/seg,s=sin(pi*t),q=a.clone().lerp(b,t);
     q.y+=s*(-sag+wind*cos(9.*t+phase)+.081*bow*sin(3.*t+phase));
     q.x+=s*(bow+.773*wind*sin(14.*t+phase));q.z+=s*(bow*.44+.67*wind*cos(7.*t+phase));ps.push(q)
   }
   return ps
 }
 const shellPt=(s,theta,offset=.03)=>{
   let w=tubeLoc(cl(s),theta);
   let out=v(.535*sin(theta),-.843*sin(theta),cos(theta));
   return w.addScaledVector(out,offset).applyMatrix4(jetPose.matrixWorld);
 };
 const wingPt=(slot,x,theta,d=.04)=>{
   let w=airfoil(slot,x,theta,d*cos(theta));
   w.y-=d*sin(theta);
   return w.applyMatrix4(Bwing[slot].matrixWorld)
 };
 // Attachment angles around the aperture, in the order the nodes of the snare close.
 const map=[
   [ .01,1.58,1,1424,.12],[.36,1.559,1,1145,-.92],[.65,1.72,1,912,-.69],
   [.92,1.89,0,.881,-.34],[1.34,2.05,0,.82,-.68],[1.54,2.09,0,.723,-.78],
   [1.84,1.935,0,.52,-.72],[2.32,1.794,0,.414,-.96],[2.65,1.743,-1,296,-.78],
   [2.84,1.877,-1,81,-.36],[3.11,2.014,-1,227,.64],[3.413,2.013,0,.28,-.39],
   [3.685,1.925,0,.122,-.047],[3.92,1.712,0,.055,.34],[4.07,1.785,0,.151,.57],
   [4.47,2.042,0,.277,1.34],[4.911,2.213,0,.336,.83],[5.27,1.992,0,.462,.97],
   [5.463,1.89,1,858,.94],[5.711,1.796,1,937,.89],[6.028,1.71,1,1240,.286]
 ];
 function cradle(time,pull){
   let drift=ss(1.15,6.86,time);
   const m=map.length;
   const pts=[],og=kv(time,[[0,-14,-33,-318.8],[1.54,-16.46,-36.21,-318.2],[2.122,-17.417,-36.13,-324.578],[4.911,-14.5,-43.232,-333.79],[6.74,-7.985,-48.,-343.921],[8.293,2.,-52.,-346.21]]);
   let stretch=ss(1.303,1.884,time);
   for(let i=0;i<m;i++){
     const [a,start,type,x,h]=map[i];
     let A=type===0?shellPt(x,h):wingPt(type>0?1:0,x,h);
     let radius=53+12*Y(i)+12*cos(2*a);
     const end=og.clone().add(v(radius*cos(a),1.32*radius*sin(a),-19.+14.*sin(3*a+.75)-17*Y(i,1)));
     let free=og.clone().add(v(14*cos(a),10*sin(a),-3-2*sin(a)));
     let impact=ss(start-.237,start+.072,time);
     let joint=free.lerp(A,impact);
     const tension=ss(start-.04,start+.23,time);
     const dist=end.clone().sub(joint),sway=2.9*(Y(i,4)-.5);
     function ray(u,bias=0){
       let s=u*u*(3.-2.*u),base=joint.clone().lerp(end,u);
       let arc=sin(pi*u),aWave=1.6*bell((time-start),u*.636,.15)*sin((time-start-u*.67)*21.37);
       base.z-=arc*(5.+.195*dist.length()*stretch);
       base.y+=arc*(-(1.-tension)*4.93-.859+.398*sway+aWave+bias);
       base.x+=arc*(-.869+1.34*sway+.744*aWave-.491*bias);
       return base
     }
     const exposure=ss(1.144,1.569,time)*.037+ss(start-.111,start+.111,time)*(.62+.34*Y(i,2));
     const glint=bell(time,start+.247,.186);
     const thick=(i%5===1||i===13||i===8);
     const show=exposure*(.75+.588*glint);
     for(let k=0;k<(thick?6:2);k++){
       let q=34*i+k,ps=[];
       for(let b=0;b<=26;b++){
         let u=b/26,z=ray(u,(Y(q,3)-.5)*1.47);
         let f=.116+1.67*u*(1.-u);
         z.x+=f*(Y(q,1)-.5)*1.9;z.y+=f*(Y(q,2)-.5)*1.56;ps.push(z)
       }
       let w=k===0?(thick?.073:.032):.012*Y(q,5)+.009;
       filament(ps,w,k===0?.714*show:.573*show,.131+.315*glint,q,k===0&&thick?'Snare • stay '+i:null)
     }
     const r=[0,.037,.084,.142,.215,.328,.429,.56,.715,.918].map((u,k)=>ray(u*(1.+.18*(Y(68*i+k,3)-.5))));
     pts.push({r,show,mid:joint})
   }
   for(let i=0;i<m;i++)for(let k=1;k<=9;k++){
     let a=pts[i],b=pts[(i+1)%m],q=23*i+k;
     let clip=.5*(a.show+b.show);
     if(Y(q,7)<.097&&k!==3)continue;
     const slack=(.217+.105*k)*(.31+1.05*Y(q,6));
     let flash=bell(time,1.842+.166*k+.067*sin(.64*i),.173);
     let row=chain(a.r[k],b.r[k],10,slack,.61*(Y(q,4)-.566),.029,q);
     let width=.016+.012*Y(q,8);
     filament(row,width,clip*(.33+1.119*flash),.174+.491*flash,q);
     if(k<5&&Y(q,4)<.32)filament(chain(a.r[k],b.r[k+1],9,slack,.56,.022,q),.014,clip*.277,.374,q+2)
   }
   return pts
 }

 // Each of the bands consists of a loaded core, loose, slower filaments and contact shade.
 // The sweep goes from the leading edge to the wing box, and over the nose to the cabin.
 function winding(t,pull,pts){
  let sets=[
    // slot (0 = fuselage), start, finish, first station, last station, skew, span, fibres
    [1,1.617,2.574,1441,1104,64.3,120,20],
    [1,1.69,3.212,1429,1242,-39.,108,13],
    [-1,1.76,2.813,76,319,-37.,118,13],
    [0,1.663,2.632,.011,.207,.04,137,14],
    [0,2.294,3.598,.006,.382,-.042,108,21],
    [0,2.65,3.786,.008,.586,.061,125,17],
    [0,2.807,3.459,.004,.187,.071,96,12],
    [1,2.52,4.228,1399,844,95,142,27],
    [1,3.286,4.472,1383,949,-74,127,21],
    [0,3.333,4.65,.062,.752,-.041,115,11],
    [0,1.713,2.535,.147,.559,.091,136,14],[0,1.816,2.631,.37,.668,-.072,122,11]
  ];
  for(let a=0;a<sets.length;a++){
    let [type,b,d,from,to,twist,span,cc]=sets[a];
    if(t<b-.28)continue;
    let over=ss(b-.19,b+.225,t);
    for(let k=0;k<cc;k++){
      let id=400+39*a+k,i=Y(id),j=Y(id,1),q=Y(id,4);
      let light=k%7===0, stray=k%6===3;
      let delay=(q-.54)*(stray?.521:.199);
      let u=ss(b+delay,d+delay,t),cinch=ss(d-.411,d+.2,t);
      let live=ss(b-.197+delay,b+.181+delay,t);
      let rise=1.-cinch,airtight=cl((t-d)*1.3);
      let lead=(type?23.:.046)*rise*shiver(t,d-.4,13.76,5.99);
      let at=lerp(from,to,u)+lead;
      let spacing=(type?48:.043)*(i-.5)*(1.+.8*rise);
      let tilt=twist*(.64+j*.87);
      let arc=[],shadow=[],count=type?22:32;
      const bend=type?.13:.17;
      for(let h=0;h<=count;h++){
        let s=h/count,angle=(s-.5)*pi*(1.04+.696*cinch)+.197*(j-.5);
        let slot=at+spacing+tilt*(.87*sin(angle)+.16*cos(2.*angle+.42));
        let distance=.024+.044*q+(stray?.413:.109)*rise*(.64+.351*cos(s*8+q*7));
        distance+=(1.-live)*(.96+.56*q);
        let p;
        if(type){
          let side=type>0?1:0;
          slot=cl(slot,side?610:51,side?1446:481);
          p=wingPt(side,slot,angle,distance);
          if(k%2===0)shadow.push(wingPt(side,slot+2.34,angle,.018));
        }else{
          p=shellPt(slot,angle,distance);
          if(k%2===0)shadow.push(shellPt(slot+.0039,angle,.018));
        }
        arc.push(p)
      }
      let active=live*(.675+.277*Y(id,7));
      let flash=(.177+.272*i)+.427*bell(t,d+.021,.258);
      let width=light?.042:.012+.014*Y(id,5);
      if(shadow.length>1)filament(shadow,width*1.84,active*.497,-1,id+5);
      filament(arc,width,active*(light?.96:.69),flash,id,k===0?'Snare • band '+a:null);
      // Strand fans pull away from the surface along the tangent before joining the outer mesh.
      if(k<9||stray){
        for(let s of [-1,1]){
          let index=s<0?Math.floor(count*.129*cinch):count-Math.floor(count*.129*cinch);
          let z=arc[index];
          let ax=type?(type>0?.67:-.73):(.27+.54*cos(2.36*a));
          let tangent=type?1.:1.21;
          let x=type?(type>0?21:-27):-11+5.2*cos(2.4*a);
          let offset=(j-.5)*(.37+.67*rise);
          const anchor=type===1?(s<0?[1,2,3]:[20,19,18]):type===-1?(s<0?[8,9,7]:[10,11,12]):(s<0?[9,8,7,6,4,3]:[14,15,16,17,18,19]);
          const sa=anchor[Math.min(anchor.length-1,Math.floor((type?.04+.77*(k%3)/2:cl(to+offset*.38))*anchor.length))];
          const rim=pts[sa].r[3+Math.floor(Y(id,8)*3.994)];
          let movement=sin(t*8.+a+.5*q);
          let dest=chain(z,rim,21,(1.-u)*(.263+3.2*q)+.32+.51*rise*movement,(1.-u)*(.11+1.637*(j-.5))+.46*(j-.5),.137*rise+.04,21*t+i*1.32);
          let drag=active*(.243+.127*rise)*(1.-.77*ss(4.62,5.93,t));
          filament(dest,width,drag,.153+.21*j,id+s);
        }
      }
    }
  }
 }
 function impact(t,nodes){
   // A single route crosses the flight path. Its middle is intercepted, folds around
   // the airframe, then slides along that surface. B never moves as a screen-space cutout.
   const waveStart=1.524;
   const farTop=v(16.,68.,-337.),farBottom=v(-53.7,-111.,-304.);
   farTop.z-=Math.max(0.,t-4.6)**2*8.;farBottom.z-=Math.max(0.,t-4.6)**2*9.4;
   for(let h=0;h<15;h++){
     const id=781+h,off=Y(id)-.5,an=Y(id,2),delay=(an-.29)*.126;
     const hook=ss(1.473+delay,1.779+delay,t),dent=ss(1.536+delay,1.847+delay,t);
     const u=ss(1.634+delay,2.558+delay,t),till=ss(2.843,3.613,t);
     const plane=shellPt(.079+u*(.213+.089*an)+.037*off,-.08+off*.76,.144);
     let catchPt=farBottom.clone().lerp(farTop,.461);catchPt.x+=.846*off;catchPt.z-=.884*off;
     catchPt.lerp(plane,hook);
     const turn=.052*shiver(t,1.848+delay,27,3.8);
     let alpha=(.005+.035*ss(1.26+delay,1.602+delay,t)+.322*hook+.206*bell(t,1.886+delay,.169))*(1.-.72*till);
     for(const direction of [-1,1]){
       const tie=(direction<0?farTop:farBottom).clone();
       tie.x+=off*6.;tie.z+=3.4*(an-.5);
       let seq=[];
       for(let k=0;k<=47;k++){
         let w=k/47;
         const p=catchPt.clone().lerp(tie,w);
         const q=sin(pi*w),tau=t-1.645-1.21*w;
         const recoil=bell(tau,.259,.128)*sin(20.*tau+an*.46)*dent;
         p.x+=q*(3.1+off*1.36)*dent+2.6*recoil*ss(0,.09,w)+q*off*.82+sin(w*31.)*turn;
         p.y+=q*.56*off+.343*recoil;
         p.z+=q*(2.44*dent+off)+1.68*hook*bell(w,.067,.053);
         if(k<4){let arc=shellPt(.079+u*(.213+.089*an)+.037*off+.011*k,off*.76+direction*k*.49-.08,.077);
          p.lerp(arc,hook*(1.-ss(.06,.087,w)))}
         seq.push(p)
       }
       filament(seq,h===2?.041:.013+.014*Y(id,7),alpha,.13+.311*dent,id+14*direction,h===2?'Snare • stop '+direction:null)
     }
   }
   // Engine intakes catch a second family of slack threads, all attached to the airframe.
   for(let slot of [0,1]){
     const a=slot?[726,742,44.8,50.8,4.65]:[181,636,39.4,43.5,-6.92];
     let [x,y,rx,ry,d]=a,air=Bwing[slot];
     function rim(h){
      return jetP(x+rx*1.012*cos(h),y+ry*1.017*sin(h),d+.214).sub(sockets[slot]).applyMatrix4(air.matrixWorld)
     }
     for(let k=0;k<13;k++){
       let id=836+slot*18+k;
       const start=(slot?2.745:1.856)+.72*Y(id,2);
       const hit=ss(start-.21,start+.267,t),taut=ss(start-.009,start+.601,t);
       if(!hit)continue;
       let angle=Y(id,6)*1.35-.35;
       let p=rim(angle+pi),g=rim(angle+.61*Y(id,4)-.29+.66*(1.-taut));
       let pull=slot?wingPt(1,840+110*Y(id,3),.229):wingPt(0,105+143*Y(id),.3);
       let target=nodes[slot?18:11].r[2+k%3];
       let hanging=chain(g,target,13,(1.-taut)*.891,.36,.081,id);
       let drape=chain(p,g,12,.03,.09,.042,id);
       drape.forEach((pt,i)=>{pt.z+=(.055+.531*(1.-taut))*sin(pi*i/12)});
       const width=.013+.011*Y(id,5);
       filament(drape,width,hit*.666,.238,id);
       filament(chain(p,pull,10,.56*(1.-taut),.149,.038,id),width,hit*.55,.197,id);
       filament(hanging,width,hit*.33,.279,id);
     }
   }
 }
 // The material coordinates of the first three crossings never move after
 // contact. The loose edge continues past the pins, then separates under load.
 const witness={pins:[],radius:0,loose:0,mouth:0,branchLength:0,wraps:0,seat:[]};
 const sails=[
 // span station, chord, time of first tack, end station, end chord, time to lay tail, crown, fan bias
 [3.52,.087,16.957,2.01,.318,.339,.112,-1],
 [4.089,.251,17.112,2.46,.623,.391,.083,-1],
 [4.727,.165,17.276,3.81,-.12,.249,.174,-1],
 [5.447,.254,17.426,6.827,.518,.313,.117,1],
 [5.02,.518,17.54,5.974,.927,.613,.214,1],
 [5.747,.118,17.572,7.343,-.08,.342,.209,1],
 [4.378,.538,17.727,3.06,.853,.311,.196,-1],
 [6.433,.241,17.788,8.997,.35,.323,.26,1],
 [4.705,.377,17.491,4.642,.87,.364,.122,-1],
 [5.286,.061,17.453,5.835,-.16,.345,.084,1]
 ];
 const tails=[];
 const lerpV6=(a,b,f)=>a.clone().lerp(b,f);
 function bakeTornEdges(){
   // Sixteen short segments, fixed 120 Hz integration, projected distance
   // constraints, one way friction against the changing airfoil chart.
   for(let j=0;j<14;j++){
     const count=17,h=1/120,rate=120,id=372+7*j,idx=j%8,bar=sails[idx];
     const pin=bar[2],origin=pin-.447-.068*Y(id,6),lag=17.831+.179*j+.327*Y(id,5);
     const total=Math.ceil((24.04-origin)*rate),samples=new Float32Array(total*count*3);
     const span=.849+1.084*Y(id,4),len=span/(count-1),seed=j*1.327;
     const sig=bar[7],x0=bar[0]+.034*Y(id),q0=bar[1]+.012*(Y(id,3)-.5);
     const core=foilPos(x0,q0,.011),g=Y(id,2);
     const floorY=(x,z)=>{
       let q=(z+.232*x)/(4.4-.065*x)+.32;
       return q<-.007||q>=1.008?-8.:.055*x+.18*sin(q*pi)-.12*(1-q)+.0068
     };
     const rail=(f)=>{
       const t=pin-f,u=ss(0,.862,t),vv=ss(0,.362,t);
       return v(core.x-4.72*u-.278*vv-.097*vv*sin(18.7*f+idx),
         core.y+.265*vv+5.87*u,core.z-u*(.703+.322*sin(5.331*f+idx))-.219*vv);
     }
     const old=[],now=[],axis=v(.6+.43*sin(seed),.32*cos(seed+1.),-.196+.39*cos(j)).normalize();
     let first=rail(origin);
     for(let i=0;i<count;i++){
        let p=first.clone().addScaledVector(axis,i*len);
        p.y+=.038*sin(i*.39+seed);
        now.push(p);old.push(p.clone().add(v(-.017,.024,0)));
     }
     const drift=Y(id,7);
     const pinned=new Uint8Array(count);
     for(let g0=0;g0<total;g0++){
       const f=origin+g0*h,at=rail(f),snapped=ss(lag,lag+.082,f);
       const draft=.75-.39*ss(17.32,18.58,f)+.19*ss(20.29,20.89,f);
       const flap=sin(12.91*f+j*.23)+.523*sin(f*6.31+seed);
       const pulse=Math.max(0,1.-Math.abs(f-lag-.065)*8.3)*snapped;
       now[0].copy(at);
       for(let i=1;i<count;i++){
         let p=now[i],b=old[i],u=i/(count-1),wet=pinned[i]!==0;
         if(wet&&snapped<1.)continue;
         const bx=p.x,by=p.y,bz=p.z,contact=p.y-floorY(p.x,p.z)<.008,nu=contact?.739:.965;
         const a=f*9.87+u*4.628+seed,accY=flap*(11.39+g*9.47)+14.*sin(a)-10.86+5.8*drift+(.802+drift)*pulse*81.+6.15*sin(f*2.27+j*1.56);
         p.x+=(p.x-b.x)*nu+h*h*(34.*draft+11.4*sin(a)+6.22*flap);
         p.y+=(p.y-b.y)*nu+h*h*accY;
         p.z+=(p.z-b.z)*nu+h*h*(12.8*draft+17.*cos(a)+7.2*flap);
         b.set(bx,by,bz);
         if(contact&&i>=count-3&&f>pin&&f<lag&&j%2!==1&&i===count-2&&at.distanceTo(p)<.838*span)pinned[i]=1;
       }
       for(let it=0;it<7;it++){
         for(let a0=1;a0<count;a0++){
           const i=it%2===0?a0:count-a0,p=now[i-1],q=now[i];
           const w0=(i===1||pinned[i-1]&&snapped<1)?0:1,w1=pinned[i]&&snapped<1?0:1;
           if(!w0&&!w1)continue;
           let dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z;
           const L=Math.sqrt(dx*dx+dy*dy+dz*dz);
           let factor=(1.-len/Math.max(.000001,L))/(w0+w1);
           dx*=factor;dy*=factor;dz*=factor;
           if(w0){p.x+=dx;p.y+=dy;p.z+=dz;p.y=Math.max(p.y,floorY(p.x,p.z))}
           if(w1){q.x-=dx;q.y-=dy;q.z-=dz;q.y=Math.max(q.y,floorY(q.x,q.z))}
         }
       }
       for(let i=0;i<count;i++)now[i].toArray(samples,3*(g0*count+i));
     }
     tails.push({samples,origin,lag,rate,count,total,index:j,thickness:.0053+.0043*Y(id,2),bias:g});
   }
 }
 bakeTornEdges();

 function nearWing(t){
   witness.pins=[];witness.seat=[];witness.wraps=0;
   const mat=wingA.matrixWorld, mouth=webMouth(t);
   const attach=world(aTip),path=snareNode.clone().sub(attach);
   const wake=ss(16.246,17.115,t),flush=ss(16.8,17.37,t);
   const lift=ss(18.42,19.237,t),hoist=ss(19.243,20.235,t);
   const locked=ss(20.286,20.533,t),hold=lift*.27+hoist*.28+locked*.45;
   const pulse=shiver(t,holdAt,27.5,6.7),yank=shiver(t,20.421,43.56,5.11);
   const guard=shiver(t,19.256,38.,7.63);
   const dry=ss(17.412,18.619,t);
   const expo=.64+.336*ss(16.38,17.21,t);
   const toWorld=p=>p.clone().applyMatrix4(mat);
   function skin(x,q,h=0){
     let pp=foilPos(x,cl(q),h);
     if(q<0){
       let a=cl(-q/.072)*pi*.774;
       pp.y-=.095*(1.-cos(a))+.52*Math.max(0,-q-.072);
       pp.z-=.073*sin(a);pp.z+=Math.max(0,-q-.072)*1.31;
     }
     return pp;
   }
   function gap(p){
     const q=(p.z+.232*p.x)/(4.4-.065*p.x)+.32;
     return p.y-foilPos(p.x,cl(q)).y;
   }
   function floor(p,h=.006){
     const q=(p.z+.232*p.x)/(4.4-.065*p.x)+.32;
     if(q>=-.003&&q<=1.006){
       p.y=Math.max(p.y,foilPos(p.x,cl(q)).y+h)
     }
     return p;
   }
   function photoline(arr,w,alpha,tint,id,name=null,shadow=true){
     if(alpha<.001)return;
     const sh=[],amb=[],main=[];
     let low=10,high=-10;
     for(let i=0;i<arr.length;i++){
        const p=arr[i],h=Math.max(0,gap(p));
        low=Math.min(low,h);high=Math.max(high,h);
        const point=toWorld(p);
        point.intensity=p.intensity??1.;point.rr=p.rr??1.;
        main.push(point);
        if(!shadow)continue;
        let sx=p.x+.735*h,sz=p.z+.337*h,off=(sz+.232*sx)/(4.4-.065*sx)+.32;
        const pt=toWorld(foilPos(sx,cl(off),.004));
        pt.intensity=point.intensity*(1.-ss(.016,.52,h))*(1.-ss(.996,1.,off))*ss(.0,.012,off);
        pt.rr=1.+Math.min(2.35,h*4.7);sh.push(pt);
        const tang=toWorld(foilPos(p.x,cl((p.z+.232*p.x)/(4.4-.065*p.x)+.32),.0032));
        tang.intensity=point.intensity*(1.-ss(.009,.103,h))*ss(.0,.018,off);amb.push(tang);
     }
     if(shadow&&low<.48)filament(sh,w*1.114+.0027,.525*alpha,-1,id+178);
     if(shadow&&low<.086&&w>.0051)filament(amb,w*1.66+.003,.47*alpha,-1,id+641);
     filament(main,w,alpha*expo,tint,id,name);
   }
   // A directional wave of deposition across the airfoil. Each end of the
   // net either reaches one of the fixed pads or keeps travelling in the wake.
   const root=skin(mouth.x,mouth.y,mouth.z),tapes=[];
   const pinAt=(index,du,dv)=>{
     const [x,q,at,ex,eq,lag,crown,sign]=sails[index],late=at-t;
     const f=ss(.0,.862,late),fl=ss(0,.362,late);
     let pp=skin(x+du,q+dv,.008+.265*fl+5.87*f);
     pp.x-=4.72*f+.278*fl+.097*fl*sin(18.7*t+index);
     pp.z-=f*(.703+.322*sin(5.331*t+index))+.219*fl;
     return floor(pp,.007);
   }
   for(let i=0;i<sails.length;i++){
     const [x,q,at,ex,eq,lag,crown,sign]=sails[i];
     let group=[],arrive=ss(at-.819,at-.118,t),set=ss(at-.098,at+.085,t);
     let old=cl(t-at),caught=at<=t,pin=pinAt(i,0.,0.);
     if(caught){witness.pins.push({id:i,local:pin.toArray(),at});
       if(eq<0&&t>at+lag)witness.wraps++;
     }
     let arcLoad=.65*ss(at-.1,at+.376,t)+.35*hold;
     const fray=1.-.81*arcLoad;
     const num=i===1||i===2||i===5?8:i===6||i===8?3:5;
     for(let fibre=0;fibre<num;fibre++){
       const m=i*23+fibre+273,main=!fibre,twist=Y(m,3),phase=Y(m,2)*TAU;
       const du=main?0.:(Y(m,5)-.5)*.188,dv=main?0.:(Y(m,9)-.5)*.052;
       let wave=shiver(t,at-.007,36.-15.*twist,6.7);
       const nail=main?pin:pinAt(i,du,dv);
       const first=root.clone();first.x+=du*.21;first.z+=dv*.61;
       const hook=[],shoe=[];
       // Fallen section between the take-up ridge and the adhesive patch.
       for(let k=0;k<=20;k++){
          const u=k/20,r=sin(u*pi),d=u*(1-u);
          const p=first.clone().lerp(nail,u);
          let flutter=sin(9.1*u-12.9*t+phase)*.074+sin(3.72*u+19.47*t-i*.471)*.129;
          const flutterGain=fray*(.43+twist);
          p.x+=r*(.042*sign+.054*wave+fray*flutter+(.31*du*sin(phase+7.*u)));
          p.z+=r*(-.12*sign*fray+.11*flutterGain*sin(7*u+13*t+i)+dv*1.3+.03*yank);
          p.y+=r*(fray*(.17+.29*twist)+crown*(1.-set)*.94+.039*wave+.031*guard+.024*yank+.026*sin(6.*u+8.073*t+i)*fray- .066*hold);
          p.rr=main?1.15+.2*sin(u*6.+phase):1.;
          hook.push(floor(p,.006));
       }
       // Wet silk meets the metal progressively, in local wing coordinates.
       const trap=Y(m,7);
       for(let k=0;k<=31;k++){
          const u=k/31,r=sin(u*pi);
          const xi=lerp(x,ex,u)+du*(1.+2.16*u)+r*(.121*sign+.096*sin(5.12*u+i)+.021*cos(13.*u+phase));
          const qi=lerp(q,eq,u)+dv*(1.+1.498*u)+r*(.025*sin(5.34*u+i)+.016*cos(11.*u+i+.36*phase));
          let age=t-(at+lag*u+.029*r*cos(7*u+i));
          const free=ss(0,.862,-age),bend=ss(0,.362,-age);
          const tack=ss(-.031,.08,age);
          const e=age>0?Math.exp(-age*9.1)*Math.abs(sin(age*26.52)):0.;
          let over=.008+.265*bend+5.87*free;
          over+=r*((e*.124+(.014+.088*trap)*Math.pow(abs(sin(u*pi*2.12+i)),1.7)*(1.-hold*.48))*tack);
          over+=r*free*.447*sin(u*4.31+i+t*6.7);
          let z=skin(xi,qi,over);
          z.x-=4.72*free+.278*bend+.097*bend*sin(18.7*t+i);
          z.z-=free*(.703+.322*sin(5.331*t+i))+.219*bend;
          z.z+=r*(.207*free*sin(u*9.34-phase+6.5*t)+.018*(1.-dry)*tack*sin(t*9.46+.75*i+8*u));
          z.rr=(main?1.27:.94)*(.938+.22*cos(16.*u+i)+.12*sin(41.*u+phase));
          z.intensity=(1.-.74*ss(.682,1.,u))*(.912+.18*cos(26.*u+i));
          shoe.push(qi>=0?floor(z):z);
       }
       if(main)group=[hook,shoe];
       const sz=main?(i===1||i===2||i===5?.011:.0088):.0026+.0039*Y(m,1);
       const opacity=arrive*(main?.81:.251+.263*Y(m,5));
       const hue=.061+.198*twist+.439*bell(t,at+.2*twist,.097)+.227*bell(t,20.395+.136*twist,.137);
       photoline(hook,sz,opacity,hue,m,main&&[1,2,4,5].includes(i)?'Seat • strand '+i:null);
       photoline(shoe,sz*.924,opacity*(main?.91:.753),hue-.049,m+106,main&&[0,1,2,3,5,6,9].includes(i)?'Foil • track '+i:null);
     }
     tapes.push(group);
   }
   // Inter-branch spiral silk. The ends follow their own sites on the wing,
   // including the short moment where one side is still carried by the air.
   const chart=wingA.matrixWorld.clone().invert(),top=snareNode.clone().applyMatrix4(chart);
   const axis0=top.clone().sub(root),reach=axis0.length();
   const tangent=axis0.clone().normalize();
   const side=v(1.,.16,.05).addScaledVector(tangent,-tangent.dot(v(1.,.16,.05))).normalize();
   const g=threadU.time.value,windAt=cableBelly(g).multiplyScalar(biteAt/(1-biteAt)).transformDirection(chart).multiplyScalar(cableBelly(g).length()*biteAt/(1-biteAt));
   const before=1.-ss(17.11,17.86,t),caught=ss(17.138,17.534,t),ready=ss(16.09,16.806,t);
   const slack=1.-.18*dry-.182*lift-.168*hoist-.461*ss(20.197,20.53,t);
   function trunk(d){
      const u=cl(d/reach),frac=1.-u;
      const flutter=.7+.3*cos(1.346*t);
      const front=1.-Math.exp(-.27*d);
      const p=root.clone().lerp(top,u).addScaledVector(windAt,u*frac);
      const run=(t-20.241)*44.02-.574*d;
      const bulge=Math.sin(run)*Math.exp(-.073*(run-2.)*(run-2.));
      const strong=front*frac;
      const rush=ss(16.37,17.155,t);
      const bend=Math.exp(-d*.033)*strong;
      p.x+=bend*slack*(.822+.817*sin(2.241*t-1.457)+.443*sin(.295*d-3.96*t)+.142*sin(5.46*t-d*.514))+.074*bulge*bend;
      p.y+=bend*(.939*slack+.223*slack*sin(.433*d-5.392*t)+.067*cos(.118*d-6.36*t)+.047*guard);
      p.y+=.344*strong*slack*sin(9.21*u+1.755*t);
      p.x+=strong*(.237*slack*sin(pi*2.*u*2.41+t*1.29-.7)+.292*guard);
      return floor(p,.026);
   }
   // Broad bridle spread with three separate ribs carrying the final load.
   const bones=[],stations=[-1,1,3,5,0,6,7,9],lengths=[13.,7.72,11.48,17.9,19.25,6.27,22.31,10.47],steps=52;
   for(let j=0;j<stations.length;j++){
     const k=stations[j],sign=k<0?0:sails[k][7],at=k<0?16.876:sails[k][2],ratio=cl(.37+Y(510+j,4));
     const pin=k<0?root:tapes[k][0][20],span=lengths[j];
     const gain=ss(at-1.028,at-.147,t),touch=ss(at-.011,at+.336,t),rigid=ss(at+.014,at+.79,t),aage=t-at;
     const group=[];
     const count=j===0?11:j<4?6:3;
     for(let f=0;f<count;f++){
       const id=591+j*14+f,ss0=Y(id,1),a0=Y(id,4)*TAU,main=!f;
       const dsh=main?0:1.,picks=[],nerv=Y(id,6);
       const endSlide=f===0?0.:.048*(f%2?1:-1);
       const spring=shiver(t,at,27+Y(id,4)*8.,7.);
       for(let w=0;w<=steps;w++){
         const u=w/steps,d=span*u,s=sin(u*pi);
         const c=trunk(d),node=c.clone();
         // Continuous load at landing. The loose cross fibres form deep pockets
         // on the lee side before straightening between their fixed ends.
         const offset=pin.clone().sub(root);
         const merge=u*(2.-u);
         const ride=(1.-u)*(1.-u*.518);
         node.addScaledVector(offset,lerp(1.-merge,1.-u,hold*.91));
         if(k>=0){
           node.x+=s*(sign*.377*slack*(.33+ratio+before)+.214*slack*sin(4.51*t-.88*d+j*.811)+.223*spring);
           node.y+=s*(.46*slack*ratio+.159*(1.-rigid)*sin(j+5.*u+9.*t)+.08*spring);
         }
         const blow=(.127+.083*ss0+.061*sin(3.12*u+a0))*slack;
         node.x+=dsh*(s*blow*cos(a0+7.2*u+4.31*t)+endSlide*(1.-u)*.82);
         node.z+=dsh*s*blow*sin(9.43*t-u*5.78+a0);
         node.y+=dsh*s*(blow*.618*cos(5.96*t+a0-d*.92)-.079*slack*ss0);
         if(!j){node.x+=endSlide*ss0*s;node.y+=s*endSlide*.33}
         node.intensity=(.81+.26*cos(11.4*u+1.534*j+.114*j*t)+.08*sin(a0+11.4*u))*(j===0?1.:1.-.671*ss(.724,.994,u));
         node.rr=.89+.224*sin(3.789*u+j)+.143*cos(11.21*u+a0);
         picks.push(floor(node,.008));
       }
       if(main)bones.push(picks);
       if(j===0){
         for(let m=1;m<=55;m++){
           const u=m/55,d=span+(reach-span)*u*u;
           let p=trunk(d);
           p.x+=endSlide*(1.-u)*sin(d*.7+5.84*t+a0)*ss(0,.072,u);
           p.rr=1.+2.34*ss(0.,.696,u);
           p.intensity=1.-.3*u;
           picks.push(p)
         }
       }
       let gleam=bell(t,at+.02,.114)*.112+.281*bell(t,20.315+ss0*.147,.093)+.183*bell(t,19.36,.11);
       let w=main?(j===0?.022:(j<4?.0108:.0076)):.0026+.0046*nerv;
       photoline(picks,w,gain*(main?j===0?.864:.711:.289+.149*ss0),.169+.248*ss0+gleam,id,main&&j<6?'Bridle • arch '+j:null,j<4);
     }
   }
   witness.mouth=root.distanceTo(bones[0][0]);
   let distance=0;
   for(let i=1;i<bones[0].length;i++)distance+=bones[0][i-1].distanceTo(bones[0][i]);
   witness.branchLength=distance;
   // Safely attached laterals across both the surface and the lifting curtain.
   function span(a,b,id,drag,ampl,op,rad,lit,low=true){
     const ar=[],ph=Y(id,1)*TAU;
     const L=a.distanceTo(b),wind=.09+.39*before+.28*slack;
     const samples=Math.max(7,Math.min(27,Math.round(L*7.4)));
     for(let j=0;j<=samples;j++){
       const u=j/samples,r=sin(pi*u),mix=a.clone().lerp(b,u);
       mix.x+=r*(.184*drag*slack+ampl*wind*(.651+.47*sin(ph+5.*u+8.86*t)));
       mix.z+=r*(.119*drag*(.89-.76*hold)+ampl*wind*(.134+.304*sin(11.21*t+ph+9.*u)));
       mix.y+=r*drag*(-.52+.24*hold)+r*ampl*wind*(.19+.47*cos(u*6.97+t*10.83+ph));
       mix.intensity=.744+.368*sin(u*8.8+ph)+.092*cos(u*37.17+t+ph);
       ar.push(floor(mix,.0052))
     }
     photoline(ar,rad,op,lit,id,null,low);
     return ar;
   }
   for(const [i,k] of [[0,1],[0,2],[1,6],[1,2],[2,3],[3,5],[3,4],[3,7],[4,8],[4,6],[5,7],[5,9],[6,8],[2,9]]){
     const hit=Math.max(sails[i][2],sails[k][2]),gain=ss(hit-.81,hit-.045,t);
     if(!gain)continue;
     for(let q=0;q<5;q++){
       const id=41*i+13*k+q,bias=Y(id),flip=q>2?1:0;
       const l=q<3?.24+q*.25+.092*bias:(q-3)*.269+.17*bias;
       const a=tapes[i][flip][Math.round(l*(flip?24:19))],b=tapes[k][flip][Math.round((l+.087*Y(id,2))*(flip?26:19))];
       span(a,b,id,.062+.041*bias,.034+Y(id,4)*.11,gain*(.33+.236*bias),.003+.0033*Y(id,7),.17+.321*bias)
     }
   }
   for(const [i,k] of [[0,1],[1,4],[4,5],[0,5],[1,5],[0,2],[2,3],[3,6],[2,6],[3,7],[0,7]]){
     const id0=715+i*11+k,at=Math.max(i>0?sails[stations[i]][2]:16.71,k>0?sails[stations[k]][2]:16.71);
     const gain=ss(at-.796,at-.06,t),offset=Math.min(lengths[i],lengths[k]);
     let prev;
     for(let j=0;j<10;j++){
       const id=id0+5*j;
       if(Y(id,8)<.175)continue;
       const f0=(.022+.731*(j/10)**1.62);
       const a=bones[i][Math.round((offset*f0/lengths[i]+.022*Y(id,4))*steps)];
       const b=bones[k][Math.round((offset*f0/lengths[k]+.043*Y(id,1))*steps)];
       const D=.038+.174*Y(id,3);
       let arc=span(a,b,id,D,.029+.123*Y(id,3),gain*(.31+.187*Y(id,5)),.0032+.0049*Y(id),.08+.43*Y(id,2),j<4);
       if(j>0&&prev&&Y(id,4)<.46)span(prev[prev.length>>1],arc[arc.length>>1],id+11,D*.75,.067,gain*.23,.0043,.15,false);
       prev=arc
     }
   }

   // A torn, free edge of the capture web: use a small constrained chain for
   // each hanging length. Positions are sampled from a fixed-rate cache in the
   // moving frame of the wing so scrubbing and subframe sampling are identical.
   if(t>16.421){
     for(const strip of tails){
       const {index,samples,origin,rate,total,count,thickness,bias,lag}=strip;
       const mark=cl((t-origin)*rate,0,total-1.0001),k=Math.floor(mark),u=mark-k;
       const laid=ss(origin+.024,origin+.363,t);
       if(!laid)continue;
       const ps=[];
       let off=(k*count)*3,step=count*3;
       for(let i=0;i<count;i++){
         let loc=off+i*3,x=lerp(samples[loc],samples[loc+step],u),y=lerp(samples[loc+1],samples[loc+1+step],u),z=lerp(samples[loc+2],samples[loc+2+step],u);
         const pt=floor(v(x,y,z));
         pt.rr=(1.-.705*ss(.38,1.,i/count))*(.81+.217*cos(i*2.119+index));
         pt.intensity=.87+.17*sin(i*.61+index);
         ps.push(pt)
       }
       witness.loose+=1;
       const glow=.292+.463*bell(t,lag+.068,.117);
       const al=laid*(.31+.34*bias);
       photoline(ps,thickness,al,glow,index+156,index<4?'Peel • free edge '+index:null,true);
       const root=tapes[index%8][0][20];
       span(root,ps[0],index+177,.013,.054,.338*laid,.0038,.31);
       if(index%3===2){
          const other=tapes[index%8][1][15];
          const op=(1.-ss(lag-.025,lag+.035,t))*laid*.351;
          span(other,ps[count-4],index+134,.061,.089,op,.0043,.18,false)
       }
     }
   }
   // Transverse fine silk crossing the wet traces, plus menisci at points of contact.
   for(let j=0;j<28;j++){
     const k=(j*3+1)%10,id=824+j;
     const a=tapes[k][1][1+Math.floor(Y(id,4)*21.6)],b=tapes[k][1][2+Math.floor(Y(id,8)*25.5)];
     const amt=ss(sails[k][2]+.047,sails[k][2]+.321,t);
     if(amt===0.)continue;
     const off=v(-.224+.513*Y(id),-.032,.125+.224*cos(id)),b1=floor(b.clone().add(off));
     const arc=span(a,b1,id,.091,.026,.336*amt,.0039,.378);
     if(Y(id,3)>.25){
       const mid=arc[arc.length>>1];
       const g=floor(lerpV6(mid,b,.318));
       span(g,mid,id+21,.006,.011,amt*.29,.0026,.15)
     }
   }
   
   for(let j=0;j<52;j++){
     const k=(j*9+2)%10,id=41+j;
     const t0=sails[k][2],u=j<10?0:Y(id,5)*.946;
     let wet=ss(t0+sails[k][5]*u-.041,t0+sails[k][5]*u+.077,t);
     if(!wet)continue;
     const p=tapes[k][1][Math.round(u*31)];
     if(gap(p)>.13)continue;
     const gl=bell(t,t0+u*.507+.13,.18);
     const r=(.011+.023*Y(id,5))*(j<10?1.617:.978);
     const tail=floor(p.clone().add(v(r*.443,.004,.016)));
     const more=floor(p.clone().add(v(r*.981,-.004,.003)));
     const arr=[floor(p.clone().add(v(-r*.838,-.004,-.014))),p.clone(),tail,more];
     photoline(arr,r*.53,wet*(.427+.256*gl),.45+.64*gl,id+615,null,true)
   }

 }
 seed=saved;
 function update(clock){
    n=0;j=0;sec=clock;knots.length=0;witness.pins=[];witness.seat=[];witness.wraps=0;witness.branchLength=0;witness.loose=0;
    net.visible=(clock>.891&&clock<8.36)||(clock>15.894&&clock<23.806);
    if(!net.visible)return;
    if(clock<10.){
     yarn.uniforms.coverage.value=(1.-.67*ss(5.38,6.994,clock)-.33*ss(6.89,8.36,clock))*(.795+.308*ss(1.431,1.786,clock));
     let pull=ss(2.465,6.7,clock);
     const nodes=cradle(clock,pull);winding(clock,pull,nodes);impact(clock,nodes);
    }else{
     yarn.uniforms.coverage.value=ss(15.963,16.814,clock)*(1.-.13*ss(20.78,21.721,clock));
     nearWing(clock)
    }
    if(n>=capacity||j>Q.length)throw Error('dynamic thread buffer too small');
    geom.setDrawRange(0,j);
    for(let key in geom.attributes){
      let attr=geom.attributes[key];attr.clearUpdateRanges();attr.addUpdateRange(0,n*2*attr.itemSize);
      attr.needsUpdate=true
    }
    links.clearUpdateRanges();links.addUpdateRange(0,j);links.needsUpdate=true;
 }
 return {update,knots,object:net,witness}
})();

