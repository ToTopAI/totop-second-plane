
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