window.reportPose=function(t){pose(t);let p=x=>[x.x,x.y,x.z].map(y=>+y.toFixed(2)),ra=x=>[...p(x),...p(x.clone().project(cam)).slice(0,2)];return {clock:t,time:+storyTime(t).toFixed(2),ik:limbs.slice(0,4).map(o=>[...o.bits.map(seg=>ra(world(seg))),ra(world(o.end))]),leg:limbs.slice(0,2).map(L=>L.bits.map(x=>Math.round(x.scale.y))),hook:ra(world(frontTip)),ag:ra(world(aTip)),bg:ra(world(bTip)),near:ra(world(bNose)),eye:ra(world(eyes[0])),Fov:+cam.fov.toFixed(2),fil:world(frontTip).distanceTo(gatheringPoint(world(aTip),world(bNose),storyTime(t))),shock:+world(aTip).y.toFixed(4)}};

// The MP4 recorder uses linear shutter accumulation *inside* the same WebGL viewport.
// Geometry, joints and optics are evaluated at the shutter times. No image warping.
if(studio){
 let layer=new T.WebGLRenderTarget(W,H,{samples:0,type:T.HalfFloatType,depthBuffer:false}),plateOut=new T.Scene();
 let u={tx:{value:layer.texture},seed:{value:0},black:{value:0}};
 let final=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,vertexShader:sv,fragmentShader:`
 uniform sampler2D tx;uniform float seed,black;varying vec2 vUv;
 float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 void main(){
   vec2 px=vec2(1./1080.,1./1920.);
   vec3 a=texture2D(tx,vUv).rgb;
   vec3 mean=(texture2D(tx,vUv+px.xy).rgb+texture2D(tx,vUv-px.xy).rgb+texture2D(tx,vUv+vec2(px.x,-px.y)).rgb+texture2D(tx,vUv+vec2(-px.x,px.y)).rgb)*.25;
   vec3 fine=clamp(a-mean,-.025,.053);
   gl_FragColor=vec4(clamp(a+fine*.166,0.,1.),1.);
   #include <colorspace_fragment>
   float g=(hash(gl_FragCoord.xy+seed)-.5)*.0177;
   gl_FragColor.rgb=(gl_FragColor.rgb+g)*(1.-black);
 }`});
 mesh("Viewing transform",new T.PlaneGeometry(2,2),final,plateOut);
 let setAdd=(on)=>{
  screen.transparent=on;screen.blending=on?T.CustomBlending:T.NoBlending;
  screen.blendEquation=T.AddEquation;screen.blendSrc=screen.blendDst=T.OneFactor;screen.needsUpdate=true
 };
 let holding=false;
 window.shutter=async(idx)=>{
  if(!holding){setAdd(true);holding=true}
  let tm=idx/FPS;
  let steps=2;
  if(idx===0||idx>570)steps=1;
  else if(idx>=503&&idx<=570)steps=6;
  else if((idx>=32&&idx<67)||(idx>=74&&idx<90)||(idx>=112&&idx<169))steps=7;
  else if((tm>16.45&&tm<18.58)||(tm>20.25&&tm<21.73))steps=7;
  else if(tm>=10.28&&tm<14.3)steps=6;
  else if((tm>7.26&&tm<10.28)||tm<1.26||(tm>3.09&&tm<4.58)||(tm>14.24&&tm<16.6)||(tm>18.24&&tm<20.31)||(tm>22.48&&tm<23.42))steps=4;
  let aperture=.456-.098*bell(tm,1.808,.271)-.109*bell(tm,17.244,.38)-.143*bell(tm,20.502,.142);
  // The sudden dip crosses hundreds of pixels in one exposure. Sample actual
  // camera transforms more densely here, using a shorter daylight exposure.
  if(idx>=113&&idx<137){
   const s=[9,9,11,13,17,23,31,37,45,57,61,57,47,41,43,53,57,43,31,23,17,13,11,9];
   steps=s[idx-113];
   aperture*=1-.58*ss(4.79,5.079,tm)*(1-ss(5.38,5.65,tm));
  }
  G.setRenderTarget(layer);G.setClearColor(0x000000,0);G.clear(true,false,false);
  P.wt.value=1/steps;
  for(let j=0;j<steps;j++){
   let ti=tm+aperture*((j+.5)/steps-.5)/FPS;
   cloudJitter.value=(j+.5)/steps;pose(ti);
   if(steps>1){
    // Stratify subpixel positions to resolve guard hairs and oblique thread highlights.
    let ix=(j*([1,1,1,2,3,2,5,3][steps]||Math.round(steps*.618034)))%steps;
    cam.projectionMatrix.elements[8]+=1.47*((ix+.5)/steps-.5)/W;
    cam.projectionMatrix.elements[9]+=1.47*((j+.5)/steps-.5)/H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   }
   viewport();
   G.autoClear=false;G.setRenderTarget(layer);G.render(cinema,flatCam);G.autoClear=true;if(steps>8 && (j+1)%6===0 && j<steps-1){G.getContext().flush();if(window.pauseInShutter)await window.pauseInShutter();}
  }
  u.seed.value=idx%47;u.black.value=idx>=571?1:0;
  G.setRenderTarget(null);G.render(plateOut,flatCam);
  return steps
 }
}

