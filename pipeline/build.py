"""OSM + Overture -> compact chunked world. usage: build.py south|cp"""
import json,math,sys,csv,random,time
from collections import defaultdict
import numpy as np, shapely
from shapely import wkt
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
R=sys.argv[1]; T0=time.time(); random.seed(48)
CFG={'south':dict(o=(28.5338,77.2418),bb=(28.5190,77.1930,28.5560,77.2620)),'cp':dict(o=(28.63285,77.21960),bb=(28.6225,77.2060,28.6420,77.2300))}[R]
LA,LO=CFG['o']; KX=111320*math.cos(math.radians(LA)); KY=110850; C=200
P=lambda la,lo:((lo-LO)*KX,-(la-LA)*KY)          # x east, z south, metres
s,w,n,e=CFG['bb']; x0,z1=P(s,w); x1,z0=P(n,e); BB=box(x0,z0,x1,z1)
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
        if tag(x).get('location')=='underground' or tag(x).get('layer','0').startswith('-') or tag(x).get('building') in('roof','train_station') and R=='cp': continue
        if g and g.area>8 and not(R=='cp' and g.centroid.distance(Point(0,0))<112): B.append([g,tag(x),'w%d'%x['id']])
osmT=STRtree([b[0] for b in B]); nosm=len(B)
csv.field_size_limit(10**9)
for r in csv.DictReader(open('data/ov_%s.csv'%R)):
    g=wkt.loads(r['wkt'])
    if g.geom_type!='Polygon': g=max(g.geoms,key=lambda p:p.area)
    g=Polygon([P(b,a) for a,b in g.exterior.coords])
    if not g.is_valid: g=max(polys(g.buffer(0)),key=lambda p:p.area,default=None)
    if not g or g.area<12: continue
    if R=='cp' and g.centroid.distance(Point(0,0))<112: continue
    ov=sum(B[i][0].intersection(g).area for i in osmT.query(g,'intersects') )
    if ov<.25*g.area: B.append([g,{},'o'])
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
    roads.append(dict(id=x['id'],p=pts,w=round(wd,1),h=h,n=t.get('name',''),one=one,br=t.get('bridge') in('yes','viaduct') and L.length>25,L=L))
# bridges: chain bridge ways into flyovers; ramps come from degree-2 continuation
key=lambda p:(round(p[0],1),round(p[1],1))
deg=defaultdict(list)
for i,r in enumerate(roads):
    for p in r['p']: deg[key(p)].append(i)
