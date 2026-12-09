import fitz,re,math,json,sys
import numpy as np
from scipy.spatial import Delaunay, cKDTree
p=fitz.open('06- Roads/PDF/SA2677-FC-DWG-TR-MP-801-REV00.pdf')[0]; R=p.rotation_matrix
S=5.67; O=np.array([1242.6,701.1]); ux=np.array([0.9967,0.0807]); uy=np.array([-0.0807,0.9967])
def model(pt): d=(np.array(pt)-O)/S; return 72500+1000*d.dot(ux), -500+1000*d.dot(uy)
SA=-38.6*math.pi/180; SO=(-570,-42310)
def sloc(x,y): dx=x-SO[0]; dy=y-SO[1]; return dx*math.cos(SA)+dy*math.sin(SA), -dx*math.sin(SA)+dy*math.cos(SA)
def instore(x,y,m=0): u,v=sloc(x,y); return -125-m<u<14375+m and -125-m<v<14375+m
def inplant(x,y,m=0): return -500-m<x<72500+m and -500-m<y<71500+m
def inside(x,y,m=0): return inplant(x,y,m) or instore(x,y,m)
# ---- text
lab={'P':[],'C':[],'E':[]}
for b in p.get_text('dict')['blocks']:
  for l in b.get('lines',[]):
    for s in l['spans']:
      m=re.fullmatch(r'\s*(3[67]\d\.\d{2})\s*',s['text'])
      if not m: continue
      r=fitz.Rect(s['bbox'])*R
      if r.x0>1925: continue
      v=float(m.group(1)); c=((r.x0+r.x1)/2,(r.y0+r.y1)/2)
      if s['color']==0 and s['flags']&16 and s['size']>5: lab['C'].append((v,c))
      elif s['color']==0 and 5.5<s['size']<6.5: lab['P'].append((v,c,r))
      elif s['color']==8421504 and not s['flags']&16: lab['E'].append((v,c,r))
print({k:len(v) for k,v in lab.items()})
# ---- drawings
circ=[]; green=[]
for dr in p.get_drawings():
  col=tuple(round(c,2) for c in dr['color']) if dr.get('color') else None
  if col==(0.0,0.0,0.0) and any(i[0]=='c' for i in dr['items']):
    r=dr['rect']*R
    if r.width<10: circ.append(((r.x0+r.x1)/2,(r.y0+r.y1)/2))
  if col==(0.0,0.87,0.0):
    for i in dr['items']:
      if i[0]=='l': a=i[1]*R; b=i[2]*R; green.append(((a.x,a.y),(b.x,b.y)))
print('circles',len(circ),'green segs',len(green))
# ---- proposed points: each label -> nearest circle (label sits up-right of its circle)
C=np.array(circ); kt=cKDTree(C); pts=[]
used=set()
for v,c,r in lab['P']:
  q=(r.x0, r.y1)  # lower-left of text (rotated text: use both corners)
  d,i=kt.query([q, c],k=1); j=int(i[np.argmin(d)])
  if min(d)<25: x,y=model(C[j]); pts.append((x,y,v,'P'))
# ---- contour polylines: chain segments
segs=[(np.array(a),np.array(b)) for a,b in green if math.dist(a,b)>0.05]
ends=np.array([s[0] for s in segs]+[s[1] for s in segs]); et=cKDTree(ends)
n=len(segs); parent=list(range(n))
def f(i):
  while parent[i]!=i: parent[i]=parent[parent[i]]; i=parent[i]
  return i
for i,j in et.query_pairs(0.6):
  a,b=f(i%n),f(j%n)
  if a!=b: parent[a]=b
groups={}
for i in range(n): groups.setdefault(f(i),[]).append(i)
lc=np.array([c for v,c in lab['C']]); lv=[v for v,c in lab['C']]
ncont=0; cpts=[]
for g,idx in groups.items():
  P2=np.array([segs[i][0] for i in idx]+[segs[i][1] for i in idx])
  L=sum(math.dist(segs[i][0],segs[i][1]) for i in idx)
  if L<15: continue
  # label: nearest bold label to this polyline's points (labels sit in line gaps)
  d=np.min(np.hypot(P2[:,None,0]-lc[None,:,0],P2[:,None,1]-lc[None,:,1]),axis=0); k=int(np.argmin(d))
  if d[k]>20: continue
  ncont+=1; v=lv[k]
  for i in idx:
    a,b=segs[i]; m=max(1,int(math.dist(a,b)/8))
    for t in np.linspace(0,1,m+1):
      x,y=model(a+(b-a)*t); cpts.append((x,y,v,'C'))
print('contours labelled',ncont,'contour pts',len(cpts))
# thin contour points to 1.5 m
ca=np.array([[c[0],c[1]] for c in cpts]); keep=[]; tk=set()
tr=cKDTree(ca)
for i in range(len(cpts)):
  if i in tk: continue
  keep.append(cpts[i]); tk.update(tr.query_ball_point(ca[i],1500))
