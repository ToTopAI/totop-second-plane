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


// Physical material families. All space, shell and camera controls are in metres.
const cueU={value:0},strandU={value:0},flashU={value:0},mistU={value:0},morning={value:v(-.64,.735,-.24).normalize()};
function atlasUV(o,calculate){
 let g=o.geometry,attr=g.attributes.position;let U=new Float32Array(attr.count*2);for(let j=0;j<attr.count;j++){
 let x=v().fromBufferAttribute(attr,j),p=calculate(x,j,g.attributes.uv);U[j*2]=p[0];U[j*2+1]=p[1]
 }g.setAttribute("uv",new T.BufferAttribute(U,2));return o
}
function painted(label,tex,type,base=1){
 let mat=new T.ShaderMaterial({uniforms:{flight:filmSecond,brow:{value:brow},tex:{value:tex},sky:{value:sky},tile:{value:cuticle},tick:cueU,sun:morning,bright:{value:base},mist:mistU},
 side:T.DoubleSide,defines:{KIND:type},vertexShader:`
 varying vec3 norm,pt,wpos,pp; varying vec2 tc;
 void main(){
 vec4 a=modelViewMatrix*vec4(position,1.);
 wpos=(modelMatrix*vec4(position,1.)).xyz;norm=normalize(normalMatrix*normal);pt=a.xyz;pp=position;tc=uv;gl_Position=projectionMatrix*a;
 }`,
 fragmentShader:`
 varying vec3 norm,pt,wpos,pp; varying vec2 tc;
 uniform sampler2D tex,sky,tile,brow;uniform mat4 modelMatrix;uniform float flight,tick,bright,mist;uniform vec3 sun;
 #if KIND==3
precision highp usampler2D;
precision highp isampler2D;
#define BVH_STACK_DEPTH 41
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
uniform BVH bodyBVH;
uniform BVH wingBVH;
uniform sampler2D bodyHit,wingHit,foil;
uniform mat4 worldBody,worldWing;
uniform vec3 filament[5];
float aeroSmooth(float w,float a){return 1.-smoothstep(w*.41,w,abs(a));}
vec3 aeroView(vec3 P,vec3 D,vec3 skyBase,out float obstruction){
 vec3 ro=(worldBody*vec4(P,1.)).xyz,rd=mat3(worldBody)*D;
 uvec4 fi=uvec4(0u);
 vec3 normal=vec3(0.),bary=vec3(0.);
 float side=0.,dist=1e8;
 vec3 local=vec3(0.),surf=vec3(0.);
 float id=0.;
 float first=1e8;
 if(bvhIntersectFirstHit(bodyBVH,ro,rd,fi,normal,bary,side,dist)){
    vec4 hit=textureSampleBarycoord(bodyHit,bary,fi.xyz);
    surf=normalize(hit.xyz*mat3(worldBody));
    id=floor(hit.w+.5);local=ro+rd*dist;first=dist;
 }
 ro=(worldWing*vec4(P,1.)).xyz;rd=mat3(worldWing)*D;
 if(bvhIntersectFirstHit(wingBVH,ro,rd,fi,normal,bary,side,dist)&&dist<first){
    vec4 hit=textureSampleBarycoord(wingHit,bary,fi.xyz);
    surf=normalize(hit.xyz*mat3(worldWing));id=floor(hit.w+.5);local=ro+rd*dist;first=dist;
 }
 vec3 result=skyBase;
 if(id>.1){
   if(dot(surf,D)>0.)surf*=-1.;
   float nsky=smoothstep(-.88,.58,surf.y);
   float lit=max(0.,dot(surf,sun));
   vec3 H=normalize(-D+sun);
   float coat=pow(max(dot(surf,H),.0),26.);
   float roll=pow(1.-clamp(dot(surf,-D),0.,1.),2.);
   float split=1.-smoothstep(-.98,.65,surf.y);
   vec3 clr=mix(vec3(.052,.095,.171),vec3(.52,.614,.75),nsky);
   clr+=vec3(.95,.885,.79)*(lit*.63+coat*1.32+roll*.076);
   vec3 h=local;
   if(id==1.){
     float lateral=2.927-h.z;
     float y=h.y+.02;
     float door=min(abs(h.x+11.81),abs(h.x-8.67));
     float frame=abs(max(door-.571,abs(h.y+.384)-1.059));
     float row=abs(fract((h.x+1.08)/2.14)-.5);
     float screws=abs(fract((h.y+.079)/.157)-.5);
     clr*=1.-.43*aeroSmooth(.112,screws)*aeroSmooth(.021,row);
     float freckle=textureLod(foil,vec2(h.x*.138,h.y*.166),2.93).r;
     clr*=.856+.36*freckle;
     clr*=1.-.176*aeroSmooth(.012,row)-.057*aeroSmooth(.047,row);
     float below=smoothstep(-1.44,-.75,y);
     clr*=.66+.34*below;
     if(abs(lateral)>2.2&&frame<.057)clr*=vec3(.47,.52,.61);
     float sunBank=pow(max(.0,dot(surf,normalize(vec3(.464,.491,-.772)))),56.);
     clr+=vec3(.64,.635,.642)*sunBank*(.21+.76*smoothstep(-14.,3.,h.x));
     clr*=.72+.28*smoothstep(-13.,-1.,h.x);
     float tw=mod(h.x+.3935,.787);
     float zy=length(max(abs(vec2(tw-.3935,h.y))-vec2(.074,.137),0.))-.122;
     if(abs(h.x)<23.9&&door>.742)clr+=vec3(.412,.542,.699)*aeroSmooth(.018,zy);
     float shade=exp(-.27*abs(h.x-2.)-.693*abs(h.y+2.83));
     clr*=1.-.64*shade;
     float stripe=abs(y+.424);
     float flash=abs(y-.289+.012*cos(h.x*5.2));
     clr+=vec3(.025,.042,.063)*aeroSmooth(.031,flash);
     clr*=1.-.243*aeroSmooth(.044,stripe);
     if(abs(h.x)<23.9&&abs(y)<.38&&door>.596){
       vec2 d=vec2(mod(h.x+.3935,.787)-.3935,y);
       float w=length(max(abs(d)-vec2(.071,.155),0.))-.101;
       clr*=1.-.49*aeroSmooth(.034,w);
       if(w<.009)clr=vec3(.013,.028,.052);
     }
     if(h.x < -29.11 && h.x > -32.33 && y<.436&&y>-.164&&lateral<2.31)clr*=.109;
     clr*=.91+.09*cos(1.24*h.x+.41*h.y);
   }
   if(id==2.){
      vec3 gl=mix(vec3(.004,.011,.024),vec3(.052,.106,.165),smoothstep(-.126,.25,h.y));
      clr=gl*(.838+.379*cos(1.86*h.x))+.064*smoothstep(.176,.253,h.y);
   }
   if(id==3.){
      vec2 uv=vec2(h.x/7.64+.17,1.-h.x/14.*1.15);
      vec3 alloy=textureLod(foil,uv,2.7).rgb;
      float q=(h.z+.232*h.x)/(4.4-.065*h.x)+.32;
      float panel=min(abs(q-.24),min(abs(q-.55),abs(q-.78)));
      clr=clr*(.539+.564*alloy)*(.99-.23*aeroSmooth(.012,panel));
      vec2 knot=h.xz-vec2(5.16,-1.746);
      float lines=exp(-.96*length(knot))*exp(-10.*abs(abs(knot.y+.24*knot.x)-.36*abs(knot.x)));
      clr+=vec3(1.12,1.05,.951)*lines;
      float riv=abs(fract(h.x/.466)-.5);
      clr*=.991-.21*aeroSmooth(.096,riv)*aeroSmooth(.034,panel);
      float join=abs(mod(h.x-.493,1.265));
      clr*=.98-.236*aeroSmooth(.034,join);
      clr+=.12*alloy;
      float flange=abs(((h.z+1.743)+.232*(h.x-5.16))-.149*(h.x-5.16));
      float wireEnds=exp(-.87*abs(h.x-5.16)-14.*flange);
      clr+=vec3(.57,.55,.519)*wireEnds;
   }
   if(id==8.){
      float p=abs(fract(.38*h.x+.14*h.z)-.5);
      clr*=.51+.26*smoothstep(.04,3.67,h.z);
      clr*=.96-.31*aeroSmooth(.016,p);
    }
   if(id==5.||id==6.){
     float lip=dot(h-vec3(3.57,-2.077,-2.83),vec3(.806,0.,.592));
     if(lip< -1.385)clr*=vec3(.625,.714,.78);
     if(id==6.)clr=vec3(.008,.015,.026);
     else clr*=.82;
   }
   if(id==9.)clr*=.479;
   float aerial=1.-exp(-.000004*first*first);
   if(id==1.)clr+=vec3(.51,.572,.614)*pow(max(0.,dot(surf,normalize(vec3(.412,.773,-.812)))),54.);
   result=mix(clr,skyBase*.821,aerial);obstruction=1.-aerial;
 }
 if(tick>15.1){
   float wire=0.;
   for(int j=0;j<4;j++){
     vec3 u=filament[j]-P,v=filament[j+1]-filament[j];
     float dv=dot(D,v);
     float s=clamp((dv*dot(D,u)-dot(u,v))/max(1e-6,dot(v,v)-dv*dv),0.,1.);
     vec3 h=u+v*s;float pt=dot(D,h);float err=length(h-pt*D);
     float wid=.047+.0019*max(pt,0.);
     if(pt>.0&&pt<first+.1&&dot(v,v)>.001)wire=max(wire,1.-smoothstep(.0,wid,err));
   }
   result+=wire*vec3(.773,.716,.635);
 }
 return result;
}
 #endif
 vec3 attenuate(vec3 c,float w){float d=length(pt)*.03125;float r=1.-exp(-d*d*.0000036*w);return mix(c,vec3(.062,.119,.199),r*.759);}
 float pulse(vec2 p){return fract(sin(dot(p,vec2(47.71,119.113)))*126.134);}
 void main(){
 vec3 N=normalize(norm),V=normalize(-pt);if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(mat3(viewMatrix)*sun);float dl=dot(N,L);float light=max(0.,dl);float edge=pow(1.-max(0.,dot(N,V)),2.31);
 vec3 R=reflect(-V,N);vec3 H=normalize(V+L);float spec=max(0.,dot(N,H));
 vec3 worldRef=R*mat3(viewMatrix);
 vec3 env=texture2D(sky,vec2(.49+worldRef.x*.40,.442+worldRef.y*.52)).rgb;
 vec3 albedo=texture2D(tex,tc).rgb;
 vec3 cold=vec3(.84,.95,1.1),suncol=vec3(1.18,1.047,.87);
 vec3 c=albedo;
 #if KIND==1
 // Dorsal plates: diffuse fibre boundaries with a directional reflection.
 float h=dot(albedo,vec3(.23,.66,.11));float h0=clamp(h*15.,.002,2.);
 float g=texture2D(tile,tc*2.73).r;
 float slope=pow(max(0.,spec),9.0);float hot=pow(spec,35.);
 vec3 body=albedo*vec3(.843,.906,.994)*(.21+cold*.259+3.17*light)+vec3(.0013,.0035,.0072);
 vec3 reflection=env*(vec3(.06,.098,.14)*(.048+edge*.73+.19*abs(N.y)))*(.36+h0);
 float grain=texture2D(tile,tc*1.664).b;float sheen=pow(max(0.,dot(N,normalize(vec3(-.89,.48,.22)))),6.);
 c=body+reflection+suncol*(slope*.122+hot*.96)*(.085+h0*1.69+g*2.26)+edge*(.017+.69*light)*suncol*(.33+h0);
 c+=suncol*sheen*(.026+1.17*grain+.191*h0)*(.49+.712*light);
 c*=.86+.32*smoothstep(-.5,.7,N.y);
 c=attenuate(c*bright,.805);
 #elif KIND==2
 // Extra surface detail around the main sockets, in original metric coordinates.
 vec2 atlas=tc*vec2(1672.,941.);
 float which=step(836.,atlas.x);
 vec2 rm=atlas-vec2(735.+203.*which,619.);
 float rad=length(rm);vec2 eyeUV=vec2(.496,.499)+rm*vec2(1.-2.*which,1.)/260.;
 float rr=length(rm/vec2(1.,.993));float fh=1.-smoothstep(.381,.491,max(abs(eyeUV.x-.5),abs(eyeUV.y-.5)));
 float choose=smoothstep(.0,8.,abs(atlas.x-836.))*(.931-.21*which);
 vec3 sharpMask=texture2D(brow,eyeUV).rgb;
 float fol=(1.-smoothstep(114.,134.,rr))*smoothstep(63.,73.,rr)*fh*choose;
 vec3 retint=mix(sharpMask,vec3(dot(sharpMask,vec3(.3,.56,.14))),.18)*vec3(.735,.76,.78);
 c=mix(c,retint,fol);
 float dif=dot(c,vec3(.299,.587,.114));
 float ledge=smoothstep(.018,.3,dif);
 float top=smoothstep(.32,.87,tc.y);
float micron=texture2D(tile,tc*5.19).r;float scratch=texture2D(tile,vec2(1.)-tc*3.81).b;
 c=mix(c,c*vec3(.77,.93,1.09),.56);
 c*=.83+min(micron*2.0,.32)+min(scratch*3.1,.36);
 c*=.55+.27*top+.62*light+.076*ledge;
 c+=env*(.015+.18*edge)*(.32+ledge)+vec3(.002,.004,.006);
 c+=suncol*(.006+ledge)*(.22*light+.16*pow(spec,12.))+.28*edge*light*suncol;
 float nearM=smoothstep(11.2,15.1,tick);
 c+=vec3(1.,.87,.638)*smoothstep(.01,.28,micron)*(.096+.52*light)*(.13+.82*nearM)*(.62+.38*top);
 c*=.617+.316*top;
 float fluke=length((atlas-vec2(836.+(which-.5)*343.,421.))/vec2(121.,126.));
 c*=.58+.42*smoothstep(.15,.94,fluke);
 c+=suncol*(.07+.5*ledge)*pow(max(0.,dot(N,normalize(vec3(-.801,.551,.25)))),13.)*(.27+3.51*micron);
 float layer=smoothstep(6.1,9.3,tick)*(1.-smoothstep(14.,18.,tick));
 c*=mix(vec3(1.),vec3(.537,.662,.772),layer);
 float graz=pow(max(0.,dot(N,normalize(vec3(-.931,.367,.164)))),7.42);
 c+=vec3(1.,.835,.626)*graz*(.017+.893*micron+.181*ledge)+vec3(.154,.239,.352)*pow(edge,1.34)*(.13+.71*ledge);
 c=attenuate(c*bright,.217);
 #elif KIND==3
 // Directions leave the actual front surface of the eye in world space.
 // The intercepted skin, windows and inboard wing are all geometric.
 float closeEye=1.-smoothstep(1800.,4000.,length(pt));
 vec2 browUV=vec2(.497,.502)+pp.xy*.259;
 vec2 du=vec2(.0024,0.);
 float grainE=texture2D(brow,browUV).g;
 float xb=texture2D(brow,browUV+du.xy).g-texture2D(brow,browUV-du.xy).g;
 float yb=texture2D(brow,browUV+du.yx).g-texture2D(brow,browUV-du.yx).g;
 vec2 micro=texture2D(tile,1.61*pp.xy+vec2(.376,.153)).rg-.143;
 vec2 slope=vec2(xb,yb)*.05+micro*.010;
 vec2 ringNoise=vec2(sin(29.83*pp.x-33.*pp.y)+sin(55.*pp.y+31.*pp.x),sin(pp.y*32.+17.*pp.x)+.97*sin(27.*pp.y+39.*pp.x));
 vec3 mNorm=normalize(N+vec3((clamp(slope,vec2(-.026),vec2(.026))+ringNoise*.00194)*closeEye,.0));
 worldRef=reflect(-V,mNorm)*mat3(viewMatrix);
 vec2 skyRay=vec2(.5+worldRef.x*.445,.454+worldRef.y*.444);
 vec3 sampleSky=textureLod(sky,skyRay,1.37).rgb;
 float far=pow(1.-max(0.,dot(N,V)),3.55);
 vec2 frontPix=tc*vec2(1672.,941.);
 float majorEye=1.-smoothstep(.1,5.,length(frontPix-pp.xy*72.-vec2(735.,619.)));
 vec3 ray=normalize(R*mat3(viewMatrix));float obstruction=0.;
 vec3 enclosure=aeroView(wpos,ray,sampleSky,obstruction);
 float F=.105+.315*far;
 vec3 loss=mix(sampleSky*(.023+.247*smoothstep(-.22,.66,N.y)+.29*far),enclosure*vec3(.088,.106,.134)*(1.+2.21*far),obstruction);
 loss+=.116*max(enclosure-sampleSky,vec3(0.))*(1.-obstruction);
 float caustic=smoothstep(9.03,10.44,tick)*(1.-smoothstep(12.81,13.53,tick));
 caustic+=.523*smoothstep(17.88,18.93,tick);
 float pin=pow(max(.0,dot(worldRef,normalize(vec3(-.68,.76,.28)))),mix(169.,315.,closeEye))*(1.+caustic*1.86);
 float ragged=smoothstep(.065,.65,sampleSky.b);
 pin*=mix(1.,.082+ragged*.77+.035*grainE,closeEye);
 pin+=.84*caustic*pow(max(.0,dot(worldRef,normalize(vec3(-.487,.736,.541)))),122.);
 float flare=pow(max(.0,dot(worldRef,normalize(vec3(-.60,.69,.5)))),43.);
 float fleck=pow(max(.0,dot(worldRef,normalize(vec3(-.60,.8,.016)))),1270.)*(1.-closeEye);
float horizon=closeEye;
 vec3 midnight=vec3(.001,.0031,.0062)+vec3(.022,.032,.04)*smoothstep(.32,.92,N.y);
 float band=smoothstep(.035,.764,length(pp.xy));
 // Gradual fresnel falloff into deep blue-black, almost no diffuse lobe.
 loss*=mix(1.,.179+.26*band,horizon);
 c=midnight+loss+(.093*(1.-horizon)+.003)*albedo+suncol*(2.2*pin+.114*flare+1.07*fleck)+edge*vec3(.006,.026,.04);
 vec2 ball=vec2(.497,.502)+pp.xy*.262;
 vec3 dust=texture2D(brow,ball).rgb;
 vec3 adjacent=.5*texture2D(brow,ball+vec2(.0037,.0014)).rgb+.5*texture2D(brow,ball-vec2(.0037,.0014)).rgb;
 c+=clamp((dust-adjacent)*.066,-.007,.04)*(.26+.38*majorEye)*(1.-horizon);
 c+=dust*.029*majorEye*(1.-horizon);
 float limb=pow(1.-max(0.,dot(N,V)),2.5);
 c+=vec3(.034,.043,.059)*limb;
 float localLum=.27+.73*smoothstep(.01,.24,grainE);
 float scar=clamp(grainE-(texture2D(brow,browUV+du.xy+du.yx).g+texture2D(brow,browUV-du.xy-du.yx).g)*.5,-.035,.04);
 c+=suncol*closeEye*(.021*grainE+scar*.062)*(.84+.67*N.y+.33*ragged);
 c+=suncol*horizon*.093*pow(max(0.,dot(worldRef,normalize(vec3(-.52,.74,.625)))),73.)*(.25+ragged);
 c*=.91+.12*localLum;
 c+=horizon*.019*smoothstep(.787,1.,length(pp.xy))*vec3(.42,.53,.65)*grainE;
c=attenuate(c,.128);
 #elif KIND==4
 // Clean enamel, cabin glass and turbine openings until the first line tightens.
 vec2 px=vec2(tc.x*1536.,(1.-tc.y)*1024.);
 float station=clamp(((px.x-142.)*.82-(px.y-925.)*.573)*.000961,0.,1.);
 float course=2.591+1.08*station;
 if(px.x>595.&&px.y>442.) course=3.71-1.93*(px.x-595.)/865.;
 float laid=smoothstep(-.231,.408,flight-course);
 float xCabin=(px.x-151.);
 float semi=px.y+.575*px.x-915.;
 float glazing=(1.-smoothstep(12.,26.,abs(semi)))*smoothstep(317.,363.,px.x)*(1.-smoothstep(856.,967.,px.x));
 float nose=(1.-smoothstep(.91,1.08,length((px-vec2(144.,821.))/vec2(92.,35.))));
 float motor1=1.-smoothstep(.88,1.09,length((px-vec2(181.,636.))/vec2(48.,51.)));
 float motor2=1.-smoothstep(.88,1.09,length((px-vec2(726.,742.))/vec2(51.,55.)));
 float useMap=max(max(motor1,motor2),max(glazing,nose));
 float tintY=smoothstep(-.72,.79,N.y);
 float seam=abs(fract((px.x*.861-px.y*.512+1.)/58.)-.5);
 vec3 coat=vec3(.096,.129,.172)+tintY*vec3(.602,.628,.638);
 coat*=(.993-.101*(1.-smoothstep(.0,.031,seam)));
 vec3 finish=mix(coat,c,(.188+.812*useMap));
 float stripe=smoothstep(16.,28.,-semi)*(1.-smoothstep(27.,34.,-semi));
 float portTone=1.-.34*glazing*(1.-smoothstep(.048,.287,c.b));
 finish*=portTone*(1.-.046*stripe);
 finish+=vec3(.12,.139,.146)*pow(max(dot(normalize(vec3(-.177,.76,.54)),N),.0),44.);
 finish+=.077*texture2D(tile,tc*1.06).bbb;
 c=mix(finish,c,laid);
 float weather=smoothstep(2.7,5.3,tick)-.57*smoothstep(6.9,9.74,tick);
 float facing=max(.0,dot(N,normalize(vec3(.44,-.38,.85))));
 float shadow=smoothstep(6.,9.85,tick)*(1.-smoothstep(12.84,14.6,tick));
 vec3 grade=vec3(.98,.984,1.004)*(1.-vec3(.256,.204,.138)*shadow);
 c*=grade*(.741+.278*light+.07*weather+.069*edge);
 c+=env*(.026+.23*edge)*(.68+.4*facing)+suncol*(.12*pow(spec,26.)+.027*light);
 c*=1.+.669*smoothstep(5.8,10.6,tick)+.38*smoothstep(11.47,12.6,tick)-.708*smoothstep(16.59,18.56,tick);
 c=attenuate(c,1.17);
 #elif KIND==5
 // Near wing with anisotropic sheen, changing cloud reflections and two passing shadows.
 float high=smoothstep(6.22,9.91,tick)*(1.-smoothstep(12.61,14.26,tick));
 float sh=smoothstep(14.64,16.72,tick)*(1.-smoothstep(18.,19.78,tick));
 float x=(pp.x-5.)-.46*pp.z;
 float shadow=.45*high*smoothstep(-1.5,2.,x+1.*(tick-8.2))+sh*smoothstep(-1.4,1.96,x-4.+7.*sh);
 float shine=exp(-pow(abs((x+.77+.34*sin(tick*.91)+.38*pp.z)*1.91),2.))*.87;
 float clawTrace=exp(-pow(((pp.x-4.59)-.781*(pp.z+1.98)-.882*(tick-16.15))*2.62,2.))*smoothstep(15.22,16.14,tick)*(1.-smoothstep(17.15,17.84,tick));
 float line=pp.z+.232*pp.x;
  float fine=texture2D(tex,tc*vec2(4.31,6.61)).b;
  float band=.47+.53*sin(3.46*pp.x+1.7*line);
  float trace=.116*pow(clamp(fine*.79,0.,1.),1.33)+.66*exp(-120.*abs(pp.x-4.1));
  float dash=exp(-95.*abs(line+.282));
  float spill=smoothstep(16.3,17.594,flight)*(1.-smoothstep(19.44,20.5,flight));
 c=.61*c+.32*env*(.52+edge)+suncol*(.047+shine*.165)+suncol*pow(spec,15.)*.98;
 c*=.82+.057*band+.09*fine-.117*dash;
 c*=mix(vec3(1.),vec3(.518,.621,.755),spill*.73);
 float outshade=smoothstep(18.13,19.55,tick+.09*x);
 c*=mix(vec3(1.),vec3(.366,.486,.674),outshade);
 c*=mix(vec3(1.),vec3(.35,.486,.716),clamp(shadow,0.,1.))*(1.-.28*clamp(trace,0.,1.))*(1.-clawTrace*.481);
 #elif KIND==6
 // Hard, translucent black horn.
 float grit=texture2D(tile,tc*vec2(3.7,1.1)).r;float notches=sin(pp.y*29.+pp.z*12.5)*.13+.72;
 c=vec3(.003,.005,.011)+env*(.032+.19*edge)+cold*(.005+.018*max(0.,N.y));
 c+=suncol*(.047*light+.9*pow(spec,53.)+.39*pow(spec,16.)+.73*light*edge)*(.74+.28*notches);
 c+=vec3(.023,.041,.068)*smoothstep(-.79,-.23,R.y)*exp(-100.*pow(.35-R.x,2.));
 float scratch=texture2D(tile,tc*vec2(3.163,.92)+.023).b;
 c+=vec3(1.,.81,.66)*min(.412,grit)*(.31+.57*light)*(.371+edge);
 c*=.83+clamp(scratch,.0,.44);
 c=attenuate(c*bright,.386);
 #elif KIND==8
 // Striated horn: irregular lamellae visible at the root and thin chips of silver along the tip.
 float t=tc.y;
 vec2 ridgeUv=vec2(.451+.183*sin(6.283185*tc.x-.057*cos(7.3*t)),1.-t*.94);
 vec3 material=texture2D(tex,ridgeUv).rgb;
 float grit=texture2D(tile,vec2(4.2*tc.x+.21*t,1.36-t)).r;
 float flakes=texture2D(tile,vec2(tc.x*8.13-t*.413,.89*t+.02)).b;
 float chipped=clamp(material.r*4.17+grit*.82+flakes*1.87,.0,1.);
 float pulse=.5+.5*cos(tc.x*565.49+9.*t+.44*sin(t*23.47)+.27*cos(t*34.17));
 float sheen=pow(spec,23.)*(.26+chipped*.46)+pow(spec,103.)*(.968+chipped*1.723);
 vec3 darkHorn=mix(vec3(.0049,.0047,.0067),vec3(.009,.012,.016),.5*pulse+.45*t);
 c=darkHorn+material*vec3(.48,.46,.395)*(.44+light)*(.9-.7*t);
 c+=env*(.009+.119*edge+.042*chipped)*cold+vec3(.017,.013,.009)*pulse*(.51+chipped);
 c+=suncol*(.026*light+sheen*(.57+.64*pulse)+.49*light*edge)*(.24+.72*t);
 c+=vec3(.29,.46,.61)*pow(max(.0,dot(N,normalize(vec3(.792,.409,.123)))),13.)*(.027+.29*chipped);
 c*=.391+.556*smoothstep(.237,.663,t);
 c=attenuate(c*bright,.251);
 #elif KIND==7
 // Keratin plates. Use measured pigment, increased contrast at the edges,
 // and a thin angular trace of sky light in the ridges only.
 float fib=texture2D(tile,tc*vec2(2.76,1.66)+.073).b;
 float pit=texture2D(tile,tc*vec2(5.73,3.61)).r;
 float piece=dot(albedo,vec3(.299,.587,.114));
 vec3 grain=albedo*vec3(.76,.846,1.05);
 float scatter=1.-exp(-15.3*piece);
 float ref=.036+.2*scatter+clamp(1.43*fib+.524*pit,.0,.72);
 vec3 chip=(.001+grain)*vec3(.96,.99,1.04)*(.494+light*1.68+.285*edge)*(.84+min(.61,4.1*fib));
 float ridge=pow(max(0.,dot(N,normalize(vec3(-.797,.504,.34)))),12.6);
 float wet=(.076+.53*ridge+.81*pow(spec,48.)+.11*pow(spec,8.))*ref;
 float hot=pow(max(dot(N,L),.0),.83)*edge;
 vec3 frost=env*vec3(.36,.52,.73)*ref*(.144+.53*edge);
 float facing=smoothstep(-.52,.73,N.y);
 c=chip+mix(vec3(.0018,.0023,.005),vec3(.003,.005,.009),facing)+frost;
 c+=suncol*((wet-.068*ref)*(.23+.94*scatter)+hot*(.149+scatter*.84));
 c*=.785+.28*facing;
 c*=.62+.38*smoothstep(.046,.25,pp.y);
 float lside=1.-smoothstep(-27.,-6.,wpos.x);
 float drum=1.-smoothstep(.21,.59,pp.y);
 c*=mix(vec3(.411,.534,.619),vec3(.903,.987,1.04),lside)*(.87+.13*drum);
 c+=suncol*(.109*ridge+pow(edge,2.)*(.067+.64*scatter))*light*lside;
 c=attenuate(c*bright,.58);
 #endif
 gl_FragColor=vec4(c,1.);
 }`});
 mat.name=label;mat.userData.design=tex.name;mat.userData.category=type;return mat
}
const hairPlate=painted('Guard hair and scutes',tibia,7),rearLeg=painted('C • occluded scutes',tibia,7,.39);
let beetle=painted('Carved dorsal chitin',cuticle,1),soft=painted('Joints • muted chitin',cuticle,1,.59),clawMat=painted('Obsidian hook',cuticle,6),frontCut=painted('Clypeus • face',visage,2),frontPalps=painted('Mandible • crown',visage,2,.98),eyesurf=painted('Convex cornea',visage,3),planeMat=painted('Ivory fuselage • silk',jetTex,4),alu=painted('A • alloy wing',aSkin,5);
let fangTip=painted('Dense horn • distal fang',tibia,8,.947);
let eyeUniform={glint:{value:0},dark:{value:0}};
const tone=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:studio?.49:.41,depthWrite:false});
function edgeFibers(parent,name,count,fn,weights=1){
 let vs=[],cs=[];
 for(let i=0;i<count;i++){
 let row=fn(i),[a,b,c,w=.4]=row,d=vec(a),m=rnd();
 let base=new T.Color(0x28222a).lerp(new T.Color(0xd2c4aa),cl(w*r3(.39,1.12))).multiplyScalar(weights);
 for(let j=1;j<=4;j++){
 let t=j*.25,p=vec(a).multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
 vs.push(...d.toArray(),...p.toArray());cs.push(...base.clone().multiplyScalar(.19+.76*(t-.25)).toArray(),...base.clone().multiplyScalar(.19+.76*t).toArray());d=p
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));let mesh=new T.LineSegments(g,tone);mesh.name=name;parent.add(mesh)
}


