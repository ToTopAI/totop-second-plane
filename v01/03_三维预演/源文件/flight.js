import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {GLTFExporter} from "three/examples/jsm/exporters/GLTFExporter.js";
const rootDir=document, el=id=>rootDir.getElementById(id);
const canvas=el('pv'), W=540,H=960,FPS=24,LEN=20; let paused=true, now=0,loopEnd=LEN,frame=0;
const G=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
G.setSize(W,H,false);G.outputColorSpace=T.SRGBColorSpace;G.setPixelRatio(1);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(67,9/16,.075,3500);
cam.rotation.order="YXZ";sc.background=new T.Color(0x467eae);sc.fog=new T.FogExp2(0x7199bd,.001395);
const qrt=Math.sqrt,pi=Math.PI,cos=Math.cos,sin=Math.sin,abs=Math.abs,R=pi/180,TAU=2*pi,cl=(x,b=0,e=1)=>Math.max(b,Math.min(e,x)),lerp=(a,b,x)=>a+(b-a)*x,
ss=(a,b,x)=>{let u=cl((x-a)/(b-a));return u*u*(3-2*u)},smooth=(x)=>x*x*(3-2*x),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),
curve=(p)=>new T.CatmullRomCurve3(p),vec=(p)=>p.isVector3?p.clone():v(...p),world=o=>o.getWorldPosition(v()),r3=(a,b)=>a+(b-a)*rnd();
let seed=236714;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function k(t,arr){for(let j=1;j<arr.length;j++){let a=arr[j-1],b=arr[j];if(t<=b[0])return lerp(a[1],b[1],ss(a[0],b[0],t))}return arr.at(-1)[1]}
function kv(t,arr){let i=1;for(;i<arr.length-1&&t>arr[i][0];i++);let a=arr[i-1],b=arr[i],x=ss(a[0],b[0],t);return v(lerp(a[1],b[1],x),lerp(a[2],b[2],x),lerp(a[3],b[3],x))}
function group(name,to=sc,p=[0,0,0]){let g=new T.Group();g.name=name;g.position.copy(vec(p));to.add(g);return g}
function mesh(name,geo,mat,to=sc,p=[0,0,0]){let g=new T.Mesh(geo,mat);g.name=name;g.position.copy(vec(p));to.add(g);return g}
function std(name,c,rough=.55,metal=.12,extra={}){let m=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,...extra});m.name=name;return m}
function flat(c,more={}){return new T.MeshBasicMaterial({color:c,...more})}
const uSph=new T.SphereGeometry(1,40,26),tiny=new T.SphereGeometry(1,12,9);
function stone(n,to,mat,p,scale,detail=1){let o=mesh(n,detail?uSph:tiny,mat,to,p);o.scale.copy(vec(scale));return o}
function pipe(n,to,mat,ps,w=.01,num=18,N=6){let a=new T.TubeGeometry(curve(ps.map(vec)),num,w,N,false);return mesh(n,a,mat,to)}
function lineObj(n,to,lines,mat){
 const data=[];for(let row of lines)for(let i=1;i<row.length;i++)data.push(...vec(row[i-1]).toArray(),...vec(row[i]).toArray());
 let g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(data,3));
 let o=new T.LineSegments(g,mat);o.name=n;to.add(o);return o}
