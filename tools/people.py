# Gezin modelleren met afstandsvelden: elk kledingstuk is een eigen vorm, daarna botgewichten en zachte schaduw.
import numpy as np, json, base64
from skimage.measure import marching_cubes
import fast_simplification as fs
from embreex import rtcore_scene as rt
from embreex.mesh_construction import TriangleMesh
V=lambda *a:np.array(a,float)
def cap(p,a,b,ra,rb):
    a=V(*a);b=V(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r):
    q=p-V(*c);r=V(*r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/r**2,axis=-1)+1e-9;return k0*(k0-1)/k1
def box(p,c,h,r):
    q=np.abs(p-V(*c))-V(*h)+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def su(k,*d):
    o=d[0]
    for e in d[1:]:
        h=np.clip(.5+.5*(e-o)/k,0,1);o=e*(1-h)+o*h-k*h*(1-h)
    return o
def ss(a,b,k): return -su(k,-a,b)   # a zonder b
def si(a,b,k): return -su(k,-a,-b)
def mesh(fn,lo,hi,s,n):
    ax=[np.arange(l,h+s,s) for l,h in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);v,f,_,_=marching_cubes(fn(P),0,spacing=(s,)*3);v+=V(*lo)
    if len(f)>n: v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=n)
    v=v.astype(float);f=np.asarray(f);
    e=1e-3;g=np.stack([fn(v+V(*(e*(i==j) for j in range(3))))-fn(v-V(*(e*(i==j) for j in range(3)))) for i in range(3)],-1);g/=np.linalg.norm(g,axis=1)[:,None]+1e-9
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);flip=(c*g[f].mean(1)).sum(1)<0;f=f.copy();f[flip]=f[flip][:,::-1];return v,f,g
mir=lambda f:(lambda p:f(np.abs(p)*V(1,0,0)+p*V(0,1,1)))
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)])
def person(o):
    k=o['k'];sh=o['sh'];hp=o['hp'];w=o['w'];b=o['b'];fem=o['fem']
    J=dict(hips=(0,.95*k,0),spine=(0,1.07*k,0),chest=(0,1.24*k,0),neck=(0,1.45*k,-.005),head=(0,1.525*k,0))
    s0=V(sh,1.378*k,-.005);u=V(.62,-.785,0);e0=s0+u*.275*k;w0=e0+u*.245*k;h0=w0+u*.10*k
    for s,n in((1,'L'),(-1,'R')):
        m=V(s,1,1);J['arm'+n]=tuple(s0*m);J['fore'+n]=tuple(e0*m);J['hand'+n]=tuple(w0*m);J['leg'+n]=(s*hp*.55,.93*k,0);J['shin'+n]=(s*hp*.58,.50*k,.008);J['foot'+n]=(s*hp*.6,.085*k,-.012)
    lx=hp*.55;kx=hp*.58;ax=hp*.6;hc=V(0,1.655*k,.012);H=o['head']
    fold=lambda p,a:a*(np.sin(p[...,1]*62+np.sin(p[...,0]*23)*1.7+p[...,2]*19)*.5+np.sin(p[...,1]*31-p[...,0]*37)*.5)
    def skinhead(p):
        c=hc;h=su(.045,ell(p,c+V(0,.018,-.012),(.088*H,.104*H,.1*H)),ell(p,c+V(0,-.05,.018),(.064*H,.066*H,.066*H)))
        h=su(.02,h,ell(p,c+V(.05*H,-.03,.045*H),(.03,.028,.026)),ell(p,c+V(-.05*H,-.03,.045*H),(.03,.028,.026)))
        h=su(.016,h,cap(p,c+V(0,.0,.088*H),c+V(0,-.028,.104*H),.008,.0135*o['nose']))
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);h=ss(h,ell(q,c+V(.036*H,.004,.108*H),(.024,.02,.018)),.022)
        h=su(.008,h,ss(ell(q,c+V(.088*H,-.008,-.012),(.013,.028,.019)),ell(q,c+V(.098*H,-.006,-.004),(.007,.018,.011)),.006))
        h=su(.01,h,cap(p,c+V(-.016,-.0605,.077*H),c+V(.016,-.0605,.077*H),.0055,.0055))
        return su(.03,h,cap(p,(0,1.42*k,-.012),(0,1.56*k,-.004),.05*o['nk'],.046*o['nk']))
    def hands(p):
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);f=V(0,0,1);pal=w0+u*.05*k
        d=su(.018,cap(q,w0-u*.03,w0+u*.01,.023*b,.022*b),ell((q-pal)@np.stack([u,V(.785,.62,0),f],1)+0,(0,0,0),(.047,.018,.036)))
        for i,z in enumerate((-.024,-.008,.008,.023)):
            a=w0+u*.083*k+f*z;d=su(.007,d,cap(q,a,a+u*(.044,.052,.05,.038)[i]*k-V(.008,0,0),.0092,.0078))
        return su(.012,d,cap(q,w0+u*.035+f*.028,w0+u*.075+f*.052,.0115,.0088))
    def torso(p):
        d=su(.09,ell(p,(0,1.29*k,-.004),(sh*.96,.175*k,.108*b)),ell(p,(0,1.1*k,.002),(w,.17*k,.098*b)),ell(p,(0,.965*k,-.002),(hp*1.12,.12*k,.122*b)))
        d=su(.07,d,cap(p,(-sh*.8,1.372*k,-.008),(sh*.8,1.372*k,-.008),.05*b,.05*b),cap(p,(-sh*.35,1.41*k,-.012),(sh*.35,1.41*k,-.012),.045*b,.045*b))
        if fem:
            q=np.abs(p)*V(1,0,0)+p*V(0,1,1);d=su(.05,d,ell(q,(.062,1.262*k,.068),(.056,.054,.05)))
        return d
    def top(p):
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);d=su(.045,torso(p)-.014,cap(q,s0,e0,.052*b,.045*b),cap(q,e0,w0-u*.02,.045*b,.034*b))
        d=su(.006,d,cap(q,w0-u*.034,w0-u*.012,.0365*b,.036*b));d=su(.012,d,np.sqrt((np.linalg.norm((p-V(0,1.447*k,-.006))[...,[0,2]],axis=-1)-.058*o['nk'])**2+(p[...,1]-1.447*k-p[...,2]*-.12)**2)-.0125)
        d=ss(d,cap(p,(0,1.45*k,-.004),(0,1.7*k,0),.047*o['nk'],.06),.01);cut=(o['hem']*k)-p[...,1];d=si(d,cut,.012);return d+fold(p,.0016)*(p[...,1]<1.36*k)
    def pants(p):
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);wd=o['wide'];d=su(.05,ell(p,(0,.955*k,-.004),(hp*1.0,.115*k,.108*b)),cap(q,(lx,.9*k,0),(kx,.5*k,.008),.083*b,.06*b*(1+wd*.35)),cap(q,(kx,.5*k,.008),(ax,.11*k,-.008),.06*b*(1+wd*.35),.05*b*(1+wd*.75)))
        d=si(d,(.095*k)-p[...,1],.01);d=si(d,p[...,1]-1.05*k,.01);d=ss(d,q[...,0]-.006+.06*np.clip((p[...,1]-.78*k)/.05,0,1),.012);return d+fold(p*V(1,.8,1),.0032)*np.clip((.9*k-p[...,1])*6,0,1)
    def shoes(p):
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);d=su(.03,ell(q,(ax,.05,.0),(.044,.05,.062)),ell(q,(ax+.006,.036,.085),(.046,.038,.075)),cap(q,(ax,.06,-.01),(ax,.115,-.012),.042,.042));return si(d,.004-p[...,1],.006)
    def soles(p):
        q=np.abs(p)*V(1,0,0)+p*V(0,1,1);d=su(.03,ell(q,(ax,.016,-.005),(.05,.05,.066)),ell(q,(ax+.006,.016,.085),(.052,.05,.082)));return si(si(d,-p[...,1],.003),p[...,1]-.022,.004)
    def hair(p):
        c=hc;q=np.abs(p)*V(1,0,0)+p*V(0,1,1);strand=np.sin((p[...,0]*1.1+p[...,2]*.35)*170+p[...,1]*26)*.0011
        d=su(.02,ell(p,c+V(0,.034,-.02),(.098*H,.104*H,.109*H)),ell(p,c+V(0,-.0,-.045),(.092*H,.085*H,.085*H)))
        face=su(.02,ell(p,c+V(0,-.052,.085),(.082*H,.104*H,.098*H)),ell(q,c+V(.095*H,-.03,.035),(.03,.045,.04)));d=ss(d,face,.012)
        if fem:
            q2=q;lok=su(.03,cap(q2,c+V(.083*H,.02,-.012),c+V(.088*H,-.115,-.002),.026,.021),cap(q2,c+V(.05,-.0,-.075),c+V(.062,-.135,-.045),.05,.036),cap(p,c+V(0,-.02,-.085),c+V(0,-.135,-.062),.055,.044))
            d=su(.022,d,lok);d=su(.02,d,cap(p,c+V(-.01,.105,.055),c+V(.066,.058,.082),.026,.018),cap(p,c+V(-.014,.105,.055),c+V(-.06,.07,.078),.024,.017))
        else:
            d=ss(d,c[1]-.052*k-p[...,1],.012) if False else si(d,(c[1]-.062)-p[...,1],.012)
            d=su(.022,d,cap(p,c+V(-.045,.112,.035),c+V(.052,.122,.062),.028,.022),cap(p,c+V(.05,.112,.05),c+V(.07,.078,.04),.022,.02))
        return d+strand
    def beard(p):
        c=hc;d=su(.04,ell(p,c+V(0,-.05,.018),(.0675*H,.069*H,.0695*H)),ell(p,c+V(0,.018,-.012),(.0905*H,.1065*H,.1025*H)));q=np.abs(p)*V(1,0,0)+p*V(0,1,1)
        keep=su(.02,ell(p,c+V(0,-.1,.045),(.075,.056,.06)),cap(q,c+V(.09*H,-.0,.0),c+V(.07,-.075,.025),.02,.026));d=si(d,keep,.01);return ss(d,ell(p,c+V(0,-.0605,.098),(.026,.0085,.04)),.006)
    top_y=hc[1]+.19;L=[('huid',skinhead,(-.14,1.4*k,-.15),(.14,top_y,.15),.0052,5200,['neck','head']),('hand',hands,(-w0[0]-.16,.72*k,-.09),(w0[0]+.16,w0[1]+.08,.11),.0052,4200,['foreL','foreR','handL','handR']),
      ('trui',top,(-w0[0]-.07,.8*k,-.2),(w0[0]+.07,1.5*k,.2),.0085,6500,['hips','spine','chest','neck','armL','armR','foreL','foreR']),('broek',pants,(-.26,.06,-.2),(.26,1.08*k,.2),.0085,4600,['hips','legL','legR','shinL','shinR']),
      ('schoen',shoes,(-.2,0,-.09),(.2,.18,.18),.006,2200,['shinL','shinR','footL','footR']),('zool',soles,(-.2,-.01,-.1),(.2,.04,.19),.006,1000,['footL','footR']),('haar',hair,(-.18,hc[1]-.22,-.19),(.18,top_y,.16),.0055,5200,['head'])]
    if o.get('beard'): L.append(('baard',beard,(-.12,hc[1]-.17,-.05),(.12,hc[1]+.04,.13),.0055,1800,['head']))
    return J,L,hc