// Local, true-scale interior, centimetres from the phone. It has an independent
// near plane to preserve precision both here and at cloud altitude.
const inside=new T.Scene(),seatCam=new T.PerspectiveCamera(74.85,9/16,.005,5);
const cabColor=new T.WebGLRenderTarget(Math.floor(W*.75),Math.floor(H*.75),{type:T.HalfFloatType,samples:2,depthBuffer:true});
const pod=group('A | Cabin reveal',inside);
P.cab={value:cabColor.texture};
function molding(name,id,tint,col,rough){
 let m=new T.ShaderMaterial({defines:{STYLE:id},uniforms:{
    ink:{value:new T.Color(tint)},toneB:{value:new T.Color(col)},rough:{value:rough},
    iris:paneDown,zoom:paneZoom,skyLamp:mistU,tm:filmSecond
 },side:T.DoubleSide,
 vertexShader:`
 varying vec3 X,N;
 void main(){
  X=(modelMatrix*vec4(position,1.)).xyz;N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 X,N;uniform vec3 ink,toneB;uniform float rough,iris,zoom,skyLamp,tm;
 float hash(vec2 a){vec3 p=fract(a.xyx*vec3(.1895,.1821,.17791));p+=dot(p,p.yzx+31.32);return fract(p.x*p.y+p.z);}
 float cloudNoise(vec2 uv){vec2 a=floor(uv),q=fract(uv);q=q*q*(3.-2.*q);
 return mix(mix(hash(a),hash(a+vec2(1,0)),q.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),q.x),q.y);}
 float square(float x){return x*x;}
 void main(){
  vec3 n=normalize(N);vec3 v=normalize(cameraPosition-X);
  if(dot(v,n)<0.)n=-n;
  vec2 uv=X.xy+X.zy*vec2(.317,.183)+X.xz*vec2(.071,.922);
  float coarse=cloudNoise(uv*473.),micro=cloudNoise(uv*1931.);
  vec2 del=vec2(coarse-.5,micro-.5)*rough;
  n=normalize(n+vec3(del,.54*(del.x-del.y)));
  vec3 hole=vec3(.026,-.025,-.19);
  vec3 L=normalize(hole-X),basis=normalize(vec3(.19,.904,.12));
  float f=dot(n,L),b=dot(n,basis);
  float rim=1.-max(0.,dot(n,v));
  float oc=exp(-square((X.y+.412)/.057)-square((X.z+.05)/.09));
  float distanceL=length(X-hole);
  float cover=1./(1.+19.*distanceL*distanceL);
  float daylight=clamp(.27+.72*max(0.,f)+.49*b+.14*X.y,.028,1.68);
  float spec=pow(max(0.,dot(n,normalize(v+L))),18.);
  float bounce=.26+.218*max(0.,n.x-.942*n.y);
  vec3 c=mix(ink,toneB,.419+.293*coarse+.136*micro);
  c*=.821+.175*micro+.036*(hash(uv*482.)-.5);
  float light=(.487+.513*cover)*(1.-.519*skyLamp);
  c*=vec3(.65,.806,1.)*daylight*light+vec3(.194,.167,.135)*bounce;
  c+=vec3(.81,.91,.99)*light*(.074*spec+.103*pow(rim,3.))*(.61+.39*micro);
  #if STYLE==1
   c*=.26+.204*pow(rim,.5);
   c+=vec3(.01,.012,.015)*pow(max(0.,f),2.)*light;
  #elif STYLE==2
   float lift=smoothstep(-.234,-.148,X.y);
   c*=.59+.59*max(0.,n.y)-.166*lift;
   c+=.169*pow(max(0.,dot(n,normalize(vec3(.21,.94,.27)))),2.)*vec3(.79,.90,1.)*light;
  #elif STYLE==3
   float pool=exp(-square((X.x+.017+X.y*.215)/.23)-square((X.y+.302)/.19));
   c*=.58+.47*pool-.36*oc-.264*smoothstep(.07,.19,abs(X.x-.03));
   c+=vec3(.038,.042,.048)*pool*.27;
   c*=1.-.284*smoothstep(.167,.23,-X.y)*exp(-square((X.y+.24)/.039));
  #elif STYLE==4
   float seam=abs(X.z-.049);
   float spec2=pow(max(0.,dot(n,normalize(vec3(.11,.89,-.06)+v))),44.);
   c*=.79+.36*max(0.,n.y);
   c+=.063*spec2*vec3(.71,.796,.88)*(.781+.37*micro);
  #elif STYLE==5
   float fleck=sin(3333.*X.y+X.z*1672.)*sin(1657.*X.x-2296.*X.z);
   c*=.78+.37*micro+.203*fleck;
  #endif
  c*=.96+.201*cloudNoise(uv*11.8);
  // Cinema exposure rises naturally once the camera is looking into the shade.
  float ht=smoothstep(5.411,5.936,tm)*(1.-smoothstep(6.413,6.891,tm));
  c*=.168+.653*ht+.047*iris;
  gl_FragColor=vec4(max(c,vec3(.0007)),1.);
 }`});
 m.userData.room=true;m.name=name;m.userData.rgb=new T.Color(tint).toArray();return m
}
const gasket=molding('Gasket • double EPDM',1,0x101518,0x303034,.038),
 tapeGrey=molding('Window metal carrier',2,0x68737d,0x858e93,.028),
 innerGrey=molding('Injection molded window liner',2,0xb5bbbf,0xb2b6b7,.039),
 wallGrey=molding('Sidewall • pebble texture',3,0xb4aca2,0xa39f99,.106),
 gapDark=molding('Panel edge recess',1,0x13181b,0x232729,.038),
 leather=molding('Cabin • indigo vinyl',4,0x283242,0x192533,.188),
 piping=molding('Piping',5,0x626d75,0x434c5b,.065),
 inlay=molding('Armrest • satin side molding',4,0x646c73,0x525f6a,.058);
