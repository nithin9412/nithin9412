"""Turn the Overture extracts (fetch_overture.py) into map-data.js.
Units: decimetres from Mammiyur temple; x = east, y = south. Usage: build_map.py <parquet dir> <out.js>"""
import sys,math,json,base64,struct,collections
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import Point,LineString,Polygon
from shapely.ops import transform,substring
from shapely.strtree import STRtree
D,OUT=sys.argv[1:3]
LAT,LON,R=10.59905,76.0361,3000
KX=111320*math.cos(math.radians(LAT)); KY=110600
proj=lambda g:transform(lambda x,y,z=None:((x-LON)*KX,(LAT-y)*KY),g)
rows=lambda n:pq.read_table(f'{D}/{n}.parquet').to_pylist()
name=lambda r:((r.get('names') or {}).get('primary') or '').strip()
circle=Point(0,0).buffer(R,64)
RUN={'trunk':0,'primary':0,'secondary':0,'tertiary':1,'unclassified':2,'residential':2,'living_street':2,'pedestrian':2}
HALF=[4.6,4.2,3.8,3.8] # 3 = vehicle-free nada walkway
# footprints replaced by hand-made temple models: x0,y0,x1,y1 in metres
CLEAR=[(20,-28,56,4),(334,456,398,526)]
def nada(r,g):
    'walkways around Guruvayur temple are runnable; the inner nadapandal is not'
    return r['class'] in('path','footway','pedestrian') and name(r)!='Nadapandal' and all(90<x<625 and 310<y<560 for x,y in g.coords)
pts={};raw=[];minor=[];rail=[]
for r in rows('segment'):
    g=proj(wkb.loads(r['geometry']))
    if r['subtype']=='rail':
        h=g.intersection(circle); rail+=[list(p.coords) for p in getattr(h,'geoms',[h]) if p.length>5]; continue
    if r['subtype']!='road' or g.distance(Point(0,0))>R: continue
    nd=nada(r,g)
    if r['class'] not in RUN and not nd:
        minor.append(g); continue
    cs=sorted(r['connectors'],key=lambda c:c['at'])
    for a,b in zip(cs,cs[1:]):
        if b['at']-a['at']<1e-9: continue
        s=substring(g,a['at'],b['at'],normalized=True)
        if s.length<.3 or s.geom_type!='LineString': continue
        c=list(s.coords); pts.setdefault(a['connector_id'],c[0]); pts.setdefault(b['connector_id'],c[-1])
        raw.append([a['connector_id'],b['connector_id'],c,name(r),3 if nd else RUN[r['class']]])
# runnable graph: whole edges inside the circle
E=[e for e in raw if all(math.hypot(*p)<=R for p in e[2])]
def core(E):
    "drop dead ends, so a run never hits one"
    while 1:
        deg=collections.Counter()
        for e in E: deg[e[0]]+=1; deg[e[1]]+=1
        F=[e for e in E if deg[e[0]]>1 and deg[e[1]]>1]
        if len(F)==len(E): return E
        E=F
def biggest(E):
    par={}
    def f(x):
        par.setdefault(x,x)
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for e in E: par[f(e[0])]=f(e[1])
    k=collections.Counter(f(e[0]) for e in E).most_common(1)[0][0]
    return [e for e in E if f(e[0])==k]
def merge(E):
    "join edges through degree-2 nodes: a bend, not a junction"
    while 1:
        inc=collections.defaultdict(list)
        for i,e in enumerate(E): inc[e[0]].append(i); inc[e[1]].append(i)
        used=set();new=[]
        for n,l in inc.items():
            if len(l)!=2 or l[0]==l[1] or used&set(l) or (E[l[0]][4]==3)!=(E[l[1]][4]==3): continue
            a,b=E[l[0]],E[l[1]]
            if a[1]!=n: a=[a[1],a[0],a[2][::-1],a[3],a[4]]
            if b[0]!=n: b=[b[1],b[0],b[2][::-1],b[3],b[4]]
            if a[0]==b[1]: continue
            la,lb=LineString(a[2]).length,LineString(b[2]).length
            used|=set(l); nm=(a[3] or b[3]) if la>lb else (b[3] or a[3])
            new.append([a[0],b[1],a[2]+b[2][1:],nm,min(a[4],b[4])])
        if not new: return E
        E=[e for i,e in enumerate(E) if i not in used]+new
