// Sculpt in longitudinal stations, using the front macro as the UV reference.
// Skull, palps, joints, 8 convex eyes and horn tips are independent solids.
const face=group('C | Orb-weaver',stage),cara=group('C • articulated head',face),eyes=[],fangs=[];
const FUNIT=.0737,CX=836,CY=323;
function section(table,u){
 let end=table.length-1,i=Math.min(end-1,Math.floor(cl(u)*end)),t=u*end-i;
 return table[0].map((_,j)=>{
  let a=table[Math.max(0,i-1)][j],b=table[i][j],c=table[i+1][j],d=table[Math.min(end,i+2)][j];
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(-a+3*b-3*c+d)));
 });
}
function xsec(tab,y){let a=0,b=1;for(let i=0;i<17;i++){let m=(a+b)*.5;if(section(tab,m)[0]<y)a=m;else b=m}return section(tab,(a+b)*.5)}
const kCal=[[16,838,17,-204,34],[30,837,119,-203,96],[67,825,218,-193,148],[126,824,289,-193,173],[194,834,345,-197,197],[286,836,393,-214,222],[361,835,434,-237,231],[423,838,454,-257,234],[497,841,448,-273,219],[558,845,406,-295,184],[611,842,320,-302,162],[644,841,226,-298,106],[657,838,75,-284,50],[660,838,4,-277,12]];
const shape=(x,y,z)=>v((x-CX)*FUNIT,(CY-y)*FUNIT,z*FUNIT);
function headHull(t,u){
 let [y,x,w,z,b]=section(kCal,t),a=TAU*u;
 let X=x+w*sin(a),Y=y;
 let rough=.009*sin(a*19.+t*13)+.006*cos(a*9+t*26);
 let Z=z+b*(cos(a)*(1.+rough))+.85*sin(a*31+19*t);
 return shape(X,Y,Z);
}
const skull=lattice('C • cephalothorax • frontal shell',cara,frontCut,109,144,headHull,false,true);
atlasUV(skull,(p,j,uv)=>{let x=CX+p.x/FUNIT,y=CY-p.y/FUNIT;
 return [cl(x/1672,.234,.768),cl(1.-y/941,.316,.981)]});
