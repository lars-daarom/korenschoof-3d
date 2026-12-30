# Licht vooraf berekenen: hemellicht, zon en lampen met weerkaatsing, per hoekpunt (Embree).
import json,base64,numpy as np,sys,time
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from multiprocessing import Pool
Q=float(sys.argv[1]) if len(sys.argv)>1 else 1
geo=json.load(open('out/geo.json')); A=geo['alb']; f=lambda s,t:np.frombuffer(base64.b64decode(s),t)
SUN=np.array([-.40,.62,.68]); SUN/=np.linalg.norm(SUN); ESUN=np.array([1,.9,.74])*5.5
def tag(p): return p.split('@')[1] if '@' in p else ''
OK={'std':{'','std','nouit'},'pui':{'','pui','nouit'},'uit':{'','uit'}}
def sky(d):
    y=np.clip(d[:,1],0,1)[:,None]; c=np.array([1.08,1.1,1.12])*(1-y**.5)+np.array([.62,.78,1.05])*y**.5
    g=np.clip(d@SUN,0,1)[:,None]**8; return np.where(d[:,1:2]<-.02,np.array([.25,.26,.2]),c+g*np.array([.9,.8,.6]))
class Scene:
    def __init__(s,state):
        s.state=state; s.ms=[m for m in geo['m'] if tag(m['part']) in OK[state]]
        P=[];N=[];I=[];R=[];D=[];GL=[];SK=[];s.key=[];o=0
        for m in s.ms:
            a=A[m['mat']];p=f(m['p'],'f4').reshape(-1,3);i=f(m['i'],'u4').reshape(-1,3)
            P.append(p);N.append(f(m['n'],'f4').reshape(-1,3));I.append(i+o);R.append(np.repeat([a['rgb']],len(p),0));D.append(np.full(len(i),a['dbl']));GL.append(np.full(len(p),a['glow']));SK.append(np.full(len(i),a['glass'] or a['glow']>0));s.key.append((o,len(p)));o+=len(p)
        s.P,s.N,s.I,s.R,s.D,s.GL=[np.concatenate(x) for x in (P,N,I,R,D,GL)]; sk=np.concatenate(SK); s.solid=np.where(~sk)[0]
        # samenvallende punten met gelijke normaal delen hun licht
        h=np.concatenate([np.round(s.P*500),np.round(s.N*8)],1).astype(np.int32); _,s.first,s.inv=np.unique(h,axis=0,return_index=True,return_inverse=True); s.inv=s.inv.ravel()
        s.p=s.P[s.first].astype('f4'); s.n=s.N[s.first].astype('f8'); s.T=s.inv[s.I]
        e=np.concatenate([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]); e=e[e[:,0]!=e[:,1]]; s.e=np.concatenate([e,e[:,::-1]]); s.seams()
        d=np.zeros(len(s.p),bool); d[s.T[s.D].ravel()]=1; s.dv=d; s.rv=s.R[s.first]; s.glow=s.GL[s.first]
        s.L=[l for l in geo['lights'] if l['st'] in (None,state) or (l['st']=='nouit' and state!='uit')]
        s.scn=rtcs.EmbreeScene(); TriangleMesh(s.scn,s.P[s.I[s.solid]].astype('f4'))
    def seams(s):
        from scipy.spatial import cKDTree
        w=np.concatenate([np.full(n,m['mat'] in('wall','blue','taupe','sage','gtile','btile')) for m,(o,n) in zip(s.ms,s.key)])[s.first]; ix=np.where(w)[0]
        q=ix[cKDTree(s.p[ix]).query_pairs(.09,output_type='ndarray')]; n=(s.n[q[:,0]]*s.n[q[:,1]]).sum(1)>.99; pl=np.abs(((s.p[q[:,0]]-s.p[q[:,1]])*s.n[q[:,0]]).sum(1))<.003; q=q[n&pl]; s.e=np.concatenate([s.e,q,q[:,::-1]])
    def hit(s,o,d,far=None):
        if far is None: return s.scn.run(o.astype('f4'),d.astype('f4'),query='INTERSECT',output=True)
        return s.scn.run(o.astype('f4'),d.astype('f4'),dists=far.astype('f4'),query='OCCLUDED')>-1
S=None
def frame(n):
    s=np.where(n[:,2]>=0,1.,-1.);a=-1/(s+n[:,2]);b=n[:,0]*n[:,1]*a
    return np.stack([1+s*n[:,0]**2*a,s*b,-s*n[:,0]],1),np.stack([b,s+n[:,1]**2*a,-n[:,1]],1)
def direct(ix):
    rg=np.random.default_rng(int(ix[0])+1);p=S.p[ix]+S.n[ix]*.004;n=S.n[ix];out=np.zeros((len(ix),4)); K=6
    for k in range(K): # zon met zachte rand
        d=SUN+rg.normal(size=(len(ix),3))*.02;d/=np.linalg.norm(d,axis=1)[:,None];c=np.clip((n*d).sum(1),0,1)
        if True: c=np.where(S.dv[ix],np.abs((n*d).sum(1))*.6,c)
        m=c>0;v=np.zeros(len(ix));q=p[m]+rg.normal(size=(m.sum(),3))*.015
        if m.any(): v[m]=~S.hit(q,d[m],np.full(m.sum(),200.))
        out[:,:3]+=(v*c)[:,None]*ESUN/K
    for l in S.L:
        L=np.array(l['p']); K=5
        for k in range(K):
            t=L+rg.normal(size=(len(ix),3))*.035-p;r=np.linalg.norm(t,axis=1);d=t/r[:,None];c=(n*d).sum(1);c=np.where(S.dv[ix],np.abs(c)*.7,np.clip(c,0,1))
            w=np.clip(d[:,1],0,1)**1.3*2.1+.04 if l['s'] else 1.
            v=l['i']*c*w/np.maximum(r,.12)**2;m=(v>.002)&(r<9)
            if m.any(): v[m]*=~S.hit(p[m],d[m],np.maximum(r[m]-.12,.01))
            v[~m]=0;out[:,3]+=v/K
    return out
