"""Builds assets/models.json + mesh.json (base64 vertex data; text, because artifacts serve .bin only as a download): skinned people (MakeHuman CC0 body, clothes, hair) and sculpted animals.
Usage: build_models.py <scratch dir with a/ara3d-data> <out dir>.  Everything faces +z, y up, metres."""
import sys,gzip,json,struct,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
S,O=sys.argv[1:3]; A=S+'/a/ara3d-data/package/assets/'
def pack(f):
    d=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack_from('<I',d,4)[0]; j=json.loads(d[8:8+n]); o=8+n; t={'Uint32Array':'<u4','Uint8Array':'u1','Float32Array':'<f4','Uint16Array':'<u2'}
    return j['meta'],{a['name']:np.frombuffer(d,t[a['type']],a['length'],o+a['offset']).copy() for a in j['arrays']}
BM,B=pack('base.pack'); TM,TA=pack('targets.pack'); P0=B['positions'].reshape(-1,3).astype(np.float64)
def target(P,name,w):
    a,n,s=TM['targets'][name]; i=TA['idx'][a:a+n]; d=np.stack([(TA[c+'lo'][a:a+n].astype(np.uint16)|(TA[c+'hi'][a:a+n].astype(np.uint16)<<8)).astype(np.int16) for c in'xyz'],1)*s; np.add.at(P,i,d*w)
KEEP=['root','spine03','spine01','neck01','head']+[b+s for s in('.L','.R') for b in('upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot')]
par={b['name']:b['parent'] for b in BM['bones']}
def keep(n):
    n0=n
    while n and n not in KEEP: n=par.get(n)
    return n or 'root'
KI={k:i for i,k in enumerate(KEEP)}; bmap=np.array([KI[keep(b['name'])] for b in BM['bones']]); nk=len(KEEP)
W=np.zeros((len(P0),nk),np.float32); cnt=np.diff(B['wOff'].astype(int)); np.add.at(W,(np.repeat(np.arange(len(P0)),cnt),bmap[B['wBone']]),B['wVal'])
blob=bytearray(); models={}
def top4(w):
    i=np.argsort(-w,1)[:,:4]; v=np.take_along_axis(w,i,1); v/=np.maximum(1e-6,v.sum(1,keepdims=True)); return i.astype(np.uint8),(v*255).round().astype(np.uint8)
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return o
def normals(p,t):
    q,inv=np.unique(np.round(p,5),axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((len(q),3)); f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for k in range(3): np.add.at(n,inv[t[:,k]],f)
    return (n/np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True)))[inv]
def mesh(p,uv,t,w,mat,col=None,n=None):
    i,v=top4(w); n=normals(p,t) if n is None else n; m=dict(mat=mat,nv=len(p),ni=t.size,p=put(p.astype('<f4')),n=put((n*127).round().astype(np.int8)),uv=put(uv.astype('<f4')),i=put(t.astype('<u2' if len(p)<65536 else '<u4')),si=put(i),sw=put(v))
    if col is not None: m['c']=put((np.clip(col,0,1)*255).astype(np.uint8))
    return m
def quads(fv,fu,uvs,p,w,keepf):
    fv=fv.reshape(-1,4).astype(int)[keepf]; fu=fu.reshape(-1,4).astype(int)[keepf]; key=np.stack([fv.ravel(),fu.ravel()],1); u,inv=np.unique(key,axis=0,return_inverse=True); q=inv.ravel().reshape(-1,4); t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); a=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); return p[u[:,0]],uvs.reshape(-1,2)[u[:,1]],t[a],w[u[:,0]]