function fusion(n,to,list,m){let a=mergeGeometries(list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)}));list.forEach(o=>o.removeFromParent());return mesh(n,a,m,to)}
function lattice(n,to,mat,N,M,fn,flip=false,closed=false){
 let a=[],i=[],uv=[];for(let j=0;j<=N;j++)for(let w=0;w<=M;w++){
 let p=vec(fn(j/N,w/M,j,w)),h=j*(M+1)+w,g=h+M+1;a.push(...p.toArray());uv.push(w/M,j/N);
 if(j<N&&w<M)i.push(...(flip?[h,h+1,g,h+1,g+1,g]:[h,g,h+1,h+1,g,g+1]))}
 let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(a,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setIndex(i);b.computeVertexNormals();
 if(closed){let nm=b.attributes.normal;for(let j=0;j<=N;j++){let h=j*(M+1),x=v().fromBufferAttribute(nm,h).add(v().fromBufferAttribute(nm,h+M)).normalize();nm.setXYZ(h,x.x,x.y,x.z);nm.setXYZ(h+M,x.x,x.y,x.z)}}
 return mesh(n,b,mat,to)}
function coneCurve(n,p,ma,pts,radii,N=50,Q=24,rough=0){
 let c=curve(pts.map(vec)),fr=c.computeFrenetFrames(N,false);
 return lattice(n,p,ma,N,Q,(t,h,j,w)=>{let u=h*TAU,
 z=t*(radii.length-1),l=Math.min(radii.length-2,Math.floor(z)),r=lerp(radii[l],radii[l+1],z-l)*(1+rough*(sin(t*33+u*5)+.48*cos(t*25-u*9)));
 return c.getPointAt(t).addScaledVector(fr.normals[j],r*cos(u)).addScaledVector(fr.binormals[j],r*sin(u))},true,true)}
function dir(c,p,int){let z=new T.DirectionalLight(c,int);z.position.set(...p);sc.add(z);return z}
let key=dir(0xfff0d5,[-.72,.86,-.5],3.9),fill=dir(0xc0e4ff,[.76,.25,.76],.85),hemi=new T.HemisphereLight(0xe2f3ff,0x58769d,1.42);
sc.add(hemi);let sky=new T.TextureLoader().load(window.plate);
sky.colorSpace=T.SRGBColorSpace;sky.wrapS=sky.wrapT=T.MirroredRepeatWrapping;
let back=mesh('Distant atmosphere',new T.PlaneGeometry(2010,3430),new T.MeshBasicMaterial({map:sky,fog:false,depthWrite:false}),sc,[0,-72,-1245]);back.renderOrder=-30;sky.repeat.set(1.464,1.45);sky.offset.set(-.229,-.352);
const stage=group('01 | CLOUD WEB • hero layout');
const sunV=v(-.329,.546,-1).normalize(),cinema=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
let RT=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthBuffer:true});
const sv='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
RT.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);RT.depthTexture.format=T.DepthFormat;
const P={spark:{value:new T.Vector3()},sheen:{value:new T.Vector3()},depthT:{value:RT.depthTexture},tx:{value:RT.texture},time:{value:0},power:{value:1},sun:{value:new T.Vector2()},shade:{value:0},blackout:{value:0},push:{value:0}};
let screen=new T.ShaderMaterial({uniforms:P,depthWrite:false,depthTest:false,vertexShader:sv,fragmentShader:`
varying vec2 vUv;uniform sampler2D tx;uniform sampler2D depthT;uniform float time,power,shade,blackout,push;uniform vec2 sun;uniform vec3 spark,sheen;
float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 pointGlint(vec3 light,vec2 st){
 vec2 q=(st-light.xy)*vec2(.5625,1.);
 float r=length(q);
 float f=pow(1.+r*150.,-2.)*1.75+.86*exp(-r*64.-abs(q.y+q.x*.14)*1270.);
 return vec3(1.13,.937,.618)*light.z*f;
}
void main(){
 vec2 p=vUv-.5;vec2 st=vUv;vec2 f=p*vec2(.5625,1.);
 vec2 sp=(st-sun)*vec2(.5625,1.0);float sd=length(sp);
 vec2 ca=f*dot(p,p)*.0019;
 vec3 a=texture2D(tx,st).rgb;a.r=texture2D(tx,st-ca).r;a.b=texture2D(tx,st+ca).b;
 vec3 haze=vec3(0.);
 for(int i=0;i<8;i++){float x=float(i);vec2 o=vec2(cos(x*2.4),sin(x*2.4))*(x+.6)/vec2(600.,1000.);
 vec3 b=texture2D(tx,st+o).rgb;haze+=max(b-.68,vec3(0.));}
 a+=haze*.019;
 float dep=texture2D(depthT,st).r;
 float dist=.075/(1.00002143-dep);
 float close=1.-smoothstep(8.,18.,dist);
 float refocus=smoothstep(13.38,14.44,time)*(1.-smoothstep(17.87,18.92,time));
 float blur=close*mix(1.85,.12,refocus)+(1.-close)*smoothstep(24.,93.,dist)*1.49*refocus;
 if(blur>.2){
 vec3 acc=a;
 for(int j=0;j<16;j++){
 float f=float(j);vec2 d=vec2(cos(f*2.40),sin(f*2.40))*sqrt((f+.5)/16.)*blur/vec2(540.,960.);
 acc+=texture2D(tx,st+d).rgb;
 }
 a=acc/17.;
 }
 float q=atan(sp.x,sp.y);float ray=pow(abs(cos(q*8.+.5)),24.)*.7+pow(abs(sin(q*13.+.17)),30.)*.23;
 float l=.004/(.001+sd*sd)+.17*exp(-6.*sd)+ray*.52*exp(-13.*sd);
 a+=vec3(1.,.86,.61)*l*power;a+=pointGlint(spark,st)+pointGlint(sheen,st); a*=1.-.675*dot(p,p);
 a=mix(a,a*vec3(.44,.58,.73),shade*smoothstep(.05,1.,vUv.y)*.65);
 a=(a*(1.77*a+.056))/(a*(1.78*a+.6)+.154);
 a=max(a,vec3(0.));a=mix(a,vec3(dot(a,vec3(.21,.72,.07))),.129);a*=vec3(.97,1.,1.012);a.g+=max(0.,a.b-a.r)*.066;
 float edge=.007+.235*pow(abs(st.y-.52)*1.93,4.)*.40;
 float rim=st.x-edge;float s=smoothstep(-.013,.018,rim);
 vec3 seal=mix(vec3(.003,.006,.011),vec3(.019,.027,.042),smoothstep(-.08,-.03,rim));seal*=.5+.47*smoothstep(-.03,-.011,rim);
 a=mix(seal,a,s); a+=vec3(.09,.131,.19)*.2*exp(-200.*abs(rim-.015));
 a+=vec3(.04,.062,.083)*pow(max(0.,1.-1.6*distance(st,vec2(-.02,.5))),4.)*.37;
 a*=1.-push*.3;gl_FragColor=vec4(a,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb=(gl_FragColor.rgb+(rnd(gl_FragCoord.xy+mod(floor(time*24.),29.))-.5)*.019)*(1.-blackout);
}`});
mesh('Passenger glass',new T.PlaneGeometry(2,2),screen,cinema);

const bone=std("Cloud white ceramic",0xe8f0f4,.35,.24,{side:T.DoubleSide}),al=std("7075 silver",0xadbfcf,.36,.34,{side:T.DoubleSide}),edge=std("Machined bevels",0x8098ab,.4,.32,{side:T.DoubleSide}),tire=std("Deep turbine",0x122133,.38,.43,{side:T.DoubleSide}),
 tint=std("Ceramic glass",0x172b3e,.15,.4,{side:T.DoubleSide}),vein=std('Dry thread',0xfff5dd,.32,.12,{emissive:0x8c9081,emissiveIntensity:.45,side:T.DoubleSide}),shard=flat(0xfff4d8,{transparent:true,opacity:.77,depthWrite:false}),lineDark=new T.LineBasicMaterial({color:0x24334b,transparent:true,opacity:.51,depthWrite:false}),
 wire=new T.LineBasicMaterial({color:0xe8f8ff,transparent:true,opacity:.68,depthWrite:false});
