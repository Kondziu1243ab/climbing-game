"""Renders the Level 1 chase music: the source theme with layers that build up.

Needs numpy, scipy and ffmpeg. Run from the repo root: python3 scripts/audio/chase-music.py
Source theme: the first chase track, kept in git history (commit faa6182).
Output: assets/audio/chase.m4a (lockdown intro + three passes; the game loops passes 2-3)
and assets/audio/chase-valve.m4a (the cut at the valve).
"""
import subprocess, tempfile
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
sr=44100;R=np.random.default_rng(8)
BEAT=60/160;BAR=4*BEAT;S16=BEAT/4
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,kind,o=2):return sosfilt(butter(o,f,kind,fs=sr,output='sos'),x)
def saw(f,n,det=(0,)):
    t=np.arange(n)/sr;y=np.zeros(n)
    for d in det:
        fr=f*2**(d/1200);p=(t*fr+R.random())%1;dt=fr/sr
        s=2*p-1;a=p<dt;b=p>1-dt
        u=p[a]/dt;s[a]-=2*u-u*u-1
        u=(p[b]-1)/dt;s[b]-=u*u+2*u+1
        y+=s
    return y/len(det)
def env(n,a,r):
    e=np.ones(n);A=min(int(a*sr),n);Q=min(int(r*sr),n)
    e[:A]*=np.linspace(0,1,A);e[n-Q:]*=np.linspace(1,0,Q)**1.5;return e

TMP=tempfile.mkdtemp()
_src=subprocess.run(['git','show','faa6182:assets/audio/chase.m4a'],check=True,capture_output=True).stdout
open(TMP+'/src.m4a','wb').write(_src)
_raw=subprocess.run(['ffmpeg','-loglevel','error','-i',TMP+'/src.m4a','-ar','44100','-f','f32le','-'],check=True,capture_output=True).stdout
PRE=1.8
N=0
bus={k:np.zeros((N,2)) for k in('str','drum','brass','fx','glass')}
def put(b,t,x,g=1,pan=0):
    i=int(t*sr);x=x[:N-i];a=(pan+1)*np.pi/4
    bus[b][i:i+len(x),0]+=x*g*np.cos(a)*1.41;bus[b][i:i+len(x),1]+=x*g*np.sin(a)*1.41
cache={}
def cached(k,f):
    v=cache.setdefault(k,[])
    if len(v)<3:v.append(f())
    return v[R.integers(len(v))]
def spic(m,acc):
    def f():
        n=int(.17*sr);t=np.arange(n)/sr
        y=saw(hz(m),n,(-9,-3,4,10));y=filt(y,min(6500 if acc else 3400,sr*.45),'low')
        y=filt(y,180,'high');bow=filt(R.standard_normal(n),[1800,6000],'band')*np.exp(-t*70)*.35
        return (y+bow)*np.minimum(t/.006,1)*np.exp(-t*(13 if acc else 19))
    return cached(('sp',m,acc),f)
def brass(m,d,bright=1.):
    n=int(d*sr);t=np.arange(n)/sr
    y=saw(hz(m)*(1),n,(-11,-4,3,9));lo=filt(y,700,'low');hi=filt(y,3200*bright,'low')
    o=np.minimum(t/.09,1)*(.55+.45*np.minimum(t/d,1))
    return np.tanh(1.5*(lo*(1-o)+hi*o))*env(n,.03,.12)
def kick():
    n=int(.35*sr);t=np.arange(n)/sr
    return np.tanh(2.2*np.sin(2*np.pi*(52*t+130/28*(1-np.exp(-28*t))))*np.exp(-t*11))+.35*filt(R.standard_normal(n),2500,'high')*np.exp(-t*250)
def taiko(f):
    n=int(.7*sr);t=np.arange(n)/sr
    y=np.sin(2*np.pi*(f*t+f*.6/22*(1-np.exp(-22*t))))*np.exp(-t*7)+.4*np.sin(2*np.pi*f*1.59*t)*np.exp(-t*13)
    return np.tanh(1.8*y)+.5*filt(R.standard_normal(n),[300,2600],'band')*np.exp(-t*38)
