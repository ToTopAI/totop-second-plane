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
 a=flick*on*(.242+thin*.478+spec*.526)*strength*clamp(g,.017,1.)*(1.-.03*smoothstep(17.,19.,time));warm=spec;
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
 vis*=ss(1.566,2.046,filmSecond.value);m.opacity=opacity*vis*fibre;z.visible=vis>.0005;let idx=0;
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
let toB=dynamic("D • primary tie",23,6.84,.412,0xf8eddb,37,1),BA=dynamic('D • same cable',11,.071,.427,0xfbf3e3,106),pickA=dynamic("D • picked strands",44,.243,.141,0xfff4e3),outA=dynamic("D • to arch",9,.079,.33,0xfff6df),catchB=dynamic("D • ceiling stays",4,6.2,.412,0xe1f2ff,37,1),Bleft=dynamic("D • outer hedge",6,7.61,.304,0xe7f6ff,37,0);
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
 BA(a,n,ss(2.03,2.548,at)*(1-ss(13.75,14.6,t))*( .031+.126*ss(.45,2.87,t)+.266*ss(11.48,13.37,t)),.423*(1-r),1-(t-12.68)/1.17,.257);
 let mid=gatheringPoint(a,n,t);mid.lerp(h,m);snareNode.copy(mid);
 pickA(a,mid,ss(13.69,14.59,t)*(1-.425*ss(17.92,18.62,t)),.004*(1-hook),1-(t-17.34)*3.1,.085);
 outA(mid,n,ss(13.67,14.63,t)*(1-.158*ss(17.74,19.15,t)),4.2*hook);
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
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{coverage:{value:1}},
  vertexShader:`
    attribute float hor,shine,heat;
    varying float q,a,h;
    void main(){q=hor;a=shine;h=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying float q,a,h;
    uniform float coverage;
    void main(){
      float x=abs(q);
      float cov=1.-smoothstep(.18,1.,x);
      vec3 c=mix(vec3(.504,.622,.796),vec3(1.47,1.313,1.069),clamp(h,0.,1.));
      c+=.54*max(0.,h-.897)*vec3(1.1,1.,.89);
      c=mix(c,vec3(.004,.009,.014),1.-step(-.01,h));
      gl_FragColor=vec4(c,min(.969,cov*a*coverage));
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
      let rad=r*softness*(.89+.16*sin(23.*u+id*7.509)+.104*sin(60.*u+id*2.4431));
      let rr=Math.max(1.21*Math.abs(p.z)*(.5/H)*Math.tan(.5*cam.fov*R)*2,rad);
      ab.subVectors(nx,pr);xy.crossVectors(p,ab).normalize().multiplyScalar(rr);
      const k=n*6;
      xyz[k]=p.x-xy.x;xyz[k+1]=p.y-xy.y;xyz[k+2]=p.z-xy.z;
      xyz[k+3]=p.x+xy.x;xyz[k+4]=p.y+xy.y;xyz[k+5]=p.z+xy.z;
      const g=.5+.5*cos(.12*p.y-.239*p.x+.122*p.z+sec*2.13+id*.7);
      let h=heat<0?-1:heat+.636*g**6+.127*cos(u*9.+id*.38);
      const m=n*2;side[m]=-1;side[m+1]=1;
      absorb[m]=absorb[m+1]=alpha*Math.min(1.,rad/rr)*(.65+.428*g+.06*sin(39.*u+id*4.9));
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
   const pts=[],og=v(-7+drift*20.1,-11.3+drift*4.9,-84.-drift*28.-Math.max(0.,time-4.6)**2*10.31);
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
   const farTop=v(12.,67.,-91.),farBottom=v(-42.7,-89.,-68.);
   farTop.z-=Math.max(0.,t-4.6)**2*8.;farBottom.z-=Math.max(0.,t-4.6)**2*9.4;
   for(let h=0;h<15;h++){
     const id=781+h,off=Y(id)-.5,an=Y(id,2),delay=(an-.29)*.126;
     const hook=ss(1.473+delay,1.779+delay,t),dent=ss(1.536+delay,1.847+delay,t);
     const u=ss(1.634+delay,2.558+delay,t),till=ss(2.843,3.613,t);
     const plane=shellPt(.079+u*(.213+.089*an)+.037*off,-.08+off*.76,.144);
     let catchPt=farBottom.clone().lerp(farTop,.461);catchPt.x+=.846*off;catchPt.z-=.884*off;
     catchPt.lerp(plane,hook);
     const turn=.052*shiver(t,1.848+delay,27,3.8);
     let alpha=(.008+.144*ss(1.023+delay,1.491+delay,t)+.322*hook+.206*bell(t,1.886+delay,.169))*(1.-.72*till);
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
 // Loose strands land on the near wing, slide along the metal, start transmitting tension.
 // One loose bridle skates along the leading edge nearest the window.
 // The landings are on the same curved panel and main line as the late reveal.
 function firstBrush(t){
   if(t<1.836||t>68/24)return;
   const anchor=world(aTip),remote=world(bNose);
   const surface=(x,q,h)=>v(x,.055*x+.18*sin(q*pi)-.12*(1-q)+h,-.232*x+(4.4-.065*x)*(q-.32)).applyMatrix4(wingA.matrixWorld);
   for(let j=0;j<12;j++){
     let y=Y(39+j,4),r=Y(39+j,9),pause=.135*(r-.5);
     let slide=ss(2.052+pause,2.663+pause,t),arrive=ss(1.912+pause,2.186+pause,t);
     let flap=shiver(t,2.187+pause,21.,4.1),id=1416+j;
     let x=3.638+1.41*slide+.26*(y-.5),q=.167+.151*(1-arrive)+.054*(r-.5);
     let p=surface(x,q,.016+.524*(1-arrive)+.026*flap);
     let U=remote.clone().add(v((y-.5)*.44,.21+.27*r,-.46*r));
     let op=ss(1.921+pause,2.153+pause,t)*(.47+.23*bell(t,2.232+pause,.091))*(1-.57*ss(2.325,2.873,t));
     let arc=chain(p,U,64,.781*(1.-slide)+.088,.142*flap-.142*(1-slide),.039*(1.-slide),.75*j+8*t);
     filament(arc,.0029+.0014*y,op*.59,.295+bell(t,2.235+pause,.071)*.385,id);
     let tail=[],shadow=[];
     for(let i=0;i<=19;i++){
       const u=i/19,v0=x+(.16+.67*y)*u,uq=q+(.244+.49*y)*u,ar=Math.sin(Math.PI*u);
       let h=.003+.017*(1.-u)+(.046+.063*y)*ar*(1.-.7*slide)+(.524+.174*u)*(1.-arrive)+.026*flap*(1.-u);
       tail.push(surface(v0,uq,h));shadow.push(surface(v0+h*.51,uq+.076*h,.002))
     }
     filament(tail,.0036,op,.326+.143*flap,id);
     filament(shadow,.0055,arrive*op*.65,-1,id)
   }
 }
 function nearWing(t){
    const A=world(aTip),basis=wingA.matrixWorld;
    const chord=snareNode.clone().sub(A),reach=chord.length();
    const bearing=chord.clone().normalize(),downwind=cableBelly(threadU.time.value).multiplyScalar(biteAt/(1-biteAt));
    const x0=aTip.position.x,q0=.185;
    function foilPt(x,q,h){
      return v(x,.055*x+.18*sin(q*pi)-.12*(1-q)+h,-.232*x+(4.4-.065*x)*(q-.32)).applyMatrix4(basis)
    }
    const lifted=ss(17.63,18.33,t),snaps=ss(18.9,19.281,t),finish=ss(19.918,20.238,t),slack=1.-finish;
    const aGuards=[];
    for(let i=0;i<69;i++){
       let id=i+55,sign=i%3===1?-1:1,loose=i%8===2,z=Y(id,3),r=Y(id,1),sg=i%2?1:-1;
       let load=ss(17.38+.47*z,18.73+.34*r,t);
       let h=ss(18.845+.31*r,19.33+.16*r,t);
       let face=ss(19.971+(r-.5)*.059,20.25+.092*(z-.27),t);
       let twitch=shiver(t,19.172+r*.23,27+7*z,6.);
       let broad=(1.-.437*load-.288*h-.265*face);
       let x=x0+sign*(.16+.36*r)*broad+.165*(r-.51);
       let slip=.78*(1.-load)+.327*(1.-h);
       const f=i%5===1?1:.588;
       let coatY=(.003+.019*z+.043*broad);
       let arrival=ss(16.15,17.81,t)*(.36+.53*Y(id,7));
       let sz=(i%6===0?.0086:.0027+.00146*r);
       let scratch=[],shadow=[];
       for(let k=0;k<=19;k++){
          let u=k/19,arc=sin(pi*u),dx=(sign*(.42+1.31*Y(id,4))+.27*sg*slip);
          let p=x+u*dx+arc*.018*cos(7*u+7*z+t*2.);
          let q=cl(q0+u*((sg>0?.173+.13*z:-q0)+.03*(r-.5))+.006*arc,0,1);
          let height=coatY*(1.-u)+arc*(.016+slip*(.057+.211*z))*(1.+.31*cos(7*z+u*12.+t*10.82));
          scratch.push(foilPt(p,q,.002+height));
          if(i%2===0)shadow.push(foilPt(p+height*.68,q+.12*height,.0028));
       }
       if(shadow.length)filament(shadow,sz*2.27,arrival*.549,-1,id);
       filament(scratch,sz*.866,arrival*.58,.386+.46*snaps,id);
       if(i>41)continue;
       const offset=loose?.25:.112,sp=.81*slip+.47*(1.-face);
       const origin=scratch[0],right=v(1.,.03,.21),span=4.8+6.6*r;
       const frac=span/reach;
       const upper=A.clone().addScaledVector(bearing,span).addScaledVector(right,(r-.5)*.037).addScaledVector(downwind,frac*(1.-frac));
       let ps=[];
       for(let k=0;k<=42;k++){
         let u=k/42,s=sin(pi*u),p=origin.clone().lerp(upper,u).addScaledVector(downwind,frac*frac*u*(1.-u));
         let base=ss(0.,.13,u)*(1.-ss(.6,1.,u));
         let wave=(t-20.368-.068*(1.-u)),shock=sin(wave*39.6)*bell(wave,.057,.102);
         let feed=sin(5.*u+11.7*t+5.6*r);
         p.y-=s*(.127+.22*z)*sp;
         p.y+=s*(.016+.063*sp)*cos(8*u+15.2*t+9*z)+.041*base*twitch;
         p.x+=base*(.076*shock+sign*offset*sp*(1.26+.55*feed)+.022*feed*(1.-face)+.013*shiver(t,20.264,36.,5));
         p.z+=s*(.048*sg+.06*sp*cos(4.*u+6*z));
         ps.push(p)
       }
       let gleam=bell(t,18.402+r*.513,.29)*.318+bell(t,20.227+.08*r,.074)*.387;
       filament(ps,sz,arrival*f*(.475+.238*load),.18+.23*r+gleam+snaps*.24,id,i%11===0?'Seat • strand '+i:null);
       if(i%5===0)aGuards.push(ps)
    }
    for(let j=0;j<aGuards.length-1;j++){
      let a=aGuards[j],b=aGuards[j+1];
      const l=j+5;
      filament(chain(a[l],b[l+3],11,.065+.37*slack*Y(l),.03,.018*slack,3*t+j),.0027,.257*lifted,.47,j)
    }
 }
 seed=saved;
 function update(clock){
    n=0;j=0;sec=clock;knots.length=0;
    net.visible=(clock>.891&&clock<8.36)||(clock>16.07&&clock<23.806);
    if(!net.visible)return;
    if(clock<10.){
     yarn.uniforms.coverage.value=(1.-.67*ss(5.38,6.994,clock)-.33*ss(6.89,8.36,clock))*(.795+.308*ss(1.431,1.786,clock));
     let pull=ss(2.465,6.7,clock);
     const nodes=cradle(clock,pull);winding(clock,pull,nodes);impact(clock,nodes); firstBrush(clock);
    }else{
     yarn.uniforms.coverage.value=ss(16.17,17.21,clock)*(1.-.48*ss(20.78,21.721,clock));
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
 return {update,knots,object:net}
})();
