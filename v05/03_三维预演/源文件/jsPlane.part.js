const bone=std("Cloud white ceramic",0xe8f0f4,.35,.24,{side:T.DoubleSide}),al=std("7075 silver",0xadbfcf,.36,.34,{side:T.DoubleSide}),edge=std("Machined bevels",0x8098ab,.4,.32,{side:T.DoubleSide}),tire=std("Deep turbine",0x122133,.38,.43,{side:T.DoubleSide}),
 tint=std("Ceramic glass",0x172b3e,.15,.4,{side:T.DoubleSide}),vein=std('Dry thread',0xfff5dd,.32,.12,{emissive:0x8c9081,emissiveIntensity:.45,side:T.DoubleSide}),shard=flat(0xfff4d8,{transparent:true,opacity:.77,depthWrite:false}),lineDark=new T.LineBasicMaterial({color:0x24334b,transparent:true,opacity:.51,depthWrite:false}),
 wire=new T.LineBasicMaterial({color:0xe8f8ff,transparent:true,opacity:.68,depthWrite:false});
const A=group('A | Silver leading edge',stage),B=group('B | Trapped narrowbody',stage);
let wingA=group('A • Flex',A,[-4,-3.55,-4.36]);function wingPt(x,q,h=0){let span=4.4-.065*x,y=.055*x+.18*sin(q*pi)-.12*(1-q);return v(x,y+h,(-.232*x+span*(q-.32)))}
let wingMetal=lattice('A • Spar / metal shell',wingA,alu,92,58,(u,vv)=>wingPt(14*u,vv),true);
atlasUV(wingMetal,(p,i,uv)=>[p.x/7.64+.17,1.-uv.getX(i)*1.15]);
 for(let d of [0,1])lattice('A • lower chamfer',wingA,edge,36,4,(u,k)=>wingPt(14*u,d,(.04+.11*cos(u*pi*.5))*(-k)).add(v(0,0,(d===1?1:-1)*.038*sin(k*pi))));
let joins=[],riv=[];for(let q of [.08,.24,.53,.55,.78,.945]){
 joins.push(Array.from({length:31},(_,i)=>wingPt(i*.46,q,.003)));
 for(let x=.4;x<11;x+=.144)riv.push(stone('r',wingA,edge,wingPt(x,q+.016,.005),[.013,.007,.013],0))}
for(let x of [.5,1.65,2.85,4.1,5.46,6.85,8.2,9.44,11])joins.push(Array.from({length:20},(_,i)=>wingPt(x,i/20,.005)));
fusion('A • flush rivets',wingA,riv,edge);lineObj("A • access panels",wingA,joins,lineDark);
// Flush inspection hatch follows the local curvature of the wing. Subtle fasteners give scale.
{
 const port=(r,u,y=.0038)=>wingPt(4.487+.103*r*cos(u),.65+.040*r*sin(u),y);
 const path=r=>Array.from({length:73},(_,i)=>port(r,TAU*i/72));
 const rim=new T.LineBasicMaterial({color:0x394453,transparent:true,opacity:.646});
 lineObj('A • oval hatch seam',wingA,[path(1),path(1.06)],rim);
 let bolts=[];for(let j=0;j<10;j++)bolts.push(stone('A • countersunk fastener',wingA,edge,port(.83,TAU*j/10),[.0072,.0029,.0078],1));
 fusion('A • inspection fasteners',wingA,bolts,edge)
}

