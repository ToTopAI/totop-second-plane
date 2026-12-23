import sys, subprocess as sp, json, numpy as np
from scipy.signal import butter, sosfilt
from pathlib import Path
f=Path(sys.argv[1])
raw=sp.run(['ffmpeg','-nostdin','-loglevel','error','-i',str(f),'-map','0:a:0','-f','f32le','-'],check=True,capture_output=True).stdout
samples=np.frombuffer(raw,'<f4').reshape(-1,2).astype(float)[:24*48000]
mono=samples.mean(axis=1)
sim=sosfilt(butter(2,[220,8000],btype='bandpass',fs=48000,output='sos'),mono)
def rms(x):
    return round(10*np.log10(np.mean(x**2)+1e-16),3)
def part(x,a,b):
    return x[round(a*48000):round(b*48000)]
def peak(x,a,b):
    u=part(x,a,b); power=np.mean(u[:len(u)//240*240].reshape(-1,240)**2,axis=1)
    return round(a+np.argmax(power)*.005,3)
m={'method':'Comparison of channel RMS in PCM. Mono 220 to 8000 Hz is a diagnostic approximation only.','seconds':len(mono)/48000,'lrCorr':round(np.corrcoef(samples.T)[0,1],3),'monoLossDb':round(rms(samples)-rms(mono),2),'marks':[]}
for a in [37/24,113/24,122/24,339/24,345/24,407/24,411/24,415/24,419/24,427/24,462/24,486/24,492/24,23.583]:
    d=part(sim,a-.165,a-.035); y=part(sim,a,a+.13)
    m['marks'].append({'at':round(a,3),'peak5ms':peak(sim,a-.03,a+.145),'leadDB':rms(d),'hitDB':rms(y),'delta':round(rms(y)-rms(d),1)})
m['afterFadeMax']=round(20*np.log10(np.max(np.abs(part(mono,23.84,24)))+1e-10),1)
print(json.dumps(m,indent=2))
if len(sys.argv)>2:Path(sys.argv[2]).write_text(json.dumps(m,indent=2),encoding='utf-8')