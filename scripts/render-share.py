"""Rebuild the site-native branded link card (requires Pillow and NumPy)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W,H,S=1200,630,2
xx,yy=np.meshgrid(np.linspace(0,1,W*S,dtype=np.float32),np.linspace(0,1,H*S,dtype=np.float32))
# Cream around the mark, smoky steel in the middle, sea-blue on the far edge.
t=np.clip(.86*xx+.14*yy,0,1)
stops=[0,.18,.36,.55,.77,1]
rgb=np.array([[255,246,228],[244,233,217],[170,181,189],[70,90,104],[24,43,61],[31,87,94]])
a=np.stack([np.interp(t,stops,rgb[:,i]) for i in range(3)],axis=-1)
img=Image.fromarray(np.uint8(a),'RGB')
d=ImageDraw.Draw(img)
root=Path('/usr/share/fonts/truetype/liberation')
def f(name,size):return ImageFont.truetype(str(root/name),size*S)
def txt(x,y,text,font,color,anchor='lm'):d.text((x*S,y*S),text,font=font,fill=color,anchor=anchor)
serif=f('LiberationSerif-Regular.ttf',132)
txt(107,270,'D',serif,'#172a3d')
d.line((248*S,202*S,248*S,338*S),fill='#172a3d',width=2*S)
txt(280,270,'R',serif,'#172a3d')
txt(878,171,'Built around',f('LiberationSerif-Italic.ttf',44),'#fff4e8','mm')
# One tapered freehand stroke, coordinated with the copper word.
pts=[]
for t0 in np.linspace(0,1,125):
 x=730+288*t0
 y=211-19*4*t0*(1-t0)+3*t0
 half=4.2*(1-t0)
 pts.append((int(x*S),int((y-half)*S)))
for t0 in np.linspace(1,0,125):
 x=730+288*t0
 y=211-19*4*t0*(1-t0)+3*t0
 half=4.2*(1-t0)
 pts.append((int(x*S),int((y+half)*S)))
d.polygon(pts,fill='#c68a62')
txt(878,307,'you',f('LiberationSerif-BoldItalic.ttf',128),'#d59670','mm')
txt(878,451,'Websites und Apps,',f('LiberationSans-Regular.ttf',28),'#f4f3ef','mm')
txt(878,488,'die den Arbeitsalltag erleichtern.',f('LiberationSans-Regular.ttf',25),'#e2e8e9','mm')
out=Path(__file__).resolve().parents[1]/'dist/assets/share-v175.jpg'
img.resize((W,H),Image.Resampling.LANCZOS).save(out,quality=91,optimize=True)
