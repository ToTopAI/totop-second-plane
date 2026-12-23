"""The second aircraft. 48 kHz 24-second cabin perspective, procedural foley only.
Cues match frame numbers in the 24 fps viewport version. No external clips or vocals.
"""
import numpy as np
from scipy.signal import butter,sosfilt,lfilter,iirpeak,fftconvolve
from scipy.io.wavfile import write
from pathlib import Path
rng=np.random.default_rng(2171307)
S=48000; duration=24.; N=int(duration*S); t=np.arange(N)/S; Y=np.zeros((N,2)); pi=np.pi;tau=2*pi
def env(x,a,b):
 r=np.clip((x-a)/(b-a),0,1);return r*r*(3-2*r)
def curve(x,kv):
 from scipy.interpolate import PchipInterpolator
 return PchipInterpolator(*zip(*kv))(x.clip(kv[0][0],kv[-1][0]))
def osc(x,freq,phase=0):
 f=np.asarray(freq)
 return np.sin(np.cumsum(f)*tau/S+phase) if f.ndim else np.sin(tau*x*freq+phase)
def band(x,lo,hi):
 n=sosfilt(butter(3,[lo,hi],fs=S,btype="bandpass",output="sos"),rng.normal(size=len(x)))
 return n/max(.0000001,n.std())
def pan(x,p=0):return np.stack([x*np.sqrt((1-p)*.5),x*np.sqrt((1+p)*.5)],axis=-1)
def put(sig,p=0,at=0):
 k=int(round(S*at));n=min(len(sig),N-k)
 if n>0:Y[k:k+n]+=pan(sig,p)[:n]
def local(d):return np.arange(int(S*d))/S
def peak(x,m,s):return np.exp(-np.square((x-m)/s))
def gust(at,d,g,p,lo,hi):
 x=local(d);s=band(x,lo,hi)+.153*band(x,hi*.72,hi*3.47)+.045*band(x,hi*2.1,hi*10)
 put(g*s*np.sin(np.pi*x/d)**2,p,at)
def rattle(at,d,vol,position,n=31):
 for _ in range(int(n*d)):
  j=rng.uniform(.001,d)
  z=local(.112);f=rng.uniform(410,1060)
  s=.33*band(z,230,1020)+.46*band(z,360,3160)+.053*band(z,5100,9400)+.27*osc(z,f)+.18*osc(z,f*1.863)
  a=(1-np.exp(-1810*z))*np.exp(-z*rng.uniform(69,244))
  put(s*a*vol*rng.uniform(.26,1.)*(1-j/d)**.72,np.clip(position+rng.uniform(-.28,.28),-.94,.94),at+j)
def tear(at,d,v,p,h=1):
 x=local(d);z=(np.maximum(0,np.sin(pi*x/d))**.8)
 m=np.maximum(0,band(x,16,46)+.5*band(x,63,119))**1.4
 s=band(x,118*h,511*h)+.34*band(x,441*h,983*h)+.17*band(x,1000*h,4000*h)
 put(s*z*(.29+.33*m)*v,p,at)
def strut(at,d,v,p,scale=1,reverse=False):
 # Slow bending metal. A pulse train excites several short resonances.
 x=local(d);z=np.linspace(0,1,len(x))
 rate=scale*(19+19*env(z,.0,.36)-21*env(z,.32,.95)+.8*band(x,6,24)+1.28*band(x,22,94))
 if reverse:rate=rate[::-1]
 impulses=(np.maximum(0,osc(x,rate))**13-.09)*(.64+.26*band(x,27,619))
 s=band(x,55,323)*.047
 for f,q,g in [(115.77,6,.53),(237.6,8,.39),(312,14,.32),(579,17,.23),(693,14,.27),(1201,24,.12),(2630,24,.06)]:
  y=lfilter(*iirpeak(f*scale,q,fs=S),impulses)
  s+=g*y/max(1e-5,y.std())
 put(v*s*np.maximum(0,np.sin(pi*z))**1.6,p,at)