function sx(a){return Math.sign(a)*Math.pow(abs(a),.7692)}
function liner(a,b,z,k){
 let u=TAU*k,x=sx(cos(u)),y=sx(sin(u));
 return v(.029+a*x,-.014+b*y,z+.006*y*y+.0029*x*x)
}
function ringSeals(n,material,dims,steps=176){
 const row=dims.length;
 return lattice(n,pod,material,row-1,steps,(u,q,j)=>liner(...dims[j],q),false,true)
}
ringSeals('Port • mechanical seal',gasket,[
 [.101,.201,-.175],[.0994,.199,-.17],[.0984,.1983,-.165],[.0987,.1996,-.16],[.101,.201,-.156],[.105,.206,-.155],[.107,.209,-.151]
]);
ringSeals('Port • outer pane seat',tapeGrey,[
 [.1025,.2022,-.1557],[.1021,.2024,-.154],[.1025,.2028,-.1526],[.1047,.2046,-.15],[.108,.2082,-.15]
]);
ringSeals('Port • recessed trim channel',gasket,[
 [.1048,.2056,-.151],[.1068,.2063,-.148],[.1069,.2066,-.142],[.1074,.2072,-.14],[.1125,.211,-.137],[.1126,.212,-.132]
]);
ringSeals('Port • daylight return',innerGrey,[
 [.108,.2082,-.141],[.1087,.2081,-.137],[.1091,.2088,-.131],[.111,.2096,-.125],[.115,.211,-.116],[.118,.2126,-.111],[.122,.2154,-.106],[.129,.2176,-.101],[.136,.2199,-.098],[.142,.222,-.096],[.143,.2221,-.0943],[.148,.226,-.0938]
]);
ringSeals('Port • inner gasket',gapDark,[
 [.143,.2222,-.095],[.1447,.224,-.093],[.1474,.2268,-.094],[.149,.228,-.099]
]);
ringSeals('Port • fairing',wallGrey,[
 [.1475,.2265,-.094],[.149,.227,-.0916],[.154,.231,-.088],[.162,.2375,-.086],[.181,.2513,-.082],[.217,.289,-.08],[.267,.341,-.0785],[.501,.582,-.079],[1.47,1.69,-.093],[3.7,3.79,-.21]
]);
// Cabin panel joints, hairline scuffing and the outer seat bolster below the port.
for(let x of [-.242,.319]){
   const skin=(offset,z)=>[[x+offset,-.887,z],[x+offset,-.421,z+.005],[x+offset,-.324,z+.009],[x+offset,.007,z+.012],[x+offset,.36,z+.008]];
   pipe('Sidewall • vertical joint',pod,gapDark,skin(0,-.0831),.00265,45,8);
   pipe('Sidewall • turned edge',pod,wallGrey,skin(-.003,-.082),.00232,45,8)
}
pipe('Sidewall • lower joint',pod,gapDark,[[-.88,-.443,-.078],[-.141,-.443,-.074],[.157,-.443,-.074],[.877,-.443,-.078]],.00237,45,8);
pipe('Sidewall • reveal strip',pod,innerGrey,[[-.88,-.45,-.078],[-.141,-.45,-.074],[.157,-.45,-.074],[.877,-.45,-.078]],.004,45,8);
const atSeat=(a,q,power=.44)=>Math.sign(a)*Math.pow(abs(a),power)*q;
function restMesh(name,mat,c,box,po){
 return lattice(name,pod,mat,89,80,(t,u)=>{
  let x=(t-.5)*pi,a=cos(x),r=TAU*u;
  return v(c[0]+atSeat(sin(x),box[0],po), c[1]+atSeat(a*cos(r),box[1],po)-.0095*t, c[2]+atSeat(a*sin(r),box[2],po)-.014*t)
 },false,true)
}
restMesh('Seat • upholstered side',leather,[.298,-.286,.206],[.084,.403,.141],.63);
restMesh('Seat • lower shell',inlay,[.041,-.486,.087],[.263,.041,.059],.31);
restMesh('Seat • seam under cushion',gapDark,[.041,-.453,.086],[.267,.0097,.065],.344);
restMesh('Seat • padded armrest',leather,[.04,-.437,.085],[.267,.026,.066],.51);
pipe('Seat • curved piping',pod,leather,[[-.185,-.418,.062],[-.144,-.415,.058],[-.027,-.415,.053],[.129,-.416,.049],[.259,-.429,.051]],.002,45,9);
const welt=[];
for(let j=0;j<73;j++){
 let x=-.175+.0056*j,arc=.022*Math.pow((x-.04)/.246,6.);
 let y=-.4123-.005*(x+.14)-arc;
 welt.push([[x,y,.066-.017*x],[x+.00375,y-.000137,.066-.017*x]])
}
lineObj("Seat • blind stitching",pod,welt,new T.LineBasicMaterial({color:0x424957,opacity:.437,transparent:true}));
function drawCabin(){
 seatCam.position.copy(paneEye.value);
 const m=new T.Matrix4().setFromMatrix3(paneRot.value);
 seatCam.quaternion.setFromRotationMatrix(m);
 seatCam.fov=cam.fov;seatCam.updateProjectionMatrix();
 seatCam.projectionMatrix.elements[8]=cam.projectionMatrix.elements[8];
 seatCam.projectionMatrix.elements[9]=cam.projectionMatrix.elements[9];
 G.setRenderTarget(cabColor);G.setClearColor(0x000000,0);G.render(inside,seatCam);
}

const bone=std("Cloud white ceramic",0xe8f0f4,.35,.24,{side:T.DoubleSide}),al=std("7075 silver",0xadbfcf,.36,.34,{side:T.DoubleSide}),edge=std("Machined bevels",0x8098ab,.4,.32,{side:T.DoubleSide}),tire=std("Deep turbine",0x122133,.38,.43,{side:T.DoubleSide}),
 tint=std("Ceramic glass",0x172b3e,.15,.4,{side:T.DoubleSide}),vein=std('Dry thread',0xfff5dd,.32,.12,{emissive:0x8c9081,emissiveIntensity:.45,side:T.DoubleSide}),shard=flat(0xfff4d8,{transparent:true,opacity:.77,depthWrite:false}),lineDark=new T.LineBasicMaterial({color:0x24334b,transparent:true,opacity:.51,depthWrite:false}),
 wire=new T.LineBasicMaterial({color:0xe8f8ff,transparent:true,opacity:.68,depthWrite:false});
const A=group('A | Silver leading edge',stage),B=group('B | Trapped narrowbody',stage);
let wingA=group('A • Flex',A,[-4,-3.55,-4.36]);function wingPt(x,q,h=0){let span=4.4-.065*x,y=.055*x+.18*sin(q*pi)-.12*(1-q);return v(x,y+h,(-.232*x+span*(q-.32)))}
let wingMetal=lattice('A • Spar / metal shell',wingA,alu,92,58,(u,vv)=>wingPt(14*u,vv),true);
atlasUV(wingMetal,(p,i,uv)=>[p.x/7.64+.17,1.-uv.getX(i)*1.15]);
 for(let d of [0,1])lattice('A • lower chamfer',wingA,edge,36,4,(u,k)=>wingPt(14*u,d,(.04+.11*cos(u*pi*.5))*(-k)).add(v(0,0,(d===1?1:-1)*.038*sin(k*pi))));
let joins=[],riv=[];for(let q of [.08,.24,.53,.55,.78,.945]){
 joins.push(Array.from({length:31},(_,i)=>wingPt(i*.46,q,.003)));
 for(let x=.4;x<11;x+=.144)riv.push(stone('r',wingA,edge,wingPt(x,q+.016,.005),[.013,.007,.013],0))}
for(let x of [.5,1.65,2.85,4.1,5.46,6.85,8.2,9.44,11])joins.push(Array.from({length:20},(_,i)=>wingPt(x,i/20,.005)));
fusion('A • flush rivets',wingA,riv,edge);lineObj("A • access panels",wingA,joins,lineDark);
// Flush inspection hatch follows the local curvature of the wing. Subtle fasteners give scale.
{
 const port=(r,u,y=.0038)=>wingPt(4.487+.103*r*cos(u),.65+.040*r*sin(u),y);
 const path=r=>Array.from({length:73},(_,i)=>port(r,TAU*i/72));
 const rim=new T.LineBasicMaterial({color:0x394453,transparent:true,opacity:.646});
 lineObj('A • oval hatch seam',wingA,[path(1),path(1.06)],rim);
 let bolts=[];for(let j=0;j<10;j++)bolts.push(stone('A • countersunk fastener',wingA,edge,port(.83,TAU*j/10),[.0072,.0029,.0078],1));
 fusion('A • inspection fasteners',wingA,bolts,edge)
}

// Airfoil chart shared by the touchdown solver, visible tracing, and shadow rays.
const foilPos=wingPt;
const holdAt=17.2916666667;
function webMouth(t){
 const fold=ss(16.913,17.47,t),settle=ss(17.412,17.887,t);
 const load=.56*ss(18.44,19.334,t)+.44*ss(19.414,20.133,t);
 const hard=ss(20.286,20.519,t);
 const slap=shiver(t,holdAt,21.,6.17),curl=shiver(t,18.404,12.,3.);
 const P=kv(t,[
   [15.,-12.1,-.19,9.89],[15.98,-6.7,.01,6.73],[16.34,-3.9,.05,5.16],
   [16.69,1.31,.061,3.239],[16.93,3.691,.093,1.593],
   [17.084,4.204,.133,.725],[17.279,4.741,.161,.102],
   [17.434,4.934,.207,.241],[17.624,5.069,.241,.123],[17.981,5.074,.241,.161],[18.573,5.045,.241,.21],
   [19.291,5.014,.24,.239],[19.92,5.087,.246,.268],[20.315,5.038,.225,.336],[20.5,4.94,.181,.457],[20.948,4.968,.193,.407],
   [21.32,5.043,.194,.36],[22.385,5.074,.202,.348],[23.43,5.076,.2,.359],[23.77,5.107,.181,.477],[24.,5.066,.184,.426]
 ]);
 P.x+=.047*slap+.04*curl+.018*shiver(t,20.454,19.88,4.9);
 P.z+=.044*slap+.025*curl+.019*shiver(t,19.26,32.,6.)+.023*shiver(t,20.43,36.41,4.71);
 return P;
}
function snarlLocal(t){const p=webMouth(t);return foilPos(p.x,p.y,p.z)}
let aTip=group('A | suspended junction of snare',wingA,wingPt(5.08,.241,.176));
// Aircraft B. Horizontal stations are measured in the high-resolution livery study.
// Points are registered to a reference camera at 89 m. Depth is explicit for all parts.
const D0=89,AUX=.02472,CEN=535;
function jetP(x,y,d) {
 let r=1-d/D0;return v((x-743)*AUX*r,(CEN-y)*AUX*r+17*d/D0,d)
}
function jetUV(p){
 let r=1-p.z/D0;return [cl((743+p.x/AUX/r)/1536,.01,.986),cl(1-(CEN-(p.y-17*p.z/D0)/AUX/r)/1024,.012,.986)]
}
const Bwing=[],jetPose=group('B • airframe',B);
function jetPatch(n,parent,l,w,fn,origin=v(),flip=false,closed=true){
 let z=lattice(n,parent,planeMat,l,w,(u,t,k,j)=>vec(fn(u,t,k,j)).sub(origin),flip,closed)
 return atlasUV(z,x=>jetUV(x.add(origin)))
}
let hullLoft=[[-33,13,2],[-28,3,26],[-20,0,37],[0,0,50],[28,-5,61],[60,-13,76],[95,-21,89],[130,-30,97],[182,-39,107],[245,-49,110],[311,-54,111],[373,-56,111],[440,-53,113],[497,-47,112],[551,-41,110],[610,-36,108],[675,-35,103],[745,-29,95],[801,-28,91],[857,-25,86],[902,-20,75],[952,-18,59],[1006,-11,40],[1049,-8,24],[1070,-9,13],[1083,-8,.5]];
function tubeLoc(t,a){
 let [d,c,r]=section(hullLoft,t),w=c+r*Math.sin(a),z=14.3-.02635*d+Math.cos(a)*r*.0316;
 return jetP(141+.82*d+.573*w,925-.573*d+.82*w,z)
}
jetPatch("B • contoured fuselage",jetPose,170,68,(t,u)=>tubeLoc(t,TAU*u),v(),false,true);
let foilData=[
 [[43,416,430,-11],[54,415,437,-10.8],[94,426,458,-10.06],[165,442,488,-8.8],[253,466,523,-6.93],[325,479,557,-5.35],[399,496,591,-4.17],[496,515,632,-2.7]],
 [[567,599,681,-.11],[620,588,666,.46],[742,572,642,1.31],[845,553,621,2.39],[994,538,593,3.88],[1095,529,571,5.11],[1215,511,548,6.39],[1345,502,525,7.42],[1426,491,509,8.36],[1461,485,502,8.81]]
];
let sockets=[jetP(422,557,-4.05),jetP(630,625,.51)];
function airfoil(slot,x,w=0,z=0){
 let [_,u,l,d]=xsec(foilData[slot],x);
 return jetP(x,(u+l)*.5+(l-u)*.5*Math.sin(w),d+.25*cos(w)+z).sub(sockets[slot])
}
function stay(slot,x,u=0){return Bwing[slot].localToWorld(airfoil(slot,x,u,.045))}
let jetJoins=new T.LineBasicMaterial({color:0x465666,transparent:true,opacity:.45});
for(let slot of [0,1]){
 let groupPos=sockets[slot],g=group(slot?'B • load wing':'B • port wing',jetPose,groupPos);Bwing.push(g);
 jetPatch('B • swept wing',g,86,26,(u,a)=>{
  let [x,hi,lo,d]=section(foilData[slot],u);
  return jetP(x,lerp(hi,lo,.5+.49*sin(a*TAU)),d+.25*cos(a*TAU));
 },groupPos);
 let pol=slot?[[492,1440,1474,8.75],[470,1458,1483,8.67],[428,1480,1499,8.44],[393,1501,1511,8.37],[387,1509,1512,8.26]]:
 [[427,36,67,-11.02],[409,35,59,-11.12],[386,41,57,-11.21],[352,55,62,-11.49],[345,62,66,-11.52]];
 jetPatch('B • turned winglet',g,22,15,(u,a)=>{
  let [y,x1,x2,d]=section(pol,u);
  return jetP(lerp(x1,x2,.5+.49*sin(a*TAU)),y,d+.15*cos(a*TAU))
 },groupPos);
 let nac=slot?[726,742,44.8,50.8,4.65]:[181,636,39.4,43.5,-6.92];
 let [x0,y0,m,h0,d0]=nac;
 let engine=group(slot?'B • right turbofan':'B • left turbofan',g);
 const prof=[[0,.94,0],[.08,1.025,-.35],[.42,1.051,-1.32],[.68,1,-2.58],[1,.86,-3.21]];
 function fanLoc(f,a,l=0){
   let [q,r,d]=section(prof,f);
   return jetP(x0+q*72+r*m*cos(a),y0-q*71+r*h0*sin(a),d0+d+l)
 }
 jetPatch('B • nacelle shell',engine,30,44,(t,u)=>fanLoc(t,TAU*u),groupPos);
 jetPatch('B • fan face',engine,13,44,(t,u)=>jetP(x0+t*m*.946*cos(u*TAU),y0+t*h0*.946*sin(u*TAU),d0+.14*t*t),groupPos)
 jetPatch('B • pylon',engine,11,17,(t,u)=>{
 let x=x0+63+17*t,y=y0-56-66*t;return jetP(x+(14+9*t)*sin(u*TAU),y+(1.-t)*14*cos(u*TAU),d0-2.36+.31*cos(u*TAU))
 },groupPos)
}
function tailPatch(name,data,normal=1){return jetPatch(name,jetPose,34,17,(u,a)=>{
  let [y,l,r,d]=section(data,u),h=lerp(l,r,.5+.48*sin(a*TAU));
  return normal===1?jetP(h,y,d+.155*cos(TAU*a)):jetP(y,h,d+.155*cos(TAU*a))})}
tailPatch('B • vertical fin',[[352,832,958,-8.45],[286,876,970,-9.56],[213,902,977,-10.65],[128,927,985,-11.37],[49,953,995,-12],[31,963,998,-12.36],[26,984,997,-12.68]]);
tailPatch('B • stabilizer L',[[762,260,264,-13.9],[780,260,275,-13.6],[880,290,321,-12.8],[910,300,344,-11.77]],0)
tailPatch('B • stabilizer R',[[953,319,359,-10.24],[1032,312,331,-9.39],[1174,288,297,-8.22],[1239,275,278,-7.41]],0)
let bTip=group("B | silk grip",Bwing[1],airfoil(1,1166,-.32,.046)),bNose=group("B | tether",jetPose,jetP(132,943,15.31));
let extra=new T.LineBasicMaterial({color:0xd3dde5,transparent:true,depthWrite:false,opacity:.214});
let wraps=[];
for(let i=0;i<62;i++){
 let k=i%3,t=[.185,.407,.628][k]+r3(-.086,.071),sl=r3(-.064,.061),bend=r3(-.006,.063);
 let line=[];for(let j=0;j<=60;j++){
 let a=TAU*j/60,p=tubeLoc(t+sl*sin(a)+bend*cos(a),a);
 p.z+=r3(.032,.089)+.19*sin(a*3+i*.3);line.push(p)
 }
 wraps.push(line)
}
lineObj("B • gossamer outer layer",jetPose,wraps,extra);

