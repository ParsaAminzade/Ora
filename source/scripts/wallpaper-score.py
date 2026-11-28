import json, glob, os, re, sys
import pillow_jxl  # noqa
from PIL import Image, ImageFilter, ImageStat
import numpy as np
W='/tmp/claude-0/wp'
C=[]
# pop-os
txt=open(f'{W}/pop-os_wallpapers/README.md').read()
sec=None
for line in txt.splitlines():
    if line.startswith('## '): sec=line[3:].strip()
    m=re.match(r'- \[?([\w.-]+\.(?:jpg|png))\]?(?:\((https?://[^)]+)\))?',line)
    if m:
        f=m.group(1); url=m.group(2) or 'https://github.com/pop-os/wallpapers'
        lic={'Kate Hazen':'CC BY-SA 4.0','Nick Nazzaro':'CC BY-SA 4.0','Unsplash':'CC0 (Unsplash, قبل از ۲۰۱۷)'}.get(sec,'?')
        name=f.rsplit('.',1)[0]; who=sec if sec!='Unsplash' else ' '.join(w.capitalize() for w in re.sub(r'-\d+.*','',name).split('-'))
        C.append(dict(file=f'{W}/pop-os_wallpapers/original/{f}',src='Pop!_OS',author=who,license=lic,url=url,key='pop-'+re.sub(r'[^a-z0-9]+','-',name.lower())[:40]))
# elementary
cp=os.popen(f'git -C {W}/elementary_wallpapers show FETCH_HEAD:debian/copyright').read()
lic='?'
for line in cp.splitlines():
    if 'CC0' in line: lic='CC0 (Unsplash)'
    elif 'Unsplash license' in line: lic='Unsplash License'
    elif 'Pexels license' in line: lic='Pexels License'
    elif 'CC BY-SA 4.0' in line: lic='CC BY-SA 4.0'
    m=re.match(r'(?:“(.+?)” by (.+?)|(.+?)) <(https?://[^>]+)>',line)
    if m:
        title=m.group(1) or m.group(3); who=m.group(2) or m.group(3); url=m.group(4)
        for f in glob.glob(f'{W}/elementary_wallpapers/backgrounds/*'):
            base=os.path.basename(f).rsplit('.',1)[0]
            if base.lower()==title.lower().replace("ashim d'silva","ashim dsilva") or base.lower()==title.lower():
                C.append(dict(file=f,src='elementary OS',author=who,license=lic,url=url,key='el-'+re.sub(r'[^a-z0-9]+','-',base.lower())[:40]))
# KDE
for mf in sorted(glob.glob(f'{W}/KDE_plasma-workspace-wallpapers/*/metadata.json')):
    d=json.load(open(mf))['KPlugin']; folder=os.path.dirname(mf)
    imgs=[p for p in glob.glob(folder+'/contents/images/*') if re.search(r'(\d+)x(\d+)',p)]
    land=[p for p in imgs if (lambda a: int(a[0])>int(a[1]))(re.search(r'(\d+)x(\d+)',os.path.basename(p)).groups())]
    if not land: continue
    best=max(land,key=lambda p:int(re.search(r'(\d+)x',os.path.basename(p)).group(1)))
    C.append(dict(file=best,src='KDE Plasma',author=d['Authors'][0]['Name'],license=d.get('License','LGPLv3').replace('CC-BY-SA-4.0','CC BY-SA 4.0'),url='https://invent.kde.org/plasma/plasma-workspace-wallpapers',title=d.get('Name'),key='kde-'+os.path.basename(folder).lower()))
# GNOME (dark variants, raster only)
for f in sorted(glob.glob(f'{W}/gnome/backgrounds/*-d.jxl')):
    base=os.path.basename(f)[:-6]
    C.append(dict(file=f,src='GNOME',author='GNOME Design Team',license='CC BY-SA 3.0',url='https://gitlab.gnome.org/GNOME/gnome-backgrounds',title=base,key='gn-'+base))
print(len(C),'candidates')

def cover(im,w,h):
    s=max(w/im.width,h/im.height); im=im.resize((max(w,round(im.width*s)),max(h,round(im.height*s))),Image.LANCZOS)
    x=(im.width-w)//2; y=(im.height-h)//2; return im.crop((x,y,x+w,y+h))
rows=[]
for c in C:
    try:
        im=Image.open(c['file']).convert('RGB')
    except Exception as e:
        print('skip',c['key'],e); continue
    c['w'],c['h']=im.size
    small=cover(im,640,360)
    a=np.asarray(small).astype(np.float32)/255
    L=0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
    ctr=L[54:306,96:544]
    edges=np.asarray(small.convert('L').filter(ImageFilter.FIND_EDGES)).astype(np.float32)/255
    ec=edges[54:306,96:544].mean()
    rg=a[...,0]-a[...,1]; yb=0.5*(a[...,0]+a[...,1])-a[...,2]
    colorful=np.sqrt(rg.std()**2+yb.std()**2)+0.3*np.sqrt(rg.mean()**2+yb.mean()**2)
    lc=float(ctr.mean())
    dim=max(0.0, 1-0.28/max(lc,1e-3)) + min(0.25, ec*2.5)
    c.update(lum=round(lc,3),edge=round(float(ec),3),colorful=round(float(colorful),3),dim=int(min(70,round(dim*100/5)*5)))
    rows.append(c)
    small.save(f"{W}/out/{c['key']}.jpg",quality=80)
json.dump(rows,open(f'{W}/cands.json','w'),ensure_ascii=False,indent=1)
print(len(rows),'scored')