def contract(E,d=11):
    "fuse junctions closer than d metres: too close to steer through separately"
    while 1:
        s=min((e for e in E if e[0]!=e[1]),key=lambda e:LineString(e[2]).length)
        if LineString(s[2]).length>=d: break
        a,b=s[0],s[1]; m=((pts[a][0]+pts[b][0])/2,(pts[a][1]+pts[b][1])/2); pts[a]=m; F=[]
        for e in E:
            if e is s: continue
            if b in e[:2] or a in e[:2]:
                e=e[:]; c=list(e[2])
                if e[0] in(a,b): e[0]=a;c[0]=m
                if e[1] in(a,b): e[1]=a;c[-1]=m
                e[2]=c
            if e[0]==e[1] and LineString(e[2]).length<40: continue
            F.append(e)
        E=F
    return E
for _ in range(3): E=merge(biggest(core(E))); E=contract(E)
E=merge(biggest(core(E)))
E=[[a,b,list(LineString(c).simplify(.35).coords),n,k] for a,b,c,n,k in E]
used=set()
for e in E: used|={e[0],e[1]}
ids={n:i for i,n in enumerate(sorted(used))}
names=['']; ni={'':0}
def nid(n):
    if n not in ni: ni[n]=len(names); names.append(n)
    return ni[n]
dm=lambda c:[round(v*10) for p in c for v in p[:2]]
edges=[[ids[a],ids[b],k,nid(n),dm(c)] for a,b,c,n,k in E]
runl=[LineString(e[2]) for e in E]
from shapely.ops import unary_union
cov=unary_union([l.buffer(2.5) for l in runl])
extra=[]
for g,k in [(LineString(e[2]),e[4]) for e in raw]+[(g,3) for g in minor]:
    h=g.intersection(circle).difference(cov)
    for p in getattr(h,'geoms',[h]):
        if p.geom_type=='LineString' and p.length>6: extra.append([k,dm(p.simplify(.5).coords)])
alll=[(l,HALF[e[4]]) for l,e in zip(runl,E)]+[(LineString([(x/10,y/10) for x,y in zip(c[::2],c[1::2])]),1.6 if k==3 else 2.6) for k,c in extra]
tree=STRtree([l for l,_ in alll])
blob=bytearray();nb=drop=0
for r in rows('building'):
    g=proj(wkb.loads(r['geometry']))
    if g.centroid.distance(Point(0,0))>R: continue
    if any(a<g.centroid.x<c and b<g.centroid.y<d for a,b,c,d in CLEAR): continue
    q=g.minimum_rotated_rectangle
    if q.geom_type!='Polygon' or g.area<12: continue
    c=list(q.exterior.coords); w=math.dist(c[0],c[1]); d=math.dist(c[1],c[2]); f=math.sqrt(min(1,g.area/(w*d))); 
    an=math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0]); w*=f; d*=f; ce=q.centroid; x,y=ce.x,ce.y
    if d>w: w,d,an=d,w,an+math.pi/2
    def rect(x,y,w,d):
        u,v=(math.cos(an)*w/2,math.sin(an)*w/2),(-math.sin(an)*d/2,math.cos(an)*d/2)
        return Polygon([(x+u[0]+v[0],y+u[1]+v[1]),(x+u[0]-v[0],y+u[1]-v[1]),(x-u[0]-v[0],y-u[1]-v[1]),(x-u[0]+v[0],y-u[1]+v[1])])
    ok=False
    for t in range(9): # keep clear of the (slightly widened) carriageway
        P=rect(x,y,w,d); worst=0
        for i in tree.query(P.buffer(6)):
            l,h=alll[i]; gap=h+.9-P.distance(l)
            if gap>worst:
                worst=gap; m=l.interpolate(l.project(Point(x,y))); dx,dy=x-m.x,y-m.y; L=math.hypot(dx,dy) or 1; push=(dx/L*gap,dy/L*gap)
        if worst<=0: ok=True;break
        x+=push[0];y+=push[1];w*=.94;d*=.94
    if not ok or min(w,d)<2.2 or math.hypot(x,y)>3200: drop+=1;continue
    h=r.get('height') or (r.get('num_floors') or 0)*3.2
    blob+=struct.pack('<hhBBBB',round(x*10),round(y*10),min(255,round(w*4)),min(255,round(d*4)),round((an%math.pi)/math.pi*255),min(255,round(h*4))); nb+=1
