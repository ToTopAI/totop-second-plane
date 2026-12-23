const nets=group("D | Layered aerial silk",stage);
let threadU={time:{value:0},flick:{value:1}},threadGeo=[],droplets=[];
let webvert=`attribute float showAt;attribute float strength;attribute float seed;uniform float time;uniform float flick;varying float a;varying float warm;
void main(){
 vec3 p=position;float z=max(0.,time-showAt);float on=smoothstep(0.0,.98,z);
 float thin=.58+.32*sin(seed+z*.9)+.12*sin(seed*2.);
 float s=smoothstep(6.18,8.1,time);float e=length(p.xy-vec2(18.,-9.))*.024;
 float pulse=exp(-pow((time-6.35-e*.37)*3.,2.));
 float pull=smoothstep(11.4,13.48,time);
 p.y-=s*4.27*exp(-e)+pulse*3.84;
 p.y+=pull*13.*exp(-e*.75);
 p.y+=sin(time*.95+p.x*.037+.013*p.y)*(.13+.2*seed*.024)+(1.-s)*.06;
 float rim=smoothstep(.068,.29,abs(p.x)/abs(p.z))*(1.-smoothstep(.47,.68,p.y/abs(p.z)));
 float g=1.-(.897-.37*rim)*smoothstep(6.57,9.36+rim*1.3,time)-(.077+.27*rim)*smoothstep(12.,15.4,time);
 float spec=pow(max(0.,cos(p.x*.048-p.y*.035-time*1.44+seed*.13)),14.);
 a=on*(.30+thin*.47+spec*.54)*strength*clamp(g,.017,1.)*(1.-.8*smoothstep(17.,19.,time));warm=spec;
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=(1.6+spec*3.8+sin(seed))*(1.-.34*s);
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
  let u=j/n,[x,y,d]=fn(u),k=phase+drift*(.7*x+.45*(1-y))+.1*sin(x*4+y*8+phase);
  let a=alpha*(.75+.23*sin(x*23+y*6+offset)+.13*sin(u*33));
  let P=[...webpoint(x,y,d),k,a,offset+u*5.7];
  if(j)threadGeo.push(prev,P);
  if(rnd()<dew)droplets.push([...P.slice(0,4),a*1.5,P[5]]);
  prev=P
 }
}
function orb(cx,cy,rad,ry,angle,d,N,M,start,alp,slant,delay){
 const ang=Array.from({length:N},(_,i)=>TAU*(i+r3(-.21,.18))/N+.22),reach=ang.map((u,i)=>1+.059*sin(6*u)+.035*sin(3*u+2));
 function uv(i,r){i%=N;let a=ang[i]+.02*sin(r*8+i*.75);let x=r*reach[i]*cos(a)*rad,z=r*reach[i]*sin(a)*ry;
 return [cx+x*cos(angle)-z*sin(angle),cy+(x*sin(angle)+z*cos(angle))*.561,d*(1+slant*x+.099*z+.017*cos(12*r+i*.4))]}
 for(let i=0;i<N;i++){
  weave(53,u=>uv(i,.012+u*1.13),start+.15*sin(i*7),alp*(i%3?.93:1.15),delay,.25);
  for(let j=1;j<=M;j++){
   let f=(j+.11*sin(i*.84+j*.42))/M;
   let A=uv(i,f),B=uv((i+1)%N,(j+.11*sin((i+1)*.84+j*.42))/M);
   let sag=.0046*f*r3(.65,1.25);
   weave(8,u=>[lerp(A[0],B[0],u),lerp(A[1],B[1],u)+sin(u*pi)*sag,lerp(A[2],B[2],u)],start+.23+r3(-.12,.15),alp*(j%4?.71:.92),delay,.14)
  }
 }
}
for(let i=0;i<15;i++){
 let x0=-.19,x1=r3(.8,1.69),y=r3(-.23,.29),drop=r3(.20,.40),depth=r3(65,195);
 weave(125,u=>[lerp(x0,x1,u),y+drop*sin(u*pi)+.045*sin(1.3+u*7+i)*sin(pi*u),depth*(1+.12*sin(2*u+i)+u*.12)],2.02+i*.114,.73,1.44,.39);
}
orb(-.032,.374,.696,.489,-.29,162,21,11,2.37,.52,.4,1.37);
orb(.738,.23,.735,.509,.21,233,26,15,3.16,.88,-.33,1.20);
orb(.282,.279,.325,.19,-.48,408,23,10,4.74,.34,.27,1.01);
orb(.856,.957,.85,.34,-.20,315,18,10,4.25,.27,.45,.97);
for(let i=0;i<16;i++){let x=r3(.34,.66),y=r3(.635,.735),a=i%2?-.19:1.2,b=r3(-.16,.64),d=r3(155,311);
 weave(60,u=>[lerp(x,a,u),lerp(y,b,u)+sin(pi*u)*r3(.023,.026),lerp(113,d,u)],1.98+r3(0,1.3),.625,1.1,.32)}
gossamer(null,0);gossamer(null,1);
function dynamic(n,count,w,opacity,ma,lineCount=37,wingIndex=-1){
 let xy=new Float32Array((lineCount-1)*2*3*count),g=new T.BufferGeometry(),pos=new T.BufferAttribute(xy,3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);
 let m=new T.LineBasicMaterial({color:ma,transparent:true,depthWrite:false,opacity});let z=new T.LineSegments(g,m);z.name=n;z.frustumCulled=false;z.renderOrder=4;stage.add(z);
 let offs=Array.from({length:count},(_,i)=>[w*(i/Math.max(1,count-1)-.5),r3(-.23,.23)*w,r3(.15,.64)*w]);
 let N=lineCount-1;
 return (A,B,vis=1,sag=0,pulse=-1,displace=0,randAmp=0)=>{
 m.opacity=opacity*vis;z.visible=vis>.0005;let idx=0;
 if(!z.visible)return;
 for(let j=0;j<count;j++){
 let [ox,oy,oz]=offs[j],x1,y1,z1;
 let start=A.clone();if(wingIndex>=0){
 let xx=(wingIndex?11:14)+ox,side=wingIndex?1:-1;
 start=Bwing[wingIndex].localToWorld(v(side*xx,.094*xx+.22,-xx*.477-.35*(6.85-.298*xx)));
 ox*=.008;oz*=.46
 }
 for(let i=0;i<=N;i++){let u=i/N,s=sin(u*pi),D=(u-pulse)*21,wave=displace*Math.exp(-D*D*.5)*sin(2.13*D);
  let x=lerp(start.x,B.x,u)+ox*(1-u)+s*oy+.51*wave,y=lerp(start.y,B.y,u)-s*(sag+oz)+wave+randAmp*s*sin(i*.36+ox*4),d=lerp(start.z,B.z,u)+s*ox*.35;
  if(i){pos.setXYZ(idx++,x1,y1,z1);pos.setXYZ(idx++,x,y,d)}x1=x;y1=y;z1=d
 }}pos.needsUpdate=true}
}
let toB=dynamic("D • primary tie",10,5.46,.71,0xfff4d7,37,1),BA=dynamic('D • same cable',2,.029,.72,0xfcf5e3,106),pickA=dynamic("D • picked strands",16,.231,.6,0xfff4d5),outA=dynamic("D • to arch",6,.042,.69,0xfff6df),catchB=dynamic("D • ceiling stays",3,5,.46,0xe1f2ff,37,1),Bleft=dynamic("D • outer hedge",3,5,.44,0xe7f6ff,37,0);
function spiderLinks(t){
 let a=world(aTip),b=world(bTip),h=world(frontTip),n=world(bNose);
 let p=ss(7.35,8.03,t),r=ss(11.34,11.83,t),u=ss(13.8,15.23,t),m=ss(16.44,16.47,t),hook=ss(16.79,17.51,t);
 let slack=v(56,44,-167).lerp(h,p);
 toB(b,slack,(1-u)*(.027+.62*ss(2.59,5.07,t)+.26*ss(7.12,7.9,t)),2.17*(1-p)+.85*(1-r),1-(t-11.58)*3,.68);
 let left=Bwing[0].localToWorld(v(-14,1.3,-7.8));
 catchB(b,v(61,109,-178),(.04+.49*ss(2.29,4.84,t))*(1.-ss(14.,16.9,t)),4.85-4.51*r);
 Bleft(left,v(-94,39,-164),(.11+.75*ss(2,4,t))*(1.-ss(14.,16.9,t)),6.2*(1-r)+1.4);
 BA(a,n,(1-ss(13.75,14.6,t))*(.22+.47*ss(.45,2.87,t)),.423*(1-r),1-(t-12.68)/1.17,.257);
 let mid=a.clone().lerp(n,.116);mid.lerp(h,m);
 pickA(a,mid,ss(13.69,14.59,t),.004*(1-hook),1-(t-17.34)*3.1,.085);
 outA(mid,n,ss(13.67,14.63,t),.32*hook);
}
