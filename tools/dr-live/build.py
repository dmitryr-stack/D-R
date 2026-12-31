# Baut index.html aus shell.html, theme.css, app.js und life.json (alles in diesem Ordner). Aufruf: python3 -I build.py
import json, os, sys
P = os.path.dirname(os.path.abspath(__file__))
r = lambda n: open(os.path.join(P, n), encoding='utf-8').read()
s = r('shell.html').replace('/*CSS*/', r('theme.css'))
d = json.loads(r(sys.argv[1] if len(sys.argv) > 1 else 'life.json'))
s = s.replace('/*DATA*/', json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'))
s = s.replace('<script src="app.js"></script>', '<script>\n' + r('app.js') + '</script>')
open(os.path.join(P, 'index.html'), 'w', encoding='utf-8').write(s)
print(len(s.encode()), 'Bytes')