const A=group('A | Silver leading edge',stage),B=group('B | Trapped narrowbody',stage);
let wingA=group('A • Flex',A,[-4,-3.55,-4.36]);function wingPt(x,q,h=0){let span=4.4-.065*x,y=.055*x+.18*sin(q*pi)-.12*(1-q);return v(x,y+h,(-.232*x+span*(q-.32)))}
let alu=std("Brushed titanium | A",0x9db2c6,.36,.46,{side:T.DoubleSide});
alu.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 aPos;').replace('#include <color_fragment>',`#include <color_fragment>
float rib=sin(aPos.x*600.0+sin(aPos.z*.83))*.008+sin(aPos.z*294.0)*.008;diffuseColor.rgb*=.98+rib-.08*cos(aPos.z*2.1);`);s.vertexShader='varying vec3 aPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\naPos=position;')}
lattice('A • Spar / metal shell',wingA,alu,36,22,(u,vv)=>wingPt(14*u,vv),true);
 for(let d of [0,1])lattice('A • lower chamfer',wingA,edge,36,4,(u,k)=>wingPt(14*u,d,(.04+.11*cos(u*pi*.5))*(-k)).add(v(0,0,(d===1?1:-1)*.038*sin(k*pi))));
let joins=[],riv=[];for(let q of [.08,.24,.53,.55,.78,.945]){
 joins.push(Array.from({length:31},(_,i)=>wingPt(i*.46,q,.003)));
 for(let x=.4;x<11;x+=.144)riv.push(stone('r',wingA,edge,wingPt(x,q+.016,.005),[.013,.007,.013],0))}
for(let x of [.5,1.65,2.85,4.1,5.46,6.85,8.2,9.44,11])joins.push(Array.from({length:20},(_,i)=>wingPt(x,i/20,.005)));
fusion('A • flush rivets',wingA,riv,edge);lineObj("A • access panels",wingA,joins,lineDark);
stone("A • static vent",wingA,tire,wingPt(4.38,.39,.011),[.052,.014,.178],1).rotation.y=.47;
let aTip=group("A | tension socket",wingA,wingPt(5.16,.227,.049));
let knotMat=std('Lit veil',0xf0f5f9,.69,.12,{emissive:0x969d9c,emissiveIntensity:.45,side:T.DoubleSide});
let knotAG=group('A | crossing',wingA);
function tie(parent,fn,x,w){
 let strands=[],core=[];
 for(let s of [-1,1])for(let z=0;z<28;z++){
 let d=(z-14)*w*.05,dr=r3(-.025,.025);let pts=[];
 for(let j=0;j<20;j++){let q=(j===0?0:j===19?1:(j-1)/17),zz=x+(q-.24)*s*w*6.8+d*.48;let wrap=j===0||j===19;
 let cur=fn(zz+.018*sin(13*q+z*1.13),q,.015+(s===1?.018:0)+sin(q*8+z)*.009+dr*.4);
 if(wrap)cur.add(v(0,-Math.min(.18,w*.37),q>.5?.045:-.045));pts.push(cur)}
 strands.push(pts);if(z%5===1)core.push(pipe("fiber",parent,knotMat,pts,w*.044,16,5))}
 fusion('Braided bands',parent,core,knotMat);lineObj('Torn strands',parent,strands,wire)}
tie(knotAG,wingPt,5.16,.159);
const bSeg=[[-20,.1,1.35],[-18,.54,1.02],[-15,1.2,.6],[-12,1.73,.22],[-8,1.93,.02],[9.6,1.93,0],[13.2,1.88,-.02],[15.5,1.65,-.15],[16.8,1.23,-.29],[17.8,.65,-.43],[18.19,.035,-.43]];
let body=curve(bSeg.map(p=>v(...p))); function bf(u,f,s=0){let P=body.getPoint(u),a=TAU*f;return v((P.y+s)*cos(a),P.z+(P.y+s)*sin(a),P.x)}
lattice("B • pressurized hull",B,bone,90,48,(u,f)=>bf(u,f),true,true);
let ports=[],pans=[],coils=[],Bwing=[],tips=[];
for(let s of [-1,1]){
 for(let j=0;j<33;j++){
 let z=12.9-.78*j;if([4,13,25].includes(j))continue;let x=1.922-.018*Math.max(0,abs(z)-9.6);
 ports.push(stone("port",B,tint,[s*x,.372,z],[.099,.202,.154],0))}
 for(let i=0;i<3;i++){
 let q=lattice("B • laminated cockpit pane",B,tint,4,6,(u,f)=>{
 let a=.035+(i+f*.91)*.355;
 let h=.814-.055*u-.041*a*a+.006*cos(a*3.);
 return bf(h,.25+s*a/TAU,.044);
 });}
 let carrier=group(s>0?'B • loaded wing':'B • low wing',B,[.8*s,-.38,2.8]);Bwing.push(carrier);
 let airfoil=(x,q,h=0)=>{let chord=6.85-.298*x;return v(s*x,.094*x+h+.175*sin(q*pi)+.055*cos(q*pi),-x*.477-(1-q)*chord)}
 lattice("B • upper surface",carrier,Wmat(),24,7,(u,q)=>airfoil(17.3*u,q),s>0);
 lattice("B • lower surface",carrier,edge,24,7,(u,q)=>airfoil(17.3*u,q,-.28),s<=0);
 for(let q of [0,1])lattice("B • fairing",carrier,Wmat(),24,1,(u,x)=>airfoil(17.3*u,q,-.28*x))
 lineObj("B • flaps",carrier,[[0,1,2,3,5,8,12,16,17].map(x=>airfoil(x,.235,.01))],lineDark)
 let tip=lattice('B • swept tip',carrier,bone,6,2,(u,q)=>airfoil(17.23+u*.58,q,2.2*u*u).add(v(0,0,-.7*u)));tips.push(tip);
 let tail=group("B • tailplane",B,[0,1.2,-13.3]);
 lattice("B • horizontal stabilizer",tail,bone,7,3,(u,q)=>v(s*6.9*u,.52*u+.09*sin(pi*q),-3.85*u-(1-q)*(4.3-2.95*u)),s>0)
 let engine=group(s>0?"B • right turbofan":"B • left turbofan",carrier,[s*5.4,-1.33,-.65]);
 let profile=curve([[-3.52,.87],[-2.2,1.28],[.84,1.36],[1.03,1.20],[.83,1.08],[.42,1.04]].map(([z,d])=>v(z,d,0)));
 lattice('B • nacelle',engine,bone,30,32,(u,q)=>{let a=TAU*q,h=profile.getPoint(u);return v(h.y*cos(a),h.y*sin(a),h.x)},true,true);
 stone("B • intake",engine,tire,[0,0,.47],[1.12,1.12,.14]);
 for(let j=0;j<17;j++){let blade=mesh('blade',new T.BoxGeometry(.074,.78,.054),edge,engine,[.595*sin(j*TAU/17),.595*cos(j*TAU/17),.50]);blade.rotation.z=-j*TAU/17-.17}
 stone("B • fan hub",engine,al,[0,0,.535],[.23,.23,.29]);
 stone("B • pylon",engine,al,[0,1.34,-2.11],[.25,1,1.95]);
 if(s>0)tie(carrier,airfoil,10.89,.85)
}
function Wmat(){return bone}
let bTip=group("B | silk grip",Bwing[1],[11.0,1.29,-6.43]),bNose=group("B | tether",B,[-.9,-1.25,14.5]);
lattice('B • vertical stabilizer',B,bone,9,5,(u,q)=>v(0,1.4+6.45*u,-9.55-6.5*u-q*(8.4-5.98*u)));
for(let i=0;i<22;i++){let z=r3(-10.5,13.6),ang=r3(-1.9,1.9),q=[];for(let j=0;j<=46;j++){let u=TAU*j/46;q.push([1.969*cos(u),2.01*sin(u),z+ang*cos(u)+.05*sin(u*6.2)])}coils.push(q)}
lineObj("B • captured",B,coils,wire);fusion("B • Windows",B,ports,tint);

const beetle=std("Graphite shell",0x252c37,.43,.39,{side:T.DoubleSide}),soft=std('Plumose joints',0x121b2a,.7,.23),clawMat=std('Obsidian',0x151c2a,.21,.65,{side:T.DoubleSide}),hairs=std("Russet guard hair",0x725646,.58,.25,{side:T.DoubleSide}),
 tone=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.274,depthWrite:false}),rimMat=std("Guard ridge",0x584234,.52,.36,{side:T.DoubleSide});
beetle.onBeforeCompile=s=>{s.vertexShader='varying vec3 vCr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCr=position;');
s.fragmentShader='varying vec3 vCr;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 w=vCr*vec3(43.,69.,39.);float g=sin(w.y+cos(w.x*.56+w.z*1.33)+sin(w.z*1.35))*sin(w.x*.9+cos(w.y*.13));
float h=cos(2.2*w.x+sin(w.y*1.8)+w.z)+.37*sin(w.z*4.+w.y*3.3);diffuseColor.rgb*=.92+.22*g+.165*h;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=normalize(normal+vec3(g,h,-g*h)*.039);`)}
let face=group("C | Salticid • complete",stage),cara=group("C • eyes & mouth",face);
function scruff(parent,n,num,fn,shade=1){
 const xyz=[],rgb=[];let c1=new T.Color(0x936e4d),c2=new T.Color(0x191d22);
 for(let i=0;i<num;i++){
  let [p,d,mid,burn=.45]=fn(i),b=p.clone().add(d),c=p.clone().lerp(b,.55).add(mid);
  let g=c2.clone().lerp(c1,rnd()*burn).multiplyScalar(shade);let f=g.clone().multiplyScalar(.31);
  xyz.push(...p.toArray(),...c.toArray(),...c.toArray(),...b.toArray());rgb.push(...f.toArray(),...g.toArray(),...g.toArray(),...g.clone().multiplyScalar(1.24).toArray())
 }
 let a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(xyz,3));a.setAttribute("color",new T.Float32BufferAttribute(rgb,3));let o=new T.LineSegments(a,tone);o.name=n;parent.add(o)
}
function furBall(g,n,p,r,amt,flow,size,material=beetle){
 let z=group(n,g,p);let hull=stone(n+" • hull",z,material,[0,0,0],r);
 let B=hull.geometry=hull.geometry.clone(),P=B.attributes.position;
 for(let i=0;i<P.count;i++){let q=v().fromBufferAttribute(P,i);q.multiplyScalar(1+.026*sin(q.x*14+q.y*8)*cos(q.z*13+q.y*5));P.setXYZ(i,q.x,q.y,q.z)}B.computeVertexNormals();
 scruff(z,n+" • guard hair",amt,()=>{let ang=r3(0,TAU),y=r3(-1,1),a=qrt(1-y*y),nor=v(cos(ang)*a,y,sin(ang)*a),point=nor.clone().multiply(vec(r)).multiplyScalar(.986),s=size*r3(.31,1.24);
 return [point,nor.clone().multiplyScalar(s*.46).addScaledVector(vec(flow),s*.88).add(v(r3(-.22,.22),r3(-.18,.18),r3(-.1,.1)).multiplyScalar(s)),nor.clone().multiplyScalar(s*.21),nor.y*.25-.3*nor.x+.40]});
 return z
}
furBall(face,'Abdomen',[0,15,-95],[54,46,63],5400,[0,-.45,-1],4.7,soft);
furBall(face,'Thorax',[0,1,-32],[43,34,44],4300,[0,-.52,-.7],4.3);
furBall(cara,'Carapace',[0,1,0],[39,31,31],6400,[0,-.6,.08],3.95);
let eyeUniform={sky:{value:sky},glint:{value:0},dark:{value:0}};
let eyesurf=new T.ShaderMaterial({uniforms:eyeUniform,vertexShader:`
varying vec3 n;varying vec3 p;void main(){
  n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);p=mv.xyz;gl_Position=projectionMatrix*mv;
}`,fragmentShader:`
varying vec3 n;varying vec3 p;uniform sampler2D sky;uniform float glint,dark;
void main(){
 vec3 N=normalize(n);vec3 V=normalize(-p);vec3 r=reflect(-V,N);float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
 vec2 s=vec2(.502+r.x*.318,.59+r.y*.38);vec3 reflection=texture2D(sky,s).rgb;
 vec3 c=vec3(.002,.005,.011)+reflection*(.015+.195*smoothstep(-.76,.7,r.y)+.56*fres)+fres*vec3(.044,.083,.129);
 float light=pow(max(0.,dot(r,normalize(vec3(-.62,.83,.58)))),246.)*3.;
 float z=r.y+.54+.183*r.x*r.x-.297*r.x+.165*glint;
 float shape=(1.-smoothstep(.009,.034,abs(z*(1.1+r.x))))*smoothstep(-.7,-.45,r.x)*(1.-smoothstep(.24,.43,r.x));
 c+=shape*vec3(.3,.356,.43)*glint*smoothstep(.25,.6,r.z)*(.08+.98*(1.-smoothstep(-9.,-2.,p.x)));
 c+=vec3(light)*vec3(1.,.93,.78)+pow(max(0.,dot(r,normalize(vec3(-.48,.77,.52)))),21.)*vec3(.12,.17,.23);gl_FragColor=vec4(c*(1.-.45*dark),1.);
}`});
let fangs=[],eyes=[],eyeMats=[];
for(let side of [-1,1]){
 let base=[[9.47,5.56,28.84,7.64],[18.84,11.32,23.49,3.56],[25.36,14.35,18.45,3.59],[26.41,3.11,21.63,3.36]];
 base.forEach(([x,y,z,r],i)=>{
  let soc=group("C • orbit "+side+" / "+i,cara,[side*x,y,z]);soc.rotation.y=side*(i?.39:.145);soc.rotation.x=-.10;
  stone("C • socket",soc,soft,[0,0,-.24*r],[1.28*r,1.21*r,.84*r]);
  let o=stone(i?"C • lateral eye":"C • primary mirror",soc,eyesurf,[0,0,.17*r],[r,r,.915*r]);eyes.push(o);
  mesh('C • protective rim',new T.TorusGeometry(r*1.01,.104*r,9,63),beetle,soc,[0,0,.304*r]);
  scruff(soc,"Eye fringe",i?60:135,()=>{let a=r3(-pi,pi),n=v(cos(a),sin(a),0);return [n.clone().multiplyScalar(r*1.09).add(v(0,0,r*.33)),n.clone().multiplyScalar(r*r3(.09,.31)).add(v(0,-.16*r,r*.23)),v(0,0,r*.096),.34]})
 });
 let brow=coneCurve("C • overhanging chitin",cara,beetle,[[side*1.4,12.9,28.6],[side*7,15.4,28.8],[side*13,16.7,26.05],[side*20.3,19.34,21],[side*29.2,18.42,10.2]],[1.32,3.39,3.73,3.33,.54],46,14,.026);
 let jaw=group("C • chelicera "+side,cara,[side*12.1,-8.84,20]);
 furBall(jaw,'Hairy palate',[0,-13.5,5],[11.54,20.45,12.25],6200,[0,-1,.28],5.23,soft);
 coneCurve("C • blunt folded fang",jaw,clawMat,[[0,-22,1],[side*.7,-28,6],[-side*2,-35,10],[-side*6,-39,11],[-side*8,-40.5,12]],[7.1,6,4.3,2.3,.1],36,23);
 fangs.push(jaw);
 let palp=furBall(cara,'Pedipalp',[side*26,-14,10],[6.9,14,6.4],1270,[0,-1,.45],3.35);palp.rotation.z=side*.28
}

