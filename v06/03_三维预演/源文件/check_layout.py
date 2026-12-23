from pathlib import Path
import bpy,json,os,math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent
a=Path(os.environ.get("SKY3",str(HERE.parent)))
bpy.ops.wm.open_mainfile(filepath=str(a/'第二架_机位与动作.blend'),load_ui=False,use_scripts=False)
s=bpy.context.scene
print("POV",s.frame_start,s.frame_end,s.render.fps,s.camera.name,'objects',len(s.objects))
assert s.objects['Port • daylight return'].parent.name=='A | Cabin reveal' and s.camera.data.clip_start<.025
assert len(s.timeline_markers)==20 and len(s.objects)>279 and s.frame_end==576 and s.render.fps==24
assert s.render.resolution_x==1080 and s.render.resolution_y==1920
images=[x for x in bpy.data.images if x.packed_file]
assert len(images)==7 and all('反射环境' not in x.name for x in images)
assert not s.objects['A • pressurized fuselage'].visible_camera
assert len(s.objects['A • side windows'].data.vertices)>1000
assert s.objects.get('A • rising wingtip') and s.objects.get('A • pylon')
near=bpy.data.objects['A | suspended junction of snare'];far=bpy.data.objects['B | silk grip'];claw=bpy.data.objects["Contact.001"]
p=s.objects['D • picked strands'];b=s.objects['D • primary tie']
qcheck=s.objects['B • contoured fuselage']
assert qcheck.data.uv_layers and s.objects['C • cephalothorax • frontal shell'].data.uv_layers
def comp(o):return o.matrix_world.translation
def tip(o):return o.matrix_world@Vector(o.data.splines[0].points[-1].co[:3])
def uv(o):
    x,y,z=world_to_camera_view(s,s.camera,comp(o))
    return [round(x,5),round(1-y,5),round(z,3)]
bands=[o for o in s.objects if o.name.startswith('Snare • band')]
seats=[o for o in s.objects if o.name.startswith('Seat • strand')]
assert len(bands)==12 and len(seats)==4,(len(bands),len(seats))
s.frame_set(3);assert not any(not b.hide_viewport for b in bands+seats)
s.frame_set(80);assert any(not b.hide_viewport for b in bands)
s.frame_set(450);assert any(not b.hide_viewport for b in seats) and not any(not b.hide_viewport for b in bands)
data=[]
refFile=HERE/'dynamics.json'
ref=json.loads(refFile.read_text(encoding='utf8')) if refFile.exists() else None
dmax=0
motion_src=HERE/'motion-proof.json'
motion=json.loads(motion_src.read_text(encoding='utf8'))['data'] if motion_src.exists() else []
if motion:assert len(motion)==576
reproject=0
lens_error=0
feathers={name:len([o for o in s.objects if o.name.startswith(name)]) for name in ('Foil • track','Peel • free edge','Bridle • arch')}
assert list(feathers.values())==[7,4,6],feathers
for fr in range(1,577):
 s.frame_set(fr)
 active=p if fr>=463 else b if 213<=fr<=381 else None
 dist=(comp(claw)-tip(active)).length if active else None
 count=len([o for o in s.objects if o.name.startswith('Web / F') and not o.hide_viewport])
 result=dict(frame=fr,wingA=uv(near),wingB=uv(far),hook=uv(claw),webs=count,tipError=round(dist,5) if dist!=None else None,lens=round(s.camera.data.lens,4))
 if ref:
    k=ref[fr-1]
    for key,jskey in [('wingA','ag'),('wingB','bg'),('hook','hook')]:
       gt=k[jskey][-2:];w=result[key]
       if max(map(abs,gt))<1.12:
          delta=max(abs(w[0]-(gt[0]+1)*.5),abs(w[1]-(1.-gt[1])*.5))
          dmax=max(dmax,delta)
          result[key+'_err']=round(delta,6)
 if motion:
    exact=motion[fr-1]
    for key,pt in [('wingB',exact['g']),('hook',exact['p'])]:
        if 0<=pt[0]<1080 and 0<=pt[1]<1920 and result[key][2]>0:
            observed=[result[key][0]*1080,result[key][1]*1920]
            pix=math.dist(observed,pt)
            reproject=max(reproject,pix)
            result[key+'_pixels']=round(pix,4)
    vertical=math.degrees(2*math.atan(18/s.camera.data.lens))
    lens_error=max(lens_error,abs(vertical-exact['fov']))
 data.append(result)
 if fr in (52,169,306,463,487,571):print(str(result),flush=True)
print('Packed:',len(images),'Web stages:',max(i['webs'] for i in data),'camera residual:',round(dmax,5),'max error(m)',max(i['tipError'] or 0 for i in data),flush=True)
assert max(i['webs'] for i in data)>12
assert all(d['tipError'] is None or d['tipError']<.109 for d in data),[(d['frame'],d['tipError']) for d in data if d['tipError'] and d['tipError']>=.109]
assert dmax<.004
if motion:
 print("Full precision screen residual px",round(reproject,5), "lens degrees",round(lens_error,6), flush=True)
 assert reproject<1.0 and lens_error<.002
report={'blender':bpy.app.version_string,'camera':s.camera.name,'fps':24,'frames':576,'markers':20,'sampledPoses':len(data),'cover':feathers,'pixelResidual':reproject if motion else None,'lensResidualDeg':lens_error if motion else None,'snareBands':len(bands),'nearStays':len(seats),'objects':len(s.objects),'packed':[i.name for i in images],'max_delta_screen':dmax,'points':data}
f=a.parent/'04_制作记录';f.mkdir(exist_ok=True,parents=True)
(f/'三维动作核对.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
print('Passed')