def gather(a):
    ix,B,nr,sd=a; rg=np.random.default_rng(int(ix[0])+sd);k=np.arange(nr);u0=(k+.5)/nr;v0=(k*.6180339887)%1
    m=len(ix);u=(u0[None]+rg.random((m,1)))%1;v=(v0[None]+rg.random((m,1)))%1
    r=np.sqrt(u);ph=2*np.pi*v;x=(r*np.cos(ph)).ravel();y=(r*np.sin(ph)).ravel();z=np.sqrt(1-u).ravel()
    n=S.n[ix];t,b=frame(n);R=lambda q:np.repeat(q,nr,0);d=R(t)*x[:,None]+R(b)*y[:,None]+R(n)*z[:,None];o=R(S.p[ix]+n*.004)
    if S.dv[ix].any(): # doorschijnend blad en gordijn: beide kanten
        fl=np.repeat(S.dv[ix],nr)&(np.arange(len(d))%5<2);d[fl]*=-1;o[fl]-=2*.004*R(n)[fl]
    h=S.hit(o,d);pid=h['primID'];mi=pid<0;C=np.zeros((len(d),4));bad=np.zeros(len(d))
    C[mi,:3]=sky(d[mi]);g=~mi;tr=S.solid[pid[g]];T=S.T[tr];uu=h['u'][g][:,None];vv=h['v'][g][:,None]
    C[g]=B[T[:,0]]*(1-uu-vv)+B[T[:,1]]*uu+B[T[:,2]]*vv
    bk=((h['Ng'][g]*d[g]).sum(1)*SGN>0)&~S.D[tr]; q=np.where(g)[0][bk];bad[q]=1;C[q]=0
    C=C.reshape(m,nr,4);bad=bad.reshape(m,nr);ok=np.maximum((1-bad).sum(1),1)
    return np.pi*C.sum(1)/ok[:,None],bad.mean(1)
SGN=1
def spread(X,w,it,al):
    e=S.e;n=len(X);same=(S.n[e[:,0]]*S.n[e[:,1]]).sum(1)>.8;e=e[same];d=np.linalg.norm(S.p[e[:,0]]-S.p[e[:,1]],axis=1);kw=1/(d+.02)
    for _ in range(it):
        q=kw*w[e[:,1]];num=np.stack([np.bincount(e[:,0],q*X[e[:,1],c],n) for c in range(4)],1);den=np.bincount(e[:,0],q,n)
        a=num/np.maximum(den,1e-9)[:,None];h=den>1e-6
        X=np.where((w<.5)[:,None]&h[:,None],a,np.where(h[:,None],X*(1-al)+a*al,X)); w=np.where((w<.5)&h,.6,w)
    return X
def run(state,first):
    global S,SGN; t=time.time(); S=Scene(state)
    q=S.hit(np.array([[3.,1.5,5.8]]),np.array([[0.,-1.,0.]])); SGN=1 if q['Ng'][0][1]>0 else -1
    N=len(S.p); print(state,'punten',len(S.P),'uniek',N,'driehoeken',len(S.I),flush=True)
    ch=np.array_split(np.arange(N),max(1,N//1500)); albedo=np.concatenate([S.rv,S.rv.mean(1,keepdims=True)],1)
    with Pool(2) as pool:
        dr=np.concatenate(pool.map(direct,ch)); E=np.zeros((N,4)); em=np.zeros((N,4)); em[:,3]=S.glow*2.2
        for b,nr in enumerate([64,64,96,int(256*Q)] if Q>=1 else [32,32,int(96*Q)+32]):
            B=albedo*(E+dr)/np.pi+em
            r=pool.map(gather,[(c,B,nr,b*7919+13) for c in ch],chunksize=1) if N<1 else pool.starmap(gather_s,[(c,nr,b*7919+13) for c in ch]) if False else gp(pool,ch,B,nr,b)
            E=np.concatenate([x[0] for x in r]); bad=np.concatenate([x[1] for x in r]); w=(bad<.35).astype(float); E=spread(E,w,6 if b<3 else 5,.35); print(' ronde',b,round(time.time()-t),'s','ongeldig',round((w<.5).mean(),3),flush=True)
    E[:,3]+=dr[:,3]; return {(m['part'],m['mat']):E[S.inv[o:o+n]] for m,(o,n) in zip(S.ms,S.key)}
def gp(pool,ch,B,nr,b):
    np.save('/dev/shm/B.npy',B); return pool.starmap(gf,[(c,nr,b*7919+13) for c in ch],chunksize=2)
_c={}
def gf(c,nr,sd):
    if _c.get('s')!=sd: _c['s']=sd;_c['B']=np.load('/dev/shm/B.npy')
    return gather((c,_c['B'],nr,sd))
if __name__=='__main__':
    import pickle; R={}
    for st in (sys.argv[2].split(',') if len(sys.argv)>2 else ['pui','std','uit']): R[st]=run(st,1)
    pickle.dump(R,open('out/gi.pkl','wb'))
