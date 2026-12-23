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