def baby():
    J=dict(hips=(0,.2,0),spine=(0,.26,0),chest=(0,.33,0),neck=(0,.41,0),head=(0,.445,0));u=V(.72,-.69,0);s0=V(.075,.385,0);e0=s0+u*.095;w0=e0+u*.085
    for s,n in((1,'L'),(-1,'R')):
        m=V(s,1,1);J['arm'+n]=tuple(s0*m);J['fore'+n]=tuple(e0*m);J['hand'+n]=tuple(w0*m);J['leg'+n]=(s*.05,.19,0);J['shin'+n]=(s*.062,.105,.006);J['foot'+n]=(s*.066,.03,0)
    hc=V(0,.535,.006);Q=lambda p:np.abs(p)*V(1,0,0)+p*V(0,1,1)
    def head(p):
        c=hc;q=Q(p);h=su(.05,ell(p,c+V(0,.018,-.01),(.088,.09,.094)),ell(q,c+V(.034,-.038,.026),(.045,.04,.044)),ell(p,c+V(0,-.05,.022),(.045,.032,.042)))
        h=su(.012,h,ell(p,c+V(0,-.022,.088),(.0125,.0105,.011)));h=ss(h,ell(q,c+V(.034,.0,.102),(.022,.018,.014)),.02);h=su(.008,h,ss(ell(q,c+V(.09,-.012,-.008),(.011,.022,.016)),ell(q,c+V(.099,-.01,-.002),(.006,.013,.009)),.005))
        return su(.02,h,cap(p,(0,.4,0),(0,.46,0),.034,.036))
    def hands(p):
        q=Q(p);d=su(.012,cap(q,w0-u*.02,w0,.017,.0165),ell(q,w0+u*.02,(.019,.019,.016)),ell(q,w0+u*.035,(.015,.015,.017)));return su(.008,d,cap(q,w0+u*.012+V(0,0,.013),w0+u*.027+V(0,0,.021),.0065,.006))
    def suit(p):
        q=Q(p);d=su(.045,ell(p,(0,.33,0),(.083,.085,.07)),ell(p,(0,.235,.002),(.092,.085,.085)),cap(q,s0-V(.02,0,0),e0,.032,.028),cap(q,e0,w0-u*.006,.028,.022))
        d=su(.03,d,cap(q,(.05,.19,.004),(.062,.105,.006),.045,.035),cap(q,(.062,.105,.006),(.066,.035,0),.035,.028),ell(q,(.067,.024,.02),(.026,.024,.042)));d=ss(d,cap(p,(0,.425,0),(0,.6,0),.036,.05),.008)
        return d+.0016*np.sin(p[...,1]*95+p[...,0]*30)
    def hair(p):
        c=hc;d=ell(p,c+V(0,.022,-.014),(.0915,.0925,.0965));d=ss(d,ell(p,c+V(0,-.045,.085),(.1,.108,.105)),.012);d=si(d,c[1]-.03-p[...,1],.015);d=su(.012,d,cap(p,c+V(0,.105,.03),c+V(.022,.128,.045),.012,.006),cap(p,c+V(0,.108,.025),c+V(-.016,.126,.05),.011,.005));return d+np.sin(p[...,0]*190+p[...,1]*40)*.0008
    return J,[('huid',head,(-.12,.38,-.12),(.12,.66,.13),.0042,4200,['neck','head']),('hand',hands,(-.28,.2,-.05),(.28,.36,.05),.0035,2200,['foreL','foreR','handL','handR']),('romper',suit,(-.25,-.01,-.12),(.25,.45,.12),.0052,5200,[b for b in J if b not in('neck','head','handL','handR')]),('haar',hair,(-.12,.48,-.13),(.12,.68,.12),.0042,2200,['head'])],hc
