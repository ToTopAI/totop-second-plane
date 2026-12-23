"""Verify the baked camera and wing attachments, in zero-based frames.
Requires motion.cjs and rig.cjs output from the same build. No rendering.
"""
from pathlib import Path
import math, json
root=Path(__file__).resolve().parent
raw=json.loads((root/'motion-proof.json').read_text(encoding='utf8'))
joints=json.loads((root/'limbs.json').read_text(encoding='utf8'))
d=raw['data']
def need(test,desc):
    if not test: raise RuntimeError(desc)
def peak(key,start,stop):
    k=max(range(start,stop),key=lambda i:d[i][key])
    return [k,round(d[k][key],6)]
need(len(d)==576 and all(z['f']==j for j,z in enumerate(d)), 'one pose for every frame')
need(len(joints)==8, 'eight legs')
bone=max(z['err'] for z in joints)
need(bone<1e-7,'length drift in rig')
need(all(abs(z['zoom']-1)<1e-4 for z in d[:55]+d[140:]), 'zoom outside intended sequence')
first,second=peak('zoom',55,75),peak('zoom',75,113)
lower=peak('drop',115,175)
need(2.6<first[1]<2.87 and 6.5<second[1]<6.68, 'two gesture peaks')
need(all(2.69<=x['zoom']<=2.73 for x in d[69:75]),'first focus hold')
need(lower[1]>.98 and d[lower[0]]['phone'][2]-d[14]['phone'][2]>.19,'physical camera withdrawal')
err=max(abs(math.degrees(2*math.atan(math.tan(math.radians(74.85)/2)/z['zoom']))-z['fov']) for z in d)
need(err<1e-4,'lens projection')
pins={}
slip=0
for j,z in enumerate(d[:571]):
    q=z['measured'];ps=q['pins']
    need(len(ps)==len(set(t['id'] for t in ps)), 'duplicate pin')
    if j<407:need(not ps, 'early contact')
    for p in ps:
        k=p['id']
        if k not in pins: pins[k]=dict(first=j,at=p['at'],point=p['local'])
        slip=max(slip,math.dist(p['local'],pins[k]['point']))
        need(abs(pins[k]['at']-p['at'])<1.e-6,'nonpersistent timestamp')
    need(len(ps)==len(pins),'pin released before the cut')
    if j>=427:need(len(ps)==10,'not fully attached')
need(len(pins)==10 and min(x['first'] for x in pins.values())==407 and max(x['first'] for x in pins.values())==427,'sequence timing')
need(slip<=1e-6,'unintended movement across metal')
need(max(d[j]['measured']['wraps'] for j in range(407,470))==3,'wrap count')
need(max(z['measured']['loose'] for z in d)==14, 'loose fibre count')
need(all(270.<z['measured']['nearLength']<345. for z in d[407:571]),'junction tension')
need(raw['summary']['seated']<.006 and raw['summary']['screenGap']>99,'hook continuity or projected separation')
q={'frames':576,'fps':24,'zeroBased':True,'legs':len(joints),'maxSegmentLengthResidual':bone,'lens':{'gesture1Peak':first,'gesture2Peak':second,'loweredPeak':lower,'backTo1x':140,'maxProjectionErrorDeg':err},'landing':{'firstContact':407,'allAttached':427,'maxLocalSlip':slip,'pinsByTime':sorted(pins.values(),key=lambda t:t['first']),'wraps':3,'looseFilaments':14},'summary':raw['summary'],'limits':'Kinematic checks in the authored scene, not aerodynamic or aircraft structural calculations. Screen gap uses the two object pivots, not their contours.'}
(root/'audit6.json').write_text(json.dumps(q,ensure_ascii=False,indent=2),encoding='utf8')
print('576 frames,',len(joints),'legs, length error',bone,'zoom',first,second,'drop',lower,'pin slip',slip)
