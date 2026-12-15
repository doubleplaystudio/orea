# Zeit-Karte v2: Zeichnen wie von Hand
# 1) Skelett, an Kreuzungen in Äste zerlegen
# 2) Äste, die an einer Kreuzung geradeaus weiterlaufen, zu einem Strich verbinden
# 3) Striche in Phasen ordnen (Konstruktion → Einbauten → Details), innerhalb
#    einer Phase immer der Strich, dessen Anfang dem Stift am nächsten liegt
# 4) Strich für Strich mit Stiftgeschwindigkeit, Ein-/Auslauf und Absetzpausen
import cv2, numpy as np, math, json
from collections import deque, defaultdict
from skimage.morphology import skeletonize
img=cv2.imread('img/s2-lines.png',0)   # Linienfassung (= assets/skizze/orea-skizze-linien.png)
ink=(255-img)>45
sk=skeletonize(ink)
H,W=sk.shape
D8=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
nb=cv2.filter2D(sk.astype(np.uint8),-1,np.ones((3,3),np.float32))-sk
junc=sk&(nb>=3)
jd=cv2.dilate(junc.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)&sk
branches=sk&~jd
n,lab=cv2.connectedComponents(branches.astype(np.uint8),connectivity=8)
nj,jlab=cv2.connectedComponents(jd.astype(np.uint8),connectivity=8)
pix=defaultdict(list)
ys,xs=np.nonzero(lab)
for y,x,c in zip(ys,xs,lab[ys,xs]): pix[c].append((y,x))
# Endpunkte je Ast + Richtung am Ende
def path_order(pts):
    S=set(pts)
    ends=[p for p in pts if sum((p[0]+dy,p[1]+dx) in S for dy,dx in D8)<=1] or [pts[0]]
    s=ends[0]; d={s:0}; q=deque([s])
    while q:
        p=q.popleft()
        for dy,dx in D8:
            r=(p[0]+dy,p[1]+dx)
            if r in S and r not in d: d[r]=d[p]+1; q.append(r)
    return sorted(d,key=d.get)
paths={c:path_order(p) for c,p in pix.items()}
# Kreuzung, an der ein Ast-Ende liegt
jmembers=defaultdict(list)  # junction -> [(branch, end_idx, dir)]
for c,pth in paths.items():
    for ei,(a,b) in enumerate([(pth[0],pth[min(len(pth)-1,8)]),(pth[-1],pth[max(0,len(pth)-9)])]):
        for dy,dx in D8:
            j=jlab[min(H-1,max(0,a[0]+dy)),min(W-1,max(0,a[1]+dx))]
            if j: 
                v=np.array([a[0]-b[0],a[1]-b[1]],np.float32); nv=np.linalg.norm(v)
                if nv>0: jmembers[j].append((c,ei,v/nv))
                break
# Union-Find: geradeaus verbinden
par={c:c for c in paths}
def f(c):
    while par[c]!=c: par[c]=par[par[c]]; c=par[c]
    return c
used=set()
for j,ms in jmembers.items():
    pairs=[]
    for i in range(len(ms)):
        for k in range(i+1,len(ms)):
            if ms[i][0]==ms[k][0]: continue
            dot=-float(ms[i][2]@ms[k][2])   # entgegengesetzte Austrittsrichtung = geradeaus
            if dot>math.cos(math.radians(28)): pairs.append((dot,i,k))
    for dot,i,k in sorted(pairs,reverse=True):
        a,b=(ms[i][0],ms[i][1]),(ms[k][0],ms[k][1])
        if a in used or b in used: continue
        used.add(a); used.add(b); par[f(ms[i][0])]=f(ms[k][0])
groups=defaultdict(list)
for c in paths: groups[f(c)].append(c)
# Strich-Pixel inkl. dazwischenliegender Kreuzungen, Reihenfolge per BFS vom Endpunkt
jpix=defaultdict(list)
for y,x in zip(*np.nonzero(jd)): jpix[jlab[y,x]].append((y,x))
strokes=[]
for g,cs in groups.items():
    pts=[p for c in cs for p in paths[c]]
    if len(cs)>1:
        js=set(j for j,ms in jmembers.items() for m in ms if m[0] in cs)
        # nur Kreuzungen, an denen zwei Äste dieses Strichs zusammenkommen
        for j in js:
            if sum(m[0] in cs for m in jmembers[j])>=2: pts+=jpix[j]
    strokes.append(path_order(list(dict.fromkeys(pts))))