B0=['hips','spine','chest','neck','head','armL','foreL','handL','legL','shinL','footL','armR','foreR','handR','legR','shinR','footR']
PAR=dict(spine='hips',chest='spine',neck='chest',head='neck',armL='chest',foreL='armL',handL='foreL',armR='chest',foreR='armR',handR='foreR',legL='hips',shinL='legL',footL='shinL',legR='hips',shinR='legR',footR='shinR')
def build(J,L,cols,small,wom=False):
    tips={}
    for b in B0:
        kids=[c for c in B0 if PAR.get(c)==b];p=V(*J[b])
        if b=='hips': tips[b]=V(*J['spine'])
        elif b=='chest': tips[b]=V(*J['neck'])
        elif b=='head': tips[b]=p+V(0,.12,0)
        elif b.startswith('hand'): tips[b]=p+(p-V(*J['fore'+b[-1]]))*.4
        elif b.startswith('foot'): tips[b]=p+V(0,-.03,.1 if not small else .03)
        else: tips[b]=V(*J[kids[0]])
    Ps=[];Fs=[];Ns=[];C=[[],[],[]];SI=[];SW=[];o=0
    for name,fn,lo,hi,s,n,bs in L:
        v,f,g=mesh(fn,lo,hi,s,n);D=[]
        for b in bs:
            a=V(*J[b]);e=tips[b];d=e-a;t=np.clip(((v-a)@d)/(d@d),0,1);D.append(np.linalg.norm(v-a-t[:,None]*d,axis=1))
        D=np.stack(D,1);
        for i,b in enumerate(bs): # links en rechts gescheiden houden
            if b[-1] in 'LR' and b not in('',): D[:,i]+=np.where((v[:,0]>0)==(b[-1]=='L'),0,1.)
        W=1/(D+.012)**7;ix=np.argsort(-W,1)[:,:4]
        if ix.shape[1]<4: ix=np.pad(ix,((0,0),(0,4-ix.shape[1])),mode='edge');ww=np.take_along_axis(W,ix,1);ww[:,len(bs):]=0
        else: ww=np.take_along_axis(W,ix,1)
        ww/=ww.sum(1)[:,None];SI.append(np.array([B0.index(b) for b in bs])[ix]);SW.append(ww);Ps.append(v);Fs.append(f+o);Ns.append(g);o+=len(v)
        for k in range(3): C[k].append(cols(name,v,k))
        print('  ',name,len(v))
    P=np.concatenate(Ps);F=np.concatenate(Fs);N=np.concatenate(Ns);sc=rt.EmbreeScene();TriangleMesh(sc,P[F].astype('f4'));rg=np.random.default_rng(1);ao=np.zeros(len(P));K=72
    for _ in range(K):
        d=rg.normal(size=P.shape);d/=np.linalg.norm(d,axis=1)[:,None];d+=N*1.001;d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;ao+=sc.run((P+N*.004).astype('f4'),d.astype('f4'),dists=np.full(len(P),.35 if not small else .15,'f4'),query='OCCLUDED')<0
    ao=np.clip(ao/K,0,1)**.8;e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
    for _ in range(2): s=np.bincount(e[:,0],ao[e[:,1]],len(P));c=np.bincount(e[:,0],minlength=len(P));ao=np.where(c>0,.5*ao+.5*s/np.maximum(c,1),ao)
    ao=.38+.62*ao;fl=np.concatenate([np.full(len(x),1. if (nm=='broek' or (nm=='trui' and wom)) else 0.) for x,(nm,*_) in zip(Ps,L)]);b64=lambda a:base64.b64encode(a.tobytes()).decode();m=P.min(0);r=np.ptp(P,axis=0)
    return dict(j={b:[round(float(x),4) for x in J[b]] for b in B0},par=PAR,m=m.tolist(),r=r.tolist(),p=b64(np.round((P-m)/r*65535).astype('<u2')),n=b64(np.round(N*127).astype('i1')),c=[b64(np.concatenate([np.concatenate(c),(np.round(ao*127)+128*fl)[:,None]],1).astype('u1')) for c in C],si=b64(np.concatenate(SI).astype('u1')),sw=b64(np.round(np.concatenate(SW)*255).astype('u1')),i=b64(F.astype('<u2')))
