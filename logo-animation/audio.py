import numpy as np, wave
SR=44100; D=7.0; N=int(SR*D); T=np.arange(N)/SR
rng=np.random.default_rng(11)
def env_ad(n,a,d,p=3):
    t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t*d)
def place(buf,sig,t0,pan=0.0,gain=1.0):
    i=int(t0*SR); e=min(N,i+len(sig))
    if i>=N: return
    s=sig[:e-i]*gain
    buf[0,i:e]+=s*(1-max(0,pan)); buf[1,i:e]+=s*(1+min(0,pan))
dry=np.zeros((2,N)); wet=np.zeros((2,N))
def bell(f,dur=2.5,decay=2.2,bright=1.0):
    n=int(SR*dur); t=np.arange(n)/SR
    parts=[(1,1.0,1),(2.0,.45,1.6),(2.76,.35*bright,2.2),(4.07,.2*bright,3.0),(5.4,.12*bright,4.0),(8.93,.05*bright,6.0)]
    s=sum(a*np.sin(2*np.pi*f*r*t+rng.uniform(0,6.28))*np.exp(-t*decay*dm) for r,a,dm in parts)
    return s*np.minimum(1,t/0.003)*0.5
def lp_noise(n,cut_start,cut_end):
    x=rng.standard_normal(n); y=np.zeros(n); z=0.0
    for i in range(n):
        c=cut_start+(cut_end-cut_start)*i/n
        a=1-np.exp(-2*np.pi*c/SR); z+=a*(x[i]-z); y[i]=z
    return y/np.max(np.abs(y))
# --- drone pad (D, A, D) ---
def pad(f,det=.003):
    s=0
    for h,a in [(1,1),(2,.5),(3,.3),(4,.15),(5,.08)]:
        for d in (-det,0,det): s=s+a*np.sin(2*np.pi*f*h*(1+d)*T+rng.uniform(0,6.28))
    return s
drone=(pad(73.42)*1.0+pad(110.0)*.55+pad(146.83)*.45+pad(220.0)*.12)
swell=np.minimum(1,T/2.2)**1.5
swell*=1+0.5*np.clip((T-3.4)/.2,0,1)*np.exp(-np.clip(T-3.4,0,None)*0.5)   # lift at resolve
swell*=np.clip((D-T)/0.8,0,1)
drone=drone/np.max(np.abs(drone))*swell*.30
wet[0]+=drone; wet[1]+=np.roll(drone,37)
# --- daf (frame drum) build-up ---
def doum(n=int(SR*.6)):
    t=np.arange(n)/SR; f=95*np.exp(-t*7)+55
    ph=2*np.pi*np.cumsum(f)/SR
    return (np.sin(ph)*np.exp(-t*9)*1.0+lp_noise(n,1800,300)*np.exp(-t*30)*.35)
def tek(n=int(SR*.22)):
    t=np.arange(n)/SR; x=rng.standard_normal(n)
    hp=x-np.convolve(x,np.ones(10)/10,mode='same')
    return hp*np.exp(-t*38)*.35+np.sin(2*np.pi*420*t)*np.exp(-t*45)*.2
pattern=[(.30,'d',1),(.62,'t',.6),(.78,'t',.55),(.94,'d',.9),(1.10,'t',.6),(1.18,'t',.45),(1.26,'t',.6),(1.34,'t',.5),(1.42,'d',1.0)]
for tm,k,g in pattern:
    place(dry,doum() if k=='d' else tek(),tm,pan=(.15 if k=='t' else 0),gain=g*.55)
    place(wet,doum() if k=='d' else tek(),tm,gain=g*.18)