const UP=v(0,1,0);let limbs=[];
function spar(group0,name,ra,rb,hairnum){
 const g=group(name,group0);let geo=lattice(name+' • segmented',g,beetle,29,22,(u,f)=>{
 let ang=f*TAU,rr=lerp(ra,rb,u)*(.84+.16*ss(0,.085,u)+.07*sin(pi*u)-.065*Math.pow(u,13)+.018*sin(ang*9+u*15)+.014*cos(u*30+ang*6));
 return v(cos(ang)*rr,u,sin(ang)*rr)},false,true);
 scruff(g,name+' • setae',hairnum,()=>{
 let ang=r3(0,TAU),u=rnd(),x=cos(ang),z=sin(ang),rr=lerp(ra,rb,u);
 let l=rr*r3(.05,.29);return [v(x*rr,u,z*rr),v(x*l,r3(.021,.094),z*l),v(x*l*.47,.001,z*l*.47),.39-x*.28]},.72)
 return g
}
function setSpar(o,p,q){let dir=q.clone().sub(p);o.position.copy(p);o.scale.y=dir.length();o.quaternion.setFromUnitVectors(UP,dir.normalize())}
for(let i=0;i<4;i++)for(let s of [-1,1]){
 let g=group("C • leg "+(i+1)+(s>0?" R":" L"),stage),r=(i===0?10.6:8.05)*(1-i*.075);
 let bits=[spar(g,'Femur',r,r*.87,i?500:1800),spar(g,'Tibia',r*.89,r*.62,i?480:1400),spar(g,'Metatarsus',r*.64,r*.29,i?280:800)];
 let pin=[stone("Patella",g,beetle,[0,0,0],[r*.955,r*1.1,r*.951]),stone("Ankle",g,beetle,[0,0,0],[r*.67,r*.7,r*.655])];
 let end=group('Single inward hook',g);
 let off=i===0&&s===1?1:.77;let pts=[[s*2.4,10.6,0],[s*1,8,.3],[-s*.6,5.1,.7],[-s*1.05,1.9,.9],[-s*.6,.38,.68],[s*.3,-.05,.3],[s*1.47,.1,.01]];
 coneCurve("Tarsal hook",end,clawMat,pts,[3.4,2.87,2.15,1.44,.87,.47,.035],44,30,.009);
 let knuckle=stone("Guard",end,beetle,[s*2.5,11.1,-.1],[3.5,3.2,3.55]);
 end.scale.setScalar(off);let toe=group('Contact',end,[0,.34,.33]);
 limbs.push({i,s,g,bits,pin,end,toe})
}
let fore=limbs[1],frontTip=fore.toe;
function walk(t){
 let drop=ss(5.5,9.5,t),raise=ss(11.56,13.46,t),emerge=ss(6.6,10.1,t);
 let p=kv(t,[[0,16,222,-298],[6.1,16,197,-270],[8.4,14,115,-247],[10.85,8,76,-213],[12.7,6,74,-207],[15.2,9,71,-175],[17.05,12,55,-137],[18.21,11,31,-108],[19.69,6.7,8.45,-81.5],[20,6.64,8.4,-81.36]]);
 face.position.copy(p);face.position.y+=.62*sin(t*1.9);
 face.rotation.set(.021+.113*ss(10,13,t)-.179*ss(16,19.8,t),-.04-.055*sin(1+t*.83),.035*sin(.83*t)-.165*ss(10.04,10.43,t)+.142*ss(12,14,t));
 cara.rotation.y=.11*ss(11.98,12.4,t)-.13*ss(14,16.5,t);
 for(let j=0;j<2;j++){let s=j*2-1;fangs[j].rotation.z=s*(.075+.033*sin(5*t+j)-.05*ss(10,11,t));fangs[j].rotation.x=-.14+.22*ss(15,19,t)+.03*cos(t*3+j)}
 face.updateMatrixWorld(true);
 for(let {i,s,g,bits,pin,end} of limbs){
  let a=face.localToWorld(v(s*32,1-i*2,-7-14*i)),b,c,d;
  if(i===0&&s===1){
   b=kv(t,[[0,88,154,-198],[5.52,80,138,-191],[8,54,88,-163],[10,53,62,-161],[11.63,52,65,-154],[13.6,44,87,-122],[15.17,52,69,-74],[16.92,39,34,-36],[19.6,72,50,-9]]);
   c=kv(t,[[0,74,159,-137],[5.28,74,142,-138],[7.43,44,34,-121],[9,38,25,-118],[11.6,39,22,-113],[13.38,39,63,-97],[15.4,22,35,-39],[16.7,12,12,-19],[17.4,12,11,-19],[18.23,22,34,-15],[20,44,66,8]]);
   d=kv(t,[[0,71,127,-131],[5.7,65,99,-130],[7.27,25,6,-106],[7.99,17,-12.4,-100],[9.6,18,-13.7,-99],[11.4,16.7,-14.7,-100],[11.78,17.3,-12.5,-99],[13.4,14,34,-84],[14.36,8,32,-62],[15.1,7,19,-40],[15.9,4,6,-26],[16.6,2.2,-1.8,-20],[17.4,2,-2.27,-19.3],[17.76,2.72,.04,-18.8],[18.74,10,21,-16],[19.99,37,44,-3]]);
   end.rotation.z=.17*sin(t*.78)-.36*ss(15,17.15,t);
  }else if(!i){
   b=kv(t,[[0,-123,167,-225],[7,-97,134,-213],[8.9,-53,84,-180],[10.6,-31,91,-170],[13,-52,85,-156],[18,-48,69,-78],[20,-43,37,-46]]);
   c=kv(t,[[0,-111,65,-173],[6.84,-94,87,-170],[8.85,-50,23,-147],[10.31,-45,31,-141],[13,-51,21,-127],[16,-56,15,-89],[20,-52,-6,-42]]);
   d=kv(t,[[0,-132,14,-177],[7.16,-110,7,-145],[8.92,-51,-15,-118],[10.32,-36,-40,-113],[13,-46,-52,-116],[16,-45,-42,-89],[20,-54,-40,-42]]);
  }else{
   let delay=ss(7+i*.21,10.3+i*.17,t),step=ss(10.2+i*.73,12.8+i*.85,t),sweep=sin(t*.85+i*4+s)*7;
   b=p.clone().add(v(s*(54+21*i+sweep),22-15*i+5*sin(t+i),1-29*i));c=p.clone().add(v(s*(89+18*i+sweep),-19-23*i,6-27*i));
   d=p.clone().add(v(s*(69+17*i+sweep),-95-18*i+step*13,-12-24*i));c.x*=1.31-.37*delay;d.x*=1.63-.72*delay;d.y+=152*(1.-ss(6.8+i*.24,9.14+i*.57,t));d.x+=s*(27+11*i)*ss(12.8,16.45,t);
  }
  end.position.copy(d);
  if(!i&&s===1&&t>15.21&&t<17.34){
   let hit=world(aTip).lerp(world(bNose),.116);
   let s0=end.children.find(o=>o.name==='Contact').position.clone().applyQuaternion(end.quaternion);
   hit.sub(s0);
   end.position.lerp(hit,ss(15.27,16.46,t)*(1-ss(16.46,17.23,t)));
  }
  end.updateMatrixWorld(true);let e=end.localToWorld(v(2.48*s,11,0));
  setSpar(bits[0],a,b);setSpar(bits[1],b,c);setSpar(bits[2],c,e);pin[0].position.copy(b);pin[1].position.copy(c);
 }
}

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

