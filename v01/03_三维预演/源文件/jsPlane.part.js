const bone=std("Cloud white ceramic",0xe8f0f4,.35,.24,{side:T.DoubleSide}),al=std("7075 silver",0xadbfcf,.36,.34,{side:T.DoubleSide}),edge=std("Machined bevels",0x8098ab,.4,.32,{side:T.DoubleSide}),tire=std("Deep turbine",0x122133,.38,.43,{side:T.DoubleSide}),
 tint=std("Ceramic glass",0x172b3e,.15,.4,{side:T.DoubleSide}),vein=std('Dry thread',0xfff5dd,.32,.12,{emissive:0x8c9081,emissiveIntensity:.45,side:T.DoubleSide}),shard=flat(0xfff4d8,{transparent:true,opacity:.77,depthWrite:false}),lineDark=new T.LineBasicMaterial({color:0x24334b,transparent:true,opacity:.51,depthWrite:false}),
 wire=new T.LineBasicMaterial({color:0xe8f8ff,transparent:true,opacity:.68,depthWrite:false});
const A=group('A | Silver leading edge',stage),B=group('B | Trapped narrowbody',stage);
let wingA=group('A • Flex',A,[-4,-3.55,-4.36]);function wingPt(x,q,h=0){let span=4.4-.065*x,y=.055*x+.18*sin(q*pi)-.12*(1-q);return v(x,y+h,(-.232*x+span*(q-.32)))}
let alu=std("Brushed titanium | A",0x9db2c6,.36,.46,{side:T.DoubleSide});
alu.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 aPos;').replace('#include <color_fragment>',`#include <color_fragment>
float rib=sin(aPos.x*600.0+sin(aPos.z*.83))*.008+sin(aPos.z*294.0)*.008;diffuseColor.rgb*=.98+rib-.08*cos(aPos.z*2.1);`);s.vertexShader='varying vec3 aPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\naPos=position;')}
lattice('A • Spar / metal shell',wingA,alu,36,22,(u,vv)=>wingPt(14*u,vv),true);
 for(let d of [0,1])lattice('A • lower chamfer',wingA,edge,36,4,(u,k)=>wingPt(14*u,d,(.04+.11*cos(u*pi*.5))*(-k)).add(v(0,0,(d===1?1:-1)*.038*sin(k*pi))));
let joins=[],riv=[];for(let q of [.08,.24,.53,.55,.78,.945]){
 joins.push(Array.from({length:31},(_,i)=>wingPt(i*.46,q,.003)));
 for(let x=.4;x<11;x+=.144)riv.push(stone('r',wingA,edge,wingPt(x,q+.016,.005),[.013,.007,.013],0))}
for(let x of [.5,1.65,2.85,4.1,5.46,6.85,8.2,9.44,11])joins.push(Array.from({length:20},(_,i)=>wingPt(x,i/20,.005)));
fusion('A • flush rivets',wingA,riv,edge);lineObj("A • access panels",wingA,joins,lineDark);
stone("A • static vent",wingA,tire,wingPt(4.38,.39,.011),[.052,.014,.178],1).rotation.y=.47;
let aTip=group("A | tension socket",wingA,wingPt(5.16,.227,.049));
let knotMat=std('Lit veil',0xf0f5f9,.69,.12,{emissive:0x969d9c,emissiveIntensity:.45,side:T.DoubleSide});
let knotAG=group('A | crossing',wingA);
function tie(parent,fn,x,w){
 let strands=[],core=[];
 for(let s of [-1,1])for(let z=0;z<28;z++){
 let d=(z-14)*w*.05,dr=r3(-.025,.025);let pts=[];
 for(let j=0;j<20;j++){let q=(j===0?0:j===19?1:(j-1)/17),zz=x+(q-.24)*s*w*6.8+d*.48;let wrap=j===0||j===19;
 let cur=fn(zz+.018*sin(13*q+z*1.13),q,.015+(s===1?.018:0)+sin(q*8+z)*.009+dr*.4);
 if(wrap)cur.add(v(0,-Math.min(.18,w*.37),q>.5?.045:-.045));pts.push(cur)}
 strands.push(pts);if(z%5===1)core.push(pipe("fiber",parent,knotMat,pts,w*.044,16,5))}
 fusion('Braided bands',parent,core,knotMat);lineObj('Torn strands',parent,strands,wire)}
tie(knotAG,wingPt,5.16,.159);
const bSeg=[[-20,.1,1.35],[-18,.54,1.02],[-15,1.2,.6],[-12,1.73,.22],[-8,1.93,.02],[9.6,1.93,0],[13.2,1.88,-.02],[15.5,1.65,-.15],[16.8,1.23,-.29],[17.8,.65,-.43],[18.19,.035,-.43]];
let body=curve(bSeg.map(p=>v(...p))); function bf(u,f,s=0){let P=body.getPoint(u),a=TAU*f;return v((P.y+s)*cos(a),P.z+(P.y+s)*sin(a),P.x)}
lattice("B • pressurized hull",B,bone,90,48,(u,f)=>bf(u,f),true,true);
let ports=[],pans=[],coils=[],Bwing=[],tips=[];
for(let s of [-1,1]){
 for(let j=0;j<33;j++){
 let z=12.9-.78*j;if([4,13,25].includes(j))continue;let x=1.922-.018*Math.max(0,abs(z)-9.6);
 ports.push(stone("port",B,tint,[s*x,.372,z],[.099,.202,.154],0))}
 for(let i=0;i<3;i++){
 let q=lattice("B • laminated cockpit pane",B,tint,4,6,(u,f)=>{
 let a=.035+(i+f*.91)*.355;
 let h=.814-.055*u-.041*a*a+.006*cos(a*3.);
 return bf(h,.25+s*a/TAU,.044);
 });}
 let carrier=group(s>0?'B • loaded wing':'B • low wing',B,[.8*s,-.38,2.8]);Bwing.push(carrier);
 let airfoil=(x,q,h=0)=>{let chord=6.85-.298*x;return v(s*x,.094*x+h+.175*sin(q*pi)+.055*cos(q*pi),-x*.477-(1-q)*chord)}
 lattice("B • upper surface",carrier,Wmat(),24,7,(u,q)=>airfoil(17.3*u,q),s>0);
 lattice("B • lower surface",carrier,edge,24,7,(u,q)=>airfoil(17.3*u,q,-.28),s<=0);
 for(let q of [0,1])lattice("B • fairing",carrier,Wmat(),24,1,(u,x)=>airfoil(17.3*u,q,-.28*x))
 lineObj("B • flaps",carrier,[[0,1,2,3,5,8,12,16,17].map(x=>airfoil(x,.235,.01))],lineDark)
 let tip=lattice('B • swept tip',carrier,bone,6,2,(u,q)=>airfoil(17.23+u*.58,q,2.2*u*u).add(v(0,0,-.7*u)));tips.push(tip);
 let tail=group("B • tailplane",B,[0,1.2,-13.3]);
 lattice("B • horizontal stabilizer",tail,bone,7,3,(u,q)=>v(s*6.9*u,.52*u+.09*sin(pi*q),-3.85*u-(1-q)*(4.3-2.95*u)),s>0)
 let engine=group(s>0?"B • right turbofan":"B • left turbofan",carrier,[s*5.4,-1.33,-.65]);
 let profile=curve([[-3.52,.87],[-2.2,1.28],[.84,1.36],[1.03,1.20],[.83,1.08],[.42,1.04]].map(([z,d])=>v(z,d,0)));
 lattice('B • nacelle',engine,bone,30,32,(u,q)=>{let a=TAU*q,h=profile.getPoint(u);return v(h.y*cos(a),h.y*sin(a),h.x)},true,true);
 stone("B • intake",engine,tire,[0,0,.47],[1.12,1.12,.14]);
 for(let j=0;j<17;j++){let blade=mesh('blade',new T.BoxGeometry(.074,.78,.054),edge,engine,[.595*sin(j*TAU/17),.595*cos(j*TAU/17),.50]);blade.rotation.z=-j*TAU/17-.17}
 stone("B • fan hub",engine,al,[0,0,.535],[.23,.23,.29]);
 stone("B • pylon",engine,al,[0,1.34,-2.11],[.25,1,1.95]);
 if(s>0)tie(carrier,airfoil,10.89,.85)
}
function Wmat(){return bone}
let bTip=group("B | silk grip",Bwing[1],[11.0,1.29,-6.43]),bNose=group("B | tether",B,[-.9,-1.25,14.5]);
lattice('B • vertical stabilizer',B,bone,9,5,(u,q)=>v(0,1.4+6.45*u,-9.55-6.5*u-q*(8.4-5.98*u)));
for(let i=0;i<22;i++){let z=r3(-10.5,13.6),ang=r3(-1.9,1.9),q=[];for(let j=0;j<=46;j++){let u=TAU*j/46;q.push([1.969*cos(u),2.01*sin(u),z+ang*cos(u)+.05*sin(u*6.2)])}coils.push(q)}
lineObj("B • captured",B,coils,wire);fusion("B • Windows",B,ports,tint);
