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