L=np.array([len(s) for s in strokes])
print('Äste',n-1,'→ Striche',len(strokes),'| lang>250:',(L>250).sum(),'mittel:',((L>60)&(L<=250)).sum(),'kurz:',(L<=60).sum())
# Phasen
phase=np.where(L>250,0,np.where(L>60,1,2))
pen=np.array([0.,0.]); order=[]
for ph in (0,1,2):
    rem=[i for i in range(len(strokes)) if phase[i]==ph]
    while rem:
        best=None
        for i in rem:
            s=strokes[i]
            for rev in (False,True):
                a=s[-1] if rev else s[0]
                d=math.hypot(a[0]-pen[0],a[1]-pen[1]) - (L[i]*0.6 if ph==0 else 0)   # Konstruktion: lange zuerst
                if best is None or d<best[0]: best=(d,i,rev)
        _,i,rev=best; rem.remove(i)
        if rev: strokes[i]=strokes[i][::-1]
        order.append(i); pen=np.array(strokes[i][-1],np.float32)
# Zeitplan: erst relativ je Phase, dann auf ein Zeitbudget je Phase skaliert
SPEED={0:1100.,1:900.,2:520.}
BUDGET={0:4.6,1:3.4,2:3.6}           # Sekunden: Konstruktion, Einbauten, Details
items=[]; prev=None
for i in order:
    s_=strokes[i]; ph=phase[i]
    gap=0. if prev is None else {0:.16,1:.07,2:.035}[ph] + math.hypot(s_[0][0]-prev[0],s_[0][1]-prev[1])/6000.
    dur=max(.06,len(s_)/SPEED[ph]) + {0:.12,1:.05,2:0.}[ph]
    items.append([i,ph,gap,dur]); prev=s_[-1]
tot={ph:sum(g+d for _,p_,g,d in items if p_==ph) for ph in (0,1,2)}
print('roh je Phase',{k:round(v,1) for k,v in tot.items()})
t=0.; tmap=np.full((H,W),np.nan,np.float32)
for i,ph,gap,dur in items:
    k_=BUDGET[ph]/tot[ph]; gap*=k_; dur*=k_
    if ph==2: dur*=2.2                 # Details dürfen sich überlappen (schnelle Hand)
    t+=gap; s_=strokes[i]; m=len(s_)-1 or 1
    for k,(y,x) in enumerate(s_):
        u=math.acos(1-2*(k/m))/math.pi
        tmap[y,x]=t+u*dur
    t+= dur if ph<2 else dur/2.2
t=max(t, np.nanmax(tmap))
total=t; print('Dauer gesamt %.1f s'%total)
# auf alle Tinten-Pixel übertragen (nächstes Skelett-Pixel)
known=~np.isnan(tmap)
src=np.where(known,0,1).astype(np.uint8)
_,labels=cv2.distanceTransformWithLabels(src,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
zy,zx=np.nonzero(known); lut=np.zeros(labels.max()+1,np.float32); lut[labels[zy,zx]]=tmap[zy,zx]
full=lut[labels]/total
full[~cv2.dilate(ink.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)]=1.
v=np.round(np.clip(full,0,1)*65535).astype(np.uint32)
cv2.imwrite('img/s2-order.png',np.dstack([np.zeros_like(v),v&255,v>>8]).astype(np.uint8))
json.dump({'duration':round(total,2)},open('order.json','w'))
prev=[np.where((full<=p)&ink,0,255).astype(np.uint8) for p in (.12,.3,.55,.8)]
cv2.imwrite('order_prev.jpg',cv2.resize(np.vstack([np.hstack(prev[:2]),np.hstack(prev[2:])]),(1400,960)))
