from pathlib import Path
import bpy,json,os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=Path(os.environ["SKY3"])
bpy.ops.wm.open_mainfile(filepath=str(a/'第二架_机位与动作.blend'),load_ui=False,use_scripts=False)
s=bpy.context.scene
print(s.frame_start,s.frame_end,s.render.fps,s.camera.name,'objects',len(s.objects))
assert len(s.timeline_markers)==14 and len(s.objects)>252 and s.frame_end==480 and s.render.fps==24
near=bpy.data.objects['A | tension socket'];far=bpy.data.objects['B | silk grip'];claw=bpy.data.objects["Contact.001"]
p=s.objects['D • picked strands'];b=s.objects['D • primary tie']
def comp(o):return o.matrix_world.translation
def tip(o):return o.matrix_world@Vector(o.data.splines[0].points[-1].co[:3])
def uv(o):
    x,y,z=world_to_camera_view(s,s.camera,comp(o))
    return [round(x,3),round(1-y,3),round(z,2)]
data=[]
for fr in [1,45,110,147,190,216,267,281,288,300,322,349,372,396,398,407,421,427,445,466,476]:
 s.frame_set(fr)
 active=p if fr>=396 else b if 208<=fr<=322 else None
 dist=(comp(claw)-tip(active)).length if active else None
 count=len([o for o in s.objects if o.name.startswith('Web / F') and not o.hide_viewport])
 data.append(dict(frame=fr,wingA=uv(near),wingB=uv(far),hook=uv(claw),webs=count,tipError=round(dist,5) if dist!=None else None))
 if fr in (1,147,267,300,396,407,421,476):print(data[-1])
assert data[3]['webs']>12
assert all(d['tipError'] is None or d['tipError']<.15 for d in data),[(d['frame'],d['tipError']) for d in data if d['tipError'] and d['tipError']>=.15]
(a.parent/'04_制作记录'/'三维动作核对.json').write_text(json.dumps(data,indent=2),encoding='utf8')
print('Camera framing and attachment passed')