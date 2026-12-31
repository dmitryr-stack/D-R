from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlparse
import json,re
root=Path('dist')
class Parse(HTMLParser):
 def __init__(self):super().__init__();self.urls=[]
 def handle_starttag(self,t,attrs):
  for k,v in attrs:
   if v and k in ('href','src','poster'):self.urls.append(v)
   if v and k=='srcset':self.urls.extend(x.strip().split()[0] for x in v.split(','))
def check(path,v):
 if v.startswith(('#','data:','mailto:','tel:')):return
 u=urlparse(urljoin('https://local.test/'+path.relative_to(root).as_posix(),v))
 if u.netloc!='local.test':return
 t=root/u.path.lstrip('/')
 if t.is_dir():t=t/'index.html'
 assert t.exists(),(str(path),v,str(t))
for key in ('schwaketenbad','bodensee-therme','the-salon','freshbites','belegungsplan','dance4you'):
 assert (root/key/'index.html').exists()
 for p in (root/key).rglob('*.html'):
  h=Parse();h.feed(p.read_text())
  for link in h.urls:check(p,link)
  markup=p.read_text()
  if key in ('the-salon','freshbites','dance4you') and p==root/key/'index.html':
   assert 'data-dr-redirect="app"' in markup and f'href="/{key}/app/"' in markup,p
   assert not re.search(r'<(?:nav|form|section)\b',markup),p
   continue
  if key in ('schwaketenbad','bodensee-therme'):assert 'class="return"' in markup,p
  else:assert 'data-case-row' in markup and 'return-swipe.js' in markup,p
  assert 'dr-return-mark' not in markup and '<footer class="dr-return"' not in markup,p
 for p in (root/key).rglob('*.webmanifest'):
  d=json.loads(p.read_text())
  for v in [d.get('start_url','./'),*[x['src'] for x in d.get('icons',[])]]:check(p,v)
# The public gallery itself must also resolve new device previews and deep links.
main=root/'index.html'
page=Parse();page.feed(main.read_text())
for link in page.urls:
 check(main,link)
 u=urlparse(urljoin('https://local.test/index.html',link))
 if u.netloc=='local.test' and u.path!='/index.html' and u.fragment:
  target=root/u.path.lstrip('/')
  if target.is_dir():target=target/'index.html'
  if target.suffix=='.html':assert re.search(r'\bid=[\"\']'+re.escape(u.fragment)+r'[\"\']',target.read_text()),(link,target)
# Separate catalog shell; validate its links and installation assets as well.
catalog=root/'catalog'
for p in catalog.rglob('*.html'):
 h=Parse();h.feed(p.read_text())
 for link in h.urls:check(p,link)
for p in catalog.rglob('*.webmanifest'):
 d=json.loads(p.read_text())
 for v in [d.get('start_url','./'),*[x['src'] for x in d.get('icons',[])]]:check(p,v)
print('All gallery links, device assets, internal projects, app pages and manifests resolve')