// Wind-scrolled density field. 3-D textures are generated locally on start.
function volumeField(){
 const N=96,src=new Uint8Array(N*N*N),buf=new Float32Array(N*N*N);
 let amount=1,amp=0;
 for(let n of [4,8,16,32,64]){
  let grid=Float32Array.from({length:n*n*n},()=>rnd());let f=N/n,h=N*N;
  let pairs=Array.from({length:N},(_,i)=>{let x=i/f,a=Math.floor(x);return [a,(a+1)%n,smooth(x-a)]});
  for(let z=0;z<N;z++){let [z1,z2,c]=pairs[z];z1*=n*n;z2*=n*n;
   for(let y=0;y<N;y++){let [y1,y2,b]=pairs[y];y1*=n;y2*=n;let pitch=z*h+y*N;
    for(let x=0;x<N;x++){
     let [x1,x2,a]=pairs[x],j=x1+y1,k=x1+y2,l=x2+y1,m=x2+y2;
     buf[pitch+x]+=amount*lerp(lerp(lerp(grid[j+z1],grid[l+z1],a),lerp(grid[k+z1],grid[m+z1],a),b),lerp(lerp(grid[j+z2],grid[l+z2],a),lerp(grid[k+z2],grid[m+z2],a),b),c);
    }
   }
  }amp+=amount;amount*=.55
 }
 for(let i=0;i<src.length;i++)src[i]=cl((buf[i]/amp-.5)*1.44+.5)*255;
 let x=new T.Data3DTexture(src,N,N,N);x.format=T.RedFormat;x.type=T.UnsignedByteType;x.wrapS=x.wrapT=x.wrapR=T.RepeatWrapping;x.minFilter=x.magFilter=T.LinearFilter;x.unpackAlignment=1;x.needsUpdate=true;return x
}
let noiseGrid=volumeField(),banks=[],weather=group("Weather • scattering volumes",sc);
const volFrag=`
precision highp sampler3D;
varying vec2 q; uniform sampler3D field; uniform float timer,density,offset,brightness;uniform vec3 eye;
float fog(vec3 p){
 vec3 a=p*vec3(.63,.59,.4)+vec3(offset-.009*timer, .44+.007*timer, .1-.006*timer);
 float n=texture(field,a).r*.60+texture(field,a*2.39).r*.26+texture(field,a*5.69).r*.14;
 float d=dot(p,p);
 return smoothstep(.417,.689,n+.149-.46*d)*.66;
}
void main(){
 vec2 u=q*2.-1.;if(dot(u,u)>1.1)discard;
 float o=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec4 cloud=vec4(0.);
 for(int i=0;i<15;i++){
  float z=1.-(float(i)+o)*.132;
  vec3 pt=vec3(u+(eye.xy-u*.18)*z,z);
  float a=fog(pt);if(a<.009)continue;
  float d=fog(pt+vec3(-.085,.124,-.07));
  float rim=clamp((a-d)*1.68+.31+.58*pt.y-.23*z,0.,1.);
  vec3 c=mix(vec3(.024,.116,.246),vec3(.97,1.02,1.07),rim);
  c*=brightness*(.77+.23*rim);
  float alpha=1.-exp(-density*a);
  cloud+=vec4(c*alpha,alpha)*(1.-cloud.a);
  if(cloud.a>.989)break;
 }
 if(cloud.a<.003)discard;gl_FragColor=vec4(cloud.rgb/max(cloud.a,.001),cloud.a);
}`;
function cloud(n,center,scale,op,vel,br,occlude=0){
 let mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{field:{value:noiseGrid},timer:{value:0},density:{value:op},brightness:{value:br},offset:{value:rnd()},eye:{value:v(0,.02,0)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:volFrag});
 let m=mesh(n,new T.PlaneGeometry(...scale),mat,weather,center);m.renderOrder=occlude?7:1;banks.push({m,origin:vec(center),op,vel:vec(vel),br,occlude});return m}
