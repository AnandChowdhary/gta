"""OSM + Overture -> compact chunked world for Greater Kailash II. usage: python pipeline/build.py"""
import json,math,sys,csv,random,time
from collections import defaultdict
import numpy as np, shapely
from shapely import wkt
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
R='gk2'; T0=time.time(); random.seed(48)
CFG=dict(o=(28.5338,77.2418),bb=(28.5235,77.2320,28.5440,77.2530))
LA,LO=CFG['o']; KX=111320*math.cos(math.radians(LA)); KY=110850; C=200
P=lambda la,lo:((lo-LO)*KX,-(la-LA)*KY)          # x east, z south, metres
s,w,n,e=CFG['bb']; x0,z1=P(s,w); x1,z0=P(n,e); 
_m=[x for x in json.load(open('data/osm_rel.json'))['elements'][0]['members'] if x['type']=='way']
GK=max(shapely.ops.polygonize(unary_union([LineString([P(p['lat'],p['lon']) for p in m['geometry']]) for m in _m])),key=lambda p:p.area).buffer(9).simplify(3)
FAR=GK.buffer(110); BB=FAR; IN=GK; x0,z0,x1,z1=FAR.bounds
# ---------- M Block Market: five rows of numbered plots, laid out from the road lines, OSM shop positions and photos.
# (first plot, count, road line in numbering order, side the row is on (+1 = right-hand side of travel in x,z), depth, trim at start, trim at end)
def off(p,q,o,s0,s1):
    l=math.hypot(q[0]-p[0],q[1]-p[1]); u=((q[0]-p[0])/l,(q[1]-p[1])/l); n=(-u[1],u[0])
    return (p[0]+u[0]*s0+n[0]*o,p[1]+u[1]*s0+n[1]*o),(q[0]-u[0]*s1+n[0]*o,q[1]-u[1]*s1+n[1]*o),u,n
ROWS=[(1,11,(189,-83),(94,-11),1,19,7,5),(12,21,(94,-11),(-44,94),1,20,5.5,7),(33,10,(118,-30),(190,59),1,19.5,7,7),(43,17,(71,7),(148,102),-1,18.5,7,6),(60,11,(248,-3),(168,82),-1,18,8,5),(71,14,(168,82),(74,177),-1,18,5,7)]
MK=[]
for f,n,p,q,sd,dep,s0,s1 in ROWS:
    a,b,u,nn=off(p,q,6.5*sd,s0,s1); L=math.hypot(b[0]-a[0],b[1]-a[1]); w=L/n; nn=(nn[0]*sd,nn[1]*sd)
    for i in range(n):
        A=(a[0]+u[0]*w*i,a[1]+u[1]*w*i); B_=(a[0]+u[0]*w*(i+1),a[1]+u[1]*w*(i+1))
        MK.append(dict(n=f+i,a=A,b=B_,i=nn,d=dep,e=(1 if i==0 else 0)|(2 if i==n-1 else 0),g=Polygon([A,B_,(B_[0]+nn[0]*dep,B_[1]+nn[1]*dep),(A[0]+nn[0]*dep,A[1]+nn[1]*dep)])))
MKZ=unary_union([m['g'] for m in MK]).buffer(2.5)
els=json.load(open('data/osm_%s.json'%R))['elements']
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def lines(g):
    if g.is_empty: return []
    if g.geom_type=='LineString': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
def ring(e):
    pts=[P(p['lat'],p['lon']) for p in e.get('geometry',[]) if p]
    if len(pts)<4: return None
    g=Polygon(pts); g=g if g.is_valid else g.buffer(0); return max(polys(g),key=lambda p:p.area,default=None)
ways=[x for x in els if x['type']=='way']; nodes=[x for x in els if x['type']=='node']; tag=lambda x:x.get('tags',{})
# ---------- areas
AREA=defaultdict(list)
for x in ways:
    t=tag(x); g=None
    k=None
    if t.get('leisure') in('park','garden','nature_reserve') : k='park'
    elif t.get('landuse')=='forest' or t.get('natural') in('wood','scrub'): k='forest'
    elif t.get('leisure') in('pitch','track','playground') or t.get('landuse')=='recreation_ground': k='pitch'
    elif t.get('landuse')=='grass' or t.get('natural')=='grassland': k='grass'
    elif t.get('natural')=='water' : k='water'
    elif t.get('landuse') in('retail','commercial'): k='shop'
    elif t.get('amenity') in('school','college','university'): k='school'
    elif t.get('amenity')=='parking': k='parking'
    if k and 'building' not in t:
        g=ring(x)
        if g and g.area>30: AREA[k].append((g,t.get('name',''),t.get('sport','')))
