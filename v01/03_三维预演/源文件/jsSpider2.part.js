const UP=v(0,1,0);let limbs=[];
function spar(group0,name,ra,rb,hairnum){
 const g=group(name,group0);let geo=lattice(name+' • segmented',g,beetle,29,22,(u,f)=>{
 let ang=f*TAU,rr=lerp(ra,rb,u)*(.84+.16*ss(0,.085,u)+.07*sin(pi*u)-.065*Math.pow(u,13)+.018*sin(ang*9+u*15)+.014*cos(u*30+ang*6));
 return v(cos(ang)*rr,u,sin(ang)*rr)},false,true);
 scruff(g,name+' • setae',hairnum,()=>{
 let ang=r3(0,TAU),u=rnd(),x=cos(ang),z=sin(ang),rr=lerp(ra,rb,u);
 let l=rr*r3(.05,.29);return [v(x*rr,u,z*rr),v(x*l,r3(.021,.094),z*l),v(x*l*.47,.001,z*l*.47),.39-x*.28]},.72)
 return g
}
function setSpar(o,p,q){let dir=q.clone().sub(p);o.position.copy(p);o.scale.y=dir.length();o.quaternion.setFromUnitVectors(UP,dir.normalize())}
for(let i=0;i<4;i++)for(let s of [-1,1]){
 let g=group("C • leg "+(i+1)+(s>0?" R":" L"),stage),r=(i===0?10.6:8.05)*(1-i*.075);
 let bits=[spar(g,'Femur',r,r*.87,i?500:1800),spar(g,'Tibia',r*.89,r*.62,i?480:1400),spar(g,'Metatarsus',r*.64,r*.29,i?280:800)];
 let pin=[stone("Patella",g,beetle,[0,0,0],[r*.955,r*1.1,r*.951]),stone("Ankle",g,beetle,[0,0,0],[r*.67,r*.7,r*.655])];
 let end=group('Single inward hook',g);
 let off=i===0&&s===1?1:.77;let pts=[[s*2.4,10.6,0],[s*1,8,.3],[-s*.6,5.1,.7],[-s*1.05,1.9,.9],[-s*.6,.38,.68],[s*.3,-.05,.3],[s*1.47,.1,.01]];
 coneCurve("Tarsal hook",end,clawMat,pts,[3.4,2.87,2.15,1.44,.87,.47,.035],44,30,.009);
 let knuckle=stone("Guard",end,beetle,[s*2.5,11.1,-.1],[3.5,3.2,3.55]);
 end.scale.setScalar(off);let toe=group('Contact',end,[0,.34,.33]);
 limbs.push({i,s,g,bits,pin,end,toe})
}
let fore=limbs[1],frontTip=fore.toe;
function walk(t){
 let drop=ss(5.5,9.5,t),raise=ss(11.56,13.46,t),emerge=ss(6.6,10.1,t);
 let p=kv(t,[[0,16,222,-298],[6.1,16,197,-270],[8.4,14,115,-247],[10.85,8,76,-213],[12.7,6,74,-207],[15.2,9,71,-175],[17.05,12,55,-137],[18.21,11,31,-108],[19.69,6.7,8.45,-81.5],[20,6.64,8.4,-81.36]]);
 face.position.copy(p);face.position.y+=.62*sin(t*1.9);
 face.rotation.set(.021+.113*ss(10,13,t)-.179*ss(16,19.8,t),-.04-.055*sin(1+t*.83),.035*sin(.83*t)-.165*ss(10.04,10.43,t)+.142*ss(12,14,t));
 cara.rotation.y=.11*ss(11.98,12.4,t)-.13*ss(14,16.5,t);
 for(let j=0;j<2;j++){let s=j*2-1;fangs[j].rotation.z=s*(.075+.033*sin(5*t+j)-.05*ss(10,11,t));fangs[j].rotation.x=-.14+.22*ss(15,19,t)+.03*cos(t*3+j)}
 face.updateMatrixWorld(true);
 for(let {i,s,g,bits,pin,end} of limbs){
  let a=face.localToWorld(v(s*32,1-i*2,-7-14*i)),b,c,d;
  if(i===0&&s===1){
   b=kv(t,[[0,88,154,-198],[5.52,80,138,-191],[8,54,88,-163],[10,53,62,-161],[11.63,52,65,-154],[13.6,44,87,-122],[15.17,52,69,-74],[16.92,39,34,-36],[19.6,72,50,-9]]);
   c=kv(t,[[0,74,159,-137],[5.28,74,142,-138],[7.43,44,34,-121],[9,38,25,-118],[11.6,39,22,-113],[13.38,39,63,-97],[15.4,22,35,-39],[16.7,12,12,-19],[17.4,12,11,-19],[18.23,22,34,-15],[20,44,66,8]]);
   d=kv(t,[[0,71,127,-131],[5.7,65,99,-130],[7.27,25,6,-106],[7.99,17,-12.4,-100],[9.6,18,-13.7,-99],[11.4,16.7,-14.7,-100],[11.78,17.3,-12.5,-99],[13.4,14,34,-84],[14.36,8,32,-62],[15.1,7,19,-40],[15.9,4,6,-26],[16.6,2.2,-1.8,-20],[17.4,2,-2.27,-19.3],[17.76,2.72,.04,-18.8],[18.74,10,21,-16],[19.99,37,44,-3]]);
   end.rotation.z=.17*sin(t*.78)-.36*ss(15,17.15,t);
  }else if(!i){
   b=kv(t,[[0,-123,167,-225],[7,-97,134,-213],[8.9,-53,84,-180],[10.6,-31,91,-170],[13,-52,85,-156],[18,-48,69,-78],[20,-43,37,-46]]);
   c=kv(t,[[0,-111,65,-173],[6.84,-94,87,-170],[8.85,-50,23,-147],[10.31,-45,31,-141],[13,-51,21,-127],[16,-56,15,-89],[20,-52,-6,-42]]);
   d=kv(t,[[0,-132,14,-177],[7.16,-110,7,-145],[8.92,-51,-15,-118],[10.32,-36,-40,-113],[13,-46,-52,-116],[16,-45,-42,-89],[20,-54,-40,-42]]);
  }else{
   let delay=ss(7+i*.21,10.3+i*.17,t),step=ss(10.2+i*.73,12.8+i*.85,t),sweep=sin(t*.85+i*4+s)*7;
   b=p.clone().add(v(s*(54+21*i+sweep),22-15*i+5*sin(t+i),1-29*i));c=p.clone().add(v(s*(89+18*i+sweep),-19-23*i,6-27*i));
   d=p.clone().add(v(s*(69+17*i+sweep),-95-18*i+step*13,-12-24*i));c.x*=1.31-.37*delay;d.x*=1.63-.72*delay;d.y+=152*(1.-ss(6.8+i*.24,9.14+i*.57,t));d.x+=s*(27+11*i)*ss(12.8,16.45,t);
  }
  end.position.copy(d);
  if(!i&&s===1&&t>15.21&&t<17.34){
   let hit=world(aTip).lerp(world(bNose),.116);
   let s0=end.children.find(o=>o.name==='Contact').position.clone().applyQuaternion(end.quaternion);
   hit.sub(s0);
   end.position.lerp(hit,ss(15.27,16.46,t)*(1-ss(16.46,17.23,t)));
  }
  end.updateMatrixWorld(true);let e=end.localToWorld(v(2.48*s,11,0));
  setSpar(bits[0],a,b);setSpar(bits[1],b,c);setSpar(bits[2],c,e);pin[0].position.copy(b);pin[1].position.copy(c);
 }
}