def metal(f=410,dec=9):
    n=int(.9*sr);t=np.arange(n)/sr
    y=sum(np.sin(2*np.pi*f*r*t+R.random()*6)*np.exp(-t*dec*(1+.25*i))/(1+.3*i) for i,r in enumerate((1,1.47,2.09,2.56,3.39,4.68,6.1)))
    return y*.35+filt(R.standard_normal(n),[1500,7000],'band')*np.exp(-t*45)*.8
def snare():
    n=int(.3*sr);t=np.arange(n)/sr
    return filt(R.standard_normal(n),[900,8000],'band')*np.exp(-t*20)+.6*np.sin(2*np.pi*190*t)*np.exp(-t*28)
def hat(o=0):
    n=int(.12*sr);t=np.arange(n)/sr;return filt(R.standard_normal(n),7000,'high')*np.exp(-t*(25 if o else 70))
def crash():
    n=int(2.6*sr);t=np.arange(n)/sr;return filt(R.standard_normal(n),3500,'high')*np.exp(-t*2)
def boom():
    n=int(2.2*sr);t=np.arange(n)/sr
    return np.tanh(3*np.sin(2*np.pi*(38*t+90/9*(1-np.exp(-9*t))))*np.exp(-t*2.2))
def riser(d):
    n=int(d*sr);t=np.arange(n)/sr;u=t/d
    ph=np.cumsum(220*2**(2*u**1.5))/sr
    y=.5*np.sin(2*np.pi*ph)+.4*np.sin(2*np.pi*ph*1.06)+filt(R.standard_normal(n),[1200,8000],'band')*.9
    return y*u**2.2

from scipy.signal import fftconvolve
o=np.frombuffer(_raw,'<f4').reshape(-1,2).astype(float)
PH=.175;LOOP=16*BAR;XF=int(.012*sr)
def seg(bar0,bars):
    a=int((PH+bar0*BAR)*sr)-XF;n=int(bars*BAR*sr)+2*XF
    y=o[a:a+n].copy();r=np.linspace(0,1,2*XF)[:,None]
    y[:2*XF]*=np.sin(r*np.pi/2);y[-2*XF:]*=np.cos(r*np.pi/2);return y
T0=PRE;T1=T0+LOOP;T2=T1+LOOP;T3=T2+8*BAR;N=int((T3+8)*sr)
for k in bus:bus[k]=np.zeros((N,2))
base=np.zeros((N,2))
def place(t,y,g):
    i=int(t*sr)-XF;base[i:i+len(y)]+=y*g
place(T0,seg(0,16),.62);place(T1,seg(0,16),.68);place(T2,seg(8,8),.74)
def shelf(a,b,g):
    i,j=int(a*sr),int(b*sr)
    for c in(0,1):base[i:j,c]+=g*filt(base[i:j,c],900,'high',1)
shelf(T1,T2,.5);shelf(T2,T3,1.0)
def root(b): return 40 if b<9 else 36 if b<12 else 35   # E, C, B as in the track
def chord(b): return (52,55,59) if b<9 else (48,52,55) if b<12 else (47,51,54)
def drums(t0,bars,b0,level):
    for b in range(bars):
        t=t0+b*BAR;sb=b0+b;r,th,fi=chord(sb)
        for i in((3,11) if level==1 else (3,6,10,11,14)):
            put('drum',t+i*S16,taiko(hz(root(sb))*(1.5 if i in(6,14) else 1)),.2+.07*level,-.3 if i%2 else .3)
        for i in(4,12):
            put('drum',t+i*S16,snare(),.13*level,.05)
            if level==2:put('drum',t+i*S16,metal(hz(76),10),.17,.25)
        for i in range(0,16,1 if level==2 else 2):put('drum',t+i*S16,hat(i%4==2),.07 if i%4 else .12,.35)
        for i,m in enumerate((r,r,fi,r, r,th,r,r, fi,r,r,th, r,r,th,fi)):
            a=i in(0,3,6,10,12)
            put('str',t+i*S16,spic(m+12,a),(.3 if a else .15)*(1 if level==1 else 1.25),-.4)
            if level==2:put('str',t+i*S16,spic(m+24,a),.2 if a else .1,.45)
        for i,l in((0,3),(6,2),(11,2)) if level==2 else ((0,4),):
            for m in(r+12,fi):put('brass',t+i*S16,brass(m,l*S16*1.3,.8),.14*level,-.1)
        if b%8==7:
            for i in range(8,16):put('drum',t+i*S16,taiko(hz(root(sb))*(1+(i-8)*.09)),.16+.04*(i-8),(-1)**i*.5)