// A bundle of capture silk breaks up into tacky, individual strands at the wing.
let aTip=group("A | tension socket",wingA,wingPt(5.16,.185,.083));
let knotAG=group('A | crossing',wingA);
let knotMat=new T.LineBasicMaterial({color:0xe6e5e0,transparent:true,opacity:.131,depthWrite:false});
let knotDark=new T.LineBasicMaterial({color:0x2c3540,transparent:true,opacity:.116,depthWrite:false});
let knotFine=new T.LineBasicMaterial({color:0xf8f4ed,transparent:true,opacity:.089,depthWrite:false});
let knotLight=new T.LineBasicMaterial({color:0xfff6df,transparent:true,opacity:.224,depthWrite:false});
let savedSeed=seed;
function attachment(){
 const threads=[[],[],[],[]];
 for(let n=0;n<272;n++){
  let tilt=n<196,x0=5.16+r3(-.124,.124),q0=.185+r3(-.038,.038),bh=tilt?.015:.057;
  let knot=rnd(),loose=knot<.29,tuft=rnd()<.11;
  let v1=tilt?r3(-14.5,-3.4):r3(2.1,5.64),v2=tilt?r3(-10.7,-4.38):r3(2.55,5.13);
  let s0=tilt?r3(-1.48,-.81):r3(.39,1.14),s1=tilt?r3(1.1,2.36):r3(-.76,-.33);
  if(loose){s0*=r3(.65,1.73);s1*=r3(.72,1.56)}
  let d0=tilt?s0/v1:r3(.13,.38),d1=Math.min(q0,s1/v2),y1=r3(-.013,.011);
  let ht=loose?r3(.042,.227):r3(.008,.045),phase=r3(.01,2*pi),osc=r3(.46,1.47),sleek=r3(.1,.97);
  let arr=[],sh=[];
  for(let j=-24;j<=24;j++){
   let t=j/24,u=abs(t),k=t<0?d0:-d1,f=t<0?s0:s1;
   let spread=sin(u*pi),x=x0+u*f+spread*(.024*cos(phase+3*u)+.017*sin(phase+9*u));
   let q=cl(q0+k*u+spread*(y1+.006*sin(phase+t*6*osc))+(tilt?.032:0)*u*u,0,.89);
   let lift=.003+(bh+.011*sin(phase+6*u))*(1.-u)+ht*spread*(.23+sleek)+.003*spread*sin(phase+23*t*osc);
   if(tuft&&abs(t)>.78)lift+=.074*ss(.77,1.,u);
   arr.push(wingPt(x,q,lift));
   if(n%2===0)sh.push(wingPt(x+lift*.71,q+.125*lift,.0035))
  }
  threads[loose?1:n%8===0?2:0].push(arr);if(sh.length)threads[3].push(sh);
 }
 for(let i=0;i<104;i++){
  let a=r3(.03,.53),b=r3(-1.9,1.51),c=r3(.1,.61),d=r3(-.32,.39),ht=r3(.013,.211),l=[];
  for(let j=0;j<=31;j++){
   let t=j/31,linkT=i%3?.185:c,jx=lerp(5.16+b,5.16+d,t),jq=lerp(a,linkT,t);
   l.push(wingPt(jx+.04*sin(pi*t),jq,.006+.025*t+ht*sin(t*pi)*(.7+.2*sin(t*7+a*4))))
  }threads[1].push(l)
 }
 for(let n=0;n<67;n++){
  let dx=r3(-.062,.062),dz=r3(-.018,.018),fr=r3(.73,1.06),lx=r3(-.56,-.35),rx=r3(.29,.61),rh=r3(.25,.39);
  let path=[],occ=[];
  for(let j=0;j<=30;j++){
   let t=j/30,x=5.16+dx+lerp(lx,rx,t),q=cl(lerp(.008,rh,t)+dz+.015*sin(13*t+n*.07)),y=.013+fr*.089*sin(t*pi);
   path.push(wingPt(x,q,y));if(n%3===0)occ.push(wingPt(x+.045,q+.031,.0051))
  }
  threads[n%3===0?2:0].push(path);if(occ.length)threads[3].push(occ);
 }
 let names=['A • pull fibres','A • detached wisps','A • fibril highlights','A • contact shadows'],mats=[knotMat,knotFine,knotLight,knotDark];
 for(let i of [3,0,1,2]){let o=lineObj(names[i],knotAG,threads[i],mats[i]);o.renderOrder=i===3?1:2+i}
}
attachment();
seed=savedSeed;
// Aircraft B. Horizontal stations are measured in the high-resolution livery study.
// Points are registered to a reference camera at 89 m. Depth is explicit for all parts.
const D0=89,AUX=.02472,CEN=535;
function jetP(x,y,d) {
 let r=1-d/D0;return v((x-743)*AUX*r,(CEN-y)*AUX*r+17*d/D0,d)
}
function jetUV(p){
 let r=1-p.z/D0;return [cl((743+p.x/AUX/r)/1536,.01,.986),cl(1-(CEN-(p.y-17*p.z/D0)/AUX/r)/1024,.012,.986)]
}
const Bwing=[],jetPose=group('B • airframe',B);
function jetPatch(n,parent,l,w,fn,origin=v(),flip=false,closed=true){
 let z=lattice(n,parent,planeMat,l,w,(u,t,k,j)=>vec(fn(u,t,k,j)).sub(origin),flip,closed)
 return atlasUV(z,x=>jetUV(x.add(origin)))
}
let hullLoft=[[-33,13,2],[-28,3,26],[-20,0,37],[0,0,50],[28,-5,61],[60,-13,76],[95,-21,89],[130,-30,97],[182,-39,107],[245,-49,110],[311,-54,111],[373,-56,111],[440,-53,113],[497,-47,112],[551,-41,110],[610,-36,108],[675,-35,103],[745,-29,95],[801,-28,91],[857,-25,86],[902,-20,75],[952,-18,59],[1006,-11,40],[1049,-8,24],[1070,-9,13],[1083,-8,.5]];
function tubeLoc(t,a){
 let [d,c,r]=section(hullLoft,t),w=c+r*Math.sin(a),z=14.3-.02635*d+Math.cos(a)*r*.0316;
 return jetP(141+.82*d+.573*w,925-.573*d+.82*w,z)
}
jetPatch("B • contoured fuselage",jetPose,170,68,(t,u)=>tubeLoc(t,TAU*u),v(),false,true);
let foilData=[
 [[43,416,430,-11],[54,415,437,-10.8],[94,426,458,-10.06],[165,442,488,-8.8],[253,466,523,-6.93],[325,479,557,-5.35],[399,496,591,-4.17],[496,515,632,-2.7]],
 [[567,599,681,-.11],[620,588,666,.46],[742,572,642,1.31],[845,553,621,2.39],[994,538,593,3.88],[1095,529,571,5.11],[1215,511,548,6.39],[1345,502,525,7.42],[1426,491,509,8.36],[1461,485,502,8.81]]
];
let sockets=[jetP(422,557,-4.05),jetP(630,625,.51)];
function airfoil(slot,x,w=0,z=0){
 let [_,u,l,d]=xsec(foilData[slot],x);
 return jetP(x,(u+l)*.5+(l-u)*.5*Math.sin(w),d+.25*cos(w)+z).sub(sockets[slot])
}
function stay(slot,x,u=0){return Bwing[slot].localToWorld(airfoil(slot,x,u,.045))}
let jetJoins=new T.LineBasicMaterial({color:0x465666,transparent:true,opacity:.45});
for(let slot of [0,1]){
 let groupPos=sockets[slot],g=group(slot?'B • load wing':'B • port wing',jetPose,groupPos);Bwing.push(g);
 jetPatch('B • swept wing',g,86,26,(u,a)=>{
  let [x,hi,lo,d]=section(foilData[slot],u);
  return jetP(x,lerp(hi,lo,.5+.49*sin(a*TAU)),d+.25*cos(a*TAU));
 },groupPos);
 let pol=slot?[[492,1440,1474,8.75],[470,1458,1483,8.67],[428,1480,1499,8.44],[393,1501,1511,8.37],[387,1509,1512,8.26]]:
 [[427,36,67,-11.02],[409,35,59,-11.12],[386,41,57,-11.21],[352,55,62,-11.49],[345,62,66,-11.52]];
 jetPatch('B • turned winglet',g,22,15,(u,a)=>{
  let [y,x1,x2,d]=section(pol,u);
  return jetP(lerp(x1,x2,.5+.49*sin(a*TAU)),y,d+.15*cos(a*TAU))
 },groupPos);
 let nac=slot?[726,742,44.8,50.8,4.65]:[181,636,39.4,43.5,-6.92];
 let [x0,y0,m,h0,d0]=nac;
 let engine=group(slot?'B • right turbofan':'B • left turbofan',g);
 const prof=[[0,.94,0],[.08,1.025,-.35],[.42,1.051,-1.32],[.68,1,-2.58],[1,.86,-3.21]];
 function fanLoc(f,a,l=0){
   let [q,r,d]=section(prof,f);
   return jetP(x0+q*72+r*m*cos(a),y0-q*71+r*h0*sin(a),d0+d+l)
 }
 jetPatch('B • nacelle shell',engine,30,44,(t,u)=>fanLoc(t,TAU*u),groupPos);
 jetPatch('B • fan face',engine,13,44,(t,u)=>jetP(x0+t*m*.946*cos(u*TAU),y0+t*h0*.946*sin(u*TAU),d0+.14*t*t),groupPos)
 jetPatch('B • pylon',engine,11,17,(t,u)=>{
 let x=x0+63+17*t,y=y0-56-66*t;return jetP(x+(14+9*t)*sin(u*TAU),y+(1.-t)*14*cos(u*TAU),d0-2.36+.31*cos(u*TAU))
 },groupPos)
}
function tailPatch(name,data,normal=1){return jetPatch(name,jetPose,34,17,(u,a)=>{
  let [y,l,r,d]=section(data,u),h=lerp(l,r,.5+.48*sin(a*TAU));
  return normal===1?jetP(h,y,d+.155*cos(TAU*a)):jetP(y,h,d+.155*cos(TAU*a))})}
