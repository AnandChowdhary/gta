import json,sys
from PIL import Image,ImageDraw
def plot(R,cx,cz,r,out,S=1000):
  d=json.load(open(f'public/world/{R}.json')); s=S/(2*r); im=Image.new('RGB',(S,S),(214,200,170)); D=ImageDraw.Draw(im)
  col=[(240,225,190),(200,120,90),(230,230,235),(240,170,60),(90,140,190),(255,255,255),(150,110,90),(220,60,160),(170,200,150)]
  T=lambda k,l:[((l[i]/10+k[0]*200-cx)*s+S/2,(l[i+1]/10+k[1]*200-cz)*s+S/2) for i in range(0,len(l),2)]
  cs=[(tuple(map(int,k.split(','))),v) for k,v in d['chunks'].items()]
  cs=[(k,v) for k,v in cs if abs(k[0]*200+100-cx)<r+150 and abs(k[1]*200+100-cz)<r+150]
  for n,c in(('g',(120,160,80)),('q',(190,150,100)),('w',(90,140,180)),('f',(190,185,175)),('a',(80,80,85))):
    for k,v in cs:
      for p in v.get(n,[]):
        D.polygon(T(k,p[0]),fill=c)
        for h in p[1:]: D.polygon(T(k,h),fill=(214,200,170) if n!='a' else (190,185,175))
  for k,v in cs:
    for b in v.get('b',[]): D.polygon(T(k,b[3:]),fill=col[b[1]],outline=(60,50,40))
    for x in v.get('x',[]): D.line(T(k,x[1:]),fill=(200,0,0),width=2)
    for t in v.get('t',[]):
      (x,y),=T(k,t[:2]); D.ellipse((x-2,y-2,x+2,y+2),fill=(20,100,30))
    for t in v.get('s',[]):
      (x,y),=T(k,t[:2]); D.ellipse((x-2,y-2,x+2,y+2),fill=(255,0,0) if t[5] else (0,0,255))
  im.save(out)
if __name__=='__main__':
  plot('south',60,-30,300,'/tmp/a.png'); plot('south',-3950,-740,300,'/tmp/b.png'); plot('cp',0,0,420,'/tmp/c.png')
  im=Image.new('RGB',(2100,700))
  for i,f in enumerate('abc'): im.paste(Image.open(f'/tmp/{f}.png').resize((700,700)),(i*700,0))
  im.save('/workspace/research/map.png')