# --- whoosh ---
n=int(SR*1.05); w=lp_noise(n,300,7000); e=np.sin(np.linspace(0,np.pi,n))**2
place(dry,w*e*.45,.5,gain=1); place(wet,w*e*.2,.5)
# --- impact ---
n=int(SR*2.2); t=np.arange(n)/SR; f=130*np.exp(-t*3.2)+38
boom=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.2)
crack=lp_noise(n,5000,400)*np.exp(-t*14)*.7
place(dry,(boom*.95+crack)*.8,1.5); place(wet,(boom*.5+crack)*.5,1.5)
place(wet,bell(293.66*2,3.0,1.4,1.2),1.5,gain=.45)   # D5 shimmer
place(dry,bell(293.66,3.5,1.1,.6),1.5,gain=.22)
# reverse swell into impact
n=int(SR*.9); t=np.arange(n)/SR; rs=lp_noise(n,500,9000)*(t/ t[-1])**2.5
place(wet,rs*.35,.6)
# --- hijaz chimes (D hijaz): D Eb F# G A Bb C D ---
D5,Eb5,Fs5,G5,A5,Bb5,C6,D6=587.33,622.25,739.99,783.99,880,932.33,1046.5,1174.66
sun=[D5,Eb5,Fs5,G5,A5,D6]
for i,f in enumerate(sun):
    tm=1.75+i*.09; pan=-.5+i*.2
    place(wet,bell(f,2.4,2.4),tm,pan=pan,gain=.55); place(dry,bell(f,1.6,3.2),tm,pan=pan,gain=.28)
gal=[A5,G5,Fs5,G5,A5,Bb5,D6]
for i,f in enumerate(gal):
    tm=2.65+i*.075; pan=.6-i*.2
    place(wet,bell(f*1.0,1.8,3.2,1.4),tm,pan=pan,gain=.33); place(dry,bell(f,1.0,4.5),tm,pan=pan,gain=.15)
# --- resolve chime at shine ---
for f,g,dl in [(D5,.7,0),(A5,.5,.04),(D6,.45,.08),(Fs5/2*2,.0,.0)]:
    if g: place(wet,bell(f,3.6,1.0,1.0),3.4+dl,gain=g); place(dry,bell(f,2.4,1.6,.8),3.4+dl,gain=g*.5)
# sparkle sweep
for i in range(10):
    f=[D6,A5*2,Fs5*2,G5*2,D6*1.5,A5*2][i%6]; place(wet,bell(f,1.0,5,1.5),3.4+i*.07,pan=-.7+i*.15,gain=.12)
# final soft low-D bass reinforcement
n=int(SR*3.2); t=np.arange(n)/SR
place(dry,np.sin(2*np.pi*73.42*t)*np.minimum(1,t/.4)*np.exp(-t*.55)*.28,3.4)
# --- reverb ---
rl=int(SR*2.6); tt=np.arange(rl)/SR
def ir():
    x=rng.standard_normal(rl)*np.exp(-tt*2.6)
    x=np.convolve(x,np.ones(3)/3,mode='same')  # soften highs
    x[:int(.012*SR)]*=np.linspace(0,1,int(.012*SR))
    return x
irs=[ir(),ir()]
def conv(x,h):
    n=len(x)+len(h); L=1<<(n-1).bit_length()
    return np.fft.irfft(np.fft.rfft(x,L)*np.fft.rfft(h,L),L)[:N]
wetc=np.stack([conv(wet[i],irs[i]) for i in range(2)]); wetc/= (np.sqrt(np.sum(irs[0]**2))*1.0)
mix=dry*0.9+wetc*0.55+wet*0.0
# master
fade=np.minimum(1,T/.02)*np.clip((D-T)/.7,0,1)
mix*=fade
mix=np.tanh(mix*1.25)
mix=mix/np.max(np.abs(mix))*0.89
out=(mix.T*32767).astype(np.int16)
with wave.open('sfx.wav','wb') as wf:
    wf.setnchannels(2);wf.setsampwidth(2);wf.setframerate(SR);wf.writeframes(out.tobytes())
print('rms',np.sqrt(np.mean(mix**2)))