cloud('B • fast crossing',[9,-6,-63],[74,46],1.32,[10,-2.65,0],1.1,1)
cloud('Ragged edge',[-22,-12,-39],[49,21],.45,[-7.5,-2.6,.12],1.07,1)
cloud('Cheek mist',[8,43,-139],[126,19],.048,[-.91,-.655,0],.83,5)
cloud('Spindrift',[9,59,-133],[118,27],.111,[4.3,-.12,0],.75,5)
cloud('Left fringe',[-83,20,-104],[126,39],.105,[2.56,-.34,0],1.09,5)
cloud('Right shoulder',[75,4,-145],[96,98],.63,[-.56,.51,0],.98)
cloud('Left shoulder',[-126,-27,-235],[139,178],.65,[.91,-.4,.2],1.12)
cloud('Outer shade',[115,95,-283],[161,162],1.24,[.18,-.31,0],.84)
cloud('Mid-high',[-3,106,-156],[240,99],1.72,[.77,-1.55,0],.89,2)
cloud('High right',[55,101,-118],[97,66],.68,[-.64,-1.26,0],.88,2)
cloud('Raking vapour',[-44,59,-137],[97,34],.57,[2,.39,0],.76,2)
cloud('Tongue',[11,6,-78],[100,18],.069,[3.48,1.49,0],1.0,3)
cloud('Fray near the face',[-103,-18.5,-49],[87,12],.083,[5.1,.33,.08],.97,4)
cloud('Lower left',[-98,-81,-115],[145,100],.46,[1.27,.52,0],.99)
cloud('Lower right',[126,-104,-166],[135,90],.98,[-1.82,.23,0],1.04)
cloud('Drag beneath wing',[-27,-62,-76],[100,34],.12,[2.12,1.15,1.14],.93,4)
function wind(t){
 for(let z of banks){
  let {m,origin,op,vel,br,occlude}=z,u=m.material.uniforms;m.position.copy(origin).addScaledVector(vel,t);
  let vis=1;
  if(occlude===1)vis=1.-ss(.52,2.51,t);
  if(occlude===2){vis=.055+.9*ss(5.6,7.41,t)-.914*ss(7.8,10.24,t);m.position.y+=7*ss(7.2,10.91,t);m.position.x+=Math.sign(origin.x||1)*42*ss(7.4,11,t)}
  if(occlude===3)vis=.73*ss(6,9,t)*(1-ss(12,15.22,t));
  if(occlude===5)vis=ss(7.91,9.64,t)*(1-ss(12.27,14.73,t));
  if(occlude===4)vis=ss(11.26,14.52,t)*(1-.89*ss(16.3,19.03,t));
  m.visible=vis*op>.003;u.timer.value=t;u.density.value=op*vis;u.brightness.value=br*(1-.27*ss(6.83,10,t));
 }
}