tailPatch('B • vertical fin',[[352,832,958,-8.45],[286,876,970,-9.56],[213,902,977,-10.65],[128,927,985,-11.37],[49,953,995,-12],[31,963,998,-12.36],[26,984,997,-12.68]]);
tailPatch('B • stabilizer L',[[762,260,264,-13.9],[780,260,275,-13.6],[880,290,321,-12.8],[910,300,344,-11.77]],0)
tailPatch('B • stabilizer R',[[953,319,359,-10.24],[1032,312,331,-9.39],[1174,288,297,-8.22],[1239,275,278,-7.41]],0)
let bTip=group("B | silk grip",Bwing[1],airfoil(1,1166,-.32,.046)),bNose=group("B | tether",jetPose,jetP(132,943,15.31));
let extra=new T.LineBasicMaterial({color:0xd3dde5,transparent:true,depthWrite:false,opacity:.214});
let wraps=[];
for(let i=0;i<62;i++){
 let k=i%3,t=[.185,.407,.628][k]+r3(-.086,.071),sl=r3(-.064,.061),bend=r3(-.006,.063);
 let line=[];for(let j=0;j<=60;j++){
 let a=TAU*j/60,p=tubeLoc(t+sl*sin(a)+bend*cos(a),a);
 p.z+=r3(.032,.089)+.19*sin(a*3+i*.3);line.push(p)
 }
 wraps.push(line)
}
lineObj("B • gossamer outer layer",jetPose,wraps,extra);