def tree(l): return STRtree(l) if l else None
shopT=tree([a[0] for a in AREA['shop']])
# ---------- buildings
LV={}; B=[]
osm_b={}
for x in ways:
    if 'building' in tag(x): osm_b['w%d'%x['id']]=tag(x)
for x in els:
    if x['type']=='relation' and 'building' in tag(x): osm_b['r%d'%x['id']]=tag(x)
seen=set()
for x in ways:
    if 'building' in tag(x):
        g=ring(x)
        if tag(x).get('location')=='underground' or tag(x).get('layer','0').startswith('-') or tag(x).get('building')=='roof': continue
        if g and g.area>8 and FAR.contains(g.centroid) and g.intersection(MKZ).area<.2*g.area: B.append([g,tag(x),'w%d'%x['id']])
osmT=STRtree([b[0] for b in B]); nosm=len(B)
csv.field_size_limit(10**9)
for r in csv.DictReader(open('data/ov_%s.csv'%R)):
    g=wkt.loads(r['wkt'])
    if g.geom_type!='Polygon': g=max(g.geoms,key=lambda p:p.area)
    g=Polygon([P(b,a) for a,b in g.exterior.coords])
    if not g.is_valid: g=max(polys(g.buffer(0)),key=lambda p:p.area,default=None)
    if not g or g.area<12: continue
    if not FAR.contains(g.centroid) or g.intersection(MKZ).area>.08*g.area: continue
    ov=sum(B[i][0].intersection(g).area for i in osmT.query(g,'intersects') )
    if ov<.25*g.area: B.append([g,{},'o'])
