"""Draw the flower, grass, tassel and hanging silk maps for 天穹の残響.
All shapes are built from strokes. Rebuild with python herbarium.py."""
from pathlib import Path
from math import pi, sin,cos
from random import Random
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
r=Random(1850)
mix=r.uniform
T=pi*2
size=512
S=size*2
here=Path(__file__).parent
def start(w=S,h=S):
    global image,draw
    image=Image.new('RGBA',(w,h))
    draw=ImageDraw.Draw(image)
def adjust(c,v):
    return tuple(min(255,max(0,int(a*v))) for a in c)
def point(x,y,a,d): return (x+d*cos(a),y+d*sin(a))
def leaf(x,y,a,l,w,c,curv=0):
    h=point(x,y,a,l*.43)
    tip=point(*point(x,y,a,l),a+pi*.5,curv*l)
    v=point(*h,a+pi*.5,w)
    u=point(*h,a-pi*.5,w)
    tip1=point(x,y,a,l*.18)
    d=point(x,y,a,l*.75)
    draw.polygon([(x,y),point(*tip1,a+pi*.5,w*.5),v,point(*d,a+pi*.5,w*.64+curv*l*.57),tip],adjust(c,1.03))
    draw.polygon([(x,y),point(*tip1,a-pi*.5,w*.5),u,point(*d,a-pi*.5,w*.64-curv*l*.57),tip],adjust(c,.77))
    if w>17:
        draw.line([(x,y),h,tip],adjust(c,1.15),2)
def bud(x,y,s,c):
    a=mix(0,T)
    for i in range(5):
        b=a+i*T/5
        p=point(x,y,b,s*.58)
        rad=s*mix(.36,.51)
        draw.ellipse((*np.subtract(p,rad),*np.add(p,rad)),adjust(c,mix(.95,1.03)))
        q=point(x,y,b,s*.34)
        j=rad*.59
        draw.ellipse((q[0]-j,q[1]-j,q[0]+j,q[1]+j),adjust(c,.81))
    rad=s*.24
    draw.ellipse((x-rad,y-rad,x+rad,y+rad),(249,192,82))
    for i in range(7):
        px,py=point(x,y,a+T*i/7,s*.29)
        draw.ellipse((px-s*.04,py-s*.04,px+s*.04,py+s*.04),(255,244,189))
def canopy(pink):
    def spray(x,y,a,d,n):
        p=point(x,y,a,d)
        if min(p)<60 or max(p)>S-60: return
        draw.line([(x,y),p],(140,108,88),n*3+2)
        def along(t,side): return point(*point(x,y,a,d*t),a+pi*.5,side*d)
        if n:
            spray(*p,a+mix(-.4,.4),d*mix(.53,.75),n-1)
            for sign in [-1,1]:
                spray(*along(mix(.38,.95),0),a+mix(.45,1.2)*sign,d*mix(.55,.85),n-1)
        for k in range(7):
            t=mix(.28,1)
            px,py=along(t,mix(-.13,.13))
            a1=a+mix(.54,1.2)*(-1 if k%2 else 1)
            c=(192,184,159) if pink else (239,255,220)
            l=mix(44,89)
            leaf(px,py,a1,l,l*.28,adjust(c,mix(.74,1.12)),mix(-.2,.2))
        if pink and n<2:
            for k in range(7):
                px,py=along(mix(.4,1.1),mix(-.43,.43))
                q=mix(.78,1)
                bud(px,py,mix(19,42),adjust((270,mix(187,249),230),q))
    for a in np.arange(0,T,.73):
        spray(S*.5,S*.51,a,mix(136,215),3 if pink else 2)
def grass():
    for k in range(117):
        x=mix(.09,.91)*S;y=S-.3
        a=-pi*.5+(x/S-.5)*.77+mix(-.23,.23)
        l=mix(.16,.88)*S*(.99-abs((x/S)-.5)*.59)
        sign=-1 if a<-pi*.5 else 1
        strength=mix(.04,.53)*sign
        w=mix(.004,.022)*S
        c=adjust((221,249,150),mix(.7,1.05))
        prev=((x-w,y),(x+w,y))
        for n in range(1,10):
            t=n/9
            px,py=point(x,y,a+strength*t*.4,l*t)
            wid=w*(1-t*t)
            pair=(point(px,py,a-pi*.5,wid),point(px,py,a+pi*.5,wid))
            draw.polygon([*prev,pair[1],pair[0]],adjust(c,.52+t*.58))
            prev=pair