let wrapSave=seed;seed=227947;
let froth=[],rays=[],darkwraps=[];
for(let pair of [[1,1105,43],[1,1284,30],[1,939,26],[0,226,24]]){
 let [side,center,count]=pair,wisps=[],shadows=[],air=Bwing[side];
 for(let n=0;n<count;n++){
  let bias=r3(-35,37),skew=r3(-51,63),y=r3(.1,.33),ar=r3(1.44,2.88),wi=[],sh=[];
  for(let j=0;j<=34;j++){
   let a=TAU*j/34,x=center+bias+skew*sin(a*1.11)+9*cos(a);
   let p=airfoil(side,x,a,y*cos(a));p.y-=.071*sin(a);
   sh.push(airfoil(side,x+3.6,a,.009));
   wi.push(p)
  }
  wisps.push(wi);if(n%2===1)shadows.push(sh);
 }
 lineObj("B • wraps / splay",air,wisps,new T.LineBasicMaterial({color:0xfff7e0,transparent:true,opacity:.218,depthWrite:false}));
 lineObj("B • wraps / contact",air,shadows,new T.LineBasicMaterial({color:0x22252d,transparent:true,opacity:.116,depthWrite:false}))
}
function bendStrand(a,b,ma,sag=.4,bow=.2,am=.011,ct=26){
 let h=r3(0,8),cc=r3(-.77,1.2),row=[];for(let j=0;j<=ct;j++){
 let u=j/ct,p=a.clone().lerp(b,u),s=sin(pi*u);p.x+=bow*s*cc;
 p.y-=s*(sag+am*sin(h+u*19));p.z+=bow*.39*s;row.push(p)
 }ma.push(row);return row
}
for(let n=0;n<32;n++){
 let slot=n<19?1:0,p=airfoil(slot,slot?r3(886,1408):r3(62,345),r3(-1.2,1.1),r3(.09,.42)).add(sockets[slot]);
 let q=tubeLoc(r3(.145,.76),r3(-1.35,.63));q.z+=.15;
 let arc=bendStrand(q,p,n%3?froth:rays,r3(.026,1.78),r3(-.39,.66));
 if(n%2===1)bendStrand(arc[n%21+1],tubeLoc(r3(.12,.76),r3(-1.35,1.26)),froth,r3(.21,1.19),.31)
}
for(let n=0;n<39;n++){
 let p=tubeLoc(r3(.027,.875),r3(-2,1.16));p.z+=.22;let b=n%4===0?jetP(106,949,15.26):tubeLoc(r3(.255,.97),r3(-.87,1.57));
 bendStrand(p,b,n%3===0?rays:froth,r3(-1.51,1.62),r3(-2.26,2.41),.023)
}
for(let n=0;n<19;n++){
 let p=tubeLoc(r3(.17,.79),r3(.51,1.23)),q=p.clone().add(v(r3(-1.5,.34),-r3(.55,3.47),r3(-2,1.24)));
 let row=bendStrand(p,q,froth,r3(.39,.97),r3(-.58,.53));
 if(n%3===0)bendStrand(q,tubeLoc(r3(.02,.3),r3(-.1,1.15)),froth,r3(.26,.82),.47)
}
let bCover=lineObj('B • loosely wrapped',jetPose,froth,new T.LineBasicMaterial({color:0xe4e9eb,transparent:true,opacity:.197,depthWrite:false}));
let bHalo=lineObj('B • trailing fibres',jetPose,rays,new T.LineBasicMaterial({color:0xfff6dd,transparent:true,opacity:.35,depthWrite:false}));
const bindMats=[];jetPose.traverse(q=>{if(q.name.startsWith('B • wraps /'))bindMats.push([q.material,q.material.opacity])});
seed=wrapSave;

// Near airplane geometry, in the same coordinate system as the passenger window.
// Passenger looks through the aperture at [0,0,-0.12] in the body frame.
// This cabin envelope is behind and beside the glass. It is visible to eye rays only.
const shellA=group("A | pressure cabin",A), endsA=group("A | outer wing and power plant",wingA);
const farWhite=std("A • pearl enamel",0xc8d4df,.32,.17,{side:T.DoubleSide});
const darkPaint=std("A • underside",0x46536b,.38,.178,{side:T.DoubleSide});
const passengerGlass=std("A • exterior port",0x101b2a,.17,.3,{side:T.DoubleSide});
function opticsTag(o,tag){o.userData.optics=tag;o.layers.set(2);return o}
const stationsA=[[-34.34,-1.98,.012],[-34.13,-1.93,.59],[-33.68,-1.81,1.076],[-32.28,-1.62,1.89],[-30.1,-1.28,2.67],[-27.5,-1.133,3.12],[-23.47,-1.12,3.259],[-12,-1.12,3.26],[0,-1.12,3.26],[11,-1.12,3.26],[20,-1.11,3.22],[23,-.93,2.99],[26,-.49,2.36],[30,.31,1.29],[32.88,.69,.483],[33.71,.69,.04]];
const airZ=2.927;
const fusNear=opticsTag(lattice("A • pressurized fuselage",shellA,farWhite,136,92,(f,q)=>{
 let [x,y,r]=section(stationsA,f),a=TAU*q;
 return [x,y+r*sin(a),airZ-r*cos(a)]
},false,true),1);
function bodyP(x,y,d=0){return v(x,y,airZ-Math.sqrt(Math.max(.001,3.26**2-(y+1.12)**2))-d)}
const lensPorts=[];
for(let j=-30;j<=26;j++){
 if([10,11,12,-14,-15,-16].includes(j))continue;
 let x=j*.787;
 // Rounded cutout profiles; central window coincides with the spectator.
 const g=lattice("A • side window "+j,shellA,passengerGlass,4,28,(t,a)=>{
    let q=TAU*a,sp=sin(q),cp=cos(q);
    return bodyP(x+.169*Math.sign(cp)*Math.pow(abs(cp),.733)*t,.243*Math.sign(sp)*Math.pow(abs(sp),.733)*t,.018)
 },false,true);lensPorts.push(g)
}
const cabinPorts=opticsTag(fusion("A • side windows",shellA,lensPorts,passengerGlass),2);
const ownPort=group('A | viewpoint on window',shellA,bodyP(0,0,.018));
const trimLine=new T.LineBasicMaterial({color:0x9aafc1,transparent:true,opacity:.42});
let darkSeam=[];
for(let k=-11;k<=11;k++){
 let x=k*2.14;darkSeam.push(Array.from({length:52},(_,j)=>bodyP(x,-4.24+j*.119,.022)));
}
lineObj("A • skin joints",shellA,darkSeam,trimLine).layers.set(2);
function profiles(parent,n,ids,spec,basis){
 let layer=opticsTag(lattice(n,parent,farWhite,36,28,(t,th)=>{
   let [u,a,b,c,d]=section(spec,t);
   let q=TAU*th;
   return basis(u,lerp(a,b,.5+.5*cos(q)),c+sin(q)*d);
 },true,true),ids);
 return layer;
}
profiles(shellA,'A • tailplane',4,[[-6.44,26.34,27.44,1.28,.071],[-5.92,25.51,27.34,1.22,.138],[-3.,24.19,26.99,.69,.172],[0,22.9,26.89,.36,.227],[3.,20.54,27.51,-.02,.416],[5.6,22.91,26.89,.36,.227],[9,24.19,26.99,.69,.172],[11.78,25.51,27.34,1.22,.138],[12.21,26.34,27.44,1.28,.071]],(z,x,y)=>[x,y,z]);
profiles(shellA,'A • fin',4,[[1,17.42,31.1,airZ,.472],[2.15,20.84,31.41,airZ,.375],[3.41,23.7,31.7,airZ,.321],[7.3,26.48,32.01,airZ,.236],[10.65,29.07,32.89,airZ,.133],[11.01,29.38,32.74,airZ,.067]],(y,x,z)=>[x,y,z]);
profiles(shellA,'A • far swept aerofoil',4,[[3,-6.2,5.13,-3.52,.511],[6,-5.6,5.61,-3.53,.781],[12,-1.66,6.51,-3.03,.564],[16,1.17,7.91,-2.56,.42],[25,7.31,11.5,-1.98,.247],[31,10.92,13.33,-1.19,.141],[34,13.13,14.31,-.07,.061],[34.4,14.02,14.67,1.8,.032]],(z,x,y)=>[x,y,z]);
// The inboard skin and the load point are shared with the view through the glass.
wingMetal.userData.optics=3;
const fair=opticsTag(lattice("A • centre fillet",endsA,darkPaint,46,28,(t,q)=>{
 let mid=wingPt(0,q),line=wingPt(0,q),c=cos(t*pi*.5),s=sin(t*pi*.5);
 return v(-.856*s,mid.y-.21*s+.066*sin(t*pi),line.z*c+5.17*s);
},false,false),4);
// The trailing contour extends into the curved belly instead of stopping at the plate.
const centreFair=opticsTag(lattice("A • wing root blending",endsA,farWhite,88,16,(u,q)=>{
 let x=u*12.4,a=wingPt(x,1,-.006);
 let b=bodyP(lerp(-6.63,6.17,u),-2.77+.18*u,-1.052).applyAxisAngle(v(0,1,0),-.589).applyAxisAngle(v(0,0,1),.153);
 b.sub(v(-4,-4.14,-4.36)).applyAxisAngle(v(0,0,1),-.34);
 let edge=a.lerp(b,q);
 edge.y+=.134*sin(q*pi)*sin(u*pi)-.082*sin(q*pi*2.);
 return edge
},false,false),8);
function outerSkin(x,u,under=0){
 let edge=wingPt(14,u);
 let a=ss(11.3,12.81,x);
 return edge.add(v(.934*x+.268*a,.097*x+.83*a+1.35*ss(12.39,13.52,x)+under*(1.-.063*x),-.466*x-.14*sin(x*.72)-2.48*(u-.32)*x/13.6));
}
opticsTag(lattice('A • rising wingtip',endsA,farWhite,60,21,(t,q)=>outerSkin(t*13.6,q),true,false),4);
opticsTag(lattice('A • wing lower box',endsA,darkPaint,72,24,(t,q)=>{let x=t*27.6;let a=-.116-.424*(1.-t)*Math.pow(Math.max(0,sin(q*pi)),.71);return x<=14?wingPt(x,q,a):outerSkin(x-14,q,a)},false,false),9);
for(let q of [0,1])opticsTag(lattice('A • aileron fairing',endsA,al,37,4,(t,u)=>outerSkin(t*13.6,q,-.128*u)),4);
// A round, recessed turbofan nacelle set below and forward of the near wing.
const ENG=v(3.57,-2.077,-2.83),AX=v(.806,0,.592),EZ=v(-.592,0,.806);
function engineP(u,x,y){return ENG.clone().addScaledVector(AX,u).addScaledVector(EZ,x).add(v(0,y,0))}
const lipTable=[[-1.13,1.19],[-1.48,1.216],[-1.57,1.31],[-1.5,1.453],[-1.29,1.524],[-.4,1.609],[.8,1.617],[2.6,1.421],[3.71,1.037],[3.93,.776]];
opticsTag(lattice('A • turbofan shell',endsA,farWhite,56,56,(u,q)=>{
 let [x,r]=section(lipTable,u);return engineP(x,r*cos(q*TAU),r*sin(q*TAU))
},false,true),5);
opticsTag(lattice('A • turbofan disk',endsA,tire,11,47,(r,q)=>engineP(-.92+.16*r,1.416*r*cos(q*TAU),1.416*r*sin(q*TAU)),false,true),6);
opticsTag(lattice('A • aft duct',endsA,tire,10,42,(r,q)=>engineP(3.23+1.266*r,(1.13-.53*r)*cos(q*TAU),(1.13-.53*r)*sin(q*TAU)),false,true),6);
opticsTag(lattice('A • pylon',endsA,edge,12,29,(t,q)=>engineP(.884+1.546*cos(q*TAU)+t,.296*sin(q*TAU),t*1.987),false,true),4);
function mirrorBody(root){
 root.updateWorldMatrix(true,true);let space=root.matrixWorld.clone().invert(),slabs=[];
 root.traverse(o=>{
   let id=o.userData.optics;
   if(!id)return;
   let copy=o.geometry.clone().applyMatrix4(space.clone().multiply(o.matrixWorld));
   if(!copy.index)copy.setIndex(Array.from({length:copy.attributes.position.count},(_,i)=>i));
   // Per-vertex optical class packed with the geometric normal. Index reordering is harmless.
   let n=copy.attributes.normal,out=new Float32Array(n.count*4);
   for(let j=0;j<n.count;j++){out[j*4]=n.getX(j);out[j*4+1]=n.getY(j);out[j*4+2]=n.getZ(j);out[j*4+3]=id}
   copy.setAttribute('surface',new T.BufferAttribute(out,4));copy.deleteAttribute('normal');copy.deleteAttribute('uv');copy.clearGroups();slabs.push(copy);
 });
 let geo=mergeGeometries(slabs,false);
 let bvh=new MeshBVH(geo,{maxLeafTris:5,maxDepth:37,strategy:SAH});
 let acc=new MeshBVHUniformStruct(),surface=new FloatVertexAttributeTexture();
 acc.updateFrom(bvh);surface.updateFrom(geo.attributes.surface);
 return {bvh,acc,surface,root,space};
}
const glassBody=mirrorBody(shellA),glassWing=mirrorBody(wingA);
const cords=[v(),v(),v(),v(),v()];
function feedOptics(g){
 let uniforms=eyesurf.uniforms;
 uniforms.bodyBVH={value:glassBody.acc};uniforms.bodyHit={value:glassBody.surface};
 uniforms.wingBVH={value:glassWing.acc};uniforms.wingHit={value:glassWing.surface};
 uniforms.worldBody={value:glassBody.space};uniforms.worldWing={value:glassWing.space};
 uniforms.filament={value:cords};uniforms.foil={value:aSkin};
}
feedOptics();
function placeOptics(t){
 shellA.rotation.order='ZYX';shellA.rotation.y=-.589;shellA.rotation.z=wingA.rotation.z*.489-.014;
 shellA.updateWorldMatrix(true,true);
 glassBody.space.copy(shellA.matrixWorld).invert();glassWing.space.copy(wingA.matrixWorld).invert();
 let z=stage.children.find(o=>o.name==='D • picked strands');
 if(z&&z.visible){
   let src=z.geometry.attributes.position,N=src.count/z.userData.fibres;
   for(let j=0;j<5;j++){let a=j===0?0:Math.round((N/2)*j/4)*2-1;cords[j].fromBufferAttribute(src,a)}
 }else for(let k of cords)k.copy(world(aTip));
}

// Sculpt in longitudinal stations, using the front macro as the UV reference.
// Skull, palps, joints, 8 convex eyes and horn tips are independent solids.
const face=group('C | Orb-weaver',stage),cara=group('C • articulated head',face),eyes=[],fangs=[];
const FUNIT=.0737,CX=836,CY=323;
function section(table,u){
 let end=table.length-1,i=Math.min(end-1,Math.floor(cl(u)*end)),t=u*end-i;
 return table[0].map((_,j)=>{
  let a=table[Math.max(0,i-1)][j],b=table[i][j],c=table[i+1][j],d=table[Math.min(end,i+2)][j];
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(-a+3*b-3*c+d)));
 });
}
function xsec(tab,y){let a=0,b=1;for(let i=0;i<17;i++){let m=(a+b)*.5;if(section(tab,m)[0]<y)a=m;else b=m}return section(tab,(a+b)*.5)}
const kCal=[[16,838,17,-204,34],[30,837,119,-203,96],[67,825,218,-193,148],[126,824,289,-193,173],[194,834,345,-197,197],[286,836,393,-214,222],[361,835,434,-237,231],[423,838,454,-257,234],[497,841,448,-273,219],[558,845,406,-295,184],[611,842,320,-302,162],[644,841,226,-298,106],[657,838,75,-284,50],[660,838,4,-277,12]];
const shape=(x,y,z)=>v((x-CX)*FUNIT,(CY-y)*FUNIT,z*FUNIT);
function headHull(t,u){
 let [y,x,w,z,b]=section(kCal,t),a=TAU*u;
 let X=x+w*sin(a),Y=y;
 let rough=.009*sin(a*19.+t*13)+.006*cos(a*9+t*26);
 let Z=z+b*(cos(a)*(1.+rough))+.85*sin(a*31+19*t);
 return shape(X,Y,Z);
}
const skull=lattice('C • cephalothorax • frontal shell',cara,frontCut,109,144,headHull,false,true);
atlasUV(skull,(p,j,uv)=>{let x=CX+p.x/FUNIT,y=CY-p.y/FUNIT;
 return [cl(x/1672,.234,.768),cl(1.-y/941,.316,.981)]});
