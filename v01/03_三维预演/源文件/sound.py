"""20 s spatial sound study. Fully synthesized on this machine, no outside clips."""
import numpy as np
from scipy.signal import butter,sosfilt,lfilter
from scipy.io.wavfile import write
from pathlib import Path
rng=np.random.default_rng(1304)
S=48000; duration=20.; N=int(duration*S); t=np.arange(N)/S; Y=np.zeros((N,2)); pi=np.pi;tau=2*pi
def env(x,a,b):
 r=np.clip((x-a)/(b-a),0,1);return r*r*(3-2*r)
def curve(x,kv):return np.interp(x,*zip(*kv))
def osc(freq):
 f=np.asarray(freq);return np.sin(np.cumsum(f)*tau/S) if f.ndim else np.sin(tau*t*freq)
def band(t,lo,hi):
 n=sosfilt(butter(3,[lo,hi],fs=S,btype="bandpass",output="sos"),rng.normal(size=len(t)))
 return n/max(.001,n.std())
def pan(x,p=0):return np.stack([x*np.sqrt((1-p)*.5),x*np.sqrt((1+p)*.5)],axis=-1)
def put(sig,p=0,at=0):
 k=int(round(S*at));n=min(len(sig),N-k);Y[k:k+n]+=pan(sig,p)[:n]
def local(d):return np.arange(int(S*d))/S
def hit(u,b=1.0,p=-.1,T=.84):
 x=local(2.21*T);length=x/T
 a=(1-np.exp(-500*x))*np.exp(-5.2*length)
 slam=.67*osc(44+88*np.exp(-36*length))*a+.29*band(x,64,138)*a+.6*osc(67+10*np.exp(-19*length))*a+.18*osc(114+42*np.exp(-98*length))*np.exp(-8.4*length)
 put(b*slam,p,u)
def rattle(at,d,vol,position):
 x=local(d)
 for _ in range(int(39*d)):
  j=rng.uniform(.001,d)
  z=local(.14)
  s=.77*band(z,460,2300)+.23*band(z,5200,9400);a=(1-np.exp(-1710*z))*np.exp(-z*rng.uniform(58,179))
  put(s*a*vol*rng.uniform(.15,1.)*(1-j/d)**.69,np.clip(position+rng.uniform(-.29,.29),-.94,.94),at+j)
def tear(at,d,v,p,f=1):
 x=local(d)
 a=(np.sin(np.pi*x/d)**.58)*(.28+.52*(.5+.5*osc(42+7*np.sin(tau*2.6*x))))
 s=.6*band(x,162*f,570*f)+.17*band(x,660*f,2600*f)+.08*band(x,2700*f,5400*f)
 put(s*a*v,p,at)
def cable(at,scale,vol,p):
 x=local(2.68);bend=scale*(.998+.36*np.exp(-x*28)-.31*(1-np.exp(-4.4*x))+.019*np.sin(tau*12.18*x)+.009*np.sin(tau*26.3*x))
 a=(1-np.exp(-x*420))
 s=sum(amp*osc(bend*f)*np.exp(-x*k) for f,k,amp in [(92.1,4.12,.38),(172,5.49,.221),(311.7,6.18,.133),(1736,8.61,.047),(2427,12.3,.029),(3974,20,.039)])
 s+=.51*band(x,610,7300)*np.exp(-x*175)+.19*band(x,172,690)*np.exp(-x*18)+.051*band(x,1220,1520)*np.exp(-x*8)
 put(s*vol*a,p,at)
def gust(at,d,g,p,low=40,high=330):
 x=local(d)
 s=band(x,low,high)+.12*band(x,400,2900)
 put(g*s*(np.sin(np.pi*x/d)**2),p,at)
# Sustained pressure in an airliner, audible on phone as well as headphones.
cab=curve(t,[(0,.81),(1,.91),(2.7,.85),(4.5,.59),(5.99,.18),(6.47,.145),(7,.42),(9.35,.39),(10.66,.24),(11.48,.3),(12.1,.79),(13.3,.68),(14.35,.39),(15.77,.51),(16.86,.21),(17.46,.09),(18.23,.68),(19.68,.92)])
flutter=.85+.08*np.sin(tau*.77*t)+.034*np.sin(tau*1.77*t)
for p in [-.68,.67]:
 air=band(t,85,425)*.046+band(t,420,1960)*.017+band(t,1950,7250)*.0045+band(t,35,109)*.033
 put(cab*air*flutter,p)
