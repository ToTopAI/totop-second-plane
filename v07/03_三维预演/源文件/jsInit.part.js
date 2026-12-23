import * as T from "three";
import {MeshBVH, MeshBVHUniformStruct, FloatVertexAttributeTexture, BVHShaderGLSL, SAH} from 'three-mesh-bvh';
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {GLTFExporter} from "three/examples/jsm/exporters/GLTFExporter.js";
// Kilometre-scale sky volume. Aircraft remain in metres.
const M=32,filmSecond={value:0};
const rootDir=document, el=id=>rootDir.getElementById(id);
const studio=new URLSearchParams(location.search).get('mode')==='review';
const proofMode=new URLSearchParams(location.search).get('mode')==='proof';
const canvas=el('pv'), W=studio?1080:proofMode?360:720,H=studio?1920:proofMode?640:1280,FPS=24,LEN=24;
const fibre=studio?1.372:1.0; let paused=true, now=0,loopEnd=LEN,frame=0;
const G=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
G.setSize(W,H,false);G.outputColorSpace=T.SRGBColorSpace;G.setPixelRatio(1);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(67,9/16,.075*M,3500*M);
cam.rotation.order="YXZ";sc.background=new T.Color(0x467eae);sc.fog=new T.FogExp2(0x6a859d,.00106/M);
const qrt=Math.sqrt,pi=Math.PI,cos=Math.cos,sin=Math.sin,abs=Math.abs,R=pi/180,TAU=2*pi,cl=(x,b=0,e=1)=>Math.max(b,Math.min(e,x)),lerp=(a,b,x)=>a+(b-a)*x,
ss=(a,b,x)=>{let u=cl((x-a)/(b-a));return u*u*(3-2*u)},smooth=(x)=>x*x*(3-2*x),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),
curve=(p)=>new T.CatmullRomCurve3(p),vec=(p)=>p.isVector3?p.clone():v(...p),world=o=>o.getWorldPosition(v()),r3=(a,b)=>a+(b-a)*rnd();
let seed=236714;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
// Time-aware cubic tangents. Continuous velocity across waypoints. No overshoot at reversals.
function spline(t,a,i=1){
 if(t<=a[0][0])return a[0][i];let n=a.length-1;if(t>=a[n][0])return a[n][i];
 let j=0;while(j<n-1&&t>a[j+1][0])j++;
 const h=k=>a[k+1][0]-a[k][0],m=k=>(a[k+1][i]-a[k][i])/h(k);
 function slope(k){if(!k||k===n)return 0;
  let u=m(k-1),w=m(k);if(u*w<=0||abs(u*w)<1e-12)return 0;
  let x=2*h(k)+h(k-1),y=2*h(k-1)+h(k);return (x+y)/(x/u+y/w)
 }
 let u=cl((t-a[j][0])/h(j)),s=smooth(u);
 return lerp(a[j][i],a[j+1][i],s)+h(j)*u*(1.-u)*((1.-u)*slope(j)-u*slope(j+1))
}
function k(t,a){return spline(t,a)}
function kv(t,a){return v(spline(t,a,1),spline(t,a,2),spline(t,a,3))}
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
sc.add(hemi);const loader=new T.TextureLoader(),loadedMaps=[];
function mapTexture(key,repeat=false){
 let m=loader.load(window.plate[key]);m.name=key;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;
 if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;
 loadedMaps.push(m);return m
}
let sky=mapTexture('env'),visage=mapTexture('face'),jetTex=mapTexture('jet'),cuticle=mapTexture('skin',true),aSkin=mapTexture('foil',true),brow=mapTexture('brow'),tibia=mapTexture('limb');
sky.colorSpace=T.SRGBColorSpace;sky.wrapS=sky.wrapT=T.MirroredRepeatWrapping;
let back=mesh('Distant atmosphere',new T.PlaneGeometry(2540*M*2.35,4310*M*2.35),new T.MeshBasicMaterial({map:sky,fog:false,depthWrite:false}),sc,[0,-72*M,-1245*M]);{let uu=back.geometry.attributes.uv;for(let i=0;i<uu.count;i++)uu.setXY(i,(uu.getX(i)-.5)*2.35+.5,(uu.getY(i)-.5)*2.35+.5)}
back.renderOrder=-30;sky.repeat.set(2.29,2.31);sky.offset.set(-.721,-.617);
const stage=group('01 | CLOUD WEB • hero layout');
const sunV=v(-.39,.616,-1).normalize(),cinema=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
let RT=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthBuffer:true});
const sv='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
RT.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);RT.depthTexture.format=T.DepthFormat;
const paneZoom={value:1},paneDown={value:0},paneRot={value:new T.Matrix3()},paneEye={value:v()};
const P={paneZoom,paneDown,paneRot,paneEye,wt:{value:0},shine:{value:new T.Vector3()},fly:{value:0},tail:{value:0},tstamp:{value:0},windowShift:{value:0},macro:{value:0},spark:{value:new T.Vector3()},sheen:{value:new T.Vector3()},depthT:{value:RT.depthTexture},tx:{value:RT.texture},time:{value:0},power:{value:1},sun:{value:new T.Vector2()},shade:{value:0},blackout:{value:0},push:{value:0}};
let screen=new T.ShaderMaterial({uniforms:P,depthWrite:false,depthTest:false,vertexShader:sv,fragmentShader:`
varying vec2 vUv;uniform sampler2D tx;uniform sampler2D depthT;uniform float paneZoom,paneDown;uniform sampler2D cab;uniform mat3 paneRot;uniform vec3 paneEye;uniform float time,power,shade,blackout,push,tstamp,macro,windowShift;uniform vec2 sun;uniform vec3 spark,sheen,shine;uniform float fly,tail,wt;
float rnd(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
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
 a+=haze*.009;
 float dep=texture2D(depthT,st).r;
 float dist=2.4/(1.00002143-dep);
 float close=1.-smoothstep(8.,18.,dist);
 float refocus=smoothstep(16.693,17.227,tstamp)*(1.-smoothstep(20.69,21.356,tstamp));
 float blur=close*mix(2.17,.08,refocus)+(1.-close)*smoothstep(33.,97.,dist)*1.72*refocus;
 float pullToCabin=smoothstep(13.56,14.67,time)*(1.-smoothstep(15.1,15.81,time));
 blur*=1.-.647*smoothstep(18.56,19.23,tstamp)*(1.-smoothstep(19.747,20.22,tstamp));
 float miss=smoothstep(17.69,17.867,time)*(1.-smoothstep(18.09,18.47,time));
 blur+=miss*2.47+(1.-close)*pullToCabin*.88;
 blur=mix(blur,.277+.39*(1.-smoothstep(.17,.33,st.y)),smoothstep(19.22,19.535,time)*smoothstep(.081,.223,st.y));
 if(macro>.5)blur=mix(.12,4.21,smoothstep(90.,287.,dist))+.59*(1.-smoothstep(2.846,3.12,tstamp));
 float soft=smoothstep(1.21,6.52,paneZoom);
 float hunt=.84*exp(-pow(abs((tstamp-2.54)*9.),2.))+1.39*exp(-pow(abs((tstamp-3.529)*7.75),2.))+.46*exp(-pow(abs((tstamp-4.94)*8.5),2.));
 blur+=.561*soft+hunt+smoothstep(5.,5.64,tstamp)*(1.-smoothstep(6.369,7.04,tstamp))*3.09;
 if(blur>.2){
 vec3 acc=a;
 for(int j=0;j<16;j++){
 float f=float(j);vec2 d=vec2(cos(f*2.40),sin(f*2.40))*sqrt((f+.5)/16.)*blur/vec2(720.,1280.);
 acc+=texture2D(tx,st+d).rgb;
 }
 a=acc/17.;
 }
 float q=atan(sp.x,sp.y);float ray=pow(abs(cos(q*8.+.5)),24.)*.7+pow(abs(sin(q*13.+.17)),30.)*.23;
 float l=.004/(.001+sd*sd)+.17*exp(-6.*sd)+ray*.52*exp(-13.*sd);
 float slit=0.;
 for(int j=0;j<12;j++){
   float a0=2.398*float(j);
   vec2 rim=sun+vec2(cos(a0)*.018,sin(a0)*.010)*sqrt((float(j)+.34)/12.);
   float depth=.075/(1.00002143-texture2D(depthT,clamp(rim,.001,.999)).r);
   slit+=smoothstep(367.,622.,depth)/12.;
 }
 a+=vec3(1.,.86,.61)*l*power*mix(1.,.021+.979*slit,smoothstep(6.35,8.72,time));a+=pointGlint(spark,st)+pointGlint(sheen,st)+pointGlint(shine,st);
 a+=.46*pointGlint(shine,st.yx+shine.xy-shine.yx);
 a=a*mix(vec3(1.),vec3(.797,1.022,1.227),fly);
 a*=vec3(1.,1.01,1.026);
 float high=smoothstep(6.68,9.11,time)*(1.-smoothstep(13.48,16.3,time))*smoothstep(.29,.84,st.y);
 a=mix(a,pow(max(vec3(.0001),a),vec3(1.136,1.094,1.055)),high);
 a+=vec3(.014,.02,.027)*smoothstep(.04,.89,st.y)*(1.-smoothstep(.11,.386,dot(a,vec3(.24,.65,.11))))*(1.-tail*.96)*.215; a*=1.015-.42*dot(p,p);
 a=mix(a,a*vec3(.44,.58,.73),shade*smoothstep(.05,1.,vUv.y)*.65);
 a=max(a,vec3(0.));a=mix(a,vec3(1.)-.28*exp(-(a-.72)*3.),step(.72,a));
 a=max(a,vec3(0.));a=mix(a,vec3(dot(a,vec3(.21,.72,.07))),.038);a*=vec3(1.,1.,.994);
 // Intersect the view ray with the cabin port in its own frame. The seal,
 // the plastic reveal and the outer glazing have different parallaxes.
 vec3 d=mat3(paneRot)*vec3((st-.5)*vec2(.864,1.531)/paneZoom,-1.);
 vec2 slope=d.xy/max(.116,-d.z);
 vec2 pane=paneEye.xy+slope*(.158+paneEye.z);
 vec2 bezel=paneEye.xy+slope*(.133+paneEye.z);
 vec2 rx=abs((pane-vec2(.029,-.014))/vec2(.0995,.202));
 vec2 ry=abs((bezel-vec2(.027,-.013))/vec2(.101,.199));
 float body=pow(pow(rx.x,2.54)+pow(rx.y,2.64),1./2.59);
 float reveal=pow(pow(ry.x,2.54)+pow(ry.y,2.64),1./2.59);
 float edge=body-1.;
 float rim=reveal-1.;
 vec3 seal=mix(vec3(.0043,.0052,.007),vec3(.023,.03,.041),smoothstep(.015,.164,edge));
 float rimglow=.19+.81*smoothstep(-.15,.18,pane.y-.42*pane.x);
 seal+=vec3(.032,.049,.068)*exp(-140.*abs(edge-.069))*rimglow;
 seal*=.49+.51*(1.-smoothstep(.15,.28,edge));
 float slopeLight=pow(clamp(.565+.349*sin(8.*bezel.y+.2)-.713*bezel.x,0.,1.),2.);
 vec3 rimTone=mix(vec3(.003,.005,.007),vec3(.035,.043,.053),slopeLight);
 rimTone+=vec3(.021,.031,.037)*exp(-69.*abs(rim-.04))*(.58+3.*bezel.y);
 // The small highlights are on the two panes, not a screen mask.
 vec2 pr=vec2(pane.x+.125*pane.y,pane.y);
 float streak=exp(-pow(abs((pr.x+.055+.067*sin(8.*pr.y))*282.),2.))*.011;
 float reflected=exp(-pow(abs((pr.y-.087-.15*pr.x)*68.),2.))*smoothstep(.035,.14,pr.x);
 float glow=.13+.64*clamp(power,0.,1.);
 a+=vec3(.129,.182,.237)*glow*(.049+streak+reflected*.213)*(.36+.64*smoothstep(.17,1.,body));
 a+=vec3(.096,.13,.15)*(.113+.20*glow)*exp(-24.*abs(edge+.091));
 // Same camera, separate near field precision for the seat and window.
 float focusPane=smoothstep(5.4,5.933,tstamp)*(1.-smoothstep(6.282,6.944,tstamp));
 float blurCab=mix(8.7,1.38,focusPane);
 vec4 cas=texture2D(cab,st)*1.9;
 for(int k=0;k<22;k++){
   float n=float(k)+.5;
   vec2 d=vec2(cos(n*2.4),sin(n*2.4))*sqrt(n/22.)*blurCab/vec2(720.,1280.);
   cas+=texture2D(cab,st+d);
 }
 cas/=23.9;
 float ghost=smoothstep(6.17,6.39,tstamp)*(1.-smoothstep(6.51,6.942,tstamp));
 a*=1.+.757*ghost;
 a=a*(1.-cas.a)+cas.rgb;
 a*=1.-push*.3;gl_FragColor=vec4(a,1.);
 #include <colorspace_fragment>
 if(wt>0.)gl_FragColor.rgb*=wt*(1.-blackout);else gl_FragColor.rgb=(gl_FragColor.rgb+(rnd(gl_FragCoord.xy+mod(floor(tstamp*24.),29.))-.5)*.012)*(1.-blackout);
}`});
mesh('Passenger glass',new T.PlaneGeometry(2,2),screen,cinema);

