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