put(cab*(.047*osc(82.4+1.17*np.cos(.84*t))+.025*osc(164.58+1.8*np.sin(.42*t))+.011*osc(276.12+.64*np.cos(.77*t))+.006*osc(487+.48*np.sin(.8*t))),.11)
gust(0,2.89,.055,-.46,110,718)
rattle(.75,.33,.023,.18)
# The sky gradually vibrates from the left frame edge to far behind the plane.
for i,f in enumerate([137.8,206.6,279.64,414,565.0,853.6]):
 x=local(4.15-i*.3);a=(np.maximum(0,np.sin(pi*x/x[-1]))**1.66)*(.64+.36*np.cos(x*4+i))
 s=osc(f*(1-.031*np.exp(-x*.6)+.0032*np.cos(7.6*x+i)))
 put(.033*(.84**i)*s*a,(-.71+i*.28),2.02+i*.39)
for i,(a,f) in enumerate([(2.45,611.2),(3.11,888.3),(3.94,626.91),(4.31,908.72),(4.93,1274.0)]):
 x=local(6.31-a); wob=1.+.038*np.sin(2.8*x+i)-.13*np.exp(-2.36*x)+.003*np.sin(18.5*x)
 s=(osc(f*wob)+.32*osc(2.14*f*wob)+.41*band(x,f*.88,f*1.25))
 put(.0075*s*env(x,0,.73)*(1-env(x,x[-1]-.51,x[-1])),-.68+i*.34)
for i,p in enumerate([3.72,5.08,5.19,5.72]):rattle(p,.115,.014,.47-i*.28)
drone=curve(t,[(0,.02),(2.47,.17),(5.65,.75),(6.36,.03),(6.89,.69),(8.67,.49),(10.04,.92),(11.35,.21),(11.63,.11),(12.42,.73),(14.29,.36),(15.91,.75),(16.98,.24),(17.4,0),(18.46,.91),(19.65,1.15)])
for i,f in enumerate([40.63,61.07,82.4,83.19,123.82]):
 put(.071*(.83**i)*osc(f*(1+.032*np.sin(.8*t+i)))*drone,.19*(i-2))
# A suspension line on the right sinks, then the weight appears through cloud.
cable(6.32,.78,.22,.48);hit(6.54,.32,.26,1.25)
gust(5.98,2.87,.066,.6,47,223);tear(7.06,1.07,.083,.52,.65)
hit(7.94,.43,.3,1.44);rattle(7.96,.54,.045,.5)
gust(7.94,3.6,.102,-.31,34,129)
for i,f in enumerate([48.3,53.95,94.1,157.7,191.3]):
 x=local(3.9);a=np.maximum(0,np.sin(pi*x/x[-1]))**1.87
 put(osc(f*(1.27-.30*env(x,.2,3.23)+.015*np.sin(10*x)))*a*.048*(.875**i),-.32+.16*i,8.03)
cable(10.315,.54,.16,-.42)
# One sound, identical six-frame mechanism heard two ways.
for at,vv,p in [(11.64,.625,.32),(17.49,1.04,-.1)]:
 tear(at-.27,.32,.1*vv,p);cable(at,1,vv*.71,p);hit(at+.25,.86*vv,p,1.26)
 tear(at+.235,.68,.136*vv,p,.99);rattle(at+.25,.68,.128*vv,p)
 gust(at+.05,1.63,.089*vv,p)
gust(11.89,1.92,.108,-.43,80,545)
tear(12.34,.96,.086,-.36,.69)
x=local(1.16);put(osc(162+193*env(x,0,1.16)+9*np.cos(55*x))*env(x,0,.6)*env(x,1.16,.99)*.036,np.linspace(-.65,.71,len(x)),12.68)
hit(13.79,.33,.54,.49);rattle(13.79,.57,.121,.59);cable(13.8,1.52,.32,.56)
gust(14.69,2.51,.107,.54,42,190);tear(15.84,.91,.116,.38,.74)
cable(16.475,.86,.24,.36);rattle(16.49,.317,.043,.48)
gust(17.67,2.29,.119,-.23,30,128);tear(17.87,1.72,.095,.15,.58)
rattle(18.18,.84,.061,-.51);hit(18.54,.47,-.13,1.33)
x=local(1.23);put(.078*osc(72+139*env(x,0,1.23))*env(x,.1,1.22),.05,18.59)
# Quiet early reflections in a short cabin. End exactly at the last blackout.
dry=Y.copy()
for delay,l,r in [(17,.115,.085),(31,.075,.083),(58,.075,.054),(112,.039,.04),(177,.025,.017)]:
 k=round(delay/1000*S);Y[k:]+=dry[:-k,::-1]*np.array((l,r))
Y=sosfilt(butter(3,30,fs=S,btype='highpass',output='sos'),Y,axis=0)
Y*=((1-env(t,19.789,19.824))*env(t,0,.042)*(1-.57*env(t,16.84,17.14)*(1-env(t,17.385,17.48))))[:,None]
Y=np.tanh(1.45*Y)
write('scene.wav',S,Y.astype('float32'))