def tension(t0,d,notes,g):
    n=int(d*sr);t=np.arange(n)/sr
    for k,m in enumerate(notes):
        y=saw(hz(m),n,(-8,0,7));y=filt(y,3500,'low')*(.55+.45*np.sin(2*np.pi*t/(S16))**2)
        put('fx',t0,y*env(n,d*.6,.05),g,(-1)**k*.5)
# lockdown intro
n=int(PRE*sr)
put('fx',0,np.tanh(2*filt(saw(hz(40),n,(-12,0,13)),800,'low'))*env(n,.05,.01),.28)
put('fx',0,riser(PRE-.06),.3);put('fx',0,boom(),.55)
for i in(0,.75,1.3125):put('drum',i,taiko(hz(40)),.45)
put('fx',T0,boom(),.6);put('drum',T0,metal(hz(64),3),.55)
# pass 1: the track as it is, only a little weight on the second half
for b in range(8,16):
    for i in(0,8):put('drum',T0+b*BAR+i*S16,kick(),.3)
put('fx',T1-2*BAR,riser(2*BAR-.04),.24)
drums(T1,16,0,1);put('drum',T1,crash(),.22);put('fx',T1,boom(),.5)
put('fx',T2-2*BAR,riser(2*BAR-.04),.34)
drums(T2,8,8,2);put('drum',T2,crash(),.3);put('fx',T2,boom(),.6)
tension(T2,4*BAR,(76,79),.07);tension(T2+4*BAR,4*BAR,(83,87),.09)
# valve
k=int(T3*sr);f=int(.02*sr)
for x in [base]+[bus[b] for b in('str','drum','brass','fx')]:x[k-f:k]*=np.linspace(1,0,f)[:,None];x[k:]=0
put('fx',T3,boom(),.65);put('drum',T3,metal(hz(52),2.5),.5)
def glass(m):
    n=int(3*sr);t=np.arange(n)/sr;fr=hz(m)
    return (np.sin(2*np.pi*fr*t+np.exp(-t*8)*np.sin(2*np.pi*fr*3*t))+.25*np.sin(2*np.pi*fr*2.76*t)*np.exp(-t*5))*np.exp(-t*1.6)*np.minimum(t/.004,1)
for i,(d,m) in enumerate(((1.5,76),(2.25,79),(3.0,83),(4.1,81),(5.0,86))):put('glass',T3+d,glass(m),.14,(-1)**i*.35)
def rev(x,d,wet):
    n=int(d*sr);t=np.arange(n)/sr;y=x.copy()
    for c in(0,1):
        ir=filt(filt(R.standard_normal(n),6000,'low'),250,'high')*np.exp(-t*6.9/d)*np.minimum(t/.012,1);ir/=np.sqrt((ir**2).sum())
        y[:,c]+=wet*fftconvolve(x[:,c],ir)[:len(x)]
    return y
add=rev(bus['str'],1.2,.25)*.7+rev(bus['drum'],1.1,.2)*.55+rev(bus['brass'],1.6,.3)*.6+rev(bus['fx'],1.5,.25)*.6+rev(bus['glass'],3.2,.7)
mix=base+add*1.05
for c in(0,1):mix[:,c]=filt(mix[:,c],30,'high')
# soft limiter: the original stays clean, only the peaks bend
mix*=1.05;h=.7;a=np.abs(mix);mix=np.where(a>h,np.sign(mix)*(h+(.95-h)*np.tanh((a-h)/(.95-h))),mix)
mix=mix[:int((T3+7.5)*sr)];mix[-sr:]*=np.linspace(1,0,sr)[:,None]
def save(name,x):
    wav=TMP+'/'+name+'.wav';wavfile.write(wav,sr,(x*32767).astype('<i2'))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',wav,'-c:a','aac','-b:a','128k','-movflags','+faststart','assets/audio/'+name+'.m4a'],check=True)
loop=mix[:k].copy();f=int(.008*sr);loop[-f:]*=np.linspace(1,0,f)[:,None]
save('chase',loop);save('chase-valve',mix[k:])
print('loop from',T1,'to',T3,'s')