pts += keep
prop=np.array([[q[0],q[1]] for q in pts]); pt=cKDTree(prop)
# ---- existing points: left-middle of text, only away from the proposed grading
for v,c,r in lab['E']:
  x,y=model((r.x0,(r.y0+r.y1)/2))
  if pt.query((x,y))[0]>12000: pts.append((x,y,v,'E'))
pts=[q for q in pts if not inside(q[0],q[1],300)]
# drop spikes: existing points > 0.5 m off the median of their 12 m neighbourhood
_a=np.array([[q[0],q[1]] for q in pts]); _t=cKDTree(_a); _z=np.array([q[2] for q in pts]); good=[]
for i,q in enumerate(pts):
  nb=[j for j in _t.query_ball_point(_a[i],12000) if j!=i]
  if q[3]=='E' and len(nb)>=3 and abs(q[2]-np.median(_z[nb]))>0.5: continue
  good.append(q)
print('spikes removed',len(pts)-len(good)); pts=good
z=lambda v:(v-371.80)*1000
# level pads in front of the doors (sill level) and at the D6 stair feet (+373.30) - ground must not bury openings
PADS=[]
for yc in (1750,69250): PADS.append((-8000,-500,yc-1300,yc+1300,-10))            # D4 on grid 1: street-level lane at +371.80 past the ramp ends
for xc in (16000,66900): PADS.append((xc-1300,xc+1300,-3000,-500,-10))           # D5 on axis A
for xc in (6900,59500):  PADS.append((xc-1300,xc+1300,71500,74000,-10))          # D5 on axis K
for c in (20400,36400,52400): PADS.append((-2300,-500,c-900,c+3400,1470))         # D6 stair landing posts + flight foot
def inpad(x,y,m=0):
  for a in PADS:
    if a[0]-m<=x<=a[1]+m and a[2]-m<=y<=a[3]+m: return a
  return None
pts=[q for q in pts if not inpad(q[0],q[1],1500)]
for a in PADS:
  for x in np.linspace(a[0],a[1],max(2,int((a[1]-a[0])/1000)+1)):
    for y in np.linspace(a[2],a[3],max(2,int((a[3]-a[2])/1000)+1)):
      if not inplant(x,y,-1): pts.append((x,y,a[4]/1000+371.80,'D'))
xy=np.array([[q[0],q[1]] for q in pts]); zz=np.array([z(q[2]) for q in pts]); kt2=cKDTree(xy)
def near(x,y):
  d,i=kt2.query((x,y),k=4); w=1/(d+500)**2; return float((w*zz[i]).sum()/w.sum())
per=[]
for t in np.arange(0,1.0001,1/36):
  for (x,y) in [(-500+73000*t,-500),(-500+73000*t,71500),(-500,-500+72000*t),(72500,-500+72000*t)]: per.append((x,y,near(x,y)))
for t in np.arange(0,1.0001,1/6):
  for (u,v) in [(-125+14500*t,-125),(-125+14500*t,14375),(-125,-125+14500*t),(14375,-125+14500*t)]:
    per.append((SO[0]+u*math.cos(SA)-v*math.sin(SA), SO[1]+u*math.sin(SA)+v*math.cos(SA), 450.0))
per=[(a,b,(inpad(a,b,1)[4] if inpad(a,b,1) else c)) for a,b,c in per]
per=list({(round(a),round(b)):(a,b,c) for a,b,c in per}.values())
allp=np.vstack([xy,[[a,b] for a,b,c in per]]); allz=np.concatenate([zz,[c for a,b,c in per]])
tri=Delaunay(allp); T=[]
for s in tri.simplices:
  a=allp[s]; cx,cy=a.mean(0)
  if inside(cx,cy,-1): continue
  e=max(np.hypot(*(a[0]-a[1])),np.hypot(*(a[1]-a[2])),np.hypot(*(a[2]-a[0])))
  if e>25000: continue
  T.append([int(i) for i in s])
# R.C. truck ramp (AR-B01-201 elev.01, slope 8 %) = graded band along grid 1 between the D4 lanes
RB=(-26000,-500,1750+1300,69250-1300)
RT=[k for k,s in enumerate(T) if (lambda c: RB[0]<c[0]<RB[1] and RB[2]<c[1]<RB[3] and allz[s].min()>300)(allp[s].mean(0))]
from collections import Counter
print('points',Counter(q[3] for q in pts),'perimeter',len(per),'triangles',len(T),'z',allz.min(),allz.max())
json.dump({'p':[[round(float(a)),round(float(b)),round(float(c))] for (a,b),c in zip(allp,allz)],'t':[T[k] for k in range(len(T)) if k not in set(RT)],'r':[T[k] for k in RT]},open(sys.argv[1],'w'))
