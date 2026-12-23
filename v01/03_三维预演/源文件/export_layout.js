// Companion scene hand-off for Blender blockout. Appended only in extract build.
window.collectLayout=async function(){
  let groups=[],meshes=[],objects=[],source=[],known=new Map(),varLines=[],parents=new Map();
  let data={groups,meshes,objects,curves:[],frameCount:480};
  let uiCam=cam.clone();uiCam.name='Seat | 26A';stage.add(uiCam);
  function record(o){uiCam.copy(cam);uiCam.name="POV";return [...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]}
  function go(o,parent){
    if(o.isPoints||o.material===tone)return;
    if(o.isLineSegments&&o.geometry.attributes.position.usage===T.DynamicDrawUsage){
      let n=o.geometry.attributes.position.count;let count=[10,2,16,6,3,3][varLines.length];let info={name:o.name,count,keys:[]};data.curves.push(info);varLines.push([o,info]);return;
    }
    let j=objects.length;
    let ma=o.material,mat=ma===eyesurf?{name:'Black mirror',rgb:[.005,.012,.027],met:.39,rgh:.104}:ma?{name:ma.name||o.name,rgb:ma.color?.toArray()||[.48,.65,.79],met:ma.metalness||.11,rgh:ma.roughness||.43}:null;
    let base={name:o.name||'Asset',type:o.type,mat,parent,idx:-1,keys:[],rest:record(o)};
    if(o.geometry){
      let g=o.geometry,key=g.uuid+' / '+(ma?.uuid||'?');
      if(!known.has(key)){
        let attr=g.attributes.position,points=Array.from(attr.array),indices=g.index?Array.from(g.index.array):null;
        let phase=g.attributes.showAt?Array.from(g.attributes.showAt.array):null;
        known.set(key,meshes.length);
        meshes.push({points,indices,phase,line:o.isLineSegments||false});
      }
      base.idx=known.get(key)
    }
    objects.push(base);source.push(o);o.children.forEach(z=>go(z,j));
  }
  pose(11.12);go(stage,-1);
  const fList=Array.from({length:480},(_,j)=>j).filter(f=>f%3===0||f>276&&f<292||f>=321&&f<342||f>=387&&f<441||f>=469);
  for(let j of fList){
    pose(j/24);uiCam.copy(cam);uiCam.name='POV';
    source.forEach((o,i)=>{let z=[j+1,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()];if(o===uiCam)z.push(cam.fov);objects[i].keys.push(z)});
    for(let [o,inf] of varLines){
      let P=o.geometry.attributes.position,seg=P.count/2/inf.count,pts=[];
      for(let i=0;i<inf.count;i++){
        let n=2*i*seg;
        const pt=k=>[P.getX(k),P.getY(k),P.getZ(k)];
        if(inf.count>6&&i%3!==0&&i<inf.count-1)continue;
        let count=inf.count===2?13:5;
        let path=Array.from({length:count},(_,j)=>pt(n+(j===0?0:Math.round(j*seg/(count-1))*2-1)));pts.push(path);
      }
      inf.keys.push([j+1,o.visible?o.material.opacity:0,pts])
    }
  }
  for(let o of objects)if(o.keys.every(r=>r.slice(1).every((x,i)=>Math.abs(x-o.keys[0][i+1])<1e-6)))o.keys=[];
  const out=JSON.stringify(data,(key,value)=>typeof value==='number'?Math.round(value*100000)/100000:value);
  window.X_data=out;return [objects.length,meshes.length,data.curves.length,out.length,objects.filter(o=>o.keys.length).length,objects.filter(o=>o.type==='PerspectiveCamera')]
};