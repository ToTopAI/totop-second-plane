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