def flowers(spike=False):
    def stem(x,y,a,length):
        c=adjust((110,159,89),mix(.79,1.25))
        tip=point(x,y,a,length)
        draw.line([(x,y),tip],c,8)
        for k in range(8):
            px,py=point(x,y,a,mix(0,.58)*length)
            leaf(px,py,a+mix(.6,1.04)*(-1 if k%2 else 1),mix(39,116),mix(13,32),adjust(c,mix(.8,1.1)),mix(-.4,.4))
        if spike:
            for k in range(18):
                t=k/18; w=1.1-t*.53
                px,py=point(x,y,a,(.6+t*.39)*length)
                px+=(-1 if k%2 else 1)*mix(9,28)*w
                leaf(px,py,a+mix(-1.2,1.2),66*w,32*w,adjust((229,202,255),mix(.72,1.1)))
                bud(px,py,mix(26,38)*w,adjust((222,205,255),mix(.83,1.15)))
        else:
            for k in range(4):
                t=mix(.55,1)
                p=point(x,y,a,t*length)
                q=point(*p,a+mix(-1.4,1.4),mix(23,89))
                draw.line([p,q],c,6)
                bud(*q,mix(26,62),adjust((255,248,234),mix(.77,1.1)))
    for k in range(8 if spike else 14):
        x=mix(.14,.86)*S
        a=-pi*.5+(x/S-.5)*.38+mix(-.34,.34)
        stem(x,S,a,mix(.41,.91)*S)
def vine():
    for i in range(6):
        x=S*(.12+i*.148);y=0
        length=S*mix(.44,.92)
        n=int(length/21)
        for k in range(n):
            a=pi*.5+mix(-.6,.6)
            dx,dy=point(x,y,a,21)
            draw.line([(x,y),(dx,dy)],(85,99,69),7)
            leaf(x,y,a+mix(.49,1.4)*(-1 if k%2 else 1),mix(54,99),mix(21,34),adjust((159,193,107),mix(.58,1.27)),mix(-.18,.18))
            if r.random()<.11:
                bud(x,y,mix(18,33),(245,238,223))
            x,y=dx,dy
def edge(img,name):
    # Bleed into transparent margins so mip levels retain clean edges.
    a=np.array(img)
    mask=a[:,:,3]<96
    index=distance_transform_edt(mask,return_distances=False,return_indices=True)
    a[mask,0:3]=a[tuple(index)][mask,0:3]
    Image.fromarray(a).save(here/(name+'.webp'),quality=83,method=6,exact=True)
def herbarium():
    out=Image.new('RGBA',(size*2,size*3))
    for i,func in enumerate((lambda:canopy(True),lambda:canopy(False),grass,flowers,lambda:flowers(True),vine)):
        start();func()
        out.paste(image.resize((size-6,size-6),Image.Resampling.LANCZOS),(size*(i%2)+3,size*(i//2)+3))
    edge(out,'leaves')
def pennant():
    start(512,2048)
    ivory=(246,238,200);gold=(227,177,93)
    base=(17,60,108)
    poly=[(0,0),(512,0),(512,2026),(406,1840),(256,2040),(106,1840),(0,2026)]
    draw.polygon(poly,base)
    for i in range(20,503,43):
        draw.line([(i,0),(i,1870)],(25,67,114),2)
    def diamond(x,y,a,b,c,l):
        draw.line([(x-a,y),(x,y-b),(x+a,y),(x,y+b),(x-a,y)],c,l,joint='curve')
    def arc(x,y,r,b,start,stop,c,w):
        draw.arc((x-r,y-b,x+r,y+b),start,stop,c,w)
    for sign in [-1,1]:
        def side(x): return 256+sign*x
        for i,d in enumerate((238,230,211,192)):
            draw.line([(side(d),0),(side(d),1964-(238-d)*1.7)],gold,7 if i==1 else 3)
        for i in range(12):
            x=side(181);y=i*144+60
            diamond(x,y,12,39,gold,4)
            draw.line([(x,y+44),(x,y+100)],ivory,2)
        for i in range(4):
            x=side(43+30*i)
            pts=[(x,562-i*29),(side(104+i*18),473-i*64),(side(32+27*i),514-i*49)]
            draw.polygon(pts,gold if i%3 else ivory)
        draw.line([(side(242),1974),(side(151),1810),(256,2013)],gold,9)
        draw.line([(side(197),1854),(side(151),1776),(256,1990)],gold,3)
    for i in range(4):
        y=80+i*7
        draw.line([(40,y),(472,y)],gold,3)
    for y in [386,1452]:
        diamond(256,y,153,218,gold,4)
        arc(256,y,121,121,0,360,gold,6)
        arc(256,y,133,133,0,360,ivory,2)
        draw.polygon([(256,y-197),(281,y-25),(420,y),(281,y+25),(256,y+197),(231,y+25),(92,y),(231,y-25)],ivory)
        draw.polygon([(256,y-97),(277,y),(256,y+87),(234,y)],gold)
        diamond(256,y,18,56,base,6)
    for i in range(4):
        y=707+i*136
        diamond(256,y,32,75,gold,3)
        diamond(256,y,14,43,ivory,5)
    for sign in (-1,1):
        x=256+141*sign
        arc(x,960,139,463,260 if sign<0 else 80,460 if sign<0 else 280,gold,5)
        arc(x,960,132,407,280 if sign<0 else 100,440 if sign<0 else 260,ivory,3)
    edge(image.resize((256,1024),Image.Resampling.LANCZOS),'pennant')
if __name__=='__main__':
    herbarium()
    pennant()
