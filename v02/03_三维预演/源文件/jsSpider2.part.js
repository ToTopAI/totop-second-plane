const UP=v(0,1,0);let limbs=[];
function spar(group0,name,ra,rb,hairnum){
 const g=group(name,group0),m=hairnum>700?66:32,n=hairnum>700?64:28;
 let local=r3(0,1),phase=r3(0,TAU),squeezed=name==='Metatarsus';
 function carve(t,angle){
 let base=lerp(ra,rb,t),v1=.84+.16*ss(0,.117,t)+.025*sin(t*TAU*1.4)-.123*ss(.87,1.,t);
 let band=.094*ss(.858,.912,t)*(1.-ss(.912,.934,t))+.081*ss(.02,.044,t)*(1.-ss(.045,.061,t));
 let lumps=.021*cos(7*angle+phase-4.*t)+.015*sin(12*angle+6*t)+.009*cos(23*angle+19*t)+.006*sin(t*148+angle*3);
 let r=(v1+lumps+band)*base,el=t+(.013*cos(3*angle+phase)+.013*sin(5*angle+1.3)+.005*cos(9*angle+1.6))*sin(t*pi*.76);
 return v(r*cos(angle)+.131*base*sin(3*t),el,r*(.91+.062*sin(t*6.45))*sin(angle)+.117*base*sin(pi*t));
 }
 let m1=lattice(name+' • keratin',g,beetle,m,n,(t,h)=>carve(t,TAU*h),false,true);
 atlasUV(m1,(p,j,uv)=>[uv.getX(j)+local,1.36-uv.getY(j)*(squeezed?1.64:1.18)]);
 for(let t0 of [.041,.91]){
 let brim=lattice(name+' • joint lip',g,soft,4,n,(t,h)=>{let pt=carve(t0+t*.023,TAU*h);pt.x*=.992+.055*sin(t*pi);pt.z*=.99+.06*sin(pi*t);return pt},false,true);
 atlasUV(brim,(p,j,uv)=>[uv.getX(j)+local,.73-.185*uv.getY(j)])
 }
 edgeFibers(g,name+' • tapered bristles',Math.floor(hairnum*.63),()=>{
 let ang=r3(0,TAU),u=rnd(),x=cos(ang),z=sin(ang),rr=lerp(ra,rb,u),p=carve(u,ang);
 let l=rr*r3(.036,.36)*(rnd()>.81?1.46:1),d=r3(.025,.095)*(rnd()>.90?1.48:1);
 return [p,p.clone().add(v(x*l*.95,.31*d,z*l*1.07)),p.clone().add(v(x*l+r3(-.47,.47),d,z*l+r3(-.55,.55))),.372-.32*x+.096*z]},.74)
 if(hairnum>700){
  let preserve=seed;
  edgeFibers(g,name+' • backlit long hairs',238,()=>{
   let a=rnd()<.43?r3(-.23,.46):r3(2.81,3.46),u=rnd(),x=cos(a),z=sin(a),rr=lerp(ra,rb,u),p=carve(u,a);
   let l=r3(.11,.54)*rr,d=r3(.044,.182),st=r3(.45,1.56);
   return [p,p.clone().add(v(l*x*.68,.29*d,l*z*.62)),p.clone().add(v(l*x*st+.6*sin(4.*a+d),d,l*z+sin(10.*a)*.57)),.53-.29*x]
  },1.184);seed=preserve
 }
 return g
}
function setSpar(o,p,q){
 let d=q.clone().sub(p),len=d.length(),y=d.normalize(),x=y.clone().cross(v(.01,.04,1.)).normalize(),z=x.clone().cross(y).normalize();
 o.position.copy(p);o.scale.y=len;o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
for(let i=0;i<4;i++)for(let s of [-1,1]){
 let g=group("C • leg "+(i+1)+(s>0?" R":" L"),stage),r=(i===0?9.7:7.29)*(1-i*.075);
 let bits=[spar(g,'Femur',r,r*.87,i?500:1800),spar(g,'Tibia',r*.93,r*.64,i?480:1400),spar(g,'Metatarsus',r*.64,r*.29,i?280:800)];
 let pin=[stone("Patella",g,beetle,[0,0,0],[r*.955,r*1.1,r*.951]),stone("Ankle",g,beetle,[0,0,0],[r*.67,r*.7,r*.655])];
 let end=group('Single inward hook',g);
 let off=i===0&&s===1?.91:.72;let pts=[[s*2.4,10.6,0],[s*1,8,.3],[-s*.6,5.1,.7],[-s*1.05,1.9,.9],[-s*.6,.38,.68],[s*.3,-.05,.3],[s*1.47,.1,.01]];
 coneCurve("Tarsal hook",end,clawMat,pts,[3.28,2.97,2.17,1.42,.755,.35,.015],103,86,.0048);
 let knuckle=stone("Guard",end,beetle,[s*2.58,11.4,-.1],[3.48,3.03,3.32]);
 let wrist=coneCurve('Overlapping tarsal hood',end,beetle,[[s*2.4,11.92,.04],[s*2.17,10.44,.11],[s*1.6,9.02,.29],[s*1.36,8.61,.37]],[3.38,3.51,3.406,3.29],36,50,.025);
 atlasUV(wrist,(a,k,uv)=>[uv.getX(k),.68-uv.getY(k)*.214]);
 edgeFibers(end,'Tarsal cilia',79,()=>{let a=rnd()*TAU,x=3.26*cos(a),z=3.26*sin(a),p=v(x+s*1.61,9.45+r3(-.53,1.31),z+.33);
 return [p,p.clone().add(v(.288*x-.5*s,-.84,.28*z)),p.clone().add(v(x*.22-s*1.03,r3(-3.1,-1.5),z*.24)),.31-.1*x]},.63);
 if(!i){
 let estate=seed;
 edgeFibers(end,'Guard hairs • lower lip',290,()=>{
   let q=TAU*rnd(),x=3.28*cos(q),z=3.28*sin(q),g=v(x+s*1.82,9.59+r3(-.47,1.78),z+.29);
   let l=r3(.37,1.16),rz=sin(q);
   return [g,g.clone().add(v(.143*x,-.48,.121*z)),g.clone().add(v(x*.325-s*1.236,-2.835*l,z*.16+rz*.27)),.36-.097*x+.069*z]
 },.68);seed=estate;
 }
 end.scale.setScalar(off);let toe=group('Contact',end,[0,.34,.33]);
 limbs.push({i,s,g,bits,pin,end,toe})
}
let fore=limbs[1],frontTip=fore.toe;

// The two contact points are constrained. Guide poses choose which side each joint folds to.
// Length correction runs forwards and backwards from the fixed ends. Hidden reach is
// shared by the upper segments during entry from beyond the cloud bank.
function reach(a,b,c,e,s,t){
 const warm=ss(5.36,7.24,t)*(1.-ss(18.5,19.98,t)),a0=b.clone(),b0=c.clone();
 if(!warm)return;
 let len=s===1?[67.3,65.4,33.3]:[58.8,59.3,62.8],D=e.distanceTo(a);
 let over=Math.max(0.,D+1.6-len[0]-len[1]-len[2]);
 len[0]+=over*.72;len[1]+=over*.28;
 if(s===1){
  let rise=ss(11.69,13.36,t)*(1.-ss(15.2,16.9,t));
  b.add(v(7*rise,5.4*rise,-2.5*rise));c.add(v(10.82*rise,-6.46*rise,3.46*rise));
  let pick=ss(13.74,15.91,t);
  c.add(v(13.*pick,12.35*pick,-7.5*pick));b.add(v(10.25*pick,3.21*pick,-12.3*pick));
 }
 let put=(P,Q,r)=>P.sub(Q).setLength(r).add(Q);
 for(let j=0;j<11;j++){
 put(c,e,len[2]);put(b,c,len[1]);
 put(b,a,len[0]);put(c,b,len[1])
 }
 let g=s===1?.968:.87;
 b.lerp(a0,1.-warm*g);c.lerp(b0,1.-warm*g)
}
function walk(t){
 let drop=ss(5.5,9.5,t),raise=ss(11.56,13.46,t),emerge=ss(6.6,10.1,t);
 let p=kv(t,[[0,16,228,-251],[6.7,36,185,-219],[8.65,29,128,-210],[10.39,24.75,94.07,-200],[11.79,22.57,86.97,-194],[12.98,18.97,82,-174],[15.2,7,63,-106],[17.31,8,47.8,-76],[18.08,7.43,31,-62.7],[18.84,4.14,16.7,-52.8],[19.11,3.23,11.35,-43.1],[19.57,6.41,3.12,-19.72],[19.82,6.75,2.57,-16.84],[20,6.89,2.05,-16.04]]);
 face.position.copy(p);face.position.y+=.62*sin(t*1.9);
 face.rotation.set( .192+.05*ss(10,12.82,t)-.176*ss(15,19.83,t),-.096-.042*sin(1+t*.83)-.051*ss(18.94,19.76,t),.037*sin(.83*t)-.139*ss(9.69,10.75,t)+.099*ss(12.8,14.68,t)+.143*ss(18.11,19.84,t));
 cara.rotation.y=.045*ss(11.98,12.4,t)-.017*ss(14,16.5,t);
 for(let j=0;j<2;j++){let s=j*2-1;fangs[j].rotation.z=s*(.009+.013*sin(2.76*t+j)-.016*ss(10,11,t)+.014*ss(17.63,18.65,t)-.079*ss(18.53,19.76,t));fangs[j].rotation.x=-.036-.121*ss(15,19,t)+.022*cos(t*3+j)}
 floorJaw.rotation.x=-.09*ss(17.78,19.47,t)-.046*cos(2.1*t);
 floorJaw.rotation.z=.034*sin(t*2.84);
 face.updateMatrixWorld(true);
 for(let {i,s,g,bits,pin,end} of limbs){
  let a=face.localToWorld(v(s*25,-6-i*3,-27-14*i)),b,c,d;
  if(i===0&&s===1){
   b=kv(t,[[0,88,154,-198],[5.52,80,138,-191],[8,59,94,-165],[10,51,78,-159],[11.63,50.9,77,-154],[13.6,44,87,-122],[15.17,51,71,-77],[16.92,53,57,-54],[19.6,72,50,-9]]);
   c=kv(t,[[0,74,159,-137],[5.28,74,142,-138],[7.43,44,52,-121],[9,38,35,-118],[11.6,37.95,30,-113],[13.38,39,63,-97],[15.4,29,45,-37],[16.7,14,28,-22],[17.4,12,27,-21],[18.23,22,34,-15],[20,44,66,8]]);
   d=kv(t,[[0,71,127,-131],[5.7,65,99,-130],[7.27,25,17,-106],[7.99,19.8,6.2,-94],[8.73,19.27,4.13,-93],[9.89,20.44,5.27,-92.6],[10.68,21.82,6.56,-92],[11.4,21.37,7.07,-91],[11.78,20.4,7.38,-90],[13.4,13.2,41,-84],[14.36,8,32,-62],[15.1,7,19,-40],[15.9,4,6,-26],[16.6,2.2,-1.8,-20],[17.4,2,-2.27,-19.3],[17.76,2.72,.04,-18.8],[18.74,10,21,-16],[19.99,37,44,-3]]);
   end.rotation.z=.162*sin(t*.78)+.115*ss(15,16.09,t)-.753*ss(16.24,16.99,t)+.32*ss(17.16,17.8,t);
  }else if(!i){
   b=kv(t,[[0,-123,167,-225],[7,-97,134,-213],[8.9,-45,95,-180],[10.6,-15,91,-170],[11.91,-17.76,93.26,-167],[13,-40,87,-156],[18,-48,69,-78],[20,-43,37,-46]]);
   c=kv(t,[[0,-111,65,-173],[6.84,-94,87,-170],[8.85,-49,37,-147],[10.31,-34,46,-141],[11.96,-33.9,45,-143],[13,-46,33,-127],[16,-56,15,-89],[20,-52,-6,-42]]);
   d=kv(t,[[0,-132,14,-177],[7.16,-110,7,-145],[8.92,-55,-1,-118],[10.32,-39.5,-15,-113],[11.53,-37.5,-21.2,-113],[13,-46,-38,-116],[16,-45,-42,-89],[20,-54,-40,-42]]);
  }else{
   let delay=ss(7+i*.21,10.3+i*.17,t),step=ss(10.2+i*.73,12.8+i*.85,t),sweep=sin(t*.64+i*4+s)*7;
   b=p.clone().add(v(s*(54+21*i+sweep),22-16*i+6*sin(t*.51+i),1-29*i));c=p.clone().add(v(s*(89+18*i+sweep),-19-23*i,6-27*i));
   d=p.clone().add(v(s*(79+19*i+sweep),-83-16*i+step*13,-12-24*i));c.x*=1.31-.37*delay;d.x*=1.63-.72*delay;d.y+=152*(1.-ss(6.8+i*.24,9.14+i*.57,t));d.x+=s*(27+11*i)*ss(12.8,16.45,t);
  }
  end.position.copy(d);
  if(!i&&s===1&&t>15.21&&t<17.34){
   let hit=world(aTip).lerp(world(bNose),.116);
   let s0=end.children.find(o=>o.name==='Contact').position.clone().multiply(end.scale).applyQuaternion(end.quaternion);
   hit.sub(s0);
   end.position.lerp(hit,ss(15.27,16.46,t)*(1-ss(16.46,17.23,t)));
  }
  end.updateMatrixWorld(true);let e=end.localToWorld(v(2.48*s,11,0));
  if(!i)reach(a,b,c,e,s,t);
  setSpar(bits[0],a,b);setSpar(bits[1],b,c);setSpar(bits[2],c,e);pin[0].position.copy(b);pin[1].position.copy(c);
 }
}
