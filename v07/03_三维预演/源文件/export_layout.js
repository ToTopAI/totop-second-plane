// Companion scene hand-off for Blender blockout. Appended only in extract build.
window.collectLayout=async function(){
  let groups=[],meshes=[],objects=[],source=[],known=new Map(),varLines=[],parents=new Map();
  let data={groups,meshes,objects,curves:[],frameCount:576,timing:performanceTime,shotFrames:[55,75,122,162,201,339,396,452,486,571]};
  let uiCam=cam.clone();uiCam.name='Seat | 26A';stage.add(uiCam);
  function record(o){uiCam.copy(cam);uiCam.name="POV";return [...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]}
  function go(o,parent){
    if(o.isPoints)return;
    if(o.isLineSegments&&o.geometry.attributes.position.usage===T.DynamicDrawUsage){
      let n=o.geometry.attributes.position.count;let count=o.userData.fibres;let info={name:o.name,count,keys:[]};data.curves.push(info);varLines.push([o,info]);return;
    }
    let j=objects.length;
    let ma=o.material,mat=ma===eyesurf?{name:'Black mirror',rgb:[.005,.012,.027],met:.39,rgh:.104}:ma?{name:ma.name||o.name,rgb:ma.color?.toArray()||[.48,.65,.79],met:ma.metalness||.11,rgh:ma.roughness||.43}:null;
    if(ma&&mat){
     let cat=ma.userData?.category;if(ma.userData?.room)mat.rgb=ma.userData.rgb;
     if(ma===tone)mat={name:'Fur • brown',rgb:[.194,.15,.111],met:.14,rgh:.65,hair:true};
     if(cat===1||cat===7||ma===coat)mat.rgb=[.025,.029,.039];
     if(cat===2)mat.rgb=[.048,.038,.034];
     if(cat===6)mat.rgb=[.012,.018,.025];
     if(cat===4)mat.rgb=[.565,.61,.67];
     if(cat===5)mat.rgb=[.41,.52,.62];
     mat.cat=cat||0;mat.map=ma.userData?.design||null;
     if(o===back)mat={name:"Cloud atlas",rgb:[.14,.22,.366],met:0,rgh:.9,map:'env'};
    }
    let base={name:o.name||'Asset',type:o.type,mat,parent,idx:-1,keys:[],rest:record(o)};
    if(o.geometry){
      let g=o.geometry,key=g.uuid+' / '+(ma?.uuid||'?');
      if(!known.has(key)){
        let attr=g.attributes.position,points=Array.from(attr.array),indices=g.index?Array.from(g.index.array):null;
        let phase=g.attributes.showAt?Array.from(g.attributes.showAt.array):null;
        let uv=g.attributes.uv&&mat?.map?Array.from(g.attributes.uv.array):null;
        if(o===back&&uv)uv=uv.map((x,i)=>x*(i%2?sky.repeat.y:sky.repeat.x)+(i%2?sky.offset.y:sky.offset.x));
        if(ma===tone){
          let lite=[];for(let b=0;b<points.length;b+=24*3)lite.push(...points.slice(b,b+24));points=lite;
        }
        known.set(key,meshes.length);
        meshes.push({points,indices,phase,uv,line:o.isLineSegments||false});
      }
      base.idx=known.get(key)
    }
    objects.push(base);source.push(o);o.children.forEach(z=>go(z,j));
  }
  pose(12.48);go(stage,-1);go(back,0);go(pod,source.indexOf(A));
  const bindings=new Map();
  const fList=Array.from({length:576},(_,j)=>j);
  for(let j of fList){
    pose(j/24);uiCam.copy(cam);uiCam.name='POV';
    source.forEach((o,i)=>{let z=[j+1,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()];if(o===uiCam)z.push(cam.fov);objects[i].keys.push(z)});
    for(const band of snagField.knots){
      const key=band.name;
      if(!bindings.has(key))bindings.set(key,{name:key,count:1,radius:band.r,keys:[]});
      const N=key.startsWith('Bridle')?56:key.startsWith('Foil')?32:key.startsWith('Peel')?17:key.includes('band')?24:15;
      const point=Array.from({length:N},(_,k)=>band.points[Math.round(k*(band.points.length-1)/(N-1))].toArray());
      let info=bindings.get(key);
      if(!info.keys.length&&j>0){info.keys.push([1,0,[point]]);if(j>1)info.keys.push([j,0,[point]])}
      let gain=snagField.object.material.uniforms.coverage.value;
      info.keys.push([j+1,Math.min(1.,band.alpha*gain),[point]]);
    }
    for(let [o,inf] of varLines){
      if(j%2===1&&j!==575&&!(j>=32&&j<72||j>=192&&j<224||j>=335&&j<352||j>391&&j<424||j>=434&&j<576))continue;
      let P=o.geometry.attributes.position,seg=P.count/2/inf.count,pts=[];
      for(let i=0;i<inf.count;i++){
        let n=2*i*seg;
        const pt=k=>[P.getX(k),P.getY(k),P.getZ(k)];
        let skip=Math.ceil(inf.count/5);
        if(i%skip!==0&&i<inf.count-1)continue;
        let count=inf.name.includes("same")?17:inf.name.includes("picked")?11:7;
        let path=Array.from({length:count},(_,j)=>pt(n+(j===0?0:Math.round(j*seg/(count-1))*2-1)));pts.push(path);
      }
      inf.keys.push([j+1,o.visible?o.material.opacity:0,pts])
    }
  }
  for(const info of bindings.values()){
    let end=info.keys.at(-1);
    if(end[0]<576) info.keys.push([end[0]+1,0,end[2]]);
    data.curves.push(info)
  }
  for(let o of objects)if(o.keys.every(r=>r.slice(1).every((x,i)=>Math.abs(x-o.keys[0][i+1])<1e-6)))o.keys=[];
  const out=JSON.stringify(data,(key,value)=>typeof value==='number'?Math.round(value*100000)/100000:value);
  window.X_data=out;return [objects.length,meshes.length,data.curves.length,out.length,objects.filter(o=>o.keys.length).length,objects.filter(o=>o.type==='PerspectiveCamera')]
};