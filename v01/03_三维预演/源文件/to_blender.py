"""Blender 5.2 — extract an editable motion layout. No offline frames."""
import math,json,os,sys
from pathlib import Path
from mathutils import Vector,Quaternion
import bpy
root=Path(__file__).resolve().parent
out=Path(os.environ.get("SKY3",str(root)))
DATA=json.loads((root/"layout.json").read_text(encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name="第二架 • 20s / 24fps"
bpy.context.preferences.filepaths.save_version=0
if hasattr(bpy.context.preferences.edit,"keyframe_new_interpolation_type"):
    bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
s.frame_start=1;s.frame_end=480;s.render.fps=24
s.unit_settings.system='METRIC'
s.render.resolution_x=540;s.render.resolution_y=960;s.render.resolution_percentage=100
s.render.filepath="//preview/"
s.world=bpy.data.worlds.new("Clouds | viewport blue")
s.world.color=(.045,.155,.32)
s.view_settings.view_transform='AgX'
def coll(n):
    c=bpy.data.collections.new(n);s.collection.children.link(c);return c
G=[coll(n) for n in ("00  视点 / POV","01  本机翼面 / Wing A","02  白色客机 / Jet B","03  巨蛛 / Chitin","04  八条步足 / Legs","05  空中蛛网 / Veil","06  动态拉丝 / Lines","07  灯光 / Sky")]
def obj(n,me,layer,parent=None):
    o=bpy.data.objects.new(n,me);G[layer].objects.link(o)
    if parent:o.parent=parent
    if me is None:o.empty_display_type='PLAIN_AXES';o.empty_display_size=.32
    return o
mats={}
def mat(d):
    name=d["name"]
    if name in mats:return mats[name]
    m=bpy.data.materials.new(name);mats[name]=m
    m.diffuse_color=(*d["rgb"],1);m.metallic=d["met"];m.roughness=d["rgh"];m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs["Base Color"].default_value=(*d["rgb"],1)
    p.inputs["Metallic"].default_value=d["met"];p.inputs["Roughness"].default_value=d["rgh"]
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
                        g=round((phase+.31)*24/6)*6+1
                        cells.setdefault(g,[]).append(pair)
                    for f,cell in sorted(cells.items()):
                        z=obj("Web / F%03d"%f,curve("Arcs",.038,web,join(cell)),5,parent)
                        show(z,1,False);show(z,max(1,f),True)
                        cu=z.data
                        for fr,rad in ((f,.004),(f+10,.045),(max(f+11,163),.045),(237,.017),(344,.009)):
                            cu.bevel_depth=rad;cu.keyframe_insert(data_path='bevel_depth',frame=fr)
                else:
                    rr=.003 if layer==1 else .021
                    me=curve(n,rr,mat(src['mat']),join(pairs))
            else:
                ix=raw['indices'] if raw['indices'] else range(len(points))
                fs=list(zip(ix[::3],ix[1::3],ix[2::3]))
                me=bpy.data.meshes.new(n);me.from_pydata(points,[],fs);me.update()
                me.polygons.foreach_set("use_smooth",[True]*len(me.polygons));me.materials.append(mat(src["mat"]))
            meshes[idx]=me
    if src['type']=='PerspectiveCamera':
        me=bpy.data.cameras.new("Seat • right");me.sensor_fit='VERTICAL';me.sensor_height=36;me.sensor_width=20.25;me.clip_start=.06;me.clip_end=3500
        me.passepartout_alpha=1
    o=obj(n,me,layer,parent);objects.append(o);apply(o,src['rest'])
    if o.type=='CAMERA':s.camera=o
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
    if "picked" in name or "arch" in name:r=.0065
    elif "same" in name:r=.01
    else:r=.033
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
for f,name in ((1,'01 悬停'),(61,'02 漫天显网'),(153,'03 承重丝下沉'),(195,'04 前足入网'),(246,'05 巨蛛全景'),(281,'06 远翼先抬'),(287,'07 远机侧翻'),(332,'08 震动传回'),(374,'09 回到本机'),(396,'10 钩尖接丝'),(421,'11 本机提翼'),(427,'12 机舱一顿'),(459,'13 眼中倒影'),(477,'14 成片切黑')):
    s.timeline_markers.new(name,frame=f)
for n,energy,col,rot in [('Key',3.6,(1,.9,.76),(.33,-.74,-.21)),('Fill',1.35,(.61,.8,1),(.42,.66,.53))]:
    l=bpy.data.lights.new(n,"SUN");l.energy=energy;l.angle=.34;l.color=col;z=obj(n,l,7);z.rotation_euler=rot
s.render.engine='BLENDER_WORKBENCH'
def shade(sh):
    sh.type='SOLID';sh.light='STUDIO';sh.color_type='MATERIAL';sh.background_type='WORLD';sh.studio_light='paint.sl';sh.show_specular_highlight=True
    sh.show_shadows=False;sh.show_cavity=True;sh.cavity_type='WORLD'
shade(s.display.shading)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.clip_end=3500;sp.clip_start=.05;sp.overlay.show_overlays=False
            sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=8;sp.region_3d.view_distance=160
            shade(sp.shading)
notes=bpy.data.texts.new("使用说明 | READ ME")
notes.write("第二架  ·  20 秒视窗样片\n1–480 帧，24 fps，9∶16。导入视窗运动与镜头，打开为巨蛛全景。\nShift + 左方向键回开头，空格播放，数字键盘 0 退出相机。\n机位和飞行器、巨蛛的足节及前足抓线均为预演级，动画已烘焙。\n在场景集合中可分别编辑机翼、白色远机、眼群、八足和蛛丝。\n摄影机遮幅、最后四帧切黑、云层、毛发、眼睛反射、影调及声音请使用配套实时视窗或 MP4 检视。\n本文件用于检查空间与动作，未运行离线渲染。")
s.frame_set(267)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'第二架_机位与动作.blend'),compress=True)
print('Baked layout',len(s.objects),s.frame_current,flush=True)