
// View ray through a wind-driven three-dimensional bank. The integral stops at the
// measured surface of the wing, claw or spider. No animated reveal on the creature.
const cloudBox=new T.Scene();
const skyMix=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthBuffer:true});
const uAir={colorBuffer:{value:RT.texture},distanceBuffer:{value:RT.depthTexture},camW:{value:cam.matrixWorld},
 camInv:{value:cam.projectionMatrixInverse},ambientMap:{value:sky},volume:{value:noiseGrid},phase:cueU,grain:cloudJitter};
const hazeShader=new T.ShaderMaterial({uniforms:uAir,depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,vertexShader:sv,
 fragmentShader:`
 precision highp sampler3D;
 varying vec2 vUv;
 uniform sampler2D colorBuffer,distanceBuffer,ambientMap;
 uniform sampler3D volume;
 uniform mat4 camW,camInv;
 uniform float phase,grain;
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float snoise(vec3 a){return texture(volume,a).r-.5;}
 float rand2(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 const vec3 sunDir=vec3(-.794,.535,-.286);
 float tm,opening;
 vec3 windSpeed;
 float density(vec3 p,bool lightProbe){
  float d=-p.z;
  if(d<28.0||d>259.0||p.y< -26.)return 0.;
  vec3 xyz=p+windSpeed;
  vec3 s=xyz/vec3(101.,91.,112.);
  float n=snoise(s+vec3(.021,.184,.188));
  n=n*.77+.25*snoise(s.zxy*2.493+vec3(.31,.117,.294));
  if(!lightProbe)n+=.116*snoise(s.yzx*6.172+n*.074)+.064*snoise(14.5*s)+.029*snoise(35.*s.zxy);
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
  float eye=exp(-sq((p.x-.132*d)/(.178*d))-sq((p.y-.431*d)/(.155*d)));
  float clear=smoothstep(8.88,10.72,phase)*eye;
  float inner=smoothstep(6.319,6.952,phase)*sat(1.22*exp(-sq((p.x-.307*d)/(.273*d))-sq((p.y-.238*d)/(.359*d))));
  float pocket=smoothstep(6.25,6.99,phase)*smoothstep(.12,.33,p.x/d)*(1.-smoothstep(.296,.537,p.y/d)); 
  inner=max(inner,pocket);
  float back=smoothstep(186.,221.,d)*(1.-smoothstep(233.,260.,d))*smoothstep(.045,.307,p.y/d);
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
  float shadowWisp=smoothstep(11.18,12.52,phase)*(1.-smoothstep(13.76,14.41,phase))*smoothstep(.09,.219,p.x/d)*smoothstep(102.,164.,d)*smoothstep(.168,.394,p.y/d)*smoothstep(-.26,.16,n);
  return ((.157*cloud+.082*cap+.008*veil)*(1.-.98*clear)*(1.-.997*inner)+.052*shadowWisp+(.056*narrow+.073*wall)*(1.-.43*fringe)+.034*softRim*(1.-gap*corona*.972)+.071*west*(1.-gap*.946)+.042*breast*plume)*sat(1.-smoothstep(13.27,16.18,phase));
 }
 void main(){
  vec2 uv=vUv;
  float raw=texture2D(distanceBuffer,uv).r;
  gl_FragDepth=raw;
  float depth=.075/(1.00002143-raw);
  vec3 back=texture2D(colorBuffer,uv).rgb;
  vec3 v=(camInv*vec4(uv*2.-1.,-1.,1.)).xyz;
  vec3 ray=mat3(camW)*(v/(-v.z));
  vec3 eye=camW[3].xyz;
  if(depth<36.||phase>=16.18||ray.y<-.47){gl_FragColor=vec4(back,1.);return;}
  tm=phase-6.617;
  float run=clamp(tm,-3.8,7.);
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
    vec3 c=ambient+(vec3(1.14,1.067,.984)*scatter*direct*powder)*(.89-.33*disc);
    float amt=1.-exp(-rho*stepL*(endcap/stp));
    col+=tr*c*amt;tr*=1.-amt;
  }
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
 cam.layers.set(0);G.setRenderTarget(RT);G.render(sc,cam);
 G.setRenderTarget(skyMix);G.render(cloudBox,flatCam);
 let c=sc.background;sc.background=null;cam.layers.set(1);G.autoClear=false;
 G.render(sc,cam);sc.background=c;G.autoClear=true;cam.layers.set(0);
}