edgeFibers(cara,'Rim • guard bristles',2780,i=>{
 let t=r3(.081,.879),a=i%2? r3(.162,.33):r3(.677,.832);
 let pt=headHull(t,a),s=pt.x<0?-1:1,l=r3(.5,3.84)*(rnd()>.05?1:1.59),u=v(s*r3(.47,1.18),(pt.y-.5)*.045+r3(-.6,.03),r3(-.06,.54));
 return [pt,pt.clone().addScaledVector(u,l*.82).add(v(0,.11*l,-.045*l)),pt.clone().addScaledVector(u,l).add(v(0,-.39*l,.04*l)),(s===-1?.68:.26)*r3(.63,1.2)]
},.92);
const giantScale=4.52*M;
face.scale.setScalar(.748*giantScale);
let breast=stone('C • collar',face,soft,[0,3.5,-52],[39,30,34]);
let abdomen=stone('C • abdomen',face,beetle,[1,10,-107],[50,48,63]);abdomen.rotation.x=-.16;
function screenZ(x,y){let [u,c,w,z,h]=xsec(kCal,y);return z+h*qrt(Math.max(.00001,1-((x-c)/w)**2))}
const eyePixels=[[735,322,72],[938,322,72],[625,260,33],[1045,260,33],[571,204,36],[1104,204,36],[553,335,30],[1118,335,30]];
for(let j=0;j<eyePixels.length;j++){
 let [x,y,r]=eyePixels[j],s=x<CX?-1:1,depth=screenZ(x,y);
 let mount=group('C • orbit '+(j+1),cara,shape(x,y,depth+1.4));mount.rotation.set(-.065-(CY-y)*.00174,s*(j<2?.102:.289),s*.016);
 let ring=mesh('C • eye socket '+(j+1),new T.TorusGeometry((r+3)*FUNIT,3.45*FUNIT,9,70),soft,mount,[0,0,1*FUNIT]);
 let eye=stone('C • dark glass '+(j+1),mount,eyesurf,[0,0,.02],[FUNIT*r,FUNIT*r*1.02,FUNIT*r*(j<2?.60:.72)]);eyes.push(eye);
 eye.geometry=j<2?new T.SphereGeometry(1,242,168):eye.geometry.clone();atlasUV(eye,p=>[(x+p.x*r)/1672,1.-(y-p.y*r)/941]);
}
const palpTable=[[406,178,10,-164,32],[432,173,73,-104,81],[492,173,112,-68,102],[559,178,136,-58,121],[639,174,142,-49,133],[716,166,126,-49,127],[782,149,97,-45,111],[835,132,69,-42,86],[880,111,42,-40,55],[914,92,22,-37,29],[930,77,4,-32,6]];
for(let s of [-1,1]){
 let axis=shape(CX+s*164,429,-68);
 let j=group('C • chelicera '+s,cara,axis);fangs.push(j);
 const fangPoint=(t,u)=>{
 let [y,c,w,z,b]=section(palpTable,t),a=TAU*u;
 let unc=sin(t*23+cos(a*12)+a*6)*.009+.017*cos(21*a-t*9)+.005*cos(a*13+t*56);
 return shape(CX+s*c+w*(1+unc)*sin(a),y,z+b*(1+unc)*cos(a)).sub(axis)};
 let m=lattice('C • silk comb',j,frontPalps,78,94,fangPoint,false,true);
 atlasUV(m,(p,k,uv)=>{let P=p.clone().add(axis);let x=CX+P.x/FUNIT,y=CY-P.y/FUNIT;
 let [h,cen,w]=xsec(palpTable,y),radius=s*(x-CX)-cen;
 return [(CX+s*(cen+.94*radius))/1672,1.-y/941]});
 edgeFibers(j,'C • tapered cheek setae',1840,i=>{
 let t=r3(.05,.96),a=rnd()<.48?r3(-.32,-.025):r3(.005,.32),pt=fangPoint(t,a),rad=TAU*a;
 let l=r3(.41,3.36)*(rnd()>.92?1.75:1),g=v(sin(rad)*.48-s*t*.19,-r3(.64,1.37),cos(rad)*.34);
 return [pt,pt.clone().addScaledVector(g,.64*l).add(v(.11*l*sin(rad),0,.11*l*cos(rad))),pt.clone().addScaledVector(g,l).add(v(-s*l*.16,-.12*l,-.08*l)),.39+.19*cos(rad+1)]
 },.44);
 let mem=seed;
 edgeFibers(j,'C • mouth fringe',1941,i=>{
 let t=r3(.042,.358),a=r3(-.31,.31),pt=fangPoint(t,a),rad=a*TAU,l=.52+2.419*rnd()**1.8;
 let axis=v(sin(rad)*.44+r3(-.12,.12),-.92+.13*cos(rad),.84*cos(rad));
 return [pt,pt.clone().addScaledVector(axis,.513*l).add(v(.036,.419*l,.324*l)),pt.clone().addScaledVector(axis,l).add(v(-s*.18*l,.11*l,-.32*l)),.47-.22*sin(rad)]
 },.403);
 seed=mem;
 let blade=coneCurve('C • fang behind velvet',j,fangTip,[[0,-15,1],[s*.77,-22.4,4],[s*1.35,-27.31,6.12],[-s*.368,-33.14,8.18],[-s*4.087,-38.2,10.24],[-s*9.98,-41.84,11.84]],[4.11,4.629,4.17,3.05,1.64,.022],121,81,.021);
 let darker=seed;
 edgeFibers(j,'Collar • bent guard setae',1074,()=>{
  let t=r3(.413,.704),u=r3(-.412,.42),a=TAU*u,z=fangPoint(t,u);
  let len=r3(.76,4.67)*(rnd()<.15?1.7:1.),d=v(.286*sin(a)-.068*s,-1,.468*cos(a));
  return [z,z.clone().addScaledVector(d,.51*len).add(v(.04*sin(a)*len,.036*len,.374*len)),z.clone().addScaledVector(d,len).add(v(-s*.18*len,.182*len,.023*len)),.236-.281*sin(a)+.11*cos(a)]
 },.932);
 seed=darker;
}

let seedGuard=seed;
for(let i=0;i<2;i++){
 let [x,y,r]=eyePixels[i],s=i?1:-1,depth=screenZ(x,y);
 edgeFibers(cara,'C • periorbital lashes #'+i,551,n=>{
  let a=r3(-3.142,3.142),rx=cos(a),ry=sin(a),rr=r3(r+6,r+36);
  let x1=x+rr*rx,y1=y-rr*ry;
  let p=shape(x1,y1,screenZ(x1,y1)+.76),len=.31+2.01*rnd()**2,w=r3(-.77,.77);
  let n1=v(rx+ry*w,ry-rx*w,.35+.32*rnd()).normalize();
  let start=p.clone().addScaledVector(n1,.45*len);start.z+=.184;
  return [p,start,p.clone().addScaledVector(n1,len).add(v(.146*ry,-.29*len,-.26*len)),.39-.25*rx+.23*ry]
 },.64);
}
seed=seedGuard;

// Ventral plate and fine tapered hairs close the space behind the chelicerae.
// The irregular lower silhouette stays inside the profile of the two fangs.
let storeMouth=seed;
const floorJaw=group("C • labium",cara,[0,-15.55,-10.6]);
function platePoint(t,u){
 const a=TAU*u;
 const tabs=[[-8,.14,-4.7],[-6.,6.3,-4.29],[-3.3,8.1,-3.9],[0,9.3,-2.7],[2.7,10.2,-2.1],[6.3,9.6,-1.2],[9.7,8.52,.22],[12.1,7.34,1.21],[14.8,5.9,1.97],[16.9,4.47,2.76],[18.1,3.3,2.91],[19.37,1.57,3.21],[19.7,.04,3.061]];
 let [y,w,z]=section(tabs,t),bump=.034*cos(a*6.+t*8)+.027*sin(17.*a+7*t)+.017*cos(a*9.-t*37.);
 let rx=w*(1.+bump),ry=w*1.033;
 return v(rx*sin(a)-.47*sin(t*2.52),-y-.28*sin(a*5.-t)*sin(pi*t),ry*cos(a)+z);
}
let jawMaterial=painted('Underjaw • velvet',cuticle,1,.21);
let jawSurface=lattice('C • inner fang shield',floorJaw,jawMaterial,59,61,platePoint,false,true);
atlasUV(jawSurface,(p,j,uv)=>[uv.getX(j)+.31,1.-uv.getY(j)]);
for(let s of [-1,1]){
 let lip=coneCurve("C • inner carina",floorJaw,jawMaterial,[[s*2.04,-3.3,-.63],[s*3,-4.2,3.15],[s*4.11,-6,5.7],[s*3.6,-11.3,6.23],[s*2.7,-14.5,6.51],[s*.9,-18,6.15],[s*.04,-19.1,5.55]],[.034,1.91,1.84,1.38,.94,.37,.014],41,26,.018);
 atlasUV(lip,(p,j,uv)=>[uv.getX(j)*.46,.928-uv.getY(j)]);
}
edgeFibers(floorJaw,'C • labial fringe',3703,i=>{
 let a=r3(-.287,.287),t=r3(.05,.979),q=platePoint(t,a),u=TAU*a;
 let l=r3(.5,3.93)*(rnd()<.14?1.44:1),z=cos(u),x=sin(u),n=v(x*.34,-.79-rnd()*.48,z*.4);
 return [q,q.clone().addScaledVector(n,l*.71).add(v(x*l*.12,.25*l,.138*l)),q.clone().addScaledVector(n,l).add(v(-.42*x*l+.14*sin(i),-.06*l,.069*l)),.27-.21*x]
},.369);
seed=storeMouth;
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


seed=2892216617;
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
let cloudJitter={value:0},noiseGrid=volumeField(),banks=[],weather=group("Weather • scattering volumes",sc);
const volFrag=`
precision highp sampler3D;
varying vec2 q; uniform sampler3D field;uniform float timer,density,offset,brightness,drift;uniform vec3 eye;
float fbm(vec3 p){
 float n=texture(field,p).r*.59;
 n+=texture(field,p.yzx*2.335+vec3(.4,.1,.3)).r*.266;
 n+=texture(field,p.zxy*5.158).r*.144;return n;
}
float fog(vec3 p){
 float d=dot(p,p);if(d>1.02)return 0.;
 vec3 a=p*eye+vec3(offset-.0063*timer, .44+.0031*timer, .1-.002*timer);
 float n=fbm(a);
 float w=texture(field,a.yzx*.73+vec3(offset,.0,.422)).r;
 n+=.098*(texture(field,a.zyx*11.8+vec3(.023*timer,0.,offset)).r-.5);
 n+=.061*(texture(field,a.xyz*22.8).r-.5);
 float t=smoothstep(.305,.721,n+.11*w+.096-.573*d);
 return t*(.83+.16*w);
}
void main(){
 vec2 u=q*2.-1.;if(dot(u,u)>1.0)discard;
 vec3 pr=fract(vec3(gl_FragCoord.xyx)*.1041);pr+=dot(pr,pr.yzx+32.28);
 float o=fract((pr.x+pr.y)*pr.z+drift);
 vec4 cloud=vec4(0.);
 float count=26.;
 const vec3 sun=vec3(-.123,.148,-.066);
 for(int i=0;i<26;i++){
  float z=1.-(float(i)+o)*(2./26.);
  vec3 pt=vec3(u*(1.-.115*z),z);
  float a=fog(pt);if(a<.007)continue;
  float d=fog(pt+sun*.56),d2=fog(pt+sun*1.62);
  float sh=clamp(.32-.24*d-.17*d2+1.53*(a-d)+pt.y*.32-pt.x*.115-z*.146,0.,1.);
  float rim=clamp(.28+(a-d)*1.1+.37*(a-d2),0.,1.);
  vec3 c=mix(vec3(.047,.097,.163),vec3(.73,.835,.946),pow(sh,1.27));
  c+=pow(sh,2.2)*vec3(.32,.283,.241)*rim;
  c*=brightness*(.82+.23*rim);
  float alpha=1.-exp(-(.365*density)*a);
  cloud+=vec4(c*alpha,alpha)*(1.-cloud.a);
  if(cloud.a>.995)break;
 }
 if(cloud.a<.002)discard;gl_FragColor=vec4(cloud.rgb/max(cloud.a,.001),cloud.a);
}`;
function cloud(n,center,scale,op,vel,br,occlude=0,roll=0,seed=rnd(),sx=.69){
 let mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{field:{value:noiseGrid},timer:{value:0},drift:cloudJitter,density:{value:op},brightness:{value:br},offset:{value:seed},eye:{value:v(sx,.63,.452)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:volFrag});
 let m=mesh(n,new T.PlaneGeometry(...scale),mat,weather,center);m.rotation.z=roll;m.renderOrder=occlude===1?7:1;banks.push({m,origin:vec(center),op,vel:vec(vel),br,occlude});return m}
seed=162288;
cloud('B • fast crossing',[13.1,-7,-63],[87,74],.88,[23.1,-4.45,0],1.16,1,.44,.856,1.03);
cloud('Ragged edge',[-16,-1,-39],[54,54],.946,[-12.9,-5.1,.12],1.16,1,.64,.228);
cloud('Left fringe',[-69,30,-113],[69,82],.36,[1.84,-.73,0],1.11,5,-.22);
cloud('Right shoulder',[88,8,-155],[102,97],.55,[-.42,.52,0],1.17,0,.64);
cloud('Left shoulder',[-125,-27,-235],[139,178],.65,[.91,-.4,.2],1.13,0,.32);
cloud('Outer shade',[115,95,-283],[161,162],1.24,[.18,-.31,0],.84);
cloud('Mid-high',[4,120,-156],[218,156],.72,[.77,-1.55,0],1.03,2,-.27,.49,1.21);
cloud('High right',[62,92,-118],[113,90],.46,[-.64,-1.12,0],.74,2,.35,.1);
cloud('Raking vapour',[-48,59,-137],[96,64],.39,[1.73,.39,0],.93,2,.61);
cloud('Cloud skirt',[43,136,-166],[126,84],.661,[-.93,-1.17,.06],.97,6,-.24,.479,.813);
cloud('Beneath abdomen',[4,141,-181],[136,94],1.23,[.72,-1.38,.19],.77,6,.21,.17,.84);
cloud('Drift at the shoulder',[45,40,-141],[79,71],.355,[.54,1.31,0],1.29,5,.31,.901,.86);
cloud('Swept tendrils',[-45,36,-169],[132,76],.086,[2.41,.02,0],1.04,5,-.36,.817,1.27);
cloud('Biting mist',[-39,34,-135],[124,77],.11,[3.24,-.71,.17],1.06,5,.46,.481,1.16);
cloud('Distant wall',[-17,46,-189],[159,95],.075,[.82,-1.14,.13],1.02,5,-.296,.092,1.11);
cloud('Traces',[14,47,-88],[131,82],.0139,[2.11,-.962,.05],.83,3,-.56,.13,1.17);
cloud('Fray near the face',[-121,-14.5,-49],[133,57],.09,[6.33,.33,.08],1.1,4,.46);
cloud('Lower left',[-114,-91,-115],[145,100],.46,[1.27,.52,0],.99);
cloud('Lower right',[126,-104,-166],[135,90],.98,[-1.82,.23,0],1.04);
cloud('Drag beneath wing',[-27,-62,-76],[100,52],.12,[2.12,1.15,1.14],.97,4);
// The aircraft is visible from frame one. Parallax comes from the crossing ridges below.
cloud('Low broad cumulus',[-192,-120,-305],[347,109],.64,[28.3,0,0],1.06,7,.034,.471,.75);
cloud('Near scud',[-127,-77,-161],[176,71],.919,[57.36,-1.7,0],.98,7,.103,.16,.95);
cloud('Lower strand',[-127,-76,-188],[181,76],.715,[28.7,-1.,0],1.14,7,.114,.495,.93);
cloud('Silver edge',[-137,-63,-128],[126,58],.336,[49.9,-.9,1.7],1.03,7,-.073,.322,.77);
function wind(t){
 for(let z of banks){
  let {m,origin,op,vel,br,occlude}=z,u=m.material.uniforms;m.position.copy(origin).addScaledVector(vel,t);
  let vis=1;
  if(occlude===1)vis=0;
  if(occlude===2){
   vis=.09+.96*ss(5.27,7.21,t)-1.038*ss(7.54,9.95,t);
   m.position.y+=13*ss(7.2,10.91,t);m.position.x+=Math.sign(origin.x||1)*53*ss(7.4,11.5,t)
  }
  if(occlude===7){
    vis=(1.-ss(5.577,8.47,t))*.383;
    m.position.y=origin.y+vel.y*t-8.7;
  }
  if(occlude===3)vis=.73*ss(5.9,9,t)*(1-ss(12,15.22,t));
  if(occlude===5)vis=ss(6.63,8.87,t)*(1-ss(12.11,14.32,t));
  if(occlude===6)vis=.78+.22*ss(4.82,8.38,t);
  if(occlude===4)vis=ss(11.26,14.52,t)*(1-.89*ss(16.3,19.03,t));
  if([2,3,5,6].includes(occlude))vis=0;
  if(!occlude){
    m.position.x+=Math.sign(origin.x)*ss(7.4,14.82,t)*26;
    vis*=1-ss(8.34,14.95,t);
  }
  m.visible=vis*op>.003;u.timer.value=t;u.density.value=op*vis;u.brightness.value=br*(1-.161*ss(6.83,10,t));
 }
}

