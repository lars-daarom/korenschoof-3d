import json,base64,gzip,pickle,numpy as np,subprocess,zlib
geo=json.load(open('out/geo.json'));R=pickle.load(open('out/gi.pkl','rb'));f=lambda s,t:np.frombuffer(base64.b64decode(s),t)
OK={'std':('','std','nouit'),'pui':('','pui','nouit'),'uit':('','uit')};EM=9.
meta=[];buf=[];pos=0
def add(a16): # delta + bytevlakken
    global pos
    a=a16.astype(np.int64);d=np.diff(a,prepend=0);z=((d<<1)^(d>>63)).astype(np.uint32);b=np.concatenate([(z>>s&255).astype(np.uint8) for s in (0,8,16)]) ;buf.append(b.tobytes());pos+=len(b)
def order(i,p): return i
for m in geo['m']:
    p=f(m['p'],'f4').reshape(-1,3);n=f(m['n'],'f4').reshape(-1,3);u=f(m['u'],'f4').reshape(-1,2);i=f(m['i'],'u4')
    if not len(p): continue
    tg=m['part'].split('@')[1] if '@' in m['part'] else ''; sts=[s for s in ('pui','std','uit') if tg in OK[s] and s in R]
    b=m['part'].split('@')[0]
    if not(b in('0','c0','d0','f0','w0s','w0e','w0w')): sts=sts[:1]
    pm=p.min(0);ps=np.maximum(np.ptp(p,axis=0),1e-6);um=u.min(0);us=np.maximum(np.ptp(u,axis=0),1e-6)
    e={'p':m['part'],'m':m['mat'],'v':len(p),'i':len(i),'o':pos,'pm':pm.round(5).tolist(),'ps':ps.round(6).tolist(),'um':um.round(5).tolist(),'us':us.round(6).tolist(),'s':sts}
    for c in range(3): add(np.round((p[:,c]-pm[c])/ps[c]*65535))
    for c in range(3): add(np.round(n[:,c]*127))
    for c in range(2): add(np.round((u[:,c]-um[c])/us[c]*65535))
    add(i)
    prev=None
    for s in sts:
        g=np.round(np.sqrt(np.clip(R[s][(m['part'],m['mat'])]/EM,0,1))*1023).astype(np.int64)
        for c in range(4): add(g[:,c]-(prev[:,c] if prev is not None else 0))
        prev=g
    meta.append(e)
raw=b''.join(buf);z=gzip.compress(raw,9);print('raw',len(raw)/1e6,'gz',len(z)/1e6)
subprocess.check_call('npx esbuild src/app.js --bundle --minify --format=iife --target=es2020 --outfile=out/app.js --log-level=warning',shell=True)
font=base64.b64encode(open('allo.woff2','rb').read()).decode()
h=open('src/index.html').read()
h=h.replace('/*FONT*/',font).replace('/*META*/',json.dumps(meta,separators=(',',':'))).replace('/*DATA*/',base64.b64encode(z).decode()).replace('/*NAV*/',open('out/nav.json').read()).replace('/*MENSEN*/',base64.b64encode(gzip.compress(open('out/people.json','rb').read(),9)).decode()).replace('/*APP*/',open('out/app.js').read().replace('</script','<\\/script'))
open('out/Korenschoof 3D.html','w').write(h);print('html MB',len(h)/1e6)