def colors(o):
    def f(name,v,k): # 0 dag, 1 zwemkleding, 2 pyjama
        q=np.tile(hexc(o['c'][name] if name!='hand' else o['c']['huid']),(len(v),1)).astype(float);sk=hexc(o['c']['huid']);sw=hexc(o['swim']);pj=hexc(o['pj']);K=o['k']
        if name=='huid': # blos en lippen
            c=o['hc'];H=o['head'];d=np.minimum(np.linalg.norm((v-c-V(.05*H,-.03,.075*H))/V(1,.8,1),axis=1),np.linalg.norm((v-c-V(-.05*H,-.03,.075*H))/V(1,.8,1),axis=1));t=np.clip(1-d/.034,0,1)[:,None]*o['blos'];q=q*(1-t)+hexc('#d9776c')*t
            l=(np.abs(v[:,1]-c[1]+.0605)<.0078)&(np.abs(v[:,0])<.0235)&(v[:,2]>c[2]+.072*H) if not o.get('baby') else np.zeros(len(v),bool);pass
        if o.get('baby'): return q
        if k==1:
            if name=='trui': arm=np.abs(v[:,0])>o['sh']*.86; q[:]=sk
            if name=='broek': q[:]=sk
            if name in('schoen','zool'): q[:]=sk
        if k==2:
            if name in('trui','broek'): q[:]=pj; q[np.sin(v[:,0]*190)>.55]=pj*.86
            if name in('schoen','zool'): q[:]=hexc('#e9e2d6')
        return q
    return f