// The rest of the colony. Each animal has its own trajectory, articulated
// mouthparts, eight independent leg solvers and a pair of supporting fibres.
// Distance coordinates are in the same sky volume as the original animal.
const colony=group('E | Cloud nursery',stage);
const brood=[],strandRack=[],nightHairs=[];
const flockDef=[
 // site, optical depth, local scale, orientation, emergence, phase, drift
 {name:'Port watch',x:-.257,y:.063,d:797,size:.802,a:[.585,.456,-.621],rise:[9.64,12.83],phase:.61,dv:[.103,-.037],tone:.963},
 {name:'Starboard',x:.297,y:-.173,d:1015,size:.842,a:[.638,-.481,.326],rise:[11.951,14.979],phase:2.717,dv:[-.135,-.051],tone:.939},
 {name:'Thread runner',x:.053,y:-.159,d:1438,size:.641,a:[.949,-.619,.497],rise:[14.286,16.963],phase:4.353,dv:[-.087,.257],tone:.834},
 {name:'Low in the bank',x:-.251,y:-.328,d:1860,size:.866,a:[.838,-.151,-.431],rise:[13.05,16.72],phase:1.94,dv:[.212,-.055],tone:.794},
 {name:'Outer span',x:.373,y:-.402,d:2080,size:.788,a:[.718,.61,-.672],rise:[16.318,19.71],phase:5.671,dv:[.076,.511],tone:.813}
];
const swarmMatCache=new Map(),walkStats={error:0};
const skyshell={value:back.position};
const swarmV=`
varying vec2 uvS;
varying vec3 wp,ns,local;
void main(){
 vec4 w=modelMatrix*vec4(position,1.0);
 wp=w.xyz;local=position;uvS=uv;
 ns=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
 gl_Position=projectionMatrix*(viewMatrix*w);
}`;
const swarmF=`
precision highp sampler3D;
varying vec3 wp,ns,local;
varying vec2 uvS;
uniform sampler2D skinTex,panorama;
uniform sampler3D airField;
uniform vec3 skyOrigin;
uniform float clk,salt,clearAir,sight;
float sqd(float z){return z*z;}
float nv(vec3 p){return texture(airField,p).x-.5;}
void main(){
 vec3 V=normalize(cameraPosition-wp),N=normalize(ns);
 if(dot(V,N)<0.)N=-N;
 vec3 specRay=reflect(-V,N);
 vec3 sun=normalize(vec3(-.49,.74,-.634));
 vec3 h=normalize(V+sun);
 float f=clamp(dot(N,V),0.,1.);
 float limb=pow(1.-f,2.15);
 float light=max(0.,dot(N,sun));
 float glow=max(0.,dot(N,h));
 float up=max(0.,N.y*.6+.39);
 vec3 cold=vec3(.44,.677,1.),warm=vec3(1.28,1.127,.918);
 vec3 t=texture2D(skinTex,uvS).rgb;
 float str=clamp(dot(t,vec3(.55,.814,.512)),.0,1.);
 vec3 da=normalize(wp-cameraPosition);
 vec2 skyUV=(.5+(cameraPosition.xy+(wp.xy-cameraPosition.xy)*((skyOrigin.z-cameraPosition.z)/(wp.z-cameraPosition.z))-skyOrigin.xy)/vec2(81280.,137920.))*vec2(2.29,2.31)+vec2(-.721,-.617);
 vec3 air=texture2D(panorama,skyUV).rgb;
 vec3 lit=texture2D(panorama,.25+.58*vec2(atan(specRay.x,-specRay.z)/3.141593,asin(clamp(specRay.y,-1.,1.))/1.571)).rgb;
 float grain=clamp(.035+str*1.31,0.,1.);
 vec3 c=vec3(.01);
 #if KIND==5
    float age=uvS.x,rnd=uvS.y;
    float wax=max(0.,dot(N,normalize(vec3(-.57,.72,.18))));
    c=vec3(.017,.018,.022)*(.26+age)+vec3(1.02,.85,.67)*(.008+.19*wax+.16*light+.114*limb*light)*(.13+.773*rnd)*(.25+.76*age);
   #elif KIND==3
   float dotsun=max(0.,dot(specRay,sun));
   float reflection=pow(dotsun,124.)*1.31+.44*pow(dotsun,29.);
   float pin=max(0.,dot(specRay,normalize(vec3(-.522,.703,.447))));
   float box=max(0.,dot(specRay,normalize(vec3(-.1,.871,.492))));
   c=vec3(.002,.006,.017)+lit*(.035+.318*limb)+warm*(reflection+1.51*pow(pin,38.)+.211*pow(box,22.))+.063*up*up*cold;
   c+=.031*cold*max(0.,N.y);
 #elif KIND==2
   c=t*(.136+.164*up+.569*light)*cold+vec3(.003,.004,.006);
   c+=cold*(.011+.043*str)*up+warm*(.38*limb*light+.151*pow(glow,26.))*(.42+grain);
 #else
   float badge=.6;
   #if KIND==8
    vec2 pattern=vec2(local.x/42.,(local.z+14.)/62.);
    float vein=abs(fract(3.3*pattern.y-1.388*abs(pattern.x)+.13*sin(local.y*.413))-.5);
    badge=.46+.6*smoothstep(.14,.33,vein)*(1.-smoothstep(.3,.78,abs(pattern.x)))*smoothstep(.06,.61,N.y);
   #endif
   vec3 soot=.024*cold*(.1+.87*up)+vec3(.003,.002,.003);
   c=soot*badge+t*(.062+.107*up)*badge+lit*vec3(.03,.04,.05)*(.21+limb);
   c+=warm*(light*(.029+.117*grain+.136*limb)+(.21+.74*grain)*(.453*pow(glow,37.)+.063*pow(glow,12.)));
   #if KIND==6
    c+=warm*(.131*pow(glow,12.)+.63*pow(glow,69.))+.03*lit;
   #endif
 #endif
 // Clouds at the scale of each stratum. Occlusion sweeps through limbs at
 // different world positions and advects vertically past the smaller details.
 vec3 pos=wp/32.;
 vec3 p=pos*vec3(.00209,.00316,.00252)+vec3(.0188*clk+salt,-.0047*clk,.0071*clk+.66*salt);
 float n=nv(p)*.738+.302*nv(p.yzx*2.136+.52)+.156*nv(p.zxy*5.12);
 float streak=nv(p*vec3(1.03,3.86,1.))/3.1;
 float dune=smoothstep(.04,.315,n+streak);
 float run=clamp(sight,0.,1.);
 float op=smoothstep(-.033,1.,run*1.28-.161+n*.773+streak*1.73);
 op*=smoothstep(0.,.129,run)*(1.-.278*dune);
 float tr=clamp(clearAir*op,0.,1.);
 vec3 mistColor=(.128+.32*dune)*vec3(.442,.618,.86)+.53*air;
 vec3 haze=mix(mistColor,air,.478);
 vec3 surface=mix(c,haze,.047+.041*dune);
 gl_FragColor=vec4(mix(air,surface,tr),1.);
}`;
function colonyPaint(kind,id){
 let key=kind+'-'+id;if(swarmMatCache.has(key))return swarmMatCache.get(key);
 let def=flockDef[id],map=kind===2||kind===3?visage:kind===7?tibia:cuticle;
 let mat=new T.ShaderMaterial({side:T.DoubleSide,defines:{KIND:kind},vertexShader:swarmV,fragmentShader:swarmF,
 uniforms:{skinTex:{value:map},panorama:{value:sky},airField:{value:noiseGrid},clk:filmSecond,skyOrigin:skyshell,salt:{value:def.phase},clearAir:{value:def.tone},sight:{value:0}}});
 mat.userData.category=kind===8?1:kind;mat.userData.design=map.name;mat.name='Colony shell '+id+'/'+kind;
 swarmMatCache.set(key,mat);return mat;
}
// Preserve the actual UVs and curvature of the leading spider with fewer
// rings for components that will never approach the lens.
const farShapes=new Map();
function farSurface(master,rows,cols,rings,sectors){
 const code=master.uuid+':'+rings+':'+sectors;
 if(farShapes.has(code))return farShapes.get(code);
 const src=master.geometry,idx=[],g=new T.BufferGeometry(),raw=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=sectors;j++){
   raw.push(Math.round(i*rows/rings)*(cols+1)+Math.round(j*cols/sectors));
   let a=i*(sectors+1)+j,b=a+sectors+1;
   if(i<rings&&j<sectors)idx.push(a,b,a+1,a+1,b,b+1)
 }
 for(let k of ['position','normal','uv']){
   let a=src.attributes[k],dat=[];if(!a)continue;
   for(let i of raw)for(let j=0;j<a.itemSize;j++)dat.push(a.array[i*a.itemSize+j]);
   g.setAttribute(k,new T.Float32BufferAttribute(dat,a.itemSize));
 }
 g.setIndex(idx);farShapes.set(code,g);return g;
}

// A few individual tapered guard hairs are thick enough to break the
// silhouette at phone size. They have the same joint space as the shell.
const coloniesWithCoats=new Map();
function roughCoat(parent,rows,cols,num,lengths,radius,id,detail,seed0=0){
 const g=parent.geometry,uid=g.uuid+'_'+seed0;
 let shape=coloniesWithCoats.get(uid);
 if(!shape){
  let pos=g.attributes.position,verts=[],at=[],sl=[],norms=[];
  let generator=(851313*rows+seed0*137219+cols*7)>>>0;
  function u(){generator=(Math.imul(1664525,generator)+1013904223)>>>0;return generator/4294967296}
  const adjust=detail==='leg'?91:1;
  let vert=(r,s)=>{
   const p=v().fromBufferAttribute(pos,(cols+1)*r+s);p.y*=adjust;return p;
  };
  const add=(p,data,q,t)=>{
    verts.push(p.x,p.y/adjust,p.z);norms.push(data.x,data.y/adjust,data.z);at.push(t,q);
  };
  for(let j=0;j<num;j++){
   let a=detail==='leg'?(.031+.885*u())*(seed0%3===2?.86:1.):detail==='jaw'?.04+.867*u():.028+.938*u(),h=u()*cols;
   let n=Math.min(rows-1,Math.floor(a*rows)),m=Math.floor(h),z=a*rows-n,r=h-m;
   let A=vert(n,m),B=vert(n+1,m),C=vert(n,m+1),D=vert(n+1,m+1);
   let direction=B.clone().sub(A).lerp(D.clone().sub(C),r).normalize();
   let around=C.clone().sub(A).lerp(D.clone().sub(B),z).normalize();
   let start=A.clone().lerp(B,z).lerp(C.clone().lerp(D,z),r);
   let normal=direction.clone().cross(around).normalize();
   const guide=detail==='leg'?v(start.x,0,start.z):detail==='jaw'?v(start.x,0,start.z-4.):detail==='face'?v(start.x,start.y,start.z+17):start;
   if(normal.dot(guide)<0)normal.negate();
   if(detail==='face'&&normal.z>.61&&start.y> -11)continue;
   const wid=radius*(.37+.85*u()),density=.12+.88*u(),d=lengths*(.26+.79*(u()**1.58))*(u()<.082?1.62:1);
   let sweep=detail==='leg'?.52+.48*u():detail==='face'?.37+.59*u():.7;
   let reach=direction.clone().multiplyScalar(sweep).addScaledVector(around,(u()-.5)*.79);
   reach.addScaledVector(normal,.277+.71*u()).normalize();
   let side=around.clone().addScaledVector(direction,(u()-.5)*.85).normalize();
   start.addScaledVector(normal,-.132);
   let end=start.clone().addScaledVector(reach,d);
   let bend=start.clone().lerp(end,.63).addScaledVector(normal,.116*d);
   let j0=verts.length/3;
   add(start.clone().addScaledVector(side,-wid),normal,density,0);add(start.clone().addScaledVector(side,wid),normal,density,0);
   add(bend.clone().addScaledVector(side,-.46*wid),normal,density,.57);add(bend.clone().addScaledVector(side,.46*wid),normal,density,.57);
   add(end,normal,density,1.);
   sl.push(j0,j0+1,j0+2,j0+2,j0+1,j0+3,j0+2,j0+3,j0+4);
  }
  shape=new T.BufferGeometry();
  shape.setIndex(sl);shape.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  shape.setAttribute('normal',new T.Float32BufferAttribute(norms,3));
  shape.setAttribute('uv',new T.Float32BufferAttribute(at,2));
  coloniesWithCoats.set(uid,shape);
 }
 const guard=mesh('E • tapered guard coat',shape,colonyPaint(5,id),parent);
 guard.userData.undercoat=true;
}

const irisBall=new T.SphereGeometry(1,28,22);
const eggShape=lattice('Abdomen prototype',new T.Group(),beetle,29,42,(p,q)=>{
 let theta=TAU*q,drop=cos(pi*p),s=sin(pi*p),wave=(1.+.038*cos(4.*theta+1.67*p)+.031*sin(9.*theta-1.4*p))*(.92-.16*drop);
 return v(s*sin(theta)*48*wave,6.7*drop+s*cos(theta)*46*wave,drop*61);
},false,true).geometry;
let eggUV=eggShape.attributes.uv;
for(let i=0;i<eggUV.count;i++)eggUV.setXY(i,1.6*eggUV.getX(i),.1+1.8*eggUV.getY(i));
function makeCarapace(index,a){
 const mat=k=>colonyPaint(k,index),body=group('E • thorax '+(index+1),a);
 const neck=group('E • eyes and mandibles',body);
 const mask=mesh('E • contoured mask',farSurface(skull,109,144,34,42),mat(2),neck);
 neck.scale.setScalar(index<2?1.291:1.217);neck.position.set(0,-3.1,7.15);
 roughCoat(mask,34,42,2182,6.18,.438,index,'face',1);
 const thor=stone('E • lower carapace',body,mat(1),[0,3.6,-50],[36.1,31.5,38.3]);
 let egg=mesh('E • spinneret abdomen',eggShape,mat(8),body,[0,12,-109]);egg.rotation.x=-.108;
 egg.scale.set(.963,1.026,1.);
 roughCoat(egg,29,42,2461,6.74,.593,index,'abdomen',5);
 const spindle=group('E • dragline seat',egg,[0,0,-56.1]);
 const eyeList=[];
 for(let j=0;j<eyes.length;j++){
   let ref=eyes[j],grp=ref.parent;
   let eye=mesh('E • cornea '+(j+1),irisBall,mat(3),neck);
   eye.position.copy(grp.position);eye.position.z+=.91;eye.quaternion.copy(grp.quaternion);eye.scale.copy(ref.scale).multiplyScalar(1.148);
   eyeList.push(eye)
 }
 const jaws=[];
 for(let side=0;side<2;side++){
  let orig=fangs[side],socket=group('E • palp '+side,neck,orig.position);
  let f=orig.children.find(o=>o.name==='C • silk comb');
  const jaw=mesh('E • chelicera',farSurface(f,78,94,26,31),mat(2),socket);
  roughCoat(jaw,26,31,961,5.571,.371,index,'jaw',3);
  let tooth=orig.children.find(o=>o.name==='C • fang behind velvet');
  mesh('E • knife',farSurface(tooth,121,81,35,14),mat(6),socket);
  jaws.push(socket)
 }
 return {body,neck,egg,spindle,eyeList,jaws}
}

// Each leg has three solid links. Most tarsi remain seated on the web while
// a travelling wave of steps transfers a few at a time.
const reachTable=[
 [[22,-8,-22],[82,40,22],[92,-19,100],[53,-76,161]],
 [[26,-4,-34],[121,46,-4],[158,-13,58],[142,-63,120]],
 [[30,1,-52],[129,45,-78],[187,-5,-41],[203,-72,12]],
 [[25,3,-68],[82,48,-139],[137,10,-191],[147,-49,-248]]
];
const segmentABC=[];
for(let k=0;k<3;k++){
 const tab=[
 [[0,.63],[.04,.88],[.127,.985],[.31,1.041],[.51,.936],[.75,.816],[.909,.762],[.966,.871],[1.,.58]],
 [[0,.753],[.055,.973],[.162,.883],[.23,.803],[.54,.746],[.86,.577],[.96,.601],[1.,.48]],
 [[0,.694],[.05,.746],[.22,.63],[.51,.439],[.75,.274],[.91,.193],[.961,.149],[1.,.022]]
 ][k];
 let model=lattice('Leg shell prototype',new T.Group(),rearLeg,28,13,(h,u)=>{
   let theta=u*TAU,bump=(.979+.05*sin(theta*4.-.6*h)+.02*sin(h*51.+3.*theta));
   let width=k===0?10.9:k===1?9.74:8.68;
   let b=k===2?2.72*sin(pi*h)-5.32*ss(.76,1.,h):2.095*sin(pi*h);
   let r=knotWidth(h)*width*bump;
   return v(b+cos(theta)*r,h,sin(theta)*r+sin(h*pi)*(k===2?-1.49:2.05))
 },false,true);
 function knotWidth(h){return spline(h,tab)}
 atlasUV(model,(p,i,u)=>[.062+.934*u.getX(i),.105+.858*u.getY(i)]);
 segmentABC.push(model.geometry);
}
function formLeg(arch,id,i,side){
 let mat=colonyPaint(7,id),footMat=colonyPaint(6,id);
 const salt=flockDef[id].phase+side*.654+i*2.364;
 let grp=group('E • '+(id+1)+' | '+(i+1)+(side<0?'L':'R'),arch);
 const bones=segmentABC.map((geo,k)=>mesh(['E • femur','E • tibia','E • extended foot'][k],geo,k<2?mat:footMat,grp));
 bones.forEach((b,i)=>roughCoat(b,28,13,[336,291,151][i],[7.961,7.196,5.741][i],.439,id,'leg',i));
 let width=(1.14-i*.059)*(.984+.048*sin(salt*2.5));
 let j1=stone('E • knee',grp,mat,[0,0,0],[9.59*width,10.55*width,9.81*width],0);
 let j2=stone('E • heel',grp,footMat,[0,0,0],[6.59*width,6.82*width,6.79*width],0);
 const points=reachTable[i].map((p,j)=>v(side*p[0]*(1.+.088*sin(salt*1.102)*ss(0,2,j)),p[1]+ss(0.,2.,j)*6.52*cos(salt*2.67),p[2]+ss(0.,2.,j)*9.21*cos(salt*2.14)));
 const [base,p,q,z]=points;
 const sizes=[base.distanceTo(p),p.distanceTo(q),q.distanceTo(z)];
 const even=i%2===Number(side>0);
 const stride=even?4.74+1.61*i:3.08+1.269*i;
 return {i,side,grp,bones,j1,j2,base,p,q,z,sizes,width,salt,even,stride,tip:v(),error:0}
}
function colonyLeg(L,sp,ts,attention){
 const {i,side:s,bones,j1,j2,base,p,q,z,sizes,width,salt,even,stride}=L;
 let f=sp.spec.phase;
 let arrival=ss(9.01,11.87,ts);
 let m=ts-9.019;let phase=ts*(.754+sin(f)*.117)+salt;
 let active=ss(stride-.861,stride+.46,m+.316*cos(f)),next=ss(stride+5.6,stride+7.66,m-.26*f);
 let u=sin(pi*active)+sin(pi*next);
 let loaded=active-next;
 const a=base.clone().applyMatrix4(sp.body.matrix);
 let end=L.tip.copy(z);
 end.x+=s*(7.35*loaded+15.88*u+2.*sin(phase)*u);
 end.y+=11.25*loaded+u*(17.6+3.1*i);
 end.z+=13.9*loaded+u*6.81;
 // Release one leading hook and sweep across the next interval of the line.
 let cast=i===0&&s===(sp.id%2?-1:1)?attention:0;
 end.x+=s*(6.65*cast-.953*sin(phase)*u);
 end.y+=cast*(28.47+5.*sin(phase));
 end.z-=cast*13.256;
 const elbow=p.clone().add(v(s*(4.56*cos(phase)+2.17*u),2.41*sin(1.87*phase),4.2*sin(1.52*phase)));
 let ankle=q.clone().add(v(s*(3.12*sin(phase)+4.77*cast),5.93*sin(phase*.83),1.87*cos(phase)));
 const [F,B,C]=sizes;
 let line=a.clone().sub(end),dist=line.length();line.normalize();
 let guide=ankle.sub(end).normalize();
 let arc=cl(guide.dot(line),-1,1),lower=(dist*dist+C*C-(F+B-1.8)**2)/(2.*dist*C),upper=(dist*dist+C*C-(F-B)**2)/(2.*dist*C);
 let dot=cl(arc,cl(lower,-1,1),cl(upper,-1,1)),dir=guide.addScaledVector(line,-arc).normalize();
 ankle=end.clone().addScaledVector(line,C*dot).addScaledVector(dir,C*qrt(Math.max(0,1-dot*dot)));
 const axis=ankle.clone().sub(a),len=axis.length();axis.normalize();
 const delta=(len*len+F*F-B*B)/(2.*len);
 const bias=elbow.clone().sub(a);
 bias.addScaledVector(axis,-bias.dot(axis)).normalize();
 elbow.copy(a).addScaledVector(axis,delta).addScaledVector(bias,qrt(Math.max(.000001,F*F-delta*delta)));
 const coords=[a,elbow,ankle,end];
 let error=0;
 for(let k=0;k<3;k++){
   let o=bones[k];setSpar(o,coords[k],coords[k+1]);o.scale.x=width;o.scale.z=width;
   error=Math.max(error,abs(sizes[k]-o.scale.y));
 }
 L.error=error;walkStats.error=Math.max(walkStats.error,error);
 j1.position.copy(elbow);j2.position.copy(ankle)
}
const tetherMat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
  uniforms:{clock:filmSecond},vertexShader:`attribute float bright; varying float light;
   void main(){light=bright;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float light;void main(){gl_FragColor=vec4(.6,.74,.93,light);}`});
