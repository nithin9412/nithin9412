"""Builds assets/*.jpg|png from CC0/MIT photo sources. Usage: build_textures.py <scratch dir with a/ and tex/> <out dir>
Sources: Poly Haven scans (CC0, via npm fitout-assets, aframe-enviropacks), ez-tree foliage and ground photos (MIT)."""
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
S,O=sys.argv[1:3]; Image.MAX_IMAGE_PIXELS=None
EP=S+'/a/aframe-enviropacks/package/asset/'; EZ=S+'/a/_dgreenheck_ez-tree/package/src/'
rng=np.random.default_rng(7)
def ld(p,n=1024): return np.asarray(Image.open(p).convert('RGB').resize((n,n),Image.LANCZOS)).astype(np.float32)/255
def sv(a,n,q=86): Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{O}/{n}',quality=q)
def noise(n,cells,oct=4): # tileable value noise
    r=np.zeros((n,n),np.float32);amp=1;t=0
    for o in range(oct):
        c=cells*2**o
        if c>n: break
        g=rng.random((c,c)).astype(np.float32); g=np.pad(g,((2,2),(2,2)),'wrap'); im=Image.fromarray(g).resize((int(n*(c+4)/c),)*2,Image.BICUBIC); k=int(2*n/c); r+=amp*np.asarray(im)[k:k+n,k:k+n]; t+=amp; amp*=.55
    return r/t
def nrm(h,s): # tileable height -> normal map
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; z=np.ones_like(h); l=np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l*.5+.5,dy/l*.5+.5,z/l*.5+.5],-1)
lum=lambda a:a@np.array([.3,.59,.11],np.float32)
flatten=lambda a,r=60:a/np.maximum(.05,np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255)
N=1024
# sky: photographed panorama, upper half, horizon melted into haze
p=Image.open(EP+'backstops/abandoned_tank_farm_02.jpg').convert('RGB'); W,H=p.size
a=np.asarray(p.crop((0,0,W,H//2)).resize((4096,1024),Image.LANCZOS)).astype(np.float32)/255
L=lum(np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(8))).astype(np.float32)/255); y,x=np.unravel_index(L.argmax(),L.shape); print('sun u,v',x/4096,y/1024)
bl=np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255
def wipe(u0,u1,v0,v1): # paint over trees, pole and wires with sky interpolated from both sides
    x0,x1,y0,y1=[int(v) for v in(u0*4096,u1*4096,v0*1024,v1*1024)]; t=np.linspace(0,1,x1-x0)[None,:,None]; k=bl[y0:y1,x0-1][:,None]*(1-t)+bl[y0:y1,x1%4096][:,None]*t
    m=np.zeros((1024,4096),np.uint8); m[y0:y1,x0+20:x1-20]=255; m=np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(18))).astype(np.float32)[y0:y1,x0:x1,None]/255; a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-m)+(k+(rng.random(k.shape)-.5)*.006)*m
a=a.copy()
def melt(v0): # everything below the tree tops becomes a smooth sky gradient; the real sun glow and clouds above stay
    r=np.arange(1024)/1024; k=np.asarray(Image.fromarray((np.repeat(np.median(a,1,keepdims=True),4096,1)*255).astype(np.uint8))).astype(np.float32)/255
    u=np.arange(4096)/4096; near=np.exp(-((u-.5947)/.085)**2)[None,:,None]; m=np.clip((r-v0)/.1,0,1)[:,None,None]; m=m*m*(3-2*m)*(1-near*np.clip((.80-r)/.12,0,1)[:,None,None]); a[:]=a*(1-m)+k*m
