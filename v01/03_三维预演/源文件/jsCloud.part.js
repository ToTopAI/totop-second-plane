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
let noiseGrid=volumeField(),banks=[],weather=group("Weather • scattering volumes",sc);
const volFrag=`
precision highp sampler3D;
varying vec2 q; uniform sampler3D field; uniform float timer,density,offset,brightness;uniform vec3 eye;
float fog(vec3 p){
 vec3 a=p*vec3(.63,.59,.4)+vec3(offset-.009*timer, .44+.007*timer, .1-.006*timer);
 float n=texture(field,a).r*.60+texture(field,a*2.39).r*.26+texture(field,a*5.69).r*.14;
 float d=dot(p,p);
 return smoothstep(.417,.689,n+.149-.46*d)*.66;
}
void main(){
 vec2 u=q*2.-1.;if(dot(u,u)>1.1)discard;
 float o=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec4 cloud=vec4(0.);
 for(int i=0;i<15;i++){
  float z=1.-(float(i)+o)*.132;
  vec3 pt=vec3(u+(eye.xy-u*.18)*z,z);
  float a=fog(pt);if(a<.009)continue;
  float d=fog(pt+vec3(-.085,.124,-.07));
  float rim=clamp((a-d)*1.68+.31+.58*pt.y-.23*z,0.,1.);
  vec3 c=mix(vec3(.024,.116,.246),vec3(.97,1.02,1.07),rim);
  c*=brightness*(.77+.23*rim);
  float alpha=1.-exp(-density*a);
  cloud+=vec4(c*alpha,alpha)*(1.-cloud.a);
  if(cloud.a>.989)break;
 }
 if(cloud.a<.003)discard;gl_FragColor=vec4(cloud.rgb/max(cloud.a,.001),cloud.a);
}`;
function cloud(n,center,scale,op,vel,br,occlude=0){
 let mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{field:{value:noiseGrid},timer:{value:0},density:{value:op},brightness:{value:br},offset:{value:rnd()},eye:{value:v(0,.02,0)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:volFrag});
 let m=mesh(n,new T.PlaneGeometry(...scale),mat,weather,center);m.renderOrder=occlude?7:1;banks.push({m,origin:vec(center),op,vel:vec(vel),br,occlude});return m}
cloud('B • fast crossing',[9,-6,-63],[74,46],1.32,[10,-2.65,0],1.1,1)
cloud('Ragged edge',[-22,-12,-39],[49,21],.45,[-7.5,-2.6,.12],1.07,1)
cloud('Cheek mist',[8,43,-139],[126,19],.048,[-.91,-.655,0],.83,5)
cloud('Spindrift',[9,59,-133],[118,27],.111,[4.3,-.12,0],.75,5)
cloud('Left fringe',[-83,20,-104],[126,39],.105,[2.56,-.34,0],1.09,5)
cloud('Right shoulder',[75,4,-145],[96,98],.63,[-.56,.51,0],.98)
cloud('Left shoulder',[-126,-27,-235],[139,178],.65,[.91,-.4,.2],1.12)
cloud('Outer shade',[115,95,-283],[161,162],1.24,[.18,-.31,0],.84)
cloud('Mid-high',[-3,106,-156],[240,99],1.72,[.77,-1.55,0],.89,2)
cloud('High right',[55,101,-118],[97,66],.68,[-.64,-1.26,0],.88,2)
cloud('Raking vapour',[-44,59,-137],[97,34],.57,[2,.39,0],.76,2)
cloud('Tongue',[11,6,-78],[100,18],.069,[3.48,1.49,0],1.0,3)
cloud('Fray near the face',[-103,-18.5,-49],[87,12],.083,[5.1,.33,.08],.97,4)
cloud('Lower left',[-98,-81,-115],[145,100],.46,[1.27,.52,0],.99)
cloud('Lower right',[126,-104,-166],[135,90],.98,[-1.82,.23,0],1.04)
cloud('Drag beneath wing',[-27,-62,-76],[100,34],.12,[2.12,1.15,1.14],.93,4)
function wind(t){
 for(let z of banks){
  let {m,origin,op,vel,br,occlude}=z,u=m.material.uniforms;m.position.copy(origin).addScaledVector(vel,t);
  let vis=1;
  if(occlude===1)vis=1.-ss(.52,2.51,t);
  if(occlude===2){vis=.055+.9*ss(5.6,7.41,t)-.914*ss(7.8,10.24,t);m.position.y+=7*ss(7.2,10.91,t);m.position.x+=Math.sign(origin.x||1)*42*ss(7.4,11,t)}
  if(occlude===3)vis=.73*ss(6,9,t)*(1-ss(12,15.22,t));
  if(occlude===5)vis=ss(7.91,9.64,t)*(1-ss(12.27,14.73,t));
  if(occlude===4)vis=ss(11.26,14.52,t)*(1-.89*ss(16.3,19.03,t));
  m.visible=vis*op>.003;u.timer.value=t;u.density.value=op*vis;u.brightness.value=br*(1-.27*ss(6.83,10,t));
 }
}