edgeFibers(cara,'Rim • guard bristles',2780,i=>{
 let t=r3(.081,.879),a=i%2? r3(.162,.33):r3(.677,.832);
 let pt=headHull(t,a),s=pt.x<0?-1:1,l=r3(.5,3.84)*(rnd()>.05?1:1.59),u=v(s*r3(.47,1.18),(pt.y-.5)*.045+r3(-.6,.03),r3(-.06,.54));
 return [pt,pt.clone().addScaledVector(u,l*.82).add(v(0,.11*l,-.045*l)),pt.clone().addScaledVector(u,l).add(v(0,-.39*l,.04*l)),(s===-1?.68:.26)*r3(.63,1.2)]
},.92);
const giantScale=4.52*M;
face.scale.setScalar(.748*giantScale);
let breast=stone('C • collar',face,soft,[0,3.5,-52],[39,30,34]);
let abdomen=stone('C • abdomen',face,beetle,[1,10,-107],[50,48,63]);abdomen.rotation.x=-.16;
function screenZ(x,y){let [u,c,w,z,h]=xsec(kCal,y);return z+h*qrt(Math.max(.00001,1-((x-c)/w)**2))}
const eyePixels=[[735,322,72],[938,322,72],[625,260,33],[1045,260,33],[571,204,36],[1104,204,36],[553,335,30],[1118,335,30]];
for(let j=0;j<eyePixels.length;j++){
 let [x,y,r]=eyePixels[j],s=x<CX?-1:1,depth=screenZ(x,y);
 let mount=group('C • orbit '+(j+1),cara,shape(x,y,depth+1.4));mount.rotation.set(-.065-(CY-y)*.00174,s*(j<2?.102:.289),s*.016);
 let ring=mesh('C • eye socket '+(j+1),new T.TorusGeometry((r+3)*FUNIT,3.45*FUNIT,9,70),soft,mount,[0,0,1*FUNIT]);
 let eye=stone('C • dark glass '+(j+1),mount,eyesurf,[0,0,.02],[FUNIT*r,FUNIT*r*1.02,FUNIT*r*(j<2?.60:.72)]);eyes.push(eye);
 eye.geometry=j<2?new T.SphereGeometry(1,242,168):eye.geometry.clone();atlasUV(eye,p=>[(x+p.x*r)/1672,1.-(y-p.y*r)/941]);
}
const palpTable=[[406,178,10,-164,32],[432,173,73,-104,81],[492,173,112,-68,102],[559,178,136,-58,121],[639,174,142,-49,133],[716,166,126,-49,127],[782,149,97,-45,111],[835,132,69,-42,86],[880,111,42,-40,55],[914,92,22,-37,29],[930,77,4,-32,6]];
for(let s of [-1,1]){
 let axis=shape(CX+s*164,429,-68);
 let j=group('C • chelicera '+s,cara,axis);fangs.push(j);
 const fangPoint=(t,u)=>{
 let [y,c,w,z,b]=section(palpTable,t),a=TAU*u;
 let unc=sin(t*23+cos(a*12)+a*6)*.009+.017*cos(21*a-t*9)+.005*cos(a*13+t*56);
 return shape(CX+s*c+w*(1+unc)*sin(a),y,z+b*(1+unc)*cos(a)).sub(axis)};
 let m=lattice('C • silk comb',j,frontPalps,78,94,fangPoint,false,true);
 atlasUV(m,(p,k,uv)=>{let P=p.clone().add(axis);let x=CX+P.x/FUNIT,y=CY-P.y/FUNIT;
 let [h,cen,w]=xsec(palpTable,y),radius=s*(x-CX)-cen;
 return [(CX+s*(cen+.94*radius))/1672,1.-y/941]});
 edgeFibers(j,'C • tapered cheek setae',1840,i=>{
 let t=r3(.05,.96),a=rnd()<.48?r3(-.32,-.025):r3(.005,.32),pt=fangPoint(t,a),rad=TAU*a;
 let l=r3(.41,3.36)*(rnd()>.92?1.75:1),g=v(sin(rad)*.48-s*t*.19,-r3(.64,1.37),cos(rad)*.34);
 return [pt,pt.clone().addScaledVector(g,.64*l).add(v(.11*l*sin(rad),0,.11*l*cos(rad))),pt.clone().addScaledVector(g,l).add(v(-s*l*.16,-.12*l,-.08*l)),.39+.19*cos(rad+1)]
 },.44);
 let mem=seed;
 edgeFibers(j,'C • mouth fringe',1941,i=>{
 let t=r3(.042,.358),a=r3(-.31,.31),pt=fangPoint(t,a),rad=a*TAU,l=.52+2.419*rnd()**1.8;
 let axis=v(sin(rad)*.44+r3(-.12,.12),-.92+.13*cos(rad),.84*cos(rad));
 return [pt,pt.clone().addScaledVector(axis,.513*l).add(v(.036,.419*l,.324*l)),pt.clone().addScaledVector(axis,l).add(v(-s*.18*l,.11*l,-.32*l)),.47-.22*sin(rad)]
 },.403);
 seed=mem;
 let blade=coneCurve('C • fang behind velvet',j,fangTip,[[0,-15,1],[s*.77,-22.4,4],[s*1.35,-27.31,6.12],[-s*.368,-33.14,8.18],[-s*4.087,-38.2,10.24],[-s*9.98,-41.84,11.84]],[4.11,4.629,4.17,3.05,1.64,.022],121,81,.021);
 let darker=seed;
 edgeFibers(j,'Collar • bent guard setae',1074,()=>{
  let t=r3(.413,.704),u=r3(-.412,.42),a=TAU*u,z=fangPoint(t,u);
  let len=r3(.76,4.67)*(rnd()<.15?1.7:1.),d=v(.286*sin(a)-.068*s,-1,.468*cos(a));
  return [z,z.clone().addScaledVector(d,.51*len).add(v(.04*sin(a)*len,.036*len,.374*len)),z.clone().addScaledVector(d,len).add(v(-s*.18*len,.182*len,.023*len)),.236-.281*sin(a)+.11*cos(a)]
 },.932);
 seed=darker;
}

