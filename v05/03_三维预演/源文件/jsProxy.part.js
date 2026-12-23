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
