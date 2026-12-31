"""Generate Capacitor app icons/splash from the existing D | R identity.
Requires Pillow; generated assets are also already included.
"""
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
# Derive the native assets from the existing approved 512px launcher artwork.
base=Image.open(ROOT/'dist/assets/dr-preview-home-512.png').convert('RGB')
icon=base.resize((1024,1024),Image.Resampling.LANCZOS)
foreground=base.convert('RGBA')
# The symbol is light on a dark graphite background. Preserve its antialiased edge.
foreground.putalpha(base.convert('L').point(lambda l:max(0,min(255,round((l-100)*255/110)))))
foreground=foreground.resize((1024,1024),Image.Resampling.LANCZOS)
navy=(35,49,68)
res=ROOT/'mobile/android/app/src/main/res'
for p in res.glob('mipmap-*/*.png'):
 size=Image.open(p).size
 if p.name=='ic_launcher_foreground.png':
  layer=Image.new('RGBA',size);n=round(size[0]*.64);mark=foreground.resize((n,n),Image.Resampling.LANCZOS);layer.alpha_composite(mark,((size[0]-n)//2,(size[1]-n)//2));layer.save(p,optimize=True)
 else:icon.resize(size,Image.Resampling.LANCZOS).save(p,optimize=True)
def splash(p):
 size=Image.open(p).size; canvas=Image.new('RGBA',size,(*navy,255));n=max(20,round(min(size)*.37));mark=foreground.resize((n,n),Image.Resampling.LANCZOS);canvas.alpha_composite(mark,((size[0]-n)//2,(size[1]-n)//2));canvas.convert('RGB').save(p,optimize=True)
for p in res.glob('drawable*/splash.png'):splash(p)
xc=ROOT/'mobile/ios/App/App/Assets.xcassets'
icon.save(xc/'AppIcon.appiconset/AppIcon-512@2x.png',optimize=True)
for p in (xc/'Splash.imageset').glob('*.png'):splash(p)