A=dict(k=1.02,sh=.182,hp=.158,w=.142,b=1.04,fem=False,head=1.18,nose=1.05,nk=1.06,hem=.93,wide=.12,beard=True,blos=.35,lip='#b9786a',swim='#27405a',pj='#8fa3b5',c=dict(huid='#e2b08d',trui='#4c5a4a',broek='#3a4252',schoen='#e8e4dc',zool='#f5f3ee',haar='#4a3223',baard='#5a3e2c'))
M=dict(k=.955,sh=.15,hp=.158,w=.118,b=.9,fem=True,head=1.2,nose=.84,nk=.84,hem=.90,wide=.9,blos=.55,lip='#c2625f',swim='#7a2f3a',pj='#d9a9a0',c=dict(huid='#ecc0a0',trui='#c9714f',broek='#e3d8c4',schoen='#8a5a3c',zool='#efe9de',haar='#8a5530'))
out={}
for n,o in(('papa',A),('mama',M)): J,L,hc=person(o);o['hc']=hc;out[n]=build(J,L,colors(o),False,o['fem']);out[n]['hc']=hc.tolist();out[n]['H']=o['head'];out[n]['zw']=[o['swim'],(.8 if o['fem'] else .66)*o['k'],o['sh']*.93]
J,L,hc=baby();o=dict(baby=1,lip='#c98a78',hc=hc,head=1.,blos=.6,swim='#ffffff',pj='#ffffff',k=1,c=dict(huid='#f0c6a8',romper='#e9c46f',haar='#b98a55'));out['baby']=build(J,L,colors(o),True);out['baby']['hc']=hc.tolist();out['baby']['H']=1
s=json.dumps(out,separators=(',',':'));open('out/people.json','w').write(s);print('kB',len(s)/1e3)