def buck(at,v,p=.28,scale=1):
 # Leading click, lower slam and secondary response lag the web by six frames.
 x=local(2.55);u=x/scale
 a=(1-np.exp(-191*x))*np.exp(-5.17*u)
 base=osc(x,44/scale+88*np.exp(-46*u))*.57+osc(x,83/scale+26*np.exp(-22*u))*.34+band(x,46,142)*.37
 b=(.391*band(x,92,367)+.22*band(x,315,1030)+.08*band(x,1200,6600))*np.exp(-21.5*u)*(1-np.exp(-898*u))
 put((a*base+b)*v,p,at)
 put(v*(.26*band(x,46,236)+.19*osc(x,66/scale))*a,p*-.36,at+.135)
 rattle(at+.007,.66,.153*v,p,58)
def snap(at,v,p=.23,scale=1):
 # A split fibre breaking in slow arcs. No elastic cartoon pitch-drop.
 x=local(.94)
 s=.68*band(x,237,1900)*np.exp(-x*63)+.216*band(x,1230,8300)*np.exp(-x*110)
 for f,q,w in [(195,10.6,.27),(279.4,15,.23),(472.87,12.7,.1),(1281,23.7,.074),(2180,31.4,.051)]:
  g=scale*f*(1-.083*np.exp(-32*x)+.008*np.sin(47*x)+.017*env(x,.09,.42))
  s+=osc(x,g+band(x,7,175)*2.2)*w*np.exp(-x*q)
 put(v*(1-np.exp(-1420*x))*s,p,at)
 rattle(at+.031,.23,.125*v,p,97)
def strain(at,d,vol,pitch,l=-.1,r=.32):
 x=local(d);frac=x/d
 # Woven high partials; energy runs down the network before the large movement.
 drift=1+.032*np.sin(7.8*x+.3)+.016*np.sin(19.4*x)+.09*env(frac,.1,.83)+.024*band(x,1.95,8.2)
 s=band(x,pitch*.56,pitch*2.38)*.13
 for q,w in [(1.,.62),(1.483,.41),(2.015,.31),(3.118,.089),(4.96,.071)]:
  s+=w*osc(x,q*pitch*drift,rng.random()*pi)*(.8+.22*band(x,2.4,19.3))
 put(s*vol*(np.maximum(0,np.sin(pi*frac))**1.86),l+(r-l)*frac,at)
# The cabin is the one stable acoustic point of view, including when the phone is lowered.
cab=curve(t,[(0,.74),(.93,.85),(2.34,.738),(4.33,.673),(5.2,.704),(6.14,.579),(7.42,.374),(8.16,.37),(9.42,.43),(11.6,.32),(12.91,.177),(13.85,.092),(14.39,.70),(15.82,.63),(16.65,.88),(18.12,.59),(19.26,.268),(20.13,.042),(20.5,.51),(21.21,.81),(21.9,.56),(22.77,.29),(23.65,.115)])
flutter=.89+.048*np.sin(tau*.787*t)+.021*np.sin(tau*1.41*t)+.062*band(t,.65,2.15)
for p in [-.74,.67]:
 air=band(t,85,443)*.042+band(t,471,2133)*.016+band(t,2019,7310)*.0048+band(t,36,111)*.036
 put(cab*air*flutter,p)
rpm=1+.0048*np.sin(1.6*t)+.0027*np.sin(3.51*t)+.022*env(t,16.38,17.31)+.066*env(t,20.47,22.06)
for i,(p,f,g) in enumerate([(.24,77.1,.049),(-.21,82.2,.028),(.14,154.12,.024),(.28,239.4,.011),(.32,477.8,.0044),(-.34,854.4,.0036)]):
 put(cab*g*osc(t,f*rpm+band(t,.1,.88)*.36),p)