function farStrands(def,id){
 let geo=new T.BufferGeometry(),N=44,count=4,nn=N*2*count;
 let points=new T.BufferAttribute(new Float32Array(nn*3),3);let bright=new T.BufferAttribute(new Float32Array(nn),1);
 geo.setAttribute('position',points);geo.setAttribute('bright',bright);
 let m=new T.LineSegments(geo,tetherMat);m.name='E • upper and transverse draglines '+(id+1);m.renderOrder=2;m.frustumCulled=false;
 m.userData.strandE=true;
 colony.add(m);
 return {m,points,bright,N}
}
function runThreads(sp,t,vis){
 const {m,points,bright,N}=sp.web;
 m.visible=vis>.008;if(!m.visible)return;
 const band=sp.spec,seed=band.phase;
 const eye=sp.spindle.getWorldPosition(v());
 const p=sp.root.position.clone(),range=band.d*M;
 let k=0;
 let ends=[sp.legs[6].tip.clone().applyMatrix4(sp.root.matrixWorld),sp.legs[7].tip.clone().applyMatrix4(sp.root.matrixWorld)];
 for(let l=0;l<4;l++){
  let from=l<2?eye:ends[l-2],sign=(l%2)?1:-1;
  let to=p.clone().addScaledVector(l<2?v(sign*(l===0?.145:.278)+.16*cos(seed),.77+.14*sin(seed),-.174-.131*sign):v(sign*.83,.237+.26*sin(seed+sign),.32+.14*sign),range);
  let last=from;
  for(let j=1;j<=N;j++){
   let x=j/N,f=sin(x*pi),w=1.-ss(.287,.936,x);
   let now=from.clone().lerp(to,x);
   now.x+=range*f*(.003*sin(seed+t*.79+x*pi)+sign*.009);
   now.y-=range*f*(l<2?.0081:.028);
   let shine=1.25+1.7*Math.pow(.5+.5*sin(x*51.-t*1.87+seed),9);
   let alpha=(l===0?.191:l===1?.071:.087)*w*vis*shine*band.tone;
   points.setXYZ(k,last.x,last.y,last.z);bright.setX(k++,alpha);
   points.setXYZ(k,now.x,now.y,now.z);bright.setX(k++,alpha);last=now
  }
 }
 points.needsUpdate=true;bright.needsUpdate=true;
}
function createSwarm(){
 for(let j=0;j<flockDef.length;j++){
  let spec=flockDef[j],root=group('E | '+(j+1)+' '+spec.name,colony);
  let sp={id:j,spec,root,...makeCarapace(j,root),legs:[],web:farStrands(spec,j)};
  for(let i=0;i<4;i++)for(let s of [-1,1])sp.legs.push(formLeg(root,j,i,s));
  sp.mats=[1,2,3,5,6,7,8].map(k=>colonyPaint(k,j));
  sp.root.scale.setScalar(spec.size*M);
  brood.push(sp)
 }
}
createSwarm();
function swarmPose(t){
 for(let sp of brood){
  const {root,body,egg,neck,jaws,spec:b,id}=sp;
  let f=b.phase,d=b.d*M;
  let emerge=ss(b.rise[0]-.392,b.rise[1]+.161,t);
  let w=ss(8.35,23.94,t),sail=Math.sin(f+.773*t);
  const ease=ss(10.579+1.72*id,15.37+1.377*id,t);
  let arc=ss(b.rise[0]-1.1,b.rise[1]+1.857,t);
  let impulse=ss(14.279+id*.18,14.831+id*.24,t)*(1.-ss(15.079+id*.23,17.63+id*.24,t));
  let rise=ss(20.48+.165*id,21.36+.22*id,t)*(1.-ss(22.62,24.28,t));
  let attention=.84*impulse+.63*rise;
  root.position.set(d*(b.x+(w-.33)*b.dv[0]+.0088*cos(f+.398*t)-.007*impulse),d*(b.y+(w-.33)*b.dv[1]+.137*(1.-arc)+.0079*sail+.014*attention),-d*(1.+.031*cos(.32*t+f)-.047*w));
  root.rotation.set(b.a[0]+.092*sin(t*.626+f)-.12*attention,b.a[1]+.129*cos(t*.491+f)-.097*impulse,b.a[2]+.092*sin(t*.41+f)+.065*rise,'YXZ');
  root.visible=t>b.rise[0]-.392;
  sp.visibility=emerge;for(let m of sp.mats)m.uniforms.sight.value=emerge;
  body.position.set(1.89*cos(t*.997+f),4.3*sin(t*.716+f)+2.24*attention,2.68*cos(t*.812-f)+3.34*attention);
  body.rotation.set(.035*sin(.841*t+f),.078*cos(.535*t-f),.038*cos(1.13*t+f));
  neck.rotation.set(-.47+.048*sin(.671*t+f)+.153*attention,(id%2?.158:-.163)+.143*sail-.235*impulse,.051*cos(t*1.13));
  egg.rotation.x=-.108+.041*sin(.922*t+f);
  for(let i=0;i<2;i++)jaws[i].rotation.z=(2*i-1)*(-.049+.051*cos(t*1.99+f)+.16*attention);
  body.updateMatrix();root.updateMatrixWorld(true);
  for(let L of sp.legs)colonyLeg(L,sp,t,attention);
  runThreads(sp,t,emerge)
 }
}
window.surveyColony=(t)=>{
 pose(t);stage.updateMatrixWorld(true);
 const point=p=>{let k=p.clone().project(cam);return [(1+k.x)*.5,(1-k.y)*.5].map(y=>+y.toFixed(5))};
 let pack=brood.map(sp=>{
  const pts=sp.legs.map(l=>point(l.tip.clone().applyMatrix4(sp.root.matrixWorld)));
  let XX=pts.map(p=>p[0]),YY=pts.map(p=>p[1]);
  return {loc:point(world(sp.neck)),toe:pts,span:[Math.min(...XX),Math.max(...XX),Math.min(...YY),Math.max(...YY)],hit:sp.visibility,err:Math.max(...sp.legs.map(l=>l.error))};
 });
 return {t,pack,main:point(world(cara)),plane:point(world(bNose)),tip:point(world(frontTip)),maxError:walkStats.error};
};


// View ray through a wind-driven three-dimensional bank. The integral stops at the
// measured surface of the wing, claw or spider. No animated reveal on the creature.
const cloudBox=new T.Scene();
const skyMix=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthBuffer:true});
const vault=Array.from({length:6},()=>new T.Vector3());
const uAir={ribs:{value:vault},forehead:{value:v()},colorBuffer:{value:RT.texture},distanceBuffer:{value:RT.depthTexture},camW:{value:cam.matrixWorld},
 camInv:{value:cam.projectionMatrixInverse},ambientMap:{value:sky},volume:{value:noiseGrid},phase:cueU,grain:cloudJitter};