def proxy(f,P):
    m,a=pack('proxies/'+f+'.pack'); r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); s=np.array([abs(P[i,k]-P[j,k])/d for k,(i,j,d) in enumerate(m['scale'])]) if True else 1
    # scale entries are ordered x,y,z
    p=(P[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*s; ww=(W[r]*np.maximum(w,0)[...,None]).sum(1); return a,p,ww
def person(name,sex,shape,outfit,hair,shoes,mundu=None,skin='skinM',pants=True):
    P=P0.copy(); 
    for t,w in shape: target(P,t,w)
    J=lambda n:P[BM['joints'][n]].mean(0); lo=P[:13380,1].min(); H=P[:13380,1].max()-lo; sc=(1.72 if sex=='m' else 1.58)/H; T=lambda p:(p-[0,lo,0])*sc
    heads={b['name']:b['head'] for b in BM['bones']}; bones=[]
    for k in KEEP:
        q=par[k]
        while q and q not in KEEP: q=par.get(q)
        bones.append(dict(name=k,parent=KI[q] if q else -1,pos=T(J(heads[k])).round(4).tolist()))
    hipy=J(heads['upperleg01.L'])[1]; waist=hipy+(J(heads['spine03'])[1]-hipy)*.55; ms=[]; dele=np.zeros(len(P),bool)
    a,p,w=proxy(outfit,P); fv=a['faceVerts'].reshape(-1,4).astype(int)
    lab=np.arange(len(p)) # connected pieces: shirt, trousers
    while 1:
        mn=lab[fv].min(1); l2=lab.copy(); np.minimum.at(l2,fv.ravel(),np.repeat(mn,4)); l2=l2[l2]
        if (l2==lab).all(): break
        lab=l2
    top=np.zeros(len(p),bool)
    for l in np.unique(lab): top[lab==l]=p[lab==l,1].mean()>hipy
    keepf=top[fv].all(1) if mundu else np.ones(len(fv),bool)
    dv=a['deleteVerts'].astype(int); dele[dv[P[dv,1]>waist] if mundu else dv]=True
    q=quads(a['faceVerts'],a['faceUVs'],a['uvs'],p,w,keepf); ms.append(mesh(T(q[0]),q[1],q[2],q[3],outfit))
    a,p,w=proxy(hair,P); q=quads(a['faceVerts'],a['faceUVs'],a['uvs'],p,w,np.ones(len(a['faceSizes']),bool)); ms.append(mesh(T(q[0]),q[1],q[2],q[3],hair))
    if shoes: a,p,w=proxy(shoes,P); dele[a['deleteVerts'].astype(int)]=True; q=quads(a['faceVerts'],a['faceUVs'],a['uvs'],p,w,np.ones(len(a['faceSizes']),bool)); ms.append(mesh(T(q[0]),q[1],q[2],q[3],shoes))
    if mundu: # cloth tube around both legs, from waist to hem
        hem,mat,flare=mundu; ky=J(heads['lowerleg01.L'])[1]; fy=J(heads['foot.L'])[1]; bottom=ky+(ky-fy)*hem if hem>0 else ky+(fy-ky)*(-hem); topy=waist+(J(heads['spine03'])[1]-hipy)*.25
        body=P[:13380]; arm=W[:13380][:,[KI[k] for k in KEEP if 'arm' in k or 'wrist' in k]].sum(1)<.3; NR,NS=30,96; ang=np.linspace(0,2*np.pi,NS+1); vv=[];uu=[];ww=[]; dele|=False
        prev=None
        for r in range(NR):
            t=r/(NR-1); y=topy+(bottom-topy)*t; s=body[arm&(abs(body[:,1]-y)<.28)][:,[0,2]]; c=np.array([0,s[:,1].mean()]); d=np.stack([np.sin(ang),np.cos(ang)],1); R=((s-c)@d.T).max(0) # support function = convex cloth
            R=np.minimum(R,1e9)*(1+.02) + .16; R=R*(1+flare*t)
            if prev is not None and t>.32: R=np.maximum(R*.985,prev*.985)
            prev=R; fold=(np.sin(ang*17+3*np.sin(ang*2))*.05+np.sin(ang*31+1)*.028)*min(1,t*1.6)*np.minimum(1,1.0); R2=(R+fold*1.1)
            # convert support to radius along direction (good for near-elliptic hulls)
            pts=c+d*R2[:,None]; k=np.clip(t*1.15,0,1)
            for j in range(NS+1):
                x=pts[j,0]; g=1/(1+np.exp(-x*1.15)); vv.append([x,y,pts[j,1]]); uu.append([ang[j]/(2*np.pi)*3,1-t]); w=np.zeros(nk); w[KI['root']]=(1-k)+.12*k; w[KI['upperleg01.L']]=k*.88*g; w[KI['upperleg01.R']]=k*.88*(1-g)
                if y<ky: f=min(1,(ky-y)/(ky-fy)*1.1)*.75; w[KI['lowerleg01.L']]=w[KI['upperleg01.L']]*f; w[KI['lowerleg01.R']]=w[KI['upperleg01.R']]*f; w[KI['upperleg01.L']]*=1-f; w[KI['upperleg01.R']]*=1-f
                ww.append(w)
        f=[]; 
        for r in range(NR-1):
            for j in range(NS): i=r*(NS+1)+j; f+=[[i,i+NS+1,i+1],[i+1,i+NS+1,i+NS+2]]
        ms.append(mesh(T(np.array(vv)),np.array(uu),np.array(f),np.array(ww),mat)); dele|=(P[:,1]<waist)&(P[:,1]>bottom+ .9)&(np.arange(len(P))<13380)&(W[:,[KI[k] for k in KEEP if 'leg' in k]+[KI['root']]].sum(1)>.6)&(P[:,1]>ky+1.2)
    fvb=B['faceVerts'].reshape(-1,4).astype(int); kf=(fvb<13380).all(1)&~dele[fvb].all(1); q=quads(B['faceVerts'],B['faceUVs'],B['uvs'],P,W,kf); ms.append(mesh(T(q[0]),q[1],q[2],q[3],skin))
    models[name]=dict(bones=bones,meshes=ms); print(name,sum(m['nv'] for m in ms),'verts',sum(m['ni']//3 for m in ms),'tris',[ (m['mat'],m['ni']//3) for m in ms])
M='macrodetails/'
male=[(M+'african-male-young',.35),(M+'asian-male-young',.35),(M+'caucasian-male-young',.3),(M+'universal-male-young-averagemuscle-averageweight',.6),(M+'universal-male-young-averagemuscle-minweight',.4)]
stout=[(M+'african-male-young',.3),(M+'asian-male-young',.3),(M+'caucasian-male-young',.4),(M+'universal-male-young-averagemuscle-averageweight',.5),(M+'universal-male-young-averagemuscle-maxweight',.5)]
fem=[(a.replace('-male-','-female-'),w) for a,w in stout[:3]]+[(M+'universal-female-young-averagemuscle-averageweight',.8),(M+'universal-female-young-averagemuscle-maxweight',.2)]
person('hero','m',male,'outfit_male_casualsuit03','hair_short02',None,(.12,'mundu',.10))
person('uncle','m',stout,'outfit_male_casualsuit03','hair_short04',None,(-.86,'mundu',.05))
person('youth','m',male,'outfit_male_casualsuit06','hair_short02','shoes_shoes01')
person('chechi','f',fem,'outfit_female_casualsuit02','hair_braid01',None,(-.93,'saree',.12),'skinF')
# ---- sculpted animals: signed distance fields, smoothly blended, skinned by nearest limb
from skimage.measure import marching_cubes
def sculpt(name,prims,bones,lo,hi,step,mat,colour,k=.09):
    ax=[np.arange(l,h,step) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3).astype(np.float32)
    def prim(p,q):
        if q[0]=='e':
            _,_,c,r,rot=q; d=p-np.array(c); 
            if rot is not None: d=d@rot
            r=np.array(r); a=np.linalg.norm(d/r,axis=1); b=np.linalg.norm(d/(r*r),axis=1); return a*(a-1)/np.maximum(b,1e-6)
        _,_,a,b,ra,rb=q; a=np.array(a);b=np.array(b); v=b-a; t=np.clip((p-a)@v/(v@v),0,1); return np.linalg.norm(p-a-t[:,None]*v,axis=1)-(ra+(rb-ra)*t)
    def field(p,want=False):
        D=[prim(p,q) for q in prims]; d=D[0]
        for e,q in zip(D[1:],prims[1:]): kk=k*(.35 if q[1] in('earL','earR','tail','horn') else 1); h=np.clip(.5+.5*(d-e)/kk,0,1); d=d*(h*-1+1)+e*h-kk*h*(1-h)
        return (d,np.stack(D,1)) if want else d
    F=field(G).reshape([len(a) for a in ax]); v,f,_,_=marching_cubes(F,0,spacing=(step,)*3); v=v+np.array(lo); e=.012; n=np.stack([field((v+np.eye(3)[i]*e).astype(np.float32))-field((v-np.eye(3)[i]*e).astype(np.float32)) for i in range(3)],1); n/=np.linalg.norm(n,axis=1,keepdims=True)
    if ((np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])*n[f[:,0]]).sum(1)>0).mean()<.5: f=f[:,::-1]
    _,D=field(v.astype(np.float32),True); names=[b[0] for b in bones]; w=np.zeros((len(v),len(bones)))
    for i,q in enumerate(prims): b={'tail':'body','horn':'head'}.get(q[1],q[1]) if q[1] not in names else q[1]; w[:,names.index(b)]=np.maximum(w[:,names.index(b)],np.exp(-np.maximum(0,D[:,i])/.035))
    side=abs(n[:,0])>.55; uv=np.where(side[:,None],v[:,[2,1]],np.where((abs(n[:,1])>.7)[:,None],v[:,[0,2]],v[:,[0,1]]))*1.1
    models[name]=dict(bones=[dict(name=b[0],parent=names.index(b[1]) if b[1] else -1,pos=list(map(float,b[2]))) for b in bones],meshes=[mesh(v,uv,f,w,mat,colour(v,n,D),n)]); print(name,len(v),len(f))
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
E=[('e','body',(0,1.27,-.25),(.56,.58,.86),None),('e','body',(0,1.42,-.55),(.47,.47,.5),None),('e','body',(0,1.42,.3),(.44,.46,.45),None),('e','body',(0,1.03,-.2),(.45,.4,.7),None),
 ('e','head',(0,1.62,.88),(.34,.4,.36),None),('e','head',(.12,1.87,.86),(.19,.2,.22),None),('e','head',(-.12,1.87,.86),(.19,.2,.22),None),('e','head',(0,1.42,1.02),(.25,.24,.24),None),('c','head',(0,1.26,.98),(0,1.16,1.08),.12,.07),('c','head',(.19,1.45,1.0),(.2,1.3,1.16),.09,.06),('c','head',(-.19,1.45,1.0),(-.2,1.3,1.16),.09,.06),
 ('c','tr1',(0,1.5,1.16),(0,1.16,1.3),.17,.125),('c','tr2',(0,1.16,1.3),(0,.84,1.35),.125,.092),('c','tr3',(0,.84,1.35),(0,.54,1.36),.092,.068),('c','tr4',(0,.54,1.36),(0,.36,1.46),.068,.052),
 ('e','earL',(.5,1.55,.66),(.055,.36,.27),ry(-.55)),('e','earR',(-.5,1.55,.66),(.055,.36,.27),ry(.55)),('c','tail',(0,1.35,-1.08),(0,.72,-1.2),.05,.022),('e','tail',(0,.64,-1.21),(.035,.11,.035),None)]
bn=[('body',None,(0,1.3,-.2)),('head','body',(0,1.5,.62)),('tr1','head',(0,1.5,1.12)),('tr2','tr1',(0,1.16,1.3)),('tr3','tr2',(0,.84,1.35)),('tr4','tr3',(0,.54,1.36)),('earL','head',(.33,1.6,.74)),('earR','head',(-.33,1.6,.74))]
for s,x in(('L',.29),('R',-.29)):
    E+=[('c','f'+s,(x,1.15,.36),(x,.6,.4),.21,.165),('c','fk'+s,(x,.6,.4),(x,.12,.38),.162,.158),('e','fk'+s,(x,.07,.4),(.185,.08,.2),None),('c','b'+s,(x,1.1,-.72),(x,.6,-.66),.27,.175),('c','bk'+s,(x,.6,-.66),(x,.12,-.76),.165,.15),('e','bk'+s,(x,.07,-.75),(.175,.08,.19),None)]
    bn+=[('f'+s,'body',(x,1.15,.36)),('fk'+s,'f'+s,(x,.6,.4)),('b'+s,'body',(x,1.1,-.72)),('bk'+s,'b'+s,(x,.6,-.66))]
rg=np.random.default_rng(3)
def ecol(v,n,D):
    c=np.ones((len(v),3))*np.array([.80,.78,.77]); c*=(.78+.22*np.clip((v[:,1]-.1)/1.2,0,1))[:,None]; s=np.sin(v[:,0]*61+3*np.sin(v[:,1]*37))*np.sin(v[:,1]*53+2*np.sin(v[:,2]*41)); d=np.minimum(D[:,15],D[:,16]); pk=np.clip(1-d/.03,0,1)*np.clip((1.62-v[:,1])*3,0,1)+np.clip(1-D[:,11:14].min(1)/.03,0,1)*(n[:,2]>.2); c=c*(1-(pk*.55*(s>-.2))[:,None])+np.array([.98,.74,.64])*(pk*.55*(s>-.2))[:,None]
    nail=(v[:,1]<.1)&(n[:,2]>.35)&(np.sin(np.arctan2(v[:,0]-np.sign(v[:,0])*.29,.12)*7)>.1); c[nail]=[1.,.92,.8]; hair=(D[:,18]<.012); c[hair]=[.12,.1,.1]; dimp=np.minimum(D[:,15],D[:,16]); return np.clip(c*(1-.25*np.exp(-np.abs(dimp-.03)/.015))[:,None],0,1)
sculpt('elephant',E,bn,(-.95,-.05,-1.4),(.95,2.2,1.7),.03,'hide',ecol)
C=[('e','body',(0,1.0,-.1),(.27,.32,.66),None),('e','body',(0,1.08,-.55),(.24,.24,.28),None),('e','body',(0,1.12,.42),(.22,.28,.3),None),('e','body',(0,1.36,.4),(.09,.12,.2),None),('c','head',(0,1.18,.62),(0,1.38,.9),.17,.12),('e','head',(0,1.44,1.0),(.12,.13,.15),None),('c','head',(0,1.4,1.08),(0,1.24,1.3),.105,.075),('e','head',(0,1.22,1.32),(.082,.07,.07),None),('c','body',(0,1.05,.68),(0,.84,.5),.05,.05),
 ('c','horn',(.08,1.55,.98),(.17,1.78,1.02),.032,.01),('c','horn',(-.08,1.55,.98),(-.17,1.78,1.02),.032,.01),('e','earL',(.23,1.45,.95),(.12,.055,.03),None),('e','earR',(-.23,1.45,.95),(.12,.055,.03),None),('c','tail',(0,1.18,-.8),(0,.55,-.88),.025,.014),('e','tail',(0,.5,-.88),(.04,.1,.04),None),('e','body',(0,.7,-.42),(.13,.1,.15),None)]
cb=[('body',None,(0,1.05,0)),('head','body',(0,1.2,.6)),('earL','head',(.12,1.45,.95)),('earR','head',(-.12,1.45,.95))]
for s,x in(('L',.15),('R',-.15)):
    C+=[('c','f'+s,(x,.95,.42),(x,.5,.45),.1,.055),('c','f'+s,(x,.5,.45),(x,.07,.43),.05,.04),('e','f'+s,(x,.04,.45),(.055,.045,.07),None),('c','b'+s,(x,.95,-.55),(x,.52,-.5),.15,.065),('c','b'+s,(x,.52,-.5),(x,.07,-.6),.055,.042),('e','b'+s,(x,.04,-.58),(.055,.045,.07),None)]; cb+=[('f'+s,'body',(x,.95,.42)),('b'+s,'body',(x,.95,-.55))]
def ccol(v,n,D):
    c=np.ones((len(v),3))*np.array([.66,.42,.26]); c=c*(.75+.35*np.clip((v[:,1]-.3),0,1))[:,None]; lt=np.clip((.85-v[:,1])*3,0,1)*(v[:,1]>.62); c=c*(1-lt*.5)[:,None]+np.array([.9,.8,.66])*(lt*.5)[:,None]; c[D[:,7]<.02]=[.25,.17,.14]; c[np.minimum(D[:,9],D[:,10])<.008]=[.35,.31,.27]; c[v[:,1]<.08]=[.2,.17,.15]; c[D[:,14]<.01]=[.14,.1,.08]; return c
sculpt('cow',C,cb,(-.5,-.03,-1.05),(.5,1.9,1.5),.02,'hide',ccol,.06)
json.dump(models,open(O+'/models.json','w'),separators=(',',':')); import base64; json.dump(base64.b64encode(bytes(blob)).decode(),open(O+'/mesh.json','w')); print(len(blob))
# ---- their textures
T=A+'textures/'
def tx(src,out,n=1024,f=None,q=86):
    im=Image.open(T+src).convert('RGB').resize((n,n),Image.LANCZOS); a=np.asarray(im).astype(np.float32)/255; a=f(a) if f else a; Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{O}/{out}.jpg',quality=q)
mix=lambda o,w:(lambda a:a*(1-w)+np.asarray(Image.open(T+o).convert('RGB').resize(a.shape[:2],Image.LANCZOS)).astype(np.float32)/255*w)
tx('skin_young_asian_male.jpg','skinM',1024,lambda a:mix('skin_young_african_male.jpg',.56)(a)*np.array([1.02,.97,.9])); tx('skin_young_asian_female.jpg','skinF',1024,lambda a:mix('skin_young_african_female.jpg',.45)(a)*np.array([1.02,.97,.9]))
tx('outfit_male_casualsuit03_solid.jpg','shirt'); tx('outfit_male_casualsuit03_normal.jpg','shirt_n'); tx('outfit_male_casualsuit06.jpg','tee'); tx('outfit_female_casualsuit02_solid.jpg','blouse',512); tx('outfit_shoes01.jpg','shoes',512)
for h in('short02','short04','braid01'):
    a=np.asarray(Image.open(T+f'hair_{h}.png').convert('RGBA').resize((512,512),Image.LANCZOS)).astype(np.float32); g=a[...,:3].mean(-1,keepdims=True); a[...,:3]=(g/max(1,g[a[...,3]>128].mean()))*np.array([30,25,22]); Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'{O}/{h}.png',optimize=True)
# handloom cotton with a kasavu (gold) border along the hem
n=1024; r=np.random.default_rng(1); weave=(r.random((n,n))-.5)*.05+np.sin(np.arange(n)*np.pi)[None,:]*.02+(r.random((1,n))-.5)*.05+(r.random((n,1))-.5)*.04; c=np.ones((n,n,3))*np.array([.93,.90,.82])+weave[...,None]
y=np.arange(n)/n; g=(y>.925)&(y<.985); c[g]=np.array([.74,.55,.2])*(1+((r.random((n,n))-.5)*.4)[g][...,None]); c[(y>.905)&(y<.912)]*=np.array([.8,.62,.3]); Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(O+'/mundu.jpg',quality=88)
EP=S+'/a/aframe-enviropacks/package/asset/'; h=np.asarray(Image.open(EP+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg').convert('L').resize((1024,1024))).astype(np.float32)/255; h=.36+(h-h.mean())*.55; Image.fromarray((np.clip(np.stack([h*1.02,h,h*.97],-1),0,1)*255).astype(np.uint8)).save(O+'/hide.jpg',quality=86); Image.open(EP+'sandstone_cracks_2k_jpg/sandstone_cracks_nor_2k.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS).save(O+'/hide_n.jpg',quality=86)