melt(.42)
big=np.asarray(Image.fromarray((np.concatenate([a[:,-512:],a,a[:,:512]],1).clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(70))).astype(np.float32)[:,512:-512]/255 # wraps, so no seam
q=np.clip((np.abs(np.arange(4096)/4096-.5947)-.1)/.06,0,1)[None,:,None]*np.clip((np.arange(1024)/1024-.12)/.05,0,1)[:,None,None]*np.clip((.8-np.arange(1024)/1024)/.05,0,1)[:,None,None]; a=a*(1-q)+big*q
haze=np.array([.80,.86,.90],np.float32); t=np.clip((np.arange(1024)/1024-.70)/.2,0,1)[:,None,None]; t=t*t*(3-2*t); sv(a*(1-t)+haze*t,'sky.jpg',84)
json.dump({'sunU':float(x/4096),'sunV':float(y/2048)},open(O+'/sky.json','w'))
# asphalt: aggregate speckle, hairline cracks from a scanned crack surface, stains
sp=rng.random((N,N)).astype(np.float32); sp=(sp*2+np.roll(sp,1,0)+np.roll(sp,1,1)+np.roll(sp,(1,1),(0,1)))/5; sp=(sp-sp.mean())/sp.std()
cr=lum(flatten(ld(EP+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg'),14)); cr=np.clip((.84-cr)*3,0,1)
st=noise(N,4,4)-.5; h=.5+sp*.09-cr*.4; g=.37+sp*.045+st*.16-cr*.13
sv(np.stack([g*1.03,g,g*.965],-1),'asphalt.jpg'); sv(nrm(h,2.4),'asphalt_n.jpg')
# laterite soil and grass
f=flatten(ld(EP+'forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg')); sv(f*np.array([.53,.35,.235])*(1+(noise(N,5)-.5)*.35)[...,None],'soil.jpg')
g=flatten(ld(EZ+'app/public/grass.jpg')); m=noise(N,6,5)[...,None]; sv(g**.85*(np.array([.27,.34,.12])*(1-m)+np.array([.44,.42,.19])*m),'grass.jpg')
# scanned walls
def scan(src,out,tint,n=512,k=1.): sv(flatten(ld(f'{S}/tex/{src}_0.webp',n),70)**k*np.array(tint),out+'.jpg'); Image.open(f'{S}/tex/{src}_1.webp').convert('RGB').save(f'{O}/{out}_n.jpg',quality=88)
scan('wall.stone','stone',(.62,.56,.47)); scan('wall.brick-red','laterite',(.52,.29,.2)); scan('wall.concrete','concrete',(.6,.59,.56))
pl=flatten(ld(S+'/tex/wall.plaster-white_0.webp',1024),90); stain=noise(1024,3,5); PL=pl*(.80+.12*stain)[...,None]; sv(PL,'plaster.jpg'); Image.open(S+'/tex/wall.plaster-clay_1.webp').convert('RGB').save(O+'/plaster_n.jpg',quality=88)
b=flatten(ld(EZ+'lib/assets/bark/willow_color_1k.jpg',512)); ring=.82+.18*np.sin(np.arange(512)/512*2*np.pi*10)[:,None,None]; sv(b*np.array([.5,.45,.38])*ring,'bark.jpg')
# Mangalore clay roof tiles: 8 x 8 tiles per repeat
n=1024;c=128; yy,xx=np.mgrid[0:n,0:n].astype(np.float32); row=yy//c; u=(xx%c)/c; v=(yy%c)/c
prof=np.where(u<.62,np.sin(np.clip(u/.62,0,1)*np.pi)**.7,.12+.25*np.clip((u-.86)/.14,0,1)); h=prof*.6+v*.55
tid=rng.random((8,8))[(yy//c).astype(int),(xx//c).astype(int)]; col=np.array([.55,.25,.15])*(.72+.5*tid)[...,None]; moss=np.clip((noise(n,5,5)-.5)*3.2,0,1)[...,None]
col=col*(1-moss*.62)+np.array([.17,.15,.12])*moss*.62; col*=(.55+.45*np.clip(prof+.35,0,1))[...,None]*(1-.55*np.clip((v-.9)/.1,0,1))[...,None]; sv(col*(1+(noise(n,64,2)-.5)*.35)[...,None],'tiles.jpg'); sv(nrm(h,9),'tiles_n.jpg')
sv(nrm(noise(512,8,4),7),'water_n.jpg')
# ---- facades: 4 bays of 3.2 m, one storey, 512 px per bay. RGB = photo-textured, A = where wall paint tints. _r = roughness(G)/metal(B)
SS=2
def facade(kind,out):
    W,H=2048*SS,512*SS; base=np.asarray(Image.fromarray((np.clip(np.tile(PL,(1,2,1))[:512]*1.05,0,1)*255).astype(np.uint8)).resize((W,H))); im=Image.fromarray(base); mask=Image.new('L',(W,H),255); rough=Image.new('RGB',(W,H),(255,225,0)); sh=Image.new('L',(W,H),0); hi=Image.new('L',(W,H),0)
    D,M,R,Q,I=[ImageDraw.Draw(i) for i in(im,mask,rough,sh,hi)]; B=512*SS
    def rect(x0,y0,x1,y1,c,r=None,m=0): D.rectangle([x0,y0,x1,y1],fill=c); M.rectangle([x0,y0,x1,y1],fill=m); R.rectangle([x0,y0,x1,y1],fill=r or(255,170,0))
    j=lambda c,k=10:tuple(int(np.clip(v+rng.integers(-k,k+1),0,255)) for v in c)
    glass=(255,22,40)
    def window(x,y,w,h,style):
        s=SS; Q.rectangle([x-9*s,y-26*s,x+w+9*s,y+h+4*s],fill=120)
        fr=j((92,58,36)) if style=='wood' else j((206,204,198),6)
        rect(x-9*s,y-9*s,x+w+9*s,y+h+9*s,fr,(255,150,0)); n=3 if style=='wood' else 2
        for i in range(n):
            a=x+i*w//n+4*s; b=x+(i+1)*w//n-4*s; o=rng.random()
            top=j((46,56,60),8); rect(a,y,b,y+h,top,glass)
            for k in range(14): D.line([a,y+h*k//14,b,y+h*k//14],fill=tuple(int(c+k*1.5) for c in top),width=h//14+1)
            if o<.4: cw=int((b-a)*(.3+.4*rng.random())); cc=j([(150,130,105),(120,60,55),(150,158,150),(178,160,120)][rng.integers(4)],14); D.rectangle([a,y,a+cw,y+h],fill=tuple(int(c*.62) for c in cc)); R.rectangle([a,y,a+cw,y+h],fill=(255,70,10))
            if style=='wood': rect(a,y+h*.27,b,y+h*.27+7*s,fr)
        if style=='wood' or rng.random()<.6:
            g=j((60,58,55)) if rng.random()<.6 else(196,196,190)
            for i in range(1,9): D.line([x+i*w//9,y,x+i*w//9,y+h],fill=g,width=3*s)
            for i in range(1,5): D.line([x,y+i*h//5,x+w,y+i*h//5],fill=g,width=3*s)
        rect(x-16*s,y+h+9*s,x+w+16*s,y+h+20*s,(168,163,152),(255,220,0),120); Q.rectangle([x-14*s,y+h+20*s,x+w+14*s,y+h+30*s],fill=90)
        for k in range(5): a=x+rng.integers(-10,w//s+10)*s; Q.line([a,y+h+22*s,a+rng.integers(-3,4)*s,y+h+(40+rng.integers(0,70))*s],fill=34,width=int(rng.integers(3,10))*s)
    for i in range(4):
        x=i*B; s=SS
        if kind=='A': window(x+int(130*s),int(150*s),int(250*s),int(210*s),'wood')
        if kind=='B':
            if i%2: window(x+90*s,130*s,330*s,240*s,'alu')
            else: # balcony door behind a railing
                window(x+140*s,110*s,230*s,370*s,'alu'); rect(x+30*s,360*s,x+482*s,372*s,(190,188,180),(255,60,200))
                for k in range(27): rect(x+(34+k*17)*s,372*s,x+(38+k*17)*s,500*s,(178,176,170),(255,70,190))
        if kind=='H':
            if i==1: # panelled teak door
                fr=(84,48,28); Q.rectangle([x+140*s,60*s,x+375*s,512*s],fill=120); rect(x+150*s,85*s,x+365*s,512*s,fr,(255,120,0))
                for a in(0,1):
                    for b_ in range(3): rect(x+(166+a*98)*s,(110+b_*132)*s,x+(250+a*98)*s,(226+b_*132)*s,j((112,66,38),6),(255,95,0)); Q.rectangle([x+(166+a*98)*s,(110+b_*132)*s,x+(250+a*98)*s,(118+b_*132)*s],fill=110)
            else: window(x+110*s,170*s,290*s,200*s,'wood')
            rect(x,430*s,x+B,512*s,j((112,60,46),5),(255,190,0),40); 
        if kind=='S':
            rect(x,0,x+B,64*s,(150,146,138),None,150); rect(x+18*s,64*s,x+B-18*s,486*s,(30,29,28),(255,200,0)); rect(x,486*s,x+B,512*s,(140,134,124),None,0)
            if rng.random()<.55 or i==0: # rolling shutter
                c=[(62,92,118),(110,112,112),(56,100,84),(134,60,48)][(i+1)%4]
                for k in range(35): y=64*s+k*12*s; rect(x+24*s,y,x+B-24*s,y+7*s,j(c,5),(255,105,150)); rect(x+24*s,y+7*s,x+B-24*s,y+12*s,tuple(int(v*.62) for v in c),(255,140,120))
                rect(x+225*s,455*s,x+290*s,466*s,(40,38,36))
            else: # open shop: shelves of goods under tube light
                for k in range(64,486,3): f=1-(k-64)/422; D.line([x+24*s,k*s,x+B-24*s,k*s],fill=(int(38+66*f),int(36+60*f),int(32+48*f)),width=4*s)
                rect(x+120*s,84*s,x+390*s,91*s,(255,252,236))
                for r_ in range(4):
                    y=(170+r_*62)*s; rect(x+40*s,y,x+B-40*s,y+5*s,(70,58,44)); k=x+44*s
                    while k<x+B-66*s: w=int(rng.integers(9,26))*s; hh=int(rng.integers(20,48))*s; c=np.array([(168,52,40),(196,150,50),(60,96,130),(70,120,72),(190,184,168),(140,80,110)][rng.integers(6)])*(.38+.3*rng.random()); D.rectangle([k,y-hh,k+w,y],fill=tuple(int(v) for v in c)); k+=w+2*s
                rect(x+60*s,400*s,x+330*s,486*s,(104,84,62)); rect(x+60*s,396*s,x+330*s,404*s,(150,140,124))
                Q.rectangle([x+18*s,64*s,x+B-18*s,120*s],fill=70)
    if kind in'AB':
        rect(0,0,W,12*SS,(176,172,163),None,170); Q.rectangle([0,12*SS,W,60*SS],fill=80)
        for k in range(60): a=int(rng.integers(0,W)); Q.line([a,12*SS,a,int(rng.integers(50,260))*SS],fill=int(rng.integers(12,46)),width=int(rng.integers(4,22))*SS)
    if kind in'HS': Q.rectangle([0,0,W,90*SS],fill=110)
    if kind=='H':
        for k in range(80): a=int(rng.integers(0,W)); Q.line([a,H,a,H-int(rng.integers(10,80))*SS],fill=int(rng.integers(20,70)),width=int(rng.integers(8,40))*SS)
    shade=np.asarray(sh.filter(ImageFilter.GaussianBlur(9*SS)).resize((2048,512),Image.LANCZOS)).astype(np.float32)/255
    rgb=np.asarray(im.resize((2048,512),Image.LANCZOS)).astype(np.float32)/255*(1-shade*.75)[...,None]*(1+(noise(2048,256,2)[:512]-.5)*.1)[...,None]; al=np.asarray(mask.resize((2048,512),Image.LANCZOS))
    # alpha never 0, so browsers keep the RGB of untinted areas intact
    Image.fromarray(np.dstack([(np.clip(rgb,0,1)*255).astype(np.uint8)])).save(f'{O}/{out}.jpg',quality=88); r=np.asarray(rough.resize((1024,256),Image.LANCZOS)).copy(); r[...,0]=np.asarray(Image.fromarray(al).resize((1024,256))); Image.fromarray(r).save(f'{O}/{out}_r.png',optimize=True)
for k,o in(('A','upA'),('B','upB'),('H','house'),('S','shop')): facade(k,o)
# ---- foliage
def frond():
    W,H=512*2,1024*2; im=Image.new('RGBA',(W,H),(92,112,44,0)); d=ImageDraw.Draw(im); cx=W/2
    for i in range(150):
        t=i/150; y=H*(1-t*.93)-20; L=W*.47*np.sin(np.pi*min(1,.16+t*.9))**.7
        for sd in(-1,1):
            ang=np.radians(24+30*t+rng.normal(0,3)); l=L*(.9+.18*rng.random()); ex=cx+sd*l*np.cos(ang); ey=y-l*np.sin(ang); w=10*(1-.45*t); c=np.array([84,116,38])*(.7+.55*rng.random())+np.array([26,14,0])*rng.random(); mx,my=(cx*.55+ex*.45),(y*.55+ey*.45)-6; q=(int(c[0]),int(c[1]),int(c[2]),255)
            d.polygon([(cx,y-w),(mx,my-w),(ex,ey),(mx,my+w),(cx,y+w)],fill=q); d.line([(cx,y),(mx,my),(ex,ey)],fill=(int(c[0]*1.25),int(c[1]*1.2),int(c[2]*1.2),255),width=2)
    d.polygon([(cx-13,H),(cx+13,H),(cx+3,H*.06),(cx-3,H*.06)],fill=(150,142,72,255)); im.resize((512,1024),Image.LANCZOS).save(O+'/frond.png',optimize=True)
def blades():
    im=Image.new('RGBA',(1024,512),(110,118,52,0)); d=ImageDraw.Draw(im)
    for i in range(230):
        x=rng.normal(512,190); h=rng.uniform(130,470)*np.exp(-((x-512)/330)**2); b=rng.normal(0,70); w=rng.uniform(3,7); c=np.array([104,122,46])*(.55+.6*rng.random())+np.array([50,24,8])*rng.random(); q=tuple(int(v) for v in np.clip(c,0,255))+(255,); P=[];R_=[]
        for k in range(9): t=k/8; P.append((x+b*t*t-w*(1-t),512-h*t)); R_.append((x+b*t*t+w*(1-t),512-h*t))
        d.polygon(P+R_[::-1],fill=q)
    im.resize((512,256),Image.LANCZOS).save(O+'/blades.png',optimize=True)
def banana():
    im=Image.new('RGBA',(512,1536),(110,140,50,0)); d=ImageDraw.Draw(im)
    for y in range(0,1500,5):
        t=y/1500; w=236*np.sin(np.pi*np.clip(.04+t*.93,0,1))**.55; c=np.array([104,146,46])*(.86+.22*rng.random())
        for sd in(-1,1):
            k=w*(.55 if rng.random()<.05 else 1-.05*rng.random()); d.polygon([(256,y+10),(256+sd*k,y-26),(256+sd*k,y-20),(256,y+18)],fill=tuple(int(v) for v in c)+(255,))
    d.line([(256,1536),(256,30)],fill=(176,190,96,255),width=12); im.resize((256,768),Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM).transpose(Image.FLIP_TOP_BOTTOM).save(O+'/banana.png',optimize=True)
frond();blades();banana()
l=Image.open(EZ+'lib/assets/leaves/ash_color.png').convert('RGBA').resize((512,512),Image.LANCZOS); a=np.asarray(l).astype(np.float32); bg=a[a[...,3]>200][:,:3].mean(0); k=a[...,3:]/255; a[...,:3]=a[...,:3]*k+bg*(1-k); Image.fromarray(a.astype(np.uint8)).save(O+'/leaf.png',optimize=True)