for r in roads: r['y']=[0]*len(r['p'])
flys=[]; used=set()
for i,r in enumerate(roads):
    if not r['br'] or i in used or r['h'] not in('trunk','primary','secondary','primary_link','trunk_link','tertiary'): continue
    ch=[i]; used.add(i)
    for end in (0,1):
        cur=i;ext=0
        while True:
            q=key(roads[cur]['p'][-1 if end else 0]); nx=[j for j in set(deg[q]) if j not in ch and roads[j]['h']==r['h'] and key(roads[j]['p'][0 if end else -1])==q]
            if len(nx)!=1: break
            j=nx[0]
            if not roads[j]['br']:
                if ext>130 or any(len(set(deg[key(p)]))>1 for p in roads[j]['p'][1:-1]) or len(set(deg[q]))>2: break
                ext+=roads[j]['L'].length
            ch=ch+[j] if end else [j]+ch
            used.add(j); cur=j
    tot=sum(roads[j]['L'].length for j in ch); bl=sum(roads[j]['L'].length for j in ch if roads[j]['br'])
    if tot<190 or bl<60: continue
    H=min(6.4,tot*.5*.055); d=0
    for j in ch:
        rr=roads[j]
        # densify so ramps are smooth
        m=max(2,int(rr['L'].length//12)+1); ks=[0]+[rr['L'].project(Point(p)) for p in rr['p'][1:-1]]+[rr['L'].length]
        ds=sorted(set([round(v,2) for v in ks]+[round(v,2) for v in np.linspace(0,rr['L'].length,m)]))
        rr['p']=[rr['L'].interpolate(v).coords[0] for v in ds]
        def prof(u):
            a=min(u,tot-u)*.055; k=max(0,min(1,a/H)); return H*(k*k*(3-2*k)) if a<H else H
        rr['y']=[round(prof(d+v),2) for v in ds]; rr['fly']=1; d+=rr['L'].length
    flys.append((r['n'],round(tot),round(H,1)))
print('flyovers',flys)
# ---------- polygons for ground
ground=[r for r in roads if not r.get('fly')]
asph=unary_union([r['L'].buffer(r['w']/2,cap_style=1,quad_segs=4) for r in ground])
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
FT={0:'kothi',1:'village',2:'flats',3:'market',4:'office',5:'cp',6:'stone',7:'mis',8:'inst'}
VILL=[]
for x in nodes:
    if tag(x).get('name') in('Chirag Delhi','Savitri Nagar','Savitrinagar','Adchini','Begampur','Sheikh Sarai') and tag(x).get('place'): VILL.append(Point(*P(x['lat'],x['lon'])))
CDV=Point(*P(28.5375,77.2285))
MIS=[ring(x) for x in ways if x['id']==44091868]; MIS=MIS[0] if MIS and MIS[0] else None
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
    if i in('w44827278',) : continue
    g=g.simplify(.35)
    if g.geom_type!='Polygon' or g.is_empty: continue
    if asph.intersects(g):
        a=g.area; g2=max(polys(g.difference(unary_union([tiles[q] for q in AT.query(g.buffer(1),'intersects')]).buffer(.3))),key=lambda p:p.area,default=None)
        if not g2 or g2.area<max(12,.4*a): continue
        g=g2.simplify(.4)
        if g.geom_type!='Polygon': continue
    c=g.representative_point(); a=g.area; b=t.get('building','yes'); rnd=random.random(); lv=None
    try: lv=float(t['building:levels'])
    except: pass
    shop=shopT is not None and len(shopT.query(c,'within'))>0
    near=min([v.distance(c) for v in VILL]+[CDV.distance(c),9e9]) if R=='south' else 9e9
    if R=='cp':
        d=c.distance(cpc)
        if d<335 and a>170 and d>95 and lv in(None,1,2,3): ty,L0=5,2; lv=2
        elif a>900: ty,L0=4,5+int(rnd*9)
        elif a>250: ty,L0=(3 if shop else 8),3+int(rnd*3)
        else: ty,L0=(3 if rnd<.5 else 2),2+int(rnd*3)
    elif MIS and MIS.contains(c): ty,L0=7,3 if a>400 else 1
    elif b in('temple','mosque','ruins','historic','tomb') or 'historic' in t: ty,L0=6,1
    elif near<330: ty,L0=1,2+int(rnd*3.4)
    elif shop and a>1200 and c.y<-1250 and c.x>500: ty,L0=4,5+int(rnd*11)
    elif shop: ty,L0=3,3+(rnd>.6)
    elif b in('school','college','university','hospital','public') or a>1400: ty,L0=8,3+int(rnd*2)
    elif b=='apartments' or 330<a: ty,L0=2,4+int(rnd*2)
    elif a<38: ty,L0=1,1+(rnd>.6)
    else: ty,L0=0,3+(rnd>.35)
    lv=lv or L0
    fh=[3.15,2.9,3,3.5,3.6,5.6,4,3.7,3.6][ty]
    try: h=float(t['height'])
    except: h=lv*fh+(.9 if ty!=6 else 1.5)
    ring_=list(shapely.geometry.polygon.orient(g,1).exterior.coords)[:-1]
    if len(ring_)<3: continue
    k=fchunk(c.x,c.y); rec=[dm(h),ty,int(rnd*255)]+rel(k,ring_)
    if ty==5:
        ins=max(polys(g.buffer(-3.3,join_style=2)),key=lambda p:p.area,default=None)
        if ins is None: rec[1]=3
        else: ch[k]['ci'].append([len(ch[k]['b'])]+rel(k,list(shapely.geometry.polygon.orient(ins.simplify(.4),1).exterior.coords)[:-1]))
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
    p=Point(x,z)
    if not BB.contains(p) or asph.dwithin(p,.7): return
    c=(int(x//gap),int(z//gap))
    if c in cell: return
    if len(ST.query(p,'dwithin',1.3)): return
    cell.add(c); k=fchunk(x,z); ch[k]['t'].append([dm(x-k[0]*C),dm(z-k[1]*C),sp,int(random.random()*99)])
for x in nodes:
    if tag(x).get('natural')=='tree': tryt(*P(x['lat'],x['lon']),0)
for r in ground:
    if r['w']<4: continue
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
for g,*_ in AREA['forest']: scatter(g.intersection(BB),int(g.area/70),[0,0,2,3],6)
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
    if r['h'] not in('residential','living_street','unclassified','service','tertiary') or r['w']<5: continue
    L=r['L']; 
    for sd in(-1,1):
        d=7+random.random()*8
        while d<L.length-8:
            if random.random()<.5:
                p=L.interpolate(d); q=L.interpolate(d+.5); a=math.atan2(q.y-p.y,q.x-p.x); o=(r['w']/2-.3)*sd; x,z=p.x-math.sin(a)*o,p.y+math.cos(a)*o
                jn=any(len(set(deg[key(v)]))>1 and math.hypot(v[0]-x,v[1]-z)<9 for v in r['p'])
                c=(int(x//5),int(z//5))
                if not jn and c not in occ and BB.contains(Point(x,z)):
                    occ.add(c); k=fchunk(x,z); u=random.random(); ch[k]['p'].append([dm(x-k[0]*C),dm(z-k[1]*C),int(a*100),0 if u<.42 else 1 if u<.62 else 2 if u<.82 else 5,int(random.random()*99)])
            d+=5.8+random.random()*2.5
# ---------- signs: snap named shops to the closest facade
S=0
def snap(p,maxd=22):
    i=ST.nearest(p); g=solids[i]
    if g.distance(p)>maxd: return None
    cs=list(shapely.geometry.polygon.orient(g,1).exterior.coords); best=None
    for a,b in zip(cs,cs[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1])
        if l<3.2: continue
        sg=LineString([a,b]); m=sg.interpolate(.5,normalized=True); rd=roads[rt.nearest(m)]; sc=sg.distance(p)+.8*max(0,rd['L'].distance(m)-rd['w']/2)
        if best is None or sc<best[0]: best=(sc,a,b,l,sg)
    if not best: return None
    _,a,b,l,sg=best; u=min(max(sg.project(p),2.2),l-1.6 if l>4 else l/2); q=sg.interpolate(u); return i,q.x,q.y,math.atan2(b[1]-a[1],b[0]-a[0]),l
taken=defaultdict(list); pois=[]
EXTRA=[("Chaayos",60,22),("Defence Bakery",52,12),("Nik Baker's",38,-14),("Sidecar",120,-70),("Depot48",128,-20),("Punjab Grill",140,-80)] if R=='south' else []
src=[(tag(x)['name'],Point(*P(x['lat'],x['lon'])),tag(x)) for x in nodes if tag(x).get('name') and (tag(x).get('shop') or tag(x).get('amenity') in('restaurant','cafe','fast_food','bar','pub','bank','ice_cream','pharmacy','cinema','clinic','post_office') or tag(x).get('name') in("Wenger's",'Theobroma'))]
src+=[(a,Point(b,c),{'shop':'approx'}) for a,b,c in EXTRA]
for nm,p,t in src:
    r=snap(p)
    if not r: continue
    i,x,z,a,l=r; hgt=meta[i][2]; y=3.25
    while any(math.hypot(x-u,z-v)<3.9 and abs(y-w_)<1 for u,v,w_ in taken[i]): y+=2.9
    if y>hgt-.6: continue
    taken[i].append((x,z,y)); k=fchunk(x,z); ch[k]['s'].append([dm(x-k[0]*C),dm(z-k[1]*C),int(a*1000),dm(y),nm[:26],1 if t.get('shop') else 2]); S+=1
GEN="Sharma Electricals|Gupta Sweets|New Bombay Tailors|Balaji Medicos|Khurana Properties|Verma Opticals|Chawla Hardware|Kapoor Dry Cleaners|Royal Mobile Point|Anand Stationers|Bhatia Jewellers|Malhotra & Sons|Shree Ganesh Store|Punjabi Rasoi|Lucky Footwear|Delhi Book Depot|Mehta Furnishings|Aggarwal Sweets|Style Studio Salon|Sethi Watch Co.|Fresh Fruit Corner|Narang Electronics|Kohli Gifts|Om Pan Bhandar|Saluja Travels|Bansal Kirana|Dua Photo Studio|Arora Paints|Grover Toys|Oberoi Interiors".split('|')
for i,(g,(k,ty,h)) in enumerate(zip(solids,meta)):
    if ty not in(3,5): continue
    cs=list(shapely.geometry.polygon.orient(g,1).exterior.coords)
    for a,b in zip(cs,cs[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1]); 
        if l<4.5: continue
        m=Point((a[0]+b[0])/2,(a[1]+b[1])/2); rd=roads[rt.nearest(m)]
        if rd['L'].distance(m)>rd['w']/2+16: continue
        nn=int(l//4.6)
        for q in range(nn):
            f=(q+.5)/nn; x,z=a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f
            if any(math.hypot(x-u,z-v)<4.3 for u,v,_ in taken[i]) or random.random()<.12: continue
            taken[i].append((x,z,3.25)); kk=fchunk(x,z); ch[kk]['s'].append([dm(x-kk[0]*C),dm(z-kk[1]*C),int(math.atan2(b[1]-a[1],b[0]-a[0])*1000),32,random.choice(GEN),0]); S+=1
# ---------- graph + POIs
nid={};N=[]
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
    p=P(x['lat'],x['lon']); 
    kd='metro' if t.get('railway')=='subway_entrance' else 'busstop' if t.get('highway')=='bus_stop' else 'place' if t.get('place') else 'shop' if t.get('shop') or t.get('amenity') else None
    if kd: pois.append([kd,nm,dm(p[0]),dm(p[1])])
for x in ways:
    t=tag(x); nm=t.get('name')
    if nm and 'highway' not in t and x.get('geometry'):
        g=ring(x)
        if g: pois.append(['area',nm,dm(g.centroid.x),dm(g.centroid.y)])
rail=[[ [dm(v) for v in P(p['lat'],p['lon'])] for p in x['geometry'] if p] for x in ways if tag(x).get('railway')=='subway' and tag(x).get('bridge')=='yes' and x.get('geometry')]
lm={}
for x in ways:
    if x['id']==44827278: g=ring(x); lm['lotus']=[round(g.centroid.x,1),round(g.centroid.y,1),round(math.sqrt(g.area/math.pi),1)]
    if MIS is not None:
        g=ring(x) if tag(x).get('name') in('Senior Building','Junior Building','Administrative block','Hall of Aspiration','Back field','Front field','Track field','Auditorium') else None
        if g and MIS.distance(g)<30: lm[tag(x)['name']]=[round(g.centroid.x,1),round(g.centroid.y,1)]
out=dict(region=R,origin=[LA,LO],bounds=[round(v) for v in(x0,z0,x1,z1)],chunk=C,names=names,nodes=N,roads=RO,pois=pois,rail=rail,lm=lm,chunks={'%d,%d'%k:v for k,v in ch.items()})
json.dump(out,open('public/world/%s.json'%R,'w'),separators=(',',':'),ensure_ascii=False)
import gzip,os; b=open('public/world/%s.json'%R,'rb').read()
print(R,'signs',S,'trees',sum(len(v['t']) for v in ch.values()),'parked',sum(len(v['p']) for v in ch.values()),'walls',sum(len(v['x']) for v in ch.values()),'chunks',len(ch),'MB',round(len(b)/1e6,2),'gz',round(len(gzip.compress(b,6))/1e6,2),'t',round(time.time()-T0,1)); print(lm)
