# Loopkaart per verdieping: cellen van 10 cm waar meubels of muren staan.
import json,base64,numpy as np
from scipy.ndimage import distance_transform_edt as edt
g=json.load(open('out/geo.json'));f=lambda s,t:np.frombuffer(base64.b64decode(s),t);S=.05;X0,Z0,NX,NZ=0.,-1.3,132,240;F=[.12,3.1,6.1];out=[]
def mask(fl,tags):
    M=np.zeros((NZ,NX),bool);y0,y1=F[fl]+.16,F[fl]+1.72
    for m in g['m']:
        b,_,t=m['part'].partition('@')
        if t not in tags or b[0]=='d' or b in('garden','shed','shedroof') or b[0]=='c' or m['mat'] in('curtain','glass','sheer'): continue
        if not(b==str(fl) or b=='f'+str(fl) or (b[0]=='w' and b[1]==str(fl)) or (b in('rw','re') and fl==2)): continue
        p=f(m['p'],'f4').reshape(-1,3)[f(m['i'],'u4').reshape(-1,3)];p=p[(p[...,1].max(1)>y0)&(p[...,1].min(1)<y1)]
        if not len(p): continue
        L=max(np.linalg.norm(p[:,1]-p[:,0],axis=1).max(),np.linalg.norm(p[:,2]-p[:,0],axis=1).max());n=int(min(40,np.ceil(L/.04)))
        for i in range(n+1):
            for j in range(n+1-i):
                q=p[:,0]+(p[:,1]-p[:,0])*(i/n)+(p[:,2]-p[:,0])*(j/n);q=q[(q[:,1]>y0)&(q[:,1]<y1)];x=((q[:,0]-X0)/S).astype(int);z=((q[:,2]-Z0)/S).astype(int);k=(x>=0)&(x<NX)&(z>=0)&(z<NZ);M[z[k],x[k]]=1
    zz,xx=np.mgrid[0:NZ,0:NX];x=xx*S+X0+S/2;z=zz*S+Z0+S/2;M|=(x<.3)|(x>6.3)|(z>10.3)|(z<(-.9 if 'uit' in tags else .3))
    if fl==0: M|=(x>2.97)&(x<5.2)&(z>3)&(z<4.6)
    else: M|=(x>2.97)&(x<5.14)&(z>3)&(z<4.6)
    D=edt(~M)*S;W=D>.19;Z=D>.095
    from scipy.ndimage import label
    W=W[::2,::2];Z=Z[::2,::2];l,n=label(Z,np.ones((3,3)));sz=np.bincount(l.ravel());print(fl,tags,'gebieden',[(i,int(sz[i])) for i in range(1,n+1) if sz[i]>25]);out.append((l,W));return [base64.b64encode(np.packbits(q).tobytes()).decode() for q in (W,Z)]
r={'n':[66,120],'s':.1,'x0':X0,'z0':Z0,'m':{'0':mask(0,('','pui','nouit')),'0u':mask(0,('','uit')),'1':mask(1,('',)),'2':mask(2,('',))}};json.dump(r,open('out/nav.json','w'))
from PIL import Image
Image.fromarray(np.concatenate([np.where(W,np.uint8(80+l%6*30),0) for l,W in out],1).astype('u1')).resize((66*4*6,120*6),0).save('out/nav.png')
