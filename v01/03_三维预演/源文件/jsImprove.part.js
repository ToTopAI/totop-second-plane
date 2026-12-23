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