const cueU={value:0};
function patch(mat,code){
 let old=mat.onBeforeCompile;
 mat.onBeforeCompile=(s,g)=>{
  old.call(mat,s,g);
  s.uniforms.clock=cueU;s.uniforms.amap={value:sky};
  s.vertexShader="varying vec3 vLocal;varying vec3 vVP;\n"+s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvLocal=position;vVP=mvPosition.xyz;")
  s.fragmentShader="uniform float clock;uniform sampler2D amap;varying vec3 vLocal;varying vec3 vVP;\n"+s.fragmentShader.replace("#include <opaque_fragment>",code+"\n#include <opaque_fragment>")
 };mat.customProgramCacheKey=()=>mat.name
}
let envLighting=`
 vec3 V0=normalize(-vVP);vec3 N0=normal;vec3 R0=reflect(-V0,N0);float Fr=1.0-max(0.,dot(V0,N0));
 vec3 Ve=texture2D(amap,vec2(.55+.42*R0.x,.51+.41*R0.y)).rgb;
 float backGlow=pow(max(0.,dot(N0,normalize(vec3(-.52,.88,.04)))),3.);
`;
for(let ma of [beetle,soft,clawMat])patch(ma,envLighting+`
 float fh=sin(vLocal.y*16.+vLocal.x*17.+7.*cos(vLocal.z*14.));
 float pol=.72+.13*fh+.22*cos(vLocal.z*11.+sin(vLocal.y*15.+vLocal.x*5.));
 outgoingLight*=vec3(.71,.82,.96);
 outgoingLight+=Ve*vec3(.28,.34,.39)*(.08+pow(Fr,2.)*.8)*pol+pow(Fr,3.)*vec3(.03,.058,.086);
 outgoingLight+=pow(Fr,1.4)*backGlow*vec3(.54,.49,.43)*pol;`);