let seedGuard=seed;
for(let i=0;i<2;i++){
 let [x,y,r]=eyePixels[i],s=i?1:-1,depth=screenZ(x,y);
 edgeFibers(cara,'C • periorbital lashes #'+i,551,n=>{
  let a=r3(-3.142,3.142),rx=cos(a),ry=sin(a),rr=r3(r+6,r+36);
  let x1=x+rr*rx,y1=y-rr*ry;
  let p=shape(x1,y1,screenZ(x1,y1)+.76),len=.31+2.01*rnd()**2,w=r3(-.77,.77);
  let n1=v(rx+ry*w,ry-rx*w,.35+.32*rnd()).normalize();
  let start=p.clone().addScaledVector(n1,.45*len);start.z+=.184;
  return [p,start,p.clone().addScaledVector(n1,len).add(v(.146*ry,-.29*len,-.26*len)),.39-.25*rx+.23*ry]
 },.64);
}
seed=seedGuard;

// Ventral plate and fine tapered hairs close the space behind the chelicerae.
// The irregular lower silhouette stays inside the profile of the two fangs.
let storeMouth=seed;
const floorJaw=group("C • labium",cara,[0,-15.55,-10.6]);
function platePoint(t,u){
 const a=TAU*u;
 const tabs=[[-8,.14,-4.7],[-6.,6.3,-4.29],[-3.3,8.1,-3.9],[0,9.3,-2.7],[2.7,10.2,-2.1],[6.3,9.6,-1.2],[9.7,8.52,.22],[12.1,7.34,1.21],[14.8,5.9,1.97],[16.9,4.47,2.76],[18.1,3.3,2.91],[19.37,1.57,3.21],[19.7,.04,3.061]];
 let [y,w,z]=section(tabs,t),bump=.034*cos(a*6.+t*8)+.027*sin(17.*a+7*t)+.017*cos(a*9.-t*37.);
 let rx=w*(1.+bump),ry=w*1.033;
 return v(rx*sin(a)-.47*sin(t*2.52),-y-.28*sin(a*5.-t)*sin(pi*t),ry*cos(a)+z);
}
let jawMaterial=painted('Underjaw • velvet',cuticle,1,.21);
let jawSurface=lattice('C • inner fang shield',floorJaw,jawMaterial,59,61,platePoint,false,true);
atlasUV(jawSurface,(p,j,uv)=>[uv.getX(j)+.31,1.-uv.getY(j)]);
for(let s of [-1,1]){
 let lip=coneCurve("C • inner carina",floorJaw,jawMaterial,[[s*2.04,-3.3,-.63],[s*3,-4.2,3.15],[s*4.11,-6,5.7],[s*3.6,-11.3,6.23],[s*2.7,-14.5,6.51],[s*.9,-18,6.15],[s*.04,-19.1,5.55]],[.034,1.91,1.84,1.38,.94,.37,.014],41,26,.018);
 atlasUV(lip,(p,j,uv)=>[uv.getX(j)*.46,.928-uv.getY(j)]);
}
edgeFibers(floorJaw,'C • labial fringe',3703,i=>{
 let a=r3(-.287,.287),t=r3(.05,.979),q=platePoint(t,a),u=TAU*a;
 let l=r3(.5,3.93)*(rnd()<.14?1.44:1),z=cos(u),x=sin(u),n=v(x*.34,-.79-rnd()*.48,z*.4);
 return [q,q.clone().addScaledVector(n,l*.71).add(v(x*l*.12,.25*l,.138*l)),q.clone().addScaledVector(n,l).add(v(-.42*x*l+.14*sin(i),-.06*l,.069*l)),.27-.21*x]
},.369);
seed=storeMouth;