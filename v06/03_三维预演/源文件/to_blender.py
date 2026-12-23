"""Blender 5.2 — extract an editable motion layout. No offline frames."""
import math,json,os,sys
from pathlib import Path
from mathutils import Vector,Quaternion
import bpy,numpy as np
root=Path(__file__).resolve().parent
out=Path(os.environ.get("SKY3",str(root.parent)))
DATA=json.loads((root/"layout.json").read_text(encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name="第二架 • 06 舷窗 • 24s / 24fps"
bpy.context.preferences.filepaths.save_version=0
if hasattr(bpy.context.preferences.edit,"keyframe_new_interpolation_type"):
    bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
s.frame_start=1;s.frame_end=576;s.render.fps=24
s.unit_settings.system='METRIC'
s.render.resolution_x=1080;s.render.resolution_y=1920;s.render.resolution_percentage=100
s.render.filepath="//preview/"
s.world=bpy.data.worlds.new("Clouds | viewport blue")
s.world.color=(.045,.155,.32)
s.view_settings.view_transform='Standard'
def coll(n):
    c=bpy.data.collections.new(n);s.collection.children.link(c);return c
G=[coll(n) for n in ("00  视点 / POV","01  本机翼面 / Wing A","02  白色客机 / Jet B","03  巨蛛 / Chitin","04  八条步足 / Legs","05  空中蛛网 / Veil","06  动态拉丝 / Lines","07  灯光 / Sky","08  窗外反射机身 / Hull","09  舷窗内饰 / Cabin")]
def obj(n,me,layer,parent=None):
    o=bpy.data.objects.new(n,me);G[layer].objects.link(o)
    if parent:o.parent=parent
    if me is None:o.empty_display_type='PLAIN_AXES';o.empty_display_size=.32
    return o
tex_files={'env':'云海纵深','skin':'前足黑甲','foil':'银翼蒙皮','jet':'双发客机','face':'头胸与眼群','brow':'主眼周围甲片','limb':'足节反光与刚毛'}
img={}
for label,n in tex_files.items():
    p=out/'材质'/(n+'.png')
    im=bpy.data.images.load(str(p),check_existing=True)
    im.name=n
    im.pack()
    im.filepath='//材质/'+p.name
    im.use_fake_user=True
    img[label]=im
def time_for(x):
    # Map source cue time to the frame of the recorded cut.
    points=DATA["timing"]
    for a,b in zip(points,points[1:]):
        if a[1]<=x<b[1]:return a[0]+(b[0]-a[0])*(x-a[1])/(b[1]-a[1])
    return 0 if x<0 else points[-1][0]
mats={}
def mat(d):
    name=d["name"]
    if name in mats:return mats[name]
    m=bpy.data.materials.new(name);mats[name]=m
    m.diffuse_color=(*d["rgb"],1);m.metallic=d["met"];m.roughness=d["rgh"];m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs["Base Color"].default_value=(*d["rgb"],1)
    p.inputs["Metallic"].default_value=d["met"];p.inputs["Roughness"].default_value=d["rgh"]
    if d.get('map') in img:
        typ=d['map']
        tex=m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=img[typ]
        tex.name=tex.image.name
        tex.location=(-450,200)
        tex.extension='MIRROR' if typ=='env' else 'REPEAT'
        if typ=='env':
            emission=m.node_tree.nodes.new('ShaderNodeEmission')
            emission.location=(0,270)
            m.node_tree.links.new(tex.outputs['Color'],emission.inputs[0])
            m.node_tree.links.new(emission.outputs[0],m.node_tree.nodes.get('Material Output').inputs['Surface'])
            p.hide=True
        elif d.get('cat')==6:
            tex.label='角质细节'
            bn=m.node_tree.nodes.new('ShaderNodeBump')
            bn.location=(-165,-106)
            bn.inputs["Distance"].default_value=.038
            bn.inputs["Strength"].default_value=.15
            m.node_tree.links.new(tex.outputs['Color'],bn.inputs['Height'])
            m.node_tree.links.new(bn.outputs[0],p.inputs['Normal'])
        else:
            m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
            if typ=='face' and d.get("cat")==3:
                p.inputs["Metallic"].default_value=.39
                p.inputs["Roughness"].default_value=.038
                p.inputs["Coat Weight"].default_value=1.0
                p.inputs["Coat Roughness"].default_value=.047
            if typ=='face' and d.get("cat")==2:
                ex=m.node_tree.nodes.new('ShaderNodeTexImage')
                ex.location=(-450,-117);ex.image=img['brow']
                ex.label='眼周细节'
        m.node_tree.nodes.active=tex
    return m
def tint(n,rgb):return mat(dict(name=n,rgb=rgb,met=.15,rgh=.46))
silk=tint("Pulled silk",(.90,.88,.78))
web=tint("Atmospheric silk",(.61,.80,.96))
def show(o,fr,on):
    for pr in ['hide_viewport','hide_render']:
        setattr(o,pr,not on);o.keyframe_insert(data_path=pr,frame=fr)
def apply(obj,xf):
    obj.location=xf[:3];obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=Quaternion((xf[6],xf[3],xf[4],xf[5])).normalized()
    obj.scale=xf[7:10]
def curve(n,r,ma,paths):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=r;cu.bevel_resolution=0
    cu.materials.append(ma)
    for P in paths:
        sp=cu.splines.new('POLY');sp.points.add(len(P)-1);sp.points.foreach_set("co",[k for p in P for k in (*p,1)])
    return cu
def join(pairs):
    a=[]
    for m,n in pairs:
        if a and a[-1][-1]==m:a[-1].append(n)
        else:a.append([m,n])
    return a
pivot=obj('World alignment • Y up → Z up',None,0)
pivot.rotation_euler.x=math.pi*.5
objects=[];meshes={};layers=[]
for k,src in enumerate(DATA['objects']):
    n=src['name'];ip=src['parent'];parent=pivot if ip<0 else objects[ip]
    layer=layers[ip] if ip>=0 else 0
    if ip==0:
        layer={'A':1,'B':2,'C':4 if "leg" in n else 3,'D':5}.get(n[0],0)
    if n=="Distant atmosphere":layer=7
    if n in ("A | pressure cabin","A | outer wing and power plant"):layer=8
    if n=='A | Cabin reveal':layer=9
    layers.append(layer)
    idx=src['idx'];me=None
    if idx>=0:
        if idx in meshes:me=meshes[idx]
        else:
            raw=DATA['meshes'][idx];vs=raw['points'];points=list(zip(vs[0::3],vs[1::3],vs[2::3]))
            if raw['line']:
                pairs=list(zip(points[::2],points[1::2]))
                if raw['phase']:
                    cells={}
                    for i,pair in enumerate(pairs):
                        phase=(raw["phase"][i*2]+raw["phase"][i*2+1])*.5
                        g=round(time_for(phase+.29)*24/5)*5+1
                        cells.setdefault(g,[]).append(pair)
                    for f,cell in sorted(cells.items()):
                        z=obj("Web / F%03d"%f,curve("Arcs",.038,web,join(cell)),5,parent)
                        show(z,1,False);show(z,max(1,f),True)
                        cu=z.data
                        for fr,rad in ((f,.004),(f+10,.045),(max(f+11,189),.045),(254,.012),(382,.004)):
                            cu.bevel_depth=rad;cu.keyframe_insert(data_path='bevel_depth',frame=fr)
                else:
                    rr=.0027 if layer==1 else .009 if layer==2 else .00056 if layer==9 else .018
                    if src['mat'].get('hair'):
                        rr=.017
                        if "bristles" in n or "hairs" in n:rr=.012
                        if "upper" in n:rr=.008
                    me=curve(n,rr,mat(src['mat']),join(pairs))
            else:
                ix=raw['indices'] if raw['indices'] else range(len(points))
                fs=list(zip(ix[::3],ix[1::3],ix[2::3]))
                me=bpy.data.meshes.new(n);me.from_pydata(points,[],fs);me.update()
                me.polygons.foreach_set("use_smooth",[True]*len(me.polygons));me.materials.append(mat(src["mat"]))
                if raw.get("uv"):
                    uv=me.uv_layers.new(name="Calibrated UV")
                    table=np.asarray(raw['uv'],dtype=np.float32).reshape(-1,2)
                    indices=np.empty(len(me.loops),dtype=np.int32)
                    me.loops.foreach_get('vertex_index',indices)
                    uv.data.foreach_set('uv',table[indices].reshape(-1))
            meshes[idx]=me
    if src['type']=='PerspectiveCamera':
        me=bpy.data.cameras.new("Seat • right");me.sensor_fit='VERTICAL';me.sensor_height=36;me.sensor_width=20.25;me.clip_start=.02;me.clip_end=112000
        me.passepartout_alpha=1
    o=obj(n,me,layer,parent);objects.append(o);apply(o,src['rest'])
    if o.type=='CAMERA':s.camera=o
    if layer==8:
        o.visible_camera=False
        o["optical_path"]="Only visible in the reflection pass"
    if n.startswith(("B • wraps /","B • loosely wrapped","B • trailing fibres","B • gossamer outer layer")):
        show(o,1,False);show(o,61 if "wraps /" in n else 70,True)
    if n.startswith(("A • pull fibres","A • detached wisps","A • fibril highlights","A • contact shadows")):
        show(o,1,False);show(o,382,True)
    if n=="Distant atmosphere":o.hide_select=True
    if src['keys']:
        rec=src["keys"]
        for fr,*q in rec:
            apply(o,q)
            for prop in ('location','rotation_quaternion','scale'):
                o.keyframe_insert(data_path=prop,frame=fr)
            if o.type=='CAMERA':
                me.lens=18/math.tan(math.radians(q[10])*.5);me.keyframe_insert(data_path="lens",frame=fr)
print('Scene geometry and motion imported',len(objects),flush=True)
for item in DATA["curves"]:
    ks=item['keys'];name=item["name"]
    if "picked" in name or "to arch" in name:r=.0052
    elif "same" in name:r=.007
    else:r=.033
    r=item.get("radius",r)
    cu=curve(name,r,silk,ks[0][2]);o=obj(name,cu,6,pivot)
    for j,(fr,opacity,chains) in enumerate(ks):
        state=opacity>=.01
        if j==0 or (ks[j-1][1]>=.01)!=state:show(o,fr,state)
        cu.bevel_depth=r*max(.001,min(1.,opacity*2));cu.keyframe_insert(data_path="bevel_depth",frame=fr)
        if not state:continue
        for spline,chain in zip(cu.splines,chains):
            for point,co in zip(spline.points,chain):
                point.co=(*co,1);point.keyframe_insert(data_path="co",frame=fr)
    print(name,"baked",flush=True)
for f,name in [[1,"01 追拍远机"],[38,"02 突然挂网"],[56,"03 第一次推近"],[75,"04 第二次推近"],[92,"05 看清缠绕"],[114,"06 机头下坠"],[123,"07 放下手机"],[141,"08 窗台"],[163,"09 重新举起"],[202,"10 前足触网"],[306,"11 巨蛛"],[340,"12 第一次绷响"],[346,"13 远机翻转"],[397,"14 视线下移"],[408,"15 首根丝粘住"],[416,"16 主束落翼"],[463,"17 钩尖挑丝"],[487,"18 第二次绷响"],[493,"19 本机提翼"],[572,"20 切黑"]]:
    s.timeline_markers.new(name,frame=f)
for n,energy,col,rot in [('Key',3.6,(1,.9,.76),(.33,-.74,-.21)),('Fill',1.35,(.61,.8,1),(.42,.66,.53))]:
    l=bpy.data.lights.new(n,"SUN");l.energy=energy;l.angle=.34;l.color=col;z=obj(n,l,7);z.rotation_euler=rot
G[8].hide_viewport=True
s.render.engine='BLENDER_WORKBENCH'
def shade(sh):
    sh.type='SOLID';sh.light='STUDIO';sh.color_type='TEXTURE';sh.background_type='WORLD';sh.studio_light='paint.sl';sh.show_specular_highlight=True
    sh.show_shadows=False;sh.show_cavity=False;sh.cavity_type='WORLD'
shade(s.display.shading)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.clip_end=112000;sp.clip_start=.02;sp.overlay.show_overlays=False
            sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=2;sp.region_3d.view_distance=160
            shade(sp.shading)
notes=bpy.data.texts.new("使用说明 | READ ME")
notes.write("""第二架   /   云层之上的蛛网
24 秒 · 576 帧 · 9∶16 · 24 帧每秒

打开在第 319 帧，可见三维机位和巨蛛的全景。
Shift + 左方向键回片头，空格播放，数字键盘 0 切换相机视图。
第 56 帧与第 75 帧是两次变焦。第 123 帧开始放低手机。第 408 帧起检查丝束落点。

这是可编辑的 Blender 动作与材质工程。客机、主眼、口器、八足和前方机翼各自独立。
七张静态材质均已打包。视窗中保留一部分毛发和牵引线，方便拖动时间线。
第 08 集合单独保存反射用的机身、窗列、发动机、远翼和尾翼。默认隐藏，供分离查看。
第 06 集合里 Snare 为远机绑缚，Seat 为本机承力丝，Foil 为贴翼丝，Peel 为游丝。最细纤维仅在 WebGL 里绘制。
第 09 集合保存舷窗密封圈、内壁和扶手，跟随本机转动。
大气散射、镜面着色、动态丝线高光、舷窗前景、切黑和声音以同目录的实时网页和 MP4 为准。
""")
s.frame_set(319)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'第二架_机位与动作.blend'),compress=True)
print('Baked layout',len(s.objects),s.frame_current,flush=True)