patch(alu,envLighting+`
 float sh=smoothstep(14.48,16.22,clock)*(1.-smoothstep(17.78,19.2,clock));
 float line=.14+.82*smoothstep(14.35,16.99,clock);
 float edge=1.-smoothstep(-.65,1.55,vLocal.x-5.-vLocal.z*.65-(5.-10.*sh));
 outgoingLight=outgoingLight*.56+Ve*vec3(.25,.264,.29)*(.29+.78*Fr);
 float gl=pow(max(.0,1.-abs(vLocal.x-2.84-.39*vLocal.z-.4*sin(.9*clock))*.51),3.);
 outgoingLight+=vec3(.9,.75,.62)*gl*.48;
 outgoingLight*=mix(vec3(.23,.351,.53),vec3(1.),1.-(1.-edge)*sh);
 outgoingLight*=mix(vec3(.47,.62,.77),vec3(1.),1.-smoothstep(6.8,9.84,clock)*(1.-smoothstep(12.5,14.37,clock))*smoothstep(-.6,2.3,vLocal.x-6.3+1.5*(clock-8.5)));
 outgoingLight*=1.-.23*exp(-9.*abs(vLocal.x-5.2-.15*vLocal.z));
`);
patch(bone,envLighting+`
 float base=clamp(dot(N0,normalize(vec3(-.44,.83,.36))),-.7,.8);
 outgoingLight*=mix(vec3(.48,.61,.76),vec3(1.04,1.04,1.04),.5+base*.6);
 outgoingLight+=Fr*Fr*.14*Ve;`);
patch(knotMat,envLighting+`
 outgoingLight*=mix(vec3(.36,.42,.54),vec3(.8,.795,.742),smoothstep(12.42,14.82,clock));
`);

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

let origin=0;
let music=el('amb');
const playBtn=el("run"),seek=el('seek');
function step(ms){if(paused)return;let t=music.src&&music.readyState>=2 ? music.currentTime:(ms-origin)*.001;if(t>=LEN-.003||music.ended){hold();draw(LEN-.001);return}draw(t);requestAnimationFrame(step)}
function hold(){paused=true;playBtn.innerText="播放";music.pause()}
function play(){if(!paused){hold();return}if(now>=LEN-.02)draw(0);
 origin=performance.now()-now*1000;paused=false;playBtn.innerText="暂停";if(music.src){music.currentTime=now;music.play().catch(()=>{})}requestAnimationFrame(step)}
playBtn.onclick=canvas.onclick=play;
seek.oninput=()=>{hold();draw(+seek.value)};
el("home").onclick=()=>{hold();draw(0);play()};
el('big').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('playbox').requestFullscreen()};
window.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();play()}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hold();draw(cl(now+(e.key==='ArrowRight'?1:-1)/FPS,0,LEN))}};
window.showTime=t=>{hold();draw(t)};window.stat=()=>{let g=G.getContext();return [g.getError(),G.info.memory.geometries,G.info.memory.textures]};
async function init(){await sky.image.decode();draw(0);window.ready=true}
if(sky.image)init();else {const waiter=setInterval(()=>{if(sky.image){clearInterval(waiter);init()}},30)}