// Verify all moving bodies and emitted line vertices, with full precision in layout space.
window.motionAudit=function(){
 let data=[],geom=new Set(),maxCount=0;
 let checkArray=(q,len,name)=>{for(let j=0;j<len;j++)if(!Number.isFinite(q[j]))throw Error(name+' #'+j+' frame '+data.length)};
 for(let j=0;j<576;j++){
   pose(j/24);sc.updateMatrixWorld(true);
   sc.traverse(o=>{
    if(!o.visible)return;
    checkArray(o.matrixWorld.elements,16,o.name||'transform');
    const geo=o.geometry;
    if(!geo)return;
    const pt=geo.attributes.position;
    if(!pt||geom.has(geo))return;
    if(pt.usage!==T.DynamicDrawUsage)geom.add(geo);
    if(o===snagField.object){
      maxCount=Math.max(maxCount,geo.drawRange.count/6);
      for(let [key,val] of Object.entries(geo.attributes)){
        checkArray(val.array,geo.drawRange.count*2*val.itemSize/3,'snare '+key)
      }
    }else checkArray(pt.array,pt.array.length,o.name||'object');
   });
   const h=world(frontTip),a=world(aTip),b=world(bTip),n=world(bNose);
   const y0=wingA.position.y,z0=wingA.rotation.z;
   const hp=h.clone().project(cam),bp=b.clone().project(cam),np=n.clone().project(cam);
   const px=v0=>[(1+v0.x)*540,(1-v0.y)*960];
   const wrist=world(fore.end);
   data.push({f:j,zoom:paneZoom.value,phone:paneEye.value.toArray(),drop:paneDown.value,face:face.position.toArray(),measured:{pins:snagField.witness.pins,wraps:snagField.witness.wraps,loose:snagField.witness.loose,join:snagField.witness.mouth,nearLength:snagField.witness.branchLength},a:a.toArray(),b:b.toArray(),h:h.toArray(),n:n.toArray(),p:px(hp),q:px(np),g:px(bp),ha:h.distanceTo(a),hb:h.distanceTo(b),hn:h.distanceTo(n),rclose:snareNode.distanceTo(h),angle:z0,cabinAngle:A.rotation.z,wingY:y0,fov:cam.fov})
 }
 return {data,geometries:geom.size,maxCount};
};

// Joint-space verification with the same pose function as the viewport.
window.testLimbs=function(){
 let values=legSpan.map((L)=>({err:0,step:0,at:0,top:0,when:0}));
 let last;
 for(let j=0;j<576;j++){
   pose(j/24);let q=[];
   for(const [id,leg] of limbs.entries()){
     const bone=leg.bits.map(b=>b.position.clone());bone.push(leg.end.localToWorld(v(2.48*leg.s,11,0)));
     const r=values[id],def=legSpan[id];q.push(bone);
     for(let w=0;w<3;w++)r.err=Math.max(r.err,abs(bone[w].distanceTo(bone[w+1])-def[w]));
     if(last)for(let w=0;w<=3;w++){
        const d=bone[w].distanceTo(last[id][w]);
        if(d>r.step){r.step=d;r.at=j;r.joint=w}
        if(w==3&&d>r.top){r.top=d;r.when=j}
     }
   }
   last=q;
 }
 return values
};