water=[];wl=[];green=[]
def polys(g):
    g=g.intersection(circle)
    return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>25]
for r in rows('water'):
    g=proj(wkb.loads(r['geometry']))
    if g.geom_type.endswith('LineString'):
        h=g.intersection(circle); wl+=[[{'river':60,'canal':50}.get(r['class'],22),dm(p.simplify(.6).coords)] for p in getattr(h,'geoms',[h]) if p.length>5]
    elif 'Polygon' in g.geom_type: water+=[dm(p.simplify(.4).exterior.coords[:-1]) for p in polys(g)]
for r in rows('land_use'):
    g=proj(wkb.loads(r['geometry']))
    k={'recreation_ground':1,'playground':1,'pitch':1,'park':2,'farmland':3,'meadow':3,'grass':3,'orchard':2,'cemetery':2}.get(r['class'])
    if k and 'Polygon' in g.geom_type: green+=[[k,dm(p.simplify(1).exterior.coords[:-1])] for p in polys(g)]
stops=[]
for r in rows('infrastructure'):
    if r['class']=='bus_stop' and name(r):
        p=proj(wkb.loads(r['geometry'])).centroid
        if math.hypot(p.x,p.y)<R: stops.append([name(r)]+dm([(p.x,p.y)]))
data=dict(edges=edges,names=names,extra=extra,rail=[dm(LineString(c).simplify(.4).coords) for c in rail],water=water,streams=wl,green=green,stops=stops,nb=nb,buildings=base64.b64encode(bytes(blob)).decode())
open(OUT,'w').write('// Generated by tools/build_map.py. Map data (c) OpenStreetMap contributors, Overture Maps Foundation (ODbL).\nwindow.MAP={\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in data.items())+'\n};\n')
L=[l.length for l in runl]; L2=sorted(L)
print('edges',len(E),'nodes',len(ids),'km',sum(L)/1000,'median',L2[len(L)//2],'short',L2[:5],'extra',len(extra),'bld',nb,'dropped',drop,'water',len(water),len(wl),'green',len(green),'stops',len(stops),'rail',len(rail))
print('unnamed km',sum(l for l,e in zip(L,E) if not e[3])/1000); deg=collections.Counter()
for e in E: deg[e[0]]+=1;deg[e[1]]+=1
print(collections.Counter(deg.values()))
for n,la,lo in [('Mammiyur',10.59905,76.0361),('Guruvayur',10.59476,76.03927),('Station',10.59724,76.04591),('KSRTC',10.59563,76.03752),('PvtBus',10.59333,76.04386),('Parthasarathy',10.5968,76.04465),('Punnathur',10.61471,76.02932),('Chavakkad',10.58204,76.0222),('Palayur',10.58258,76.03186),('LFCollege',10.605,76.03818),('Kottapadi',10.61946,76.04745),('Chowallur',10.60096,76.06016),('Manathala',10.58804,76.01447),('Chamundeswari',10.5950,76.04207),('MammiyurJn',10.60243,76.03509),('Perumthatta',10.58606,76.03875),('Ayyappa pond',10.60809,76.031),('Venkitachalapathy',10.59948,76.04579)]:
    p=Point((lo-LON)*KX,(LAT-la)*KY); i=min(range(len(runl)),key=lambda i:runl[i].distance(p)); m=runl[i].interpolate(runl[i].project(p))
    print(n,'pos %.0f,%.0f'%(p.x,p.y),'road %.0fm'%runl[i].distance(p),repr(E[i][3]),'from dir %.0f,%.0f'%(m.x-p.x,m.y-p.y))