let wrapSave=seed;seed=227947;
let froth=[],rays=[],darkwraps=[];
for(let pair of [[1,1105,43],[1,1284,30],[1,939,26],[0,226,24]]){
 let [side,center,count]=pair,wisps=[],shadows=[],air=Bwing[side];
 for(let n=0;n<count;n++){
  let bias=r3(-35,37),skew=r3(-51,63),y=r3(.1,.33),ar=r3(1.44,2.88),wi=[],sh=[];
  for(let j=0;j<=34;j++){
   let a=TAU*j/34,x=center+bias+skew*sin(a*1.11)+9*cos(a);
   let p=airfoil(side,x,a,y*cos(a));p.y-=.071*sin(a);
   sh.push(airfoil(side,x+3.6,a,.009));
   wi.push(p)
  }
  wisps.push(wi);if(n%2===1)shadows.push(sh);
 }
 lineObj("B • wraps / splay",air,wisps,new T.LineBasicMaterial({color:0xfff7e0,transparent:true,opacity:.218,depthWrite:false}));
 lineObj("B • wraps / contact",air,shadows,new T.LineBasicMaterial({color:0x22252d,transparent:true,opacity:.116,depthWrite:false}))
}
function bendStrand(a,b,ma,sag=.4,bow=.2,am=.011,ct=26){
 let h=r3(0,8),cc=r3(-.77,1.2),row=[];for(let j=0;j<=ct;j++){
 let u=j/ct,p=a.clone().lerp(b,u),s=sin(pi*u);p.x+=bow*s*cc;
 p.y-=s*(sag+am*sin(h+u*19));p.z+=bow*.39*s;row.push(p)
 }ma.push(row);return row
}
for(let n=0;n<32;n++){
 let slot=n<19?1:0,p=airfoil(slot,slot?r3(886,1408):r3(62,345),r3(-1.2,1.1),r3(.09,.42)).add(sockets[slot]);
 let q=tubeLoc(r3(.145,.76),r3(-1.35,.63));q.z+=.15;
 let arc=bendStrand(q,p,n%3?froth:rays,r3(.026,1.78),r3(-.39,.66));
 if(n%2===1)bendStrand(arc[n%21+1],tubeLoc(r3(.12,.76),r3(-1.35,1.26)),froth,r3(.21,1.19),.31)
}
for(let n=0;n<39;n++){
 let p=tubeLoc(r3(.027,.875),r3(-2,1.16));p.z+=.22;let b=n%4===0?jetP(106,949,15.26):tubeLoc(r3(.255,.97),r3(-.87,1.57));
 bendStrand(p,b,n%3===0?rays:froth,r3(-1.51,1.62),r3(-2.26,2.41),.023)
}
for(let n=0;n<19;n++){
 let p=tubeLoc(r3(.17,.79),r3(.51,1.23)),q=p.clone().add(v(r3(-1.5,.34),-r3(.55,3.47),r3(-2,1.24)));
 let row=bendStrand(p,q,froth,r3(.39,.97),r3(-.58,.53));
 if(n%3===0)bendStrand(q,tubeLoc(r3(.02,.3),r3(-.1,1.15)),froth,r3(.26,.82),.47)
}
let bCover=lineObj('B • loosely wrapped',jetPose,froth,new T.LineBasicMaterial({color:0xe4e9eb,transparent:true,opacity:.197,depthWrite:false}));
let bHalo=lineObj('B • trailing fibres',jetPose,rays,new T.LineBasicMaterial({color:0xfff6dd,transparent:true,opacity:.35,depthWrite:false}));
const bindMats=[];jetPose.traverse(q=>{if(q.name.startsWith('B • wraps /'))bindMats.push([q.material,q.material.opacity])});
seed=wrapSave;