for m in MK: B.append([m['g'],{'mk':m['n']},'m%d'%m['n']])
print(R,'buildings',len(B),'osm',nosm,round(time.time()-T0,1))
BT=STRtree([b[0] for b in B]); GEO=[b[0] for b in B]
# ---------- roads
W={'trunk':10.8,'primary':10.5,'secondary':8.6,'tertiary':8,'trunk_link':6,'primary_link':6,'secondary_link':6,'tertiary_link':5.5,'residential':6.4,'unclassified':6.4,'living_street':4.6,'service':4.2,'pedestrian':5,'track':3}
FOOT={'footway','path','steps','cycleway'}
roads=[];foot=[]
for x in ways:
    t=tag(x); h=t.get('highway')
    pts=[P(p['lat'],p['lon']) for p in x.get('geometry',[]) if p]
    if h in FOOT and t.get('tunnel')!='yes' and t.get('indoor')!='yes' and len(pts)>1: foot.append(LineString(pts)); continue
    if h not in W or t.get('tunnel')=='yes' or t.get('area')=='yes' or len(pts)<2: continue
    if t.get('layer','0').startswith('-'): continue
    one=t.get('oneway')=='yes' or t.get('junction')=='roundabout'
    if t.get('oneway')=='-1': pts=pts[::-1]; one=True
    wd=W[h]
    if h in('secondary','tertiary') and not one: wd+= 3
    try:
        if 'lanes' in t and h not in('residential','service'): wd=max(6,min(14.5,int(t['lanes'])*3.4))
    except: pass
    L=LineString(pts)
    if h in('residential','service','living_street','unclassified','pedestrian') and L.length>0:
        ds=[]
        for d in np.arange(2,max(3,L.length),6):
            p=L.interpolate(d); i=BT.nearest(p); ds.append(GEO[i].distance(p))
        q=sorted(ds)[len(ds)//4]; wd=max(2.7,min(wd,2*q-.5))
    if MKZ.distance(L)<9 and h in('residential','service','living_street','unclassified') and L.intersection(MKZ.buffer(9)).length>.5*L.length: wd=min(9.4,max(5,2*min(10,min(m['g'].distance(L) for m in MK))-3.4))
    roads.append(dict(id=x['id'],p=pts,w=round(wd,1),h=h,n=t.get('name',''),one=one,br=t.get('bridge') in('yes','viaduct') and L.length>25,L=L))
key=lambda p:(round(p[0],1),round(p[1],1))
far=[];nr_=[]
for r in roads:
    if r['br'] and not IN.contains(r['L']): continue
    r['br']=False
    for l in lines(r['L'].difference(IN)): far.append(l.buffer(r['w']/2,cap_style=1,quad_segs=3))
    for l in lines(r['L'].intersection(IN)):
        if l.length<1: continue
        q=dict(r); q['L']=l; q['p']=list(l.coords); nr_.append(q)
roads=nr_; deg=defaultdict(list)
for i,r in enumerate(roads):
    r['y']=[0]*len(r['p'])
    for p in r['p']: deg[key(p)].append(i)
# keep only the network you can drive from the market
import collections
comp={}; st=[key(min((p for r in roads for p in r['p']),key=lambda p:math.hypot(p[0]-71,p[1]-7)))]; seen_=set(st)
while st:
    k=st.pop()
    for i in deg[k]:
        for p in roads[i]['p']:
            if key(p) not in seen_: seen_.add(key(p)); st.append(key(p))
lost=[r for r in roads if key(r['p'][0]) not in seen_]; far+=[r['L'].buffer(r['w']/2) for r in lost]; roads=[r for r in roads if key(r['p'][0]) in seen_]
print('roads',len(roads),'cut off',len(lost)); gatesx=[]
for r in roads:
    for e in(0,-1):
        p=r['p'][e]
        if IN.exterior.distance(Point(p))<.6:
            q=r['p'][1 if e==0 else -2]; gatesx.append([round(p[0],1),round(p[1],1),round(math.atan2(q[0]-p[0],q[1]-p[1]),3),r['w'],r['n']])
deg=defaultdict(list)
for i,r in enumerate(roads):
    for p in r['p']: deg[key(p)].append(i)
# ---------- polygons for ground
ground=[r for r in roads if not r.get('fly')]
asph=unary_union([r['L'].buffer(r['w']/2,cap_style=1,quad_segs=4) for r in ground]+far)
asph=asph.buffer(1.2,quad_segs=2).buffer(-1.2,quad_segs=2)   # soften corners
park=[a[0] for a in AREA['parking']]
wide=unary_union([r['L'].buffer(r['w']/2+(2.6 if r['h'] in('trunk','primary','secondary','tertiary') else 1.2),quad_segs=3) for r in ground if r['w']>=5.2])
walk=unary_union([wide]+[f.buffer(1.1,cap_style=2,quad_segs=2) for f in foot])
med=wide.buffer(2.2,quad_segs=2).buffer(-2.2,quad_segs=2)
walk=unary_union([walk,med]).difference(asph)
print('ground',round(time.time()-T0,1))
tiles=[]
for i in range(math.floor(x0/C),math.floor(x1/C)+1):
    for j in range(math.floor(z0/C),math.floor(z1/C)+1): tiles+=polys(shapely.clip_by_rect(asph,i*C,j*C,i*C+C,j*C+C))
AT=STRtree(tiles)
shapely.prepare(asph)
fchunk=lambda x,z:(math.floor(x/C),math.floor(z/C))
ch=defaultdict(lambda:defaultdict(list))
dm=lambda v:int(round(v*10))
def rel(k,pts):
    o=[]
    for x,z in pts: o+= [dm(x-k[0]*C),dm(z-k[1]*C)]
    return o
rt=STRtree([r['L'] for r in roads]); 
cpc=Point(0,0); solids=[]; meta=[]
for g,t,i in B:
    if not BB.contains(g.centroid): continue
    mk=t.get('mk')
    if mk is None: g=g.simplify(.35)
    if g.geom_type!='Polygon' or g.is_empty: continue
    if mk is None and asph.intersects(g):
        a=g.area; g2=max(polys(g.difference(unary_union([tiles[q] for q in AT.query(g.buffer(1),'intersects')]).buffer(.3))),key=lambda p:p.area,default=None)
        if not g2 or g2.area<max(12,.4*a): continue
        g=g2.simplify(.4)
        if g.geom_type!='Polygon': continue
    c=g.representative_point(); a=g.area; b=t.get('building','yes'); rnd=random.random(); lv=None
    try: lv=float(t['building:levels'])
    except: pass
    shop=shopT is not None and len(shopT.query(c,'within'))>0
    inn=IN.contains(c)
    if mk: ty,L0=9,4
    elif b in('temple','mosque','ruins','historic','tomb') or 'historic' in t or t.get('amenity')=='place_of_worship': ty,L0=6,1
    elif b in('school','college','university','hospital','public') or a>1100: ty,L0=8,3+int(rnd*2)
    elif b=='apartments' or 620<a: ty,L0=2,4+int(rnd*2)
    elif a<38: ty,L0=1,1+(rnd>.6)
    else: ty,L0=0,(5 if rnd>.42 else 3 if rnd>.2 else 2)
    lv=lv or L0
    fh=[3.15,2.9,3,3.5,3.6,5.6,4,3.7,3.6,3.55][ty]
    try: h=float(t['height'])
    except: h=lv*fh+(.9 if ty!=6 else 1.5)
    h=min(h,19) if ty in(0,1,2) else h
    ring_=list(shapely.geometry.polygon.orient(g,1).exterior.coords)[:-1]
    if len(ring_)<3: continue
    fb=0
    if ty in(0,2) and inn: # start the ring at the street front, and note the gap to the road
        best=None
        for qi in range(len(ring_)):
            u,v=ring_[qi],ring_[(qi+1)%len(ring_)]; l=math.hypot(v[0]-u[0],v[1]-u[1])
            if l<5: continue
            m_=Point((u[0]+v[0])/2,(u[1]+v[1])/2); i_=rt.nearest(m_); dd=roads[i_]['L'].distance(m_)-roads[i_]['w']/2
            if best is None or dd-.12*l<best[0]: best=(dd-.12*l,qi,dd)
        if best and best[2]<14: ring_=ring_[best[1]:]+ring_[:best[1]]; fb=max(1,int(best[2]*10))
    k=fchunk(c.x,c.y); rec=[dm(h),ty,int(rnd*255)]+rel(k,ring_)
    if fb: ch[k]['fb'].append([len(ch[k]['b']),fb])
    ch[k]['b'].append(rec); solids.append(g); meta.append((k,ty,h))
ST=STRtree(solids); print('kept',len(solids),round(time.time()-T0,1))
# ---------- chunked polygons
def putpoly(name,geom,simp=.12,mn=1,extra=None):
    x,z,X,Z=geom.bounds
    for i in range(math.floor(max(x,x0)/C),math.floor(min(X,x1)/C)+1):
        for j in range(math.floor(max(z,z0)/C),math.floor(min(Z,z1)/C)+1):
            for p in polys(shapely.intersection(geom,box(i*C,j*C,i*C+C,j*C+C))):
                p=p.simplify(simp)
                for q in polys(p):
                    if q.area<mn: continue
                    q=shapely.geometry.polygon.orient(q,1)
                    r=[rel((i,j),list(q.exterior.coords)[:-1])]+[rel((i,j),list(h.coords)[:-1]) for h in q.interiors if Polygon(h).area>.6]
                    ch[(i,j)][name].append(r if extra is None else [extra]+r)
shapely.prepare(walk)
putpoly('a',asph); putpoly('f',walk)
nr=unary_union([asph,walk]); 
grass=unary_union([a[0] for k in('park','grass','forest') for a in AREA[k]]).difference(nr) if AREA['park'] else Polygon()
PK=unary_union([a[0] for a in AREA['park']])
pit=unary_union([a[0] for a in AREA['pitch']]) if AREA['pitch'] else Polygon()
putpoly('g',grass.difference(pit),.4); putpoly('q',pit.difference(nr),.3)
if AREA['water']: putpoly('w',unary_union([a[0] for a in AREA['water']]),.3)
if park: putpoly('k',unary_union(park).difference(nr),.3)
# ---------- walls and railings
wl=[]
fence_gap=unary_union([r['L'].buffer(r['w']/2+1) for r in ground]+[f.buffer(1.6) for f in foot])
gates=[Point(*P(x['lat'],x['lon'])).buffer(3.5) for x in nodes if tag(x).get('barrier') in('gate','entrance','lift_gate') or 'Gate' in tag(x).get('name','')]
fence_gap=unary_union([fence_gap]+gates)
for x in ways:
    t=tag(x); b=t.get('barrier'); kind=None
    if b in('wall','city_wall','retaining_wall'): kind=0
    elif b in('fence','hedge'): kind=1
    elif t.get('leisure') in('park','garden') : kind=1
    elif t.get('amenity')=='school': kind=0
    if kind is None: continue
    if kind==0 and x.get('geometry') and PK.buffer(3).contains(Point(*P(x['geometry'][0]['lat'],x['geometry'][0]['lon']))): kind=1  # GK-2 parks have green railings
    pts=[P(p['lat'],p['lon']) for p in x.get('geometry',[]) if p]
    if len(pts)<2: continue
    L=LineString(pts)
    if L.length<12: continue
    D=L.difference(fence_gap)
    if L.is_ring and L.length-D.length<3:
        i=rt.nearest(L); p=shapely.ops.nearest_points(L,roads[i]['L'])[0]; D=D.difference(p.buffer(2.6))
    for l in lines(D):
        l=l.simplify(.3)
        if l.length<2: continue
        cs=list(l.coords); c=l.interpolate(.5,normalized=True); k=fchunk(c.x,c.y); ch[k]['x'].append([kind]+rel(k,cs))
# ---------- trees
shapely.prepare(nr); TR=[]; cell=set()
def tryt(x,z,sp,road_ok=False,gap=5):
    if math.hypot(x+198.6,z-180.8)<8: return  # keep the first view of the game open
    p=Point(x,z)
    if MKZ.dwithin(p,6.2) and not PK.contains(p): return
    if not BB.contains(p) or asph.dwithin(p,.7): return
    c=(int(x//gap),int(z//gap))
    if c in cell: return
    if len(ST.query(p,'dwithin',1.3)): return
    cell.add(c); k=fchunk(x,z); ch[k]['t'].append([dm(x-k[0]*C),dm(z-k[1]*C),sp,int(random.random()*99)])
for x in nodes:
    if tag(x).get('natural')=='tree': tryt(*P(x['lat'],x['lon']),0)
for r in ground:
    if r['w']<4 or r['L'].distance(MKZ)<1: continue
    L=r['L']; big=r['h'] in('trunk','primary','secondary','tertiary'); step=9.5 if big else 13; sp=random.choice([0,0,1,2]) 
    for sd in(-1,1):
        d=random.random()*step
        while d<L.length:
            p=L.interpolate(d); q=L.interpolate(min(L.length,d+.5)); dx,dz=q.x-p.x,q.y-p.y; m=math.hypot(dx,dz)
            if m>0 and random.random()<(.8 if big else .62):
                o=r['w']/2+(1.7 if big else 1.0); tryt(p.x-dz/m*o*sd,p.y+dx/m*o*sd,sp if random.random()<.7 else random.randrange(4),True,6)
            d+=step*(.75+random.random()*.5)
def scatter(g,n,sp,gap):
    x,z,X,Z=g.bounds; shapely.prepare(g)
    for _ in range(n):
        p=(x+random.random()*(X-x),z+random.random()*(Z-z))
        if g.contains(Point(p)): tryt(*p,random.choice(sp),False,gap)
for g,*_ in AREA['forest']: scatter(g.intersection(BB),int(g.intersection(BB).area/70),[0,0,2,3],6)
pu=pit.buffer(1)
for g,*_ in AREA['park']:
    inn=g.difference(pu) if g.intersects(pu) else g
    scatter(inn,int(min(g.area,40000)/170),[0,0,1,2,3],6)
    L=g.buffer(-2.2)
    for pl in polys(L):
        b=pl.exterior; d=0
        while d<b.length: p=b.interpolate(d); tryt(p.x,p.y,random.choice([0,1,1,2]),False,5); d+=9+random.random()*5
for g,*_ in AREA['school']:
    for pl in polys(g.buffer(-4)):
        b=pl.exterior; d=0
        while d<b.length: p=b.interpolate(d); tryt(p.x,p.y,0,False,5); d+=8+random.random()*4
# ---------- parked vehicles
occ=set()
for r in ground:
    if r['h'] not in('residential','living_street','unclassified','service','tertiary') or r['w']<5 or math.hypot(r['p'][0][0],0)>1e9: continue
    L=r['L']; 
    for sd in(-1,1):
        d=7+random.random()*8
        while d<L.length-8:
            if random.random()<(.86 if r['L'].distance(MKZ)<6 else .5):
                p=L.interpolate(d); q=L.interpolate(d+.5); a=math.atan2(q.y-p.y,q.x-p.x); o=(r['w']/2-.3)*sd; x,z=p.x-math.sin(a)*o,p.y+math.cos(a)*o
                jn=any(len(set(deg[key(v)]))>1 and math.hypot(v[0]-x,v[1]-z)<9 for v in r['p'])
                c=(int(x//5),int(z//5))
                if not jn and c not in occ and BB.contains(Point(x,z)):
                    occ.add(c); k=fchunk(x,z); u=random.random(); ch[k]['p'].append([dm(x-k[0]*C),dm(z-k[1]*C),int(a*100),0 if u<.42 else 1 if u<.62 else 2 if u<.82 else 5,int(random.random()*99)])
            d+=5.8+random.random()*2.5
# ---------- graph + POIs
pois=[];nid={};N=[]
def node(p,y):
    k=key(p)+(round(y),) if y>1 else key(p)+(0,)
    if k not in nid: nid[k]=len(N); N.append([dm(p[0]),dm(p[1]),dm(y)])
    return nid[k]
RO=[];names=[''];ni={'':0}
HC={'trunk':0,'primary':0,'secondary':1,'tertiary':2,'residential':3,'unclassified':3,'living_street':4,'service':5,'pedestrian':6,'track':5}
for r in roads:
    if r['n'] not in ni: ni[r['n']]=len(names); names.append(r['n'])
    RO.append([HC.get(r['h'],1),dm(r['w']),int(r['one']),ni[r['n']],int(bool(r.get('fly')))]+[node(p,y) for p,y in zip(r['p'],r['y'])])
for x in nodes:
    t=tag(x); nm=t.get('name')
    if not nm: continue
    p=P(x['lat'],x['lon'])
    if not IN.contains(Point(p)): continue
    kd='metro' if t.get('railway')=='subway_entrance' else 'busstop' if t.get('highway')=='bus_stop' else 'place' if t.get('place') else 'shop' if t.get('shop') or t.get('amenity') else None
    if kd: pois.append([kd,nm,dm(p[0]),dm(p[1])])
for x in ways:
    t=tag(x); nm=t.get('name')
    if nm and 'highway' not in t and x.get('geometry'):
        g=ring(x)
        if g and IN.contains(g.centroid): pois.append(['area',nm,dm(g.centroid.x),dm(g.centroid.y)])
MT=[[m['n'],*[round(v,2) for v in(*m['a'],*m['b'],*m['i'],m['d'])],m['e']] for m in MK]
out=dict(region=R,origin=[LA,LO],bounds=[round(v) for v in(x0,z0,x1,z1)],chunk=C,names=names,nodes=N,roads=RO,pois=pois,market=MT,gates=gatesx,edge=[round(v,1) for p in IN.exterior.coords for v in p],chunks={'%d,%d'%k:v for k,v in ch.items()})
json.dump(out,open('public/world/%s.json'%R,'w'),separators=(',',':'),ensure_ascii=False)
import gzip,os; b=open('public/world/%s.json'%R,'rb').read()
print(R,'gates',len(gatesx),'trees',sum(len(v['t']) for v in ch.values()),'parked',sum(len(v['p']) for v in ch.values()),'walls',sum(len(v['x']) for v in ch.values()),'chunks',len(ch),'MB',round(len(b)/1e6,2),'gz',round(len(gzip.compress(b,6))/1e6,2),'t',round(time.time()-T0,1))