const hazeShader=new T.ShaderMaterial({uniforms:uAir,depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,vertexShader:sv,
 fragmentShader:`
 precision highp sampler3D;
 varying vec2 vUv;
 uniform sampler2D colorBuffer,distanceBuffer,ambientMap;
 uniform sampler3D volume;
 uniform mat4 camW,camInv;
 uniform float phase,grain;
 uniform vec3 ribs[6],forehead;
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float snoise(vec3 a){return texture(volume,a).r-.5;}
 float rand2(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 const vec3 sunDir=vec3(-.34634,.54914,-.76056);
 // Penumbra cast through the vapour by the three articulated sections on either side.
 float shadeSegment(vec3 p,vec3 a,vec3 b,float radius){
   vec3 w=p-a,t=b-a;
   vec3 q=w-sunDir*dot(sunDir,w),e=t-sunDir*dot(sunDir,t);
   float s=sat(dot(q,e)/max(.1,dot(e,e)));
   float u=dot(t*s-w,sunDir);
   float width=max(.001,radius*(1.-.162*s));
   return smoothstep(-10.,18.,u)*(1.-smoothstep(width*.46,width+4.+.052*abs(u),length(q-e*s)));
 }
 float bodyLight(vec3 p){
    vec3 h=forehead-p-vec3(0.,3.,34.);
    float u=dot(h,sunDir);
    float body=(1.-smoothstep(52.,141.,length(h-sunDir*u)))*smoothstep(0.,44.,u);
    body=max(body,max(shadeSegment(p,ribs[0],ribs[1],38.),shadeSegment(p,ribs[1],ribs[2],31.5)));
    body=max(body,max(shadeSegment(p,ribs[3],ribs[4],38.),shadeSegment(p,ribs[4],ribs[5],31.5)));
    return 1.-body*.922*smoothstep(6.29,9.49,phase);
 }
 float tm,opening;
 vec3 windSpeed;
 float density(vec3 p,bool lightProbe){
  float d=-p.z;
  if(d<28.0||d>259.0||p.y< -145.)return 0.;
  vec3 xyz=p+windSpeed;
  // Convect mist around the moving jaws, wrists and first tibia.
  // Evaluate in the same coordinates as the volumetric noise and shadow map.
  float wakeGate=smoothstep(6.32,8.79,phase);
  float gust=0.,pressure=0.;
  if(wakeGate>.001){
    vec3 v=p-forehead-vec3(3.,-31.,35.);
    vec3 u1=ribs[2]-ribs[1],u2=ribs[5]-ribs[4];
    vec3 w1=p-ribs[1],w2=p-ribs[4];
    vec3 a1=w1-u1*sat(dot(w1,u1)/max(.2,dot(u1,u1)));
    vec3 a2=w2-u2*sat(dot(w2,u2)/max(.2,dot(u2,u2)));
    float h1=dot(a1,a1),h2=dot(a2,a2);
    float rolloff=1./(1.+.000194*dot(v,v));
    float g1=1./(1.+.00093*h1);
    float g2=1./(1.+.00079*h2);
    float hot=1.+.97*smoothstep(11.45,11.933,phase)*(1.-smoothstep(12.,13.71,phase));
    // The net has two successive impulses, followed by a delayed downwash.
    float blast=exp(-sq((phase-12.34-.0014*d)*1.84))+.55*exp(-sq((phase-18.574-.0018*d)*2.09));
    vec3 slip=g1*(vec3(-3.,11.,0.)+vec3(a1.y,-a1.x,a1.x)*.273)+g2*(vec3(11.,-4.,1.)+vec3(-a2.y,a2.x,a2.x*.25)*.241)*hot;
    vec3 wash=rolloff*(vec3(2.,17.,-4.)+v*vec3(-.143,-.084,-.076));
    xyz+=wakeGate*(slip+wash+vec3(-8.7,16.7,6.)*blast*(.41+g1+g2+rolloff));
    gust=wakeGate*(.281*rolloff+.492*g1+.412*g2+.411*blast);
    pressure=wakeGate*(.623*exp(-sq((sqrt(h1)-22.)/13.))+.697*exp(-sq((sqrt(h2)-15.)/13.))+.41*exp(-sq((length(v)-80.)/29.)));
  }

  vec3 s=xyz/vec3(101.,91.,112.);
  float n=snoise(s+vec3(.021,.184,.188));
  n=n*.77+.25*snoise(s.zxy*2.493+vec3(.31,.117,.294));
  if(!lightProbe)n+=.116*snoise(s.yzx*6.172+n*.074)+.064*snoise(14.5*s)+.029*snoise(35.*s.zxy);
  n+=gust*.144*snoise(s.yxz*8.36+vec3(0.,phase*.089,0.));
  float mask=smoothstep(43.,85.,d+24.*n)*(1.-smoothstep(166.,248.,d));
  float floorY=p.y-.109*d+5.42*sin(.057*xyz.x+.016*xyz.z)+n*21.1;
  float low=smoothstep(-10.36,6.95,floorY);
  float cut=opening+.61*(p.x-16.)+.009*sq(p.x-19.)-.612*max(p.y-12.,0.)-.108*(d-95.);
  float bank=1.-smoothstep(-9.,25.,cut-58.*n+5.9*sin(xyz.x*.081-.056*xyz.y));
  float strata=smoothstep(-.202,.165,n+.038);
  float cloud=bank*low*mask*strata;
  float high=p.y-.559*d+7.4*n+3.16*sin(.056*xyz.x);
  float crown=smoothstep(-8.15,9.9,high)*smoothstep(124.,166.,d)*(1.-smoothstep(201.,237.,d));
  float cap=crown*sat(.29+2.02*n);
  float veil=smoothstep(.138,.351,n)*low*mask*smoothstep(8.,34.,p.y-.05*d);
  float eye=exp(-sq((p.x-.033*d)/(.426*d))-sq((p.y-.728*d)/(.462*d)));
  float clear=smoothstep(8.73,10.885,phase)*eye;
  float yaw=p.x/d,y0=p.y/d;
  float brush=sin(.018*d+.039*xyz.x+.33*phase)*.122+.37*n-.231*yaw+.047*cos(.116*xyz.x-.107*xyz.y);
  float canopy=1.-smoothstep(.896,1.304,y0-brush+.03*sin(.144*p.y-.061*xyz.x));
  float gapR=1.-smoothstep(.511,.725,abs(yaw)-.264*n-.069*sin(.067*xyz.y+phase*.137));
  float windowUp=smoothstep(9.71,10.956,phase+.792*n-.176*y0-.47*yaw)*smoothstep(-.116,.196,y0)*canopy*gapR;
  float wake=smoothstep(8.07,9.45,phase+n*.51)*(1.-smoothstep(.036,.525,p.x/d+.275))*(1.-smoothstep(10.018,10.911,phase))*(1.-smoothstep(106.,168.,d));
  float tear=exp(-sq((p.y/d-.828-1.627*(p.x/d+.267))/.53));
  windowUp=max(windowUp,wake*sat(.23+.985*tear));
  float inner=smoothstep(6.319,6.952,phase)*sat(1.22*exp(-sq((p.x-.307*d)/(.273*d))-sq((p.y-.238*d)/(.359*d))));
  float pocket=smoothstep(6.25,6.99,phase)*smoothstep(.12,.33,p.x/d)*(1.-smoothstep(.296,.537,p.y/d)); 
  inner=max(inner,pocket);
  float back=smoothstep(186.,221.,d)*(1.-smoothstep(233.,260.,d))*smoothstep(.056,.254,p.y/d);
  float wall=smoothstep(-.096,.161,n+.04)*back;
  float guard=smoothstep(68.,94.,d)*(1.-smoothstep(148.,179.,d));
  float hood=smoothstep(.345,.59,p.y/d+.21*n)*smoothstep(.052,.231,p.x/d+.104);
  float softRim=guard*smoothstep(-.023,.289,n+.018)*hood;
  float hands=exp(-sq((p.x+39.)/23.)-sq((p.y-6.)/31.));
  float west=hands*guard*smoothstep(-.157,.208,n+.079);
  float mid=exp(-sq((p.x-1.7-.198*(d-163.))/39.)-sq((p.y-46.-.173*(d-155.))/21.));
  float breast=mid*smoothstep(117.,162.,d)*(1.-smoothstep(197.,224.,d))*smoothstep(-.127,.208,n+.013);
  float lee=smoothstep(10.24,11.134,phase+.277*n-.126*(p.y/d));
  float gap=lee*smoothstep(-.18,.16,p.y/d+n*.132);
  float corona=1.-smoothstep(.465,.638,p.y/d+.079*n);
  float plume=1.-.952*lee*smoothstep(-.17,.26,p.y/d+n*.17);
  float narrow=smoothstep(.122,.36,p.y/d)*smoothstep(154.,190.,d)*smoothstep(-.096,.128,n+.08)*smoothstep(.082,.239,abs(p.x-.132*d)/d);
  float fringe=exp(-sq((p.x+.162*d)/(.22*d))-sq((p.y-.351*d)/(.126*d)))*smoothstep(9.49,10.97,phase)*(1.-smoothstep(11.82,12.938,phase));
  float lace=(.23+.77*smoothstep(-.023,.284,n))*smoothstep(91.,145.,d)*(1.-smoothstep(164.,223.,d))
       *exp(-sq((y0-.684-.186*sin(3.*yaw+.72*phase)+.15*yaw-.57*n+.092*(phase-10.3))/.142));
  float spindrift=smoothstep(.042,.232,n+.017)*smoothstep(96.,141.,d)*(1.-smoothstep(141.,179.,d))*smoothstep(.268,.579,abs(yaw-.024)+.23*n);
  float shadowWisp=smoothstep(11.18,12.52,phase)*(1.-smoothstep(13.76,14.41,phase))*smoothstep(.09,.219,p.x/d)*smoothstep(102.,164.,d)*smoothstep(.168,.394,p.y/d)*smoothstep(-.26,.16,n);
  // Returning to the wide view. Broken billows occlude separate legs at different depths.
  float cutback=smoothstep(12.52,16.43,phase);
  float window=1.-smoothstep(.13,.31,abs(yaw+.025)-n*.128);
  float roof=smoothstep(1.245,1.86,y0-.13*yaw+.495*n+.09*sin(.04*d+3.2*yaw));
  float tangle=smoothstep(.365,.61,abs(yaw-.017)+n*.279)*smoothstep(-.93,-.18,y0+n*.8);
  float crownBand=smoothstep(67.,118.,d)*(1.-smoothstep(193.,242.,d));
  float openSky=1.-.958*window*(1.-smoothstep(.81,1.43,y0));
  float layers=(.022*roof+.0026*tangle)*crownBand*smoothstep(-.186,.207,n+.044)*openSky;
  float mantle=.0043*exp(-sq((y0+.138-.16*sin(4.*yaw+phase)-.333*n)/.145))*smoothstep(93.,129.,d)*(1.-smoothstep(221.,239.,d))*smoothstep(.023,.218,n);
  float vapour=.0017*(.3+.7*openSky)*exp(-sq((y0-.508-.134*sin(4.6*yaw+.84*phase)-.74*n)/.19))*crownBand;
  float footFog=exp(-sq((y0+.486+.091*sin(yaw*6.-phase*.7)-.483*n)/.113))*smoothstep(126.,166.,d)*(1.-smoothstep(212.,235.,d))*( .004+.015*smoothstep(-.056,.14,n));
  float veilWake=pressure*smoothstep(-.083,.187,n+.08)*smoothstep(71.,143.,d)*smoothstep(.027,.396,y0);
  return .0057*veilWake+cutback*(layers+mantle+vapour+footFog)*smoothstep(-145.,-122.,p.y)+(((.151*cloud+.082*cap+.008*veil)*(1.-.98*clear)*(1.-.997*inner)+.022*shadowWisp+(.031*narrow+.059*wall)*(1.-.43*fringe)+.034*softRim*(1.-gap*corona*.972)+.071*west*(1.-gap*.946)+.041*breast*plume)*(1.-windowUp*.991)+.009*lace+.021*spindrift)*sat(1.-smoothstep(13.06,15.73,phase));
 }
 void main(){
  vec2 uv=vUv;
  float raw=texture2D(distanceBuffer,uv).r;
  gl_FragDepth=raw;
  float depth=.075/(1.00002143-raw);
  vec3 back=texture2D(colorBuffer,uv).rgb;
  vec3 v=(camInv*vec4(uv*2.-1.,-1.,1.)).xyz;
  vec3 ray=mat3(camW)*(v/(-v.z));
  vec3 eye=camW[3].xyz*.03125;
  if(depth<36.||ray.y<-.948){gl_FragColor=vec4(back,1.);return;}
  tm=phase-6.617;
  float run=clamp(tm,-3.8,7.)+.617*max(tm-7.,0.);
  opening=run*22.24+7.*smoothstep(6.98,7.91,phase)-7.*smoothstep(8.22,9.97,phase);
  windSpeed=vec3(17.2*run,-1.66*run,5.54*run)+vec3(17.,-2.,23.);
  vec3 dir=normalize(ray);
  float sunCos=sat(dot(dir,sunDir));
  float forward=.526+.72*pow(sunCos,3.)+1.76*pow(sunCos,13.);
  vec2 skyUv=.5+vec2(ray.x*1.1-.04+.011*phase,ray.y*.77+.033);
   vec3 skyLight=texture2D(ambientMap,skyUv).rgb;
   vec3 morning=texture2D(ambientMap,.5+vec2(ray.x*.91-.029+.026*phase,ray.y*.68+.148)).rgb;
   vec3 col=vec3(0.);
  float tr=1.;
  float stp=2.3;
  float maxZ=min(depth,254.);
  float j=fract(rand2(gl_FragCoord.xy)+grain);
  float stepL=stp*length(ray);
  for(int i=0;i<96;i++){
    float r=35.+float(i)*stp;
    if(r>=maxZ||tr<.004)break;
    float endcap=min(stp,maxZ-r);
    vec3 p=eye+ray*(r+endcap*j);
    float rho=density(p,false);
    if(rho<.00022)continue;
    float L1=density(p+sunDir*3.9,true);
    float L2=density(p+sunDir*12.4,true);
    float L3=density(p+sunDir*27.2,true);
    float optical=5.42*L1+10.8*L2+18.5*L3;
    float scatter=exp(-1.05*optical)+.41*exp(-.348*optical)+.085*exp(-.157*optical);
    float crown=smoothstep(-.18,.74,dir.y);
    float wrap=1.-smoothstep(-82.,14.,p.x+.23*p.y);
    float direct=forward*(.57+.65*crown+.31*wrap);
    float sky=sat(.16+.56*crown+.57*wrap-.22*optical);
    float powder=1.-.57*exp(-rho*18.);
    vec3 ambient=mix(vec3(.016,.04,.088),vec3(.152,.224,.379),sky);
    float disc=exp(-.000132*sq(p.x-31.)-.000364*sq(p.y-72.))*smoothstep(71.,141.,r);
    float blocker=exp(-sq((p.x-51.+(r-177.)*.68)/66.)-sq((p.y-57.+.03*r)/49.))*smoothstep(81.,159.,r);
    ambient*=1.-.68*blocker;
    direct*=(1.-.72*blocker)*(1.-.44*disc);
    float sh=bodyLight(p);
    vec3 c=ambient*(.364+.636*sh)+(vec3(1.16,1.081,.937)*scatter*direct*powder)*(.89-.33*disc)*sh;
    float amt=1.-exp(-rho*stepL*(endcap/stp));
    col+=tr*c*amt;tr*=1.-amt;
  }
  // The high deck receives a much broader, softer silhouette than the near vapour.
   float highShade=bodyLight(eye+ray*min(depth,215.));
   back*=mix(vec3(.704,.808,.891),vec3(1.),.21+.79*highShade);
   float veil=(1.-smoothstep(5.81,9.51,phase))*.72;
   float amount=(1.-tr);
   vec3 splitLit=mix(skyLight,morning,.2);
   vec3 rays=col*(vec3(.64,.73,.87)+.36*pow(max(splitLit,.01),vec3(.678)));
   rays=mix(rays,splitLit*amount,veil);
   rays=mix(rays,vec3(.113,.179,.268)*amount,.026);
   gl_FragColor=vec4(rays+tr*back,1.);
 }`});
mesh("Air • light transport",new T.PlaneGeometry(2,2),hazeShader,cloudBox);
nets.traverse(o=>o.layers.set(1));
stage.children.filter(o=>o.userData.fibres).forEach(o=>o.layers.set(1));
P.tx.value=skyMix.texture;
function viewport(){
 drawCabin();
 uAir.forehead.value.copy(face.position).multiplyScalar(1/M);
 for(let k=0;k<2;k++)for(let j=0;j<3;j++)vault[k*3+j].copy(limbs[k].bits[j].position).multiplyScalar(1/M);
 cam.layers.set(0);G.setRenderTarget(RT);G.render(sc,cam);
 G.setRenderTarget(skyMix);G.render(cloudBox,flatCam);
 let c=sc.background;sc.background=null;cam.layers.set(1);G.autoClear=false;
 G.render(sc,cam);sc.background=c;G.autoClear=true;cam.layers.set(0);
}
window.reportPose=function(t){pose(t);let p=x=>[x.x,x.y,x.z].map(y=>+y.toFixed(2)),ra=x=>[...p(x),...p(x.clone().project(cam)).slice(0,2)];return {clock:t,time:+storyTime(t).toFixed(2),ik:limbs.slice(0,4).map(o=>[...o.bits.map(seg=>ra(world(seg))),ra(world(o.end))]),leg:limbs.slice(0,2).map(L=>L.bits.map(x=>Math.round(x.scale.y))),hook:ra(world(frontTip)),ag:ra(world(aTip)),bg:ra(world(bTip)),near:ra(world(bNose)),eye:ra(world(eyes[0])),Fov:+cam.fov.toFixed(2),fil:world(frontTip).distanceTo(gatheringPoint(world(aTip),world(bNose),storyTime(t))),shock:+world(aTip).y.toFixed(4)}};

// The MP4 recorder uses linear shutter accumulation *inside* the same WebGL viewport.
// Geometry, joints and optics are evaluated at the shutter times. No image warping.
if(studio){
 let layer=new T.WebGLRenderTarget(W,H,{samples:0,type:T.HalfFloatType,depthBuffer:false}),plateOut=new T.Scene();
 let u={tx:{value:layer.texture},seed:{value:0},black:{value:0}};
 let final=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,vertexShader:sv,fragmentShader:`
 uniform sampler2D tx;uniform float seed,black;varying vec2 vUv;
 float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 void main(){
   vec2 px=vec2(1./1080.,1./1920.);
   vec3 a=texture2D(tx,vUv).rgb;
   vec3 mean=(texture2D(tx,vUv+px.xy).rgb+texture2D(tx,vUv-px.xy).rgb+texture2D(tx,vUv+vec2(px.x,-px.y)).rgb+texture2D(tx,vUv+vec2(-px.x,px.y)).rgb)*.25;
   vec3 fine=clamp(a-mean,-.025,.053);
   gl_FragColor=vec4(clamp(a+fine*.166,0.,1.),1.);
   #include <colorspace_fragment>
   float g=(hash(gl_FragCoord.xy+seed)-.5)*.0177;
   gl_FragColor.rgb=(gl_FragColor.rgb+g)*(1.-black);
 }`});
 mesh("Viewing transform",new T.PlaneGeometry(2,2),final,plateOut);
 let setAdd=(on)=>{
  screen.transparent=on;screen.blending=on?T.CustomBlending:T.NoBlending;
  screen.blendEquation=T.AddEquation;screen.blendSrc=screen.blendDst=T.OneFactor;screen.needsUpdate=true
 };
 let holding=false;
 window.shutter=async(idx)=>{
  if(!holding){setAdd(true);holding=true}
  let tm=idx/FPS;
  let steps=2;
  if(idx===0||idx>570)steps=1;
  else if(idx>=503&&idx<=570)steps=6;
  else if((idx>=32&&idx<67)||(idx>=74&&idx<90)||(idx>=112&&idx<169))steps=7;
  else if((tm>16.45&&tm<18.58)||(tm>20.25&&tm<21.73))steps=7;
  else if(tm>=10.28&&tm<14.3)steps=6;
  else if((tm>7.26&&tm<10.28)||tm<1.26||(tm>3.09&&tm<4.58)||(tm>14.24&&tm<16.6)||(tm>18.24&&tm<20.31)||(tm>22.48&&tm<23.42))steps=4;
  let aperture=.456-.098*bell(tm,1.808,.271)-.109*bell(tm,17.244,.38)-.143*bell(tm,20.502,.142);
  // The sudden dip crosses hundreds of pixels in one exposure. Sample actual
  // camera transforms more densely here, using a shorter daylight exposure.
  if(idx>=113&&idx<137){
   const s=[9,9,11,13,17,23,31,37,45,57,61,57,47,41,43,53,57,43,31,23,17,13,11,9];
   steps=s[idx-113];
   aperture*=1-.58*ss(4.79,5.079,tm)*(1-ss(5.38,5.65,tm));
  }
  G.setRenderTarget(layer);G.setClearColor(0x000000,0);G.clear(true,false,false);
  P.wt.value=1/steps;
  for(let j=0;j<steps;j++){
   let ti=tm+aperture*((j+.5)/steps-.5)/FPS;
   cloudJitter.value=(j+.5)/steps;pose(ti);
   if(steps>1){
    // Stratify subpixel positions to resolve guard hairs and oblique thread highlights.
    let ix=(j*([1,1,1,2,3,2,5,3][steps]||Math.round(steps*.618034)))%steps;
    cam.projectionMatrix.elements[8]+=1.47*((ix+.5)/steps-.5)/W;
    cam.projectionMatrix.elements[9]+=1.47*((j+.5)/steps-.5)/H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   }
   viewport();
   G.autoClear=false;G.setRenderTarget(layer);G.render(cinema,flatCam);G.autoClear=true;if(steps>8 && (j+1)%6===0 && j<steps-1){G.getContext().flush();if(window.pauseInShutter)await window.pauseInShutter();}
  }
  u.seed.value=idx%47;u.black.value=idx>=571?1:0;
  G.setRenderTarget(null);G.render(plateOut,flatCam);
  return steps
 }
}

// Verify all moving bodies and emitted line vertices, with full precision in layout space.
window.motionAudit=function(){
 let data=[],geom=new Set(),maxCount=0;
 let checkArray=(q,len,name)=>{for(let j=0;j<len;j++)if(!Number.isFinite(q[j]))throw Error(name+' #'+j+' frame '+data.length)};
 for(let j=0;j<576;j++){
   pose(j/24);sc.updateMatrixWorld(true);
   sc.traverse(o=>{
    if(!o.visible)return;
    checkArray(o.matrixWorld.elements,16,o.name||'transform');
    const geo=o.geometry;
    if(!geo)return;
    const pt=geo.attributes.position;
    if(!pt||geom.has(geo))return;
    if(pt.usage!==T.DynamicDrawUsage)geom.add(geo);
    if(o===snagField.object){
      maxCount=Math.max(maxCount,geo.drawRange.count/6);
      for(let [key,val] of Object.entries(geo.attributes)){
        checkArray(val.array,geo.drawRange.count*2*val.itemSize/3,'snare '+key)
      }
    }else checkArray(pt.array,pt.array.length,o.name||'object');
   });
   const h=world(frontTip),a=world(aTip),b=world(bTip),n=world(bNose);
   const y0=wingA.position.y,z0=wingA.rotation.z;
   const hp=h.clone().project(cam),bp=b.clone().project(cam),np=n.clone().project(cam);
   const px=v0=>[(1+v0.x)*540,(1-v0.y)*960];
   const wrist=world(fore.end);
   data.push({f:j,zoom:paneZoom.value,phone:paneEye.value.toArray(),drop:paneDown.value,face:face.position.toArray(),measured:{pins:snagField.witness.pins,wraps:snagField.witness.wraps,loose:snagField.witness.loose,join:snagField.witness.mouth,nearLength:snagField.witness.branchLength},a:a.toArray(),b:b.toArray(),h:h.toArray(),n:n.toArray(),p:px(hp),q:px(np),g:px(bp),ha:h.distanceTo(a),hb:h.distanceTo(b),hn:h.distanceTo(n),rclose:snareNode.distanceTo(h),angle:z0,cabinAngle:A.rotation.z,wingY:y0,fov:cam.fov})
 }
 return {data,geometries:geom.size,maxCount};
};

// Joint-space verification with the same pose function as the viewport.
window.testLimbs=function(){
 let values=legSpan.map((L)=>({err:0,step:0,at:0,top:0,when:0}));
 let last;
 for(let j=0;j<576;j++){
   pose(j/24);let q=[];
   for(const [id,leg] of limbs.entries()){
     const bone=leg.bits.map(b=>b.position.clone());bone.push(leg.end.localToWorld(v(2.48*leg.s,11,0)));
     const r=values[id],def=legSpan[id];q.push(bone);
     for(let w=0;w<3;w++)r.err=Math.max(r.err,abs(bone[w].distanceTo(bone[w+1])-def[w]));
     if(last)for(let w=0;w<=3;w++){
        const d=bone[w].distanceTo(last[id][w]);
        if(d>r.step){r.step=d;r.at=j;r.joint=w}
        if(w==3&&d>r.top){r.top=d;r.when=j}
     }
   }
   last=q;
 }
 return values
};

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
async function init(){await Promise.all(loadedMaps.map(tex=>tex.image.decode()));draw(0);window.ready=true}
if(loadedMaps.every(z=>z.image))init();else {const waiter=setInterval(()=>{if(loadedMaps.every(z=>z.image)){clearInterval(waiter);init()}},30)}
