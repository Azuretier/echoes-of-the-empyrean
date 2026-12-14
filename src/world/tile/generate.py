"""Generate seamless material maps for the floating city. No source images.
Run from any directory with Python 3, numpy, scipy and Pillow.
"""
import os
import math as m
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
rng=np.random.default_rng(31789)
here=Path(__file__).parent
def init(n):
    global N, x, y
    N=n
    y,x=np.mgrid[:N,:N].astype(np.float32)/N
def noise(a,b=None,s=None,t=None):
    grid=rng.standard_normal((b or a,a)).astype(np.float32)
    return map_coordinates(grid, [(y if t is None else t)*grid.shape[0],(x if s is None else s)*a], order=3, mode='grid-wrap')
def fbm(k,n=6,r=.55,b=None,s=None,t=None):
    return sum(noise(k*(2**i),(b or k)*(2**i),s,t)*(r**i) for i in range(n))
def save(name,fields,q=82):
    raw=np.stack(fields,axis=2).clip(0,255).astype(np.uint8)
    Image.fromarray(raw).save(here/(name+'.webp'), quality=q, method=6)
def normal(name,h,s=1,q=70):
    dx=s*(np.roll(h,1,1)-np.roll(h,-1,1))
    dy=s*(np.roll(h,-1,0)-np.roll(h,1,0))
    length=127.49/np.sqrt(dx*dx+dy*dy+1)
    save(name,[127.5+dx*length,127.5+dy*length,127.5+length],q)
def bell(z,w): return np.exp(-(z/w)**2)
def seam(z): return np.abs((z+.5)%1-.5)
def smooth(z):
    a=np.clip(z,0,1)
    return a*a*(3-2*a)
def tile(z,w): return np.clip(z/w,0,1)
def marble():
    # Recrystallized limestone with mica, hairline calcite veining and worn border.
    init(1536)
    warp=fbm(5,7,.56)*.027
    grain=rng.standard_normal((N,N)).astype(np.float32)
    quartz=fbm(3,8,.65,s=x+warp,t=y+warp)
    broad=fbm(6,6,.57)
    vein=noise(5,6,x+warp,y+warp*.8)
    cracks=bell(vein,.033)+.48*bell(vein-.15,.025)
    stains=cracks*(.8+.4*np.tanh(quartz))+.46*bell(vein,.24)
    flecks=np.maximum(0,fbm(65,5,.71)-2.4)
    mica=fbm(18,6,.81)
    h=quartz*.13+mica*.023+flecks*.2+.045*grain-cracks*.14
    shade=232+quartz*6.1+broad*3.8+mica*3+grain*5.8+flecks*9-stains*30
    rgb=[shade+1.8*broad+1.6*mica,shade*.976,shade*.95-broad*1.1]
    save('travertine',[v[::2,::2] for v in rgb],80)
    normal('travertine-n',h[::2,::2],.6,58)
    # Ashlar irregular bond. Tile scale 7.2 m, header course every other row.
    u=x*8+.0016*mica+.001*grain
    v=y*8-.0013*mica+.0011*grain
    b=np.floor(v).astype(np.int32)
    offset=np.array([0,.43,.84,.15,.61,.4,.93,.32],np.float32)[b%8]
    ux=u+offset
    brick=np.floor(ux).astype(np.int32)
    length=1.
    drift=np.array([0,-.15,.06,-.12,.22,.06,-.08,-.11],np.float32)
    g=np.minimum(seam(ux),seam(v))
    bevel=(1-smooth((g-.0012)/.011))
    cavity=bell(g,.00375)
    wet=bell(g,.028)*(.65+smooth(quartz)*.35)
    seed=rng.standard_normal((8,8)).astype(np.float32)[b%8,brick%8]
    cool=noise(10)
    stain=tile(-broad+mica*.37-1,2.3)
    d=seam(ux)+seam(v)
    corner=smooth((.09-d)/.007)
    fillet=bell(d-.094,.0047)
    cut=corner+fillet*.5
    aged=np.clip(.985+seed*.054-.12*stain-.74*cavity-.175*bevel-.1*wet-.35*cut,0,1.15)
    base=[rgb[0]*aged+cool*4+corner*25,rgb[1]*aged+corner*7,rgb[2]*aged-cool*4-corner*28]
    save('flagstone',base,86)
    normal('flagstone-n',h-.6*cut-1.4*bevel-.5*wet,1.48,72)
def stone():
    # Layered volcanic stone, strata and lichen. The UV layout hangs from each cliff.
    init(768)
    relief=fbm(5,8,.61,3)
    dx=.02*relief
    dy=.009*fbm(6,6,.61,4)
    ridge=np.abs(fbm(10,7,.57,5,s=x+dx,t=y+dy))
    tower=np.exp(-.9*ridge)
    cracks=bell(fbm(7,6,.5,3,s=x+dx,t=y+dy),.09)
    crags=fbm(6,6,.67,19,s=x+dx,t=y+dy)
    breaks=fbm(32,5,.83)
    dust=fbm(95,4,.77)
    body=np.clip((1-tower)*.86+.13*crags+.11*breaks+.048*dust,.04,1.)
    h=body*1.4+crags*.7-.37*cracks+.077*dust
    hue=noise(7,10)
    tone=117+93*body+7.1*crags+7*breaks-21*cracks+5*dust
    moss=tile(-hue*1.3-relief*.5-.42,1.4)
    save('basalt',[tone-moss*19,tone*1.02+4*moss,tone*1.01-moss*38],78)
    normal('basalt-n',h,.81,64)
    # Bark, following the wood grain around an occasional burl.
    init(512)
    w=x+.021*fbm(5,6,.5,4)
    layers=np.abs(fbm(18,5,.56,6,s=w,t=y))
    split=bell(layers,.14)
    relief=np.abs(fbm(33,5,.6,6,s=w,t=y))
    fine=fbm(62,4,.73,18,s=w,t=y)
    h=layers+.6*relief+.2*fine-split*.4
    bark=106+23*layers+12*relief+7.3*fine-36*split+fbm(6)*9
    save('cedar',[bark+24,bark+8,bark-6],78)
    normal('cedar-n',h,.52,67)
    # Moss bed.
    fine=fbm(45,5,.72)
    hue=fbm(10,6,.65)
    field=fbm(4)*18+fine*20+fbm(118,3,.63)*15
    save('meadow',[118+field+15*hue,150+field+9*hue,82+field-9*hue],78)
def water():
    init(512)
    # channels are drift velocities, long highlights and froth
    a=fbm(30,4,.64,3)
    b=fbm(60,4,.6,8)
    froth=fbm(15,5,.5)
    save('spray',[128+a*45,126+b*45,128+froth*42],86)
if __name__=='__main__':
    marble();stone();water()