def drag_line(at,d,level,bias,across=0.,mult=1.):
 # A fan of short filament scrapes with individual resonant lengths, stereo pan follows the load.
 x=local(d)
 out=np.zeros(len(x))
 for k in range(19):
  mark=d*(.072+.84*(k/19)**1.47+rng.uniform(-.013,.012))
  freq=(192.+14*k+111.*(k%3)+rng.uniform(-19,19))*mult
  seg=local(min(.49,d-mark+.03));u=np.maximum(seg,0)
  B=band(seg,164,1027)*.3+band(seg,1507,5630)*.049+band(seg,4137,8342)*.038
  tension=(.81+.54*env(u,.0002,.063)-.36*env(u,.06,.28)+.009*np.sin(u*49.1)+.017*band(seg,8,70))
  wh=.296*osc(seg,freq*tension)+.104*osc(seg,2.483*freq*tension)+.057*osc(seg,4.927*freq*tension)
  z=(wh*np.exp(-u*(20.+rng.random()*28.))+B*np.exp(-u*49.))*(1-np.exp(-1395*u))
  st=round(mark*S);length=min(len(z),len(out)-st)
  out[st:st+length]+=z[:length]*(.38+rng.random()*.88)
 ex=np.sin(pi*x/d)**1.25
 put(level*ex*(out+band(x,516,1632)*.022+band(x,3047,6531)*.009),np.clip(bias+across*x/d,-.93,.93),at)
# Flight crosses the window before the outer wing of B is snared.
gust(0.,1.87,.031,-.44,157,473)
strut(.457,.444,.009,.27,2.17)
x=local(2.42);amp=env(x,0.,.66)*(1.-env(x,1.714,2.41))
put((.013*osc(x,199.-18.*env(x,1.29,1.83))+.017*band(x,67,197)+.005*band(x,256,677))*amp,.57-.94*env(x,.22,1.69),0.)
# The other aeroplane is a few hundred model metres away. The internal
# recorder hears the engine bed and then a delayed, filtered shudder.
def distant(at,v,p=0):
 x=local(1.89)
 z=env(x,0,.041)*np.exp(-3.7*x)
 a=osc(x,58.+21*np.exp(-12*x))*.49+band(x,68,179)*.736+band(x,179,432)*.16
 put(a*z*v,p,at)
distant(2.388,.092,.094)
gust(2.374,.853,.027,-.084,44,194)
strut(2.428,.749,.011,.09,.752)
strain(2.194,2.955,.0098,114.,.18,-.19)
# Small shifts in the phone body, with no shutter sound or interface tones.
def fabric(at,d,v,p):
 x=local(d)
 pulse=np.maximum(0,.72+.29*band(x,9.,46.)+.148*band(x,59,165))
 A=band(x,63,326)+.21*band(x,304.,1057.)+.054*band(x,1784,6221)
 put(v*A*pulse*env(x,0,d*.237)*env(x,d,d*.456),p,at)
fabric(2.244,.233,.0133,-.437)
fabric(3.067,.306,.0152,-.382)
gust(3.321,1.849,.021,.365,56,159)
# Sudden downward movement across the port. Narrow the cabin spectrum
# for half a second as the microphone points at the upholstered side.
fabric(5.071,.56,.069,-.445)
fabric(5.341,.34,.051,.25)
fabric(5.809,.277,.022,-.496)
fabric(6.242,.453,.039,-.67)
fabric(6.517,.319,.0211,.083)
distant(5.588,.098,-.127)
buck(5.513,.098,-.296,.662)
rattle(5.553,.289,.033,.126,59)
strut(5.584,.411,.011,-.41,1.186)
gust(5.052,.88,.044,-.22,41,187)
gust(6.158,.623,.037,.071,51,191)
# A resonant hull tone as the larger mesh comes into view.
for i,(at,f) in enumerate([(5.845,174.41),(6.403,249.4),(6.697,336.)]):
 strain(at,8.123-at,.0182*.746**i,f,-.49+i*.166,.28-.11*i)
for a in (6.52,6.748,7.133):rattle(a,.153,.017,.12,37)

