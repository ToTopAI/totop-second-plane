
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
