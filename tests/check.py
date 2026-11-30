import os,re,sys,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fail=[]
def need(c,m):
    if not c: fail.append(m)
idx=open(R+'/index.html',encoding='utf-8').read()
for k in ['<html lang="ar" dir="rtl">','rel="canonical"','hreflang="ar"','application/ld+json','og:image','Content-Security-Policy','name="viewport"','<main','alt=']:
    need(k in idx,'index missing '+k)
need('Eng. Amer Karim' in idx and 'بشمهندس عامر كريم' in idx,'names missing')
need('%%' not in idx,'unfilled placeholder')
P=json.loads(open(R+'/projects.js',encoding='utf-8').read().split('=',1)[1].rstrip().rstrip(';'))
need(len(P)==500,'projects != 500: %d'%len(P))
for p in P:
    f=f"{R}/{p['f']}/index.html"
    need(os.path.isfile(f),'missing '+f)
    if os.path.isfile(f):
        h=open(f,encoding='utf-8',errors='ignore').read()
        need('<title' in h and 'viewport' in h,'weak head '+p['f'])
sm=open(R+'/sitemap.xml').read();need(sm.count('<loc>')==501,'sitemap count')
need('Sitemap:' in open(R+'/robots.txt').read(),'robots')
for f in ['amer.jpg','friend.jpg','og.png','favicon.ico','privacy.html','manifest.webmanifest','vercel.json','.well-known/security.txt']: need(os.path.isfile(R+'/'+f),'missing '+f)
need('منهجي' not in idx,'removed section still present')
print('FAIL' if fail else 'OK',len(fail));[print(' -',x) for x in fail[:20]];sys.exit(1 if fail else 0)