# The weight of the foot enters the far end of the network.
snap(7.46,.069,.36,.91);gust(6.84,2.89,.067,.49,48,146)
strut(7.77,1.49,.044,.46,.77)
# Physical tip crosses the distant fan at frame 201, then loads the wing.
drag_line(7.95,.748,.134,.62,-.34,.71);snap(201/24,.071,.41,1.287)
tear(201/24,.49,.032,.35,.94)
buck(8.965,.107,.39,1.11);snap(8.929,.057,.31,.819)
tear(8.92,.81,.025,.42,.68)
gust(8.91,3.37,.071,-.37,34,174)
# High mass, bowing subsonic floor of the fuselage, not a monster roar.
drone=curve(t,[(0,.01),(1.78,.122),(3.67,.107),(5.19,.208),(6.21,.53),(7.46,.138),(8.19,.66),(9.72,.45),(11.29,.79),(12.52,.81),(13.89,.073),(14.58,.68),(15.62,.54),(16.72,.59),(18.4,.75),(19.55,.34),(20.19,.02),(21.04,.92),(22.27,.71),(23.61,.12)])
for i,f in enumerate([39.22,58.81,78.37,80.26,118.6,194.3]):
 put(.0602*.827**i*osc(t,f*(1+.012*np.sin(.99*t+i)))*drone,.19*(i-2))
x=local(4.59)
for i,f in enumerate([49.13,53.76,98.27,146.8,190.8]):
 drift=(1.21-.23*env(x,.15,3.67)+.011*np.sin(8.45*x))
 put(osc(x,f*drift)*np.maximum(0,np.sin(pi*x/x[-1]))**1.92*.043*.846**i,-.37+.159*i,9.324)
strut(10.235,1.71,.018,-.41,.613);gust(11.44,1.65,.024,.32,83,426)
strain(12.03,1.92,.019,196.10,.26,.068);strut(13.069,.783,.010,.39,1.47)
# Frames 339 / 345 and 486 / 492. Same event, first distant and then our wing.
for at,v,p in [(339/24,.397,.39),(486/24,.944,-.124)]:
 tear(at-.273,.32,.083*v,p,.81);snap(at,.419*v,p,.98);drag_line(at-.161,.382,.378*v,p,-.21,.943);buck(at+.25,v*.778,p,1.16)
 strut(at+.228,.823,.061*v,p,.97)
 rattle(at+.275,.69,.125*v,p,34);gust(at+.041,1.73,.081*v,p,44,247)
tear(14.61,1.219,.051,-.47,.786)
gust(14.33,1.98,.071,-.385,73,435)
x=local(1.22);z=x/x[-1];a=np.maximum(0,np.sin(pi*z))**1.37
put((osc(x,214+121*env(z,0,.89)+3*np.cos(45*x))*.016+band(x,500,3800)*.009)*a,-.54+z*1.1,15.326)
# A wet, irregular sheet hits our actual wing. The leading edge sweeps
# from left to right. Follow ten timestamped pins rather than one slam.
def land(at,scale,pan0,gain):
 x=local(.624)
 z=x/scale;lift=1-np.exp(-1296*z)
 tok=band(x,240,1622)*.502+band(x,1200,2975)*.122+band(x,3707,7280)*.068
 slur=osc(x,152-67*env(z,.01,.237))*.52+band(x,65,287)*.41
 slap=(tok*np.exp(-54*z)+slur*np.exp(-14*z))*lift
 s=band(x,330,1942)*.153+band(x,1185,3877)*.066
 stick=s*env(z,.011,.046)*np.exp(-19*z)*np.maximum(0,1+.64*band(x,18,88))
 put(gain*(slap+stick),pan0,at)
for j,(at,p,h) in enumerate([(16.957,-.52,.10),(17.112,-.348,.142),(17.276,.074,.257),(17.426,.306,.096),(17.54,.25,.147),(17.572,.381,.089),(17.727,-.13,.086),(17.788,.464,.068),(17.491,-.027,.053),(17.453,.17,.051)]):
 land(at,.86+.071*(j%4),p,h)
fabric(16.572,.406,.052,-.234)
gust(16.38,1.144,.053,.18,75,248)
drag_line(16.728,1.057,.172,-.53,1.003,1.072)
strut(17.167,.756,.038,.127,1.12)
rattle(17.331,.633,.046,.54,61)
buck(17.303,.179,.124,.824)
drag_line(17.507,1.31,.099,.58,-.809,1.381)
tear(17.866,.787,.029,.292,.856)
strain(17.67,1.832,.0211,231.,.29,-.37)
gust(17.910,1.133,.052,-.24,55,194)
snap(18.337,.049,-.358,1.531)
tear(18.54,.86,.049,-.27,.67)

