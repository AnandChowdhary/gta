"""Draw the built world. usage: plot.py x0 z0 x1 z1 scale out.png"""
import json,sys
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1,S=map(float,sys.argv[1:6]); d=json.load(open('public/world/gk2.json')); im=Image.new('RGB',(int((x1-x0)*S),int((z1-z0)*S)),'#e8dfcc'); g=ImageDraw.Draw(im); F=ImageFont.load_default(size=11)
T=lambda x,z:((x-x0)*S,(z-z0)*S)
def pol(k,r,c,o=None): i,j=map(int,k.split(',')); g.polygon([T(r[a]/10+i*200,r[a+1]/10+j*200) for a in range(0,len(r),2)],fill=c,outline=o)
for key,col in (('g','#a9c088'),('q','#d0ae84'),('a','#77777c'),('f','#d8b9a6')):
    for k,c in d['chunks'].items():
        for r in c.get(key,[]):
            pol(k,r[0],col)
            for h in r[1:]: pol(k,h,'#77777c' if key=='f' else '#e8dfcc')
C=['#d9c7a4','#c9a27a','#b9a0c0','#fff','#fff','#fff','#888','#fff','#8fb0c8','#e07a5f']
for k,c in d['chunks'].items():
    for b in c.get('b',[]): pol(k,b[3:],C[b[1]],'#5a4a3a')
for k,c in d['chunks'].items():
    i,j=map(int,k.split(','))
    for t in c.get('t',[]): x,y=T(t[0]/10+i*200,t[1]/10+j*200); g.ellipse((x-S*.8,y-S*.8,x+S*.8,y+S*.8),fill='#3f7a3a')
    for t in c.get('p',[]): x,y=T(t[0]/10+i*200,t[1]/10+j*200); g.rectangle((x-S*.7,y-S*.7,x+S*.7,y+S*.7),fill='#c33')
for n in d['roads']: g.line([T(d['nodes'][q][0]/10,d['nodes'][q][1]/10) for q in n[5:]],fill='#ffe680',width=1)
for m in d['market']: g.text(T((m[1]+m[3])/2+m[5]*7,(m[2]+m[4])/2+m[6]*7),str(m[0]),fill='#000',font=F,anchor='mm'); g.line([T(m[1],m[2]),T(m[3],m[4])],fill='#00f',width=3)
e=d['edge']; g.line([T(e[i],e[i+1]) for i in range(0,len(e),2)],fill='#f0f',width=2)
for q in d['gates']: x,y=T(q[0],q[1]); g.ellipse((x-5,y-5,x+5,y+5),fill='#f0f')
im.save(sys.argv[6])
