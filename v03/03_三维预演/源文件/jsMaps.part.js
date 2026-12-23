// Physical material families. All space, shell and camera controls are in metres.
const cueU={value:0},strandU={value:0},flashU={value:0},mistU={value:0},morning={value:v(-.64,.735,-.24).normalize()};
function atlasUV(o,calculate){
 let g=o.geometry,attr=g.attributes.position;let U=new Float32Array(attr.count*2);for(let j=0;j<attr.count;j++){
 let x=v().fromBufferAttribute(attr,j),p=calculate(x,j,g.attributes.uv);U[j*2]=p[0];U[j*2+1]=p[1]
 }g.setAttribute("uv",new T.BufferAttribute(U,2));return o
}
function painted(label,tex,type,base=1){
 let mat=new T.ShaderMaterial({uniforms:{brow:{value:brow},air:{value:nearJet},tex:{value:tex},sky:{value:sky},tile:{value:cuticle},tick:cueU,sun:morning,bright:{value:base},mist:mistU},
 side:T.DoubleSide,defines:{KIND:type},vertexShader:`
 varying vec3 norm,pt,wpos,pp; varying vec2 tc;
 void main(){
 vec4 a=modelViewMatrix*vec4(position,1.);
 wpos=(modelMatrix*vec4(position,1.)).xyz;norm=normalize(normalMatrix*normal);pt=a.xyz;pp=position;tc=uv;gl_Position=projectionMatrix*a;
 }`,
 fragmentShader:`
 varying vec3 norm,pt,wpos,pp; varying vec2 tc;
 uniform sampler2D tex,sky,tile,air,brow;uniform mat4 modelMatrix;uniform float tick,bright,mist;uniform vec3 sun;
 vec3 attenuate(vec3 c,float w){float d=length(pt);float r=1.-exp(-d*d*.0000036*w);return mix(c,vec3(.087,.175,.285),r*.811);}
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
 float nearM=smoothstep(16.,19.,tick);
 c+=vec3(1.,.87,.638)*smoothstep(.01,.28,micron)*(.096+.52*light)*(.13+.82*nearM)*(.62+.38*top);
 c*=.617+.316*top;
 float fluke=length((atlas-vec2(836.+(which-.5)*343.,421.))/vec2(121.,126.));
 c*=.58+.42*smoothstep(.15,.94,fluke);
 c+=suncol*(.07+.5*ledge)*pow(max(0.,dot(N,normalize(vec3(-.801,.551,.25)))),13.)*(.27+3.51*micron);
 float layer=smoothstep(6.1,9.3,tick)*(1.-smoothstep(14.,18.,tick));
 c*=mix(vec3(1.),vec3(.433,.565,.714),layer);
 c=attenuate(c*bright,.351);
 #elif KIND==3
 // Window and carapace reflections on a black, convex cornea.
 // Optical layer, in angular world space. The two front views differ by their actual eye positions.
 vec3 halfEye=normalize((modelMatrix*vec4(0.,0.,0.,1.)).xyz-vec3(-2.63,-2.43,-3.78));
 vec3 sampleSky=texture2D(sky,vec2(.5+worldRef.x*.452,.435+worldRef.y*.558)).rgb;
 float far=pow(1.0-max(0.,dot(N,V)),3.55);
 float closeUp=smoothstep(18.28,19.92,tick);
 vec3 normalAim=normalize(-halfEye);
 vec3 ns=normalize(cross(vec3(0.,1.,0.),normalAim)),nt=cross(normalAim,ns);
 float lon=atan(dot(worldRef,ns),dot(worldRef,normalAim));
 float lat=asin(clamp(dot(worldRef,nt),-1.,1.));
 float djet=length((modelMatrix*vec4(0.,0.,0.,1.)).xyz-vec3(-2.63,-2.43,-3.78));
 float mag=clamp(.25+.0074*djet,.325,.89);
 vec2 eq=vec2(lon,lat);vec2 uvAir=vec2(.515,.5)+mag*mat2(.988,.16,-.16,.988)*eq*vec2(1.,1.78);
 float mask=smoothstep(0.,.182,min(uvAir.x,1.-uvAir.x))*smoothstep(.0,.164,min(uvAir.y,1.-uvAir.y));
 vec3 reflected=texture2D(air,uvAir).rgb;
 float gain=.106+.347*smoothstep(18.67,19.84,tick);
 vec2 frontPix=tc*vec2(1672.,941.);
 float majorEye=1.-smoothstep(.1,5.,length(frontPix-pp.xy*72.-vec2(735.,619.)));
 float rightEye=1.-smoothstep(.1,5.,length(frontPix-pp.xy*72.-vec2(938.,619.)));
 float observe=.036+.964*majorEye+.237*rightEye;
 float vis=mask*smoothstep(17.64,19.26,tick)*observe;
 vec3 loss=sampleSky*(.018+.32*smoothstep(-.17,.62,N.y)+.35*far);
 loss=mix(loss,loss*.222+reflected*gain,vis);
 float caustic=smoothstep(9.03,10.44,tick)*(1.-smoothstep(12.81,13.53,tick));
 float pin=pow(max(.0,dot(worldRef,normalize(vec3(-.68,.76,.28)))),169.)*(1.+caustic*1.86);
 pin+=.84*caustic*pow(max(.0,dot(worldRef,normalize(vec3(-.487,.736,.541)))),122.);
 float flare=pow(max(.0,dot(worldRef,normalize(vec3(-.60,.69,.5)))),43.);
 float fleck=pow(max(.0,dot(worldRef,normalize(vec3(-.60,.8,.016)))),1270.);
 c=vec3(.0016,.0025,.0053)+loss+.179*albedo+suncol*(2.2*pin+.114*flare+1.07*fleck)+edge*vec3(.006,.026,.04);
 vec2 ball=vec2(.497,.502)+pp.xy*.262;
 vec3 dust=texture2D(brow,ball).rgb;
 vec3 adjacent=.5*texture2D(brow,ball+vec2(.0037,.0014)).rgb+.5*texture2D(brow,ball-vec2(.0037,.0014)).rgb;
 c+=clamp((dust-adjacent)*.149,-.033,.083)*(.26+.71*majorEye);
 c+=dust*.056*majorEye;
c=attenuate(c,.24);
 #elif KIND==4
 // Aircraft livery / wing skin. Sparse metal grazing glints.
 float weather=smoothstep(2.7,5.3,tick)-.57*smoothstep(6.9,9.74,tick);
 float facing=max(.0,dot(N,normalize(vec3(.44,-.38,.85))));
 float shadow=smoothstep(6.,9.85,tick)*(1.-smoothstep(12.84,14.6,tick));
 vec3 grade=vec3(.98,.984,1.004)*(1.-vec3(.256,.204,.138)*shadow);
 c*=grade*(.741+.278*light+.07*weather+.069*edge);
 c+=env*(.026+.23*edge)*(.68+.4*facing)+suncol*(.12*pow(spec,26.)+.027*light);
 c=attenuate(c,1.17);
 #elif KIND==5
 // Near wing with anisotropic sheen, changing cloud reflections and two passing shadows.
 float high=smoothstep(6.22,9.91,tick)*(1.-smoothstep(12.61,14.26,tick));
 float sh=smoothstep(14.64,16.72,tick)*(1.-smoothstep(18.,19.78,tick));
 float x=(pp.x-5.)-.46*pp.z;
 float shadow=.45*high*smoothstep(-1.5,2.,x+1.*(tick-8.2))+sh*smoothstep(-1.4,1.96,x-4.+7.*sh);
 float shine=exp(-pow((x+.77+.34*sin(tick*.91)+.38*pp.z)*1.91,2.))*1.73;
 float clawTrace=exp(-pow(((pp.x-4.59)-.781*(pp.z+1.98)-.882*(tick-16.15))*2.62,2.))*smoothstep(15.22,16.14,tick)*(1.-smoothstep(17.15,17.84,tick));
 float trace=.72*exp(-12.*abs(pp.z+1.73+.79*(pp.x-5.16))-.74*abs(pp.x-5.16))+.7*exp(-16.*abs(pp.z+1.73-.76*(pp.x-5.16))-2.33*abs(pp.x-5.16));
 c=.61*c+.32*env*(.52+edge)+suncol*(.047+shine*.165)+suncol*pow(spec,15.)*.98;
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
 c=attenuate(c*bright,.69);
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
let fangTip=painted('Dark fang',cuticle,6,.296);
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