# The outside of the hook scrapes at frame 455; the inside seats on frame 462.
snap(455/24,.116,-.37,1.47);tear(455/24,.233,.021,-.33,1.41)
drag_line(18.468,1.018,.217,.357,-.78,.972);snap(462/24,.085,-.26,1.12);rattle(19.301,.315,.056,.19)
strut(19.43,.744,.03,.42,1.14,True)
gust(20.41,2.74,.118,-.23,28,134);tear(20.5,1.38,.077,.16,.565)
rattle(20.539,.91,.127,-.515);gust(20.584,1.382,.117,.214,56,347)
strut(20.538,1.96,.069,.27,.612)
strain(21.275,2.48,.039,123.1,-.43,.62)
tear(22.21,.79,.019,-.23,1.19)
# Through the glazing: a last wave sweeps toward the viewer, followed by the load in A.
gust(10.004,2.85,.034,-.37,39,148)
strut(11.14,1.687,.019,.11,.74)
rattle(12.113,.574,.031,.49,27)
gust(12.07,1.37,.026,.19,71,363)
# Sky rotates while the wing and cabin glass remain coupled.
x=local(3.099);drift=env(x,.12,1.26)
put((band(x,102,393)*.037+band(x,750,2110)*.004)*np.sin(pi*x/3.1)**1.279,.63-1.36*drift,20.62)
strut(21.85,1.51,.034,.32,.707)
rattle(22.14,.793,.049,-.51,46)
tear(22.608,.701,.031,.33,.633)
drag_line(23.269,.355,.236,.45,-.61,.878);buck(23.583,.423,.3,.913)
strut(23.381,.488,.057,-.36,.866)
# Return to the vibration transmitted through the seat.

x=local(2.52);q=env(x,.79,2.33)
put(.036*osc(x,48.5+12.6*q)*env(x,0,.36)*env(x,2.39,2.21)+.0047*osc(x,739.+7*q)*q,-.03,21.33)
put(.011*band(x,140,441)*q,.31,21.33)
# Small, uneven cabin reflections. Mechanical structure travels ahead of the air.
dry=Y.copy()
for delay,l,r in [(7.1,.129,.142),(13.6,.11,.097),(31.1,.094,.083),(54.5,.051,.057),(73.2,.034,.032),(117.0,.021,.019)]:
 k=round(delay/1000*S);Y[k:]+=dry[:-k,::-1]*np.array((l,r))
ir=local(.74)
for ch in range(2):
 g=band(ir,131,3110)*env(ir,.019,.046)*np.exp(-ir*10.6);g=g*.153/max(np.linalg.norm(g),.01)
 Y[:,ch]+=fftconvolve(dry[:,1-ch],g,mode='full')[:N]
Y=sosfilt(butter(3,30,fs=S,btype='highpass',output='sos'),Y,axis=0)
Y+=.237*np.tanh(3.6*sosfilt(butter(3,131,fs=S,output="sos"),Y,axis=0))*.38
Y*=((1-env(t,23.783,23.814))*env(t,0,.036)*(1-.679*env(t,19.8,20.19)*(1-env(t,20.201,20.249)))*(1-.327*env(t,13.29,13.893)*(1-env(t,13.95,14.121))))[:,None]
Y*=((1-.139*env(t,1.32,1.614)*(1-env(t,1.717,1.976)))*(1-.355*env(t,13.14,13.82)*(1-env(t,13.984,14.117)))*(1-.715*env(t,22.827,23.184)*(1-env(t,23.28,23.331))))[:,None]
yaw=env(t,5.165,5.612)*env(t,6.651,6.093)
Y=(1.-.66*yaw[:,None])*Y+(.66*yaw[:,None])*sosfilt(butter(2,921,fs=S,output="sos"),Y,axis=0)
Y*=1.-yaw[:,None]*.15
Y=np.tanh(1.61*Y)
assert np.isfinite(Y).all()
write('scene.wav',S,Y.astype('float32'))

