# Eigenständig: erfundener Datenstand, keine Datei aus dem Repo nötig, kein Netz außer 127.0.0.1, keine echten Schlüssel.
# Prüft den D | R Live Server: Zugang, Webhook-Signatur, SSE-Lieferung, Bestätigung ohne Änderung,
# Fehler des Sammlers (letzter Stand bleibt) und Neustart mit gespeichertem Stand.
# Aufruf: python3 -I server/test_server.py
import hashlib, hmac, json, os, shutil, socket, subprocess, sys, tempfile, threading, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
ZAHL = [0]
def ok(c, m):
    if not c: sys.exit('FEHLER ' + m)
    ZAHL[0] += 1; print('ok  ', m)

tmp = tempfile.mkdtemp()
src = os.path.join(tmp, 'src.json')
base = {'v': 4, 'at': '2026-01-01T00:00:00Z', 'dauer': 0, 'anfragen': 0, 'live': {'titel': 'Testdaten', 'gruppen': []},
        'system': {'zentrum': {'titel': 'Testdaten </script>', 'zahl': {'ok': 0}, 'quellen': {}}, 'cluster': []}}
json.dump(base, open(src, 'w'))
fake = os.path.join(tmp, 'fake_collect.py')
open(fake, 'w').write('''import json, os, sys, time
mode = open(os.environ["FAKE_MODE"]).read().strip()
open(os.environ["FAKE_ENV"], "w").write(" ".join(sorted(k for k in os.environ if k.startswith("DRLIVE_"))))
if mode == "fail": sys.exit("GitHub nicht erreichbar " + os.environ.get("DRLIVE_GH_TOKEN", ""))
d = json.load(open(os.environ["FAKE_SRC"]))
d["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
if mode.startswith("titel:"): d["system"]["zentrum"]["titel"] = mode[6:]
json.dump(d, open(os.environ["DRLIVE_OUT"], "w"))
''')
modef = os.path.join(tmp, 'mode'); open(modef, 'w').write('same')
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
KEY, SECRET = 'test-zugang-nur-fuer-tests', 'test-webhook-geheim'
envf = os.path.join(tmp, 'env')
env = dict({k: v for k, v in os.environ.items() if not k.startswith(('DRLIVE_', 'GH_', 'GITHUB_'))}, PORT=str(port), DRLIVE_LOCAL='1', DRLIVE_ACCESS_KEY=KEY, DRLIVE_WEBHOOK_SECRET=SECRET,
           DRLIVE_DATA_DIR=os.path.join(tmp, 'data'), DRLIVE_COLLECT_CMD=json.dumps([sys.executable, '-I', fake]),
           FAKE_SRC=src, FAKE_MODE=modef, FAKE_ENV=envf, DRLIVE_MIN_GAP_S='0', DRLIVE_FULL_S='3600')
U = f'http://127.0.0.1:{port}'

def start(e=None):
    p = subprocess.Popen([sys.executable, '-I', os.path.join(HERE, 'server.py')], env=dict(e or env, PATH=''), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for _ in range(100):
        try: urllib.request.urlopen(U + '/health', timeout=1); return p
        except urllib.error.HTTPError: return p
        except Exception: time.sleep(.1)
    sys.exit('Server startet nicht')

def req(path, data=None, headers=None, method=None):
    r = urllib.request.Request(U + path, data=data, headers=headers or {}, method=method)
    opener = urllib.request.build_opener(type('NR', (urllib.request.HTTPRedirectHandler,), {'redirect_request': lambda *a, **k: None}))
    try:
        with opener.open(r, timeout=5) as x: return x.status, dict(x.headers), x.read()
    except urllib.error.HTTPError as e: return e.code, dict(e.headers), e.read()

def roh(text, t=5):  # rohe Anfrage: Fälle, die urllib gar nicht erst sendet
    with socket.create_connection(('127.0.0.1', port), timeout=t) as c:
        c.sendall(text.encode('latin-1'))
        try: return c.recv(200).decode('latin-1')
        except TimeoutError: return 'HÄNGT'

def wait_health(pred, t=10):
    for _ in range(int(t * 10)):
        st = json.loads(req('/health')[2]);
        if pred(st): return st
        time.sleep(.1)
    return st

class SSE:
    def __init__(self, cookie):
        self.events, self.sock = [], socket.create_connection(('127.0.0.1', port))
        self.sock.sendall(f'GET /events HTTP/1.1\r\nHost: x\r\nCookie: {cookie}\r\n\r\n'.encode())
        threading.Thread(target=self.read, daemon=True).start()
    def read(self):
        buf = b''
        while True:
            try: c = self.sock.recv(65536)
            except OSError: return
            if not c: return
            buf += c
            while b'\n\n' in buf:
                block, buf = buf.split(b'\n\n', 1)
                ev = [l[7:] for l in block.decode().split('\n') if l.startswith('event: ')]
                if ev: self.events.append((ev[0], block.decode()))
    def wait(self, name, n=1, t=10):
        for _ in range(int(t * 10)):
            if sum(e[0] == name for e in self.events) >= n: return True
            time.sleep(.1)
        return False

p = start()
try:
    st = wait_health(lambda s: s['daten'] and s['sammler'])
    ok(st['daten'] and st['sammler'] and st['ok'] and st['sync_at'], 'erster Stand gesammelt, /health meldet ok mit Synchronisierungszeit')
    ok(not ({'fehler', 'status', 'grund'} & set(st)) and st['webhook'] is True and st['poll'] is False, '/health ohne Fehlertexte; Webhook an, Poll ohne Token aus')
    c, h, _ = req('/'); ok(c == 303 and h['Location'] == '/login', 'ohne Anmeldung → Login')
    c, _, _ = req('/life.json'); ok(c == 401, 'Daten ohne Anmeldung gesperrt')
    c, _, _ = req('/events'); ok(c == 401, 'SSE ohne Anmeldung gesperrt')
    c, _, _ = req('/login', b'key=falsch'); ok(c == 401, 'falscher Schlüssel abgelehnt')
    c, h, _ = req('/login', b'key=' + KEY.encode()); ok(c == 303 and 'HttpOnly' in h['Set-Cookie'] and 'SameSite=Strict' in h['Set-Cookie'], 'richtiger Schlüssel setzt HttpOnly-Cookie')
    cookie = h['Set-Cookie'].split(';')[0]
    ok({'DRLIVE_ACCESS_KEY', 'DRLIVE_WEBHOOK_SECRET'}.isdisjoint(open(envf).read().split()), 'Sammler bekommt weder Zugangsschlüssel noch Webhook-Geheimnis')
    c, _, _ = req('/', headers={'Cookie': 'drl=' + '0' * 64}); ok(c == 303, 'gefälschtes Cookie abgelehnt')
    ok(' 401 ' in roh('GET /life.json HTTP/1.1\r\nHost: x\r\nCookie: drl="\xe4"\r\n\r\n').split('\n')[0], 'Cookie mit Sonderzeichen → 401 statt Absturz')
    ok(' 400 ' in roh('POST /login HTTP/1.1\r\nHost: x\r\nContent-Length: -1\r\n\r\n').split('\n')[0], 'negative Content-Length → 400, keine hängende Verbindung')
    ok(' 400 ' in roh('POST /webhook HTTP/1.1\r\nHost: x\r\nContent-Length: abc\r\n\r\n').split('\n')[0], 'ungültige Content-Length → 400')
    ok(' 413 ' in roh('POST /login HTTP/1.1\r\nHost: x\r\nContent-Length: 100000\r\n\r\n').split('\n')[0], 'übergroße Anmeldung → 413')
    ok(' 401 ' in roh('POST /webhook HTTP/1.1\r\nHost: x\r\nX-Hub-Signature-256: \xe4\r\nContent-Length: 2\r\n\r\n{}').split('\n')[0], 'Signatur mit Sonderzeichen → 401 statt Absturz')
    ok(req('/../server/server.py', headers={'Cookie': cookie})[0] == 404 and req('/data/last.json', headers={'Cookie': cookie})[0] == 404, 'keine Dateien außerhalb der festen Pfade')
    c, h, body = req('/', headers={'Cookie': cookie}); ok(b'Testdaten </script>' not in body and b'Testdaten \\u003c/script>' in body, 'Daten können kein Skript in die Seite einschleusen')
    ok(c == 200 and b'name="drlive-sse"' in body and b'"v":4' in body, 'Seite mit SSE-Hinweis und eingebettetem Stand')
    ok("frame-ancestors 'none'" in h['Content-Security-Policy'], 'Sicherheits-Header gesetzt')
    c, h, _ = req('/life.json', headers={'Cookie': cookie}); etag = h['ETag']
    c, _, _ = req('/life.json', headers={'Cookie': cookie, 'If-None-Match': etag}); ok(c == 304, 'ETag: unveränderter Stand → 304')

    sse = SSE(cookie)
    ok(sse.wait('life') and sse.wait('status'), 'SSE liefert sofort Stand und Status')
    # Webhook mit falscher Signatur
    body = json.dumps({'action': 'completed'}).encode()
    c, _, _ = req('/webhook', body, {'X-GitHub-Event': 'workflow_run', 'X-Hub-Signature-256': 'sha256=' + '0' * 64})
    ok(c == 401, 'Webhook mit falscher Signatur abgelehnt')
    sig = 'sha256=' + hmac.new(SECRET.encode(), body, hashlib.sha256).hexdigest()
    # gleicher Inhalt → nur Bestätigung (Zeit), kein ganzer Stand
    c, _, _ = req('/webhook', body, {'X-GitHub-Event': 'workflow_run', 'X-Hub-Signature-256': sig}); ok(c == 202, 'Webhook angenommen')
    ok(wait_health(lambda s: s['webhook_at'])['webhook_at'], 'Webhook-Aktivität in /health sichtbar')
    ok(sse.wait('confirm'), 'unveränderte Lage → nur Bestätigung per SSE')
    # geänderter Inhalt → ganzer Stand
    open(modef, 'w').write('titel:Störung · CI rot')
    req('/webhook', body, {'X-GitHub-Event': 'check_suite', 'X-Hub-Signature-256': sig})
    ok(sse.wait('life', 2), 'CI-Wechsel per Webhook → neuer Stand per SSE')
    ok('Störung · CI rot' in [e for e in sse.events if e[0] == 'life'][-1][1], 'neuer Titel kommt an')
    c, _, _ = req('/webhook', body, {'X-GitHub-Event': 'star', 'X-Hub-Signature-256': sig}); ok(c == 200, 'irrelevantes Ereignis: kein Sammeln')
    # Sammler fällt aus → letzter Stand bleibt, Status meldet Fehler
    n = sum(e[0] == 'status' for e in sse.events)
    open(modef, 'w').write('fail')
    req('/webhook', body, {'X-GitHub-Event': 'push', 'X-Hub-Signature-256': sig})
    ok(sse.wait('status', n + 1), 'Fehlerstatus per SSE')
    st = wait_health(lambda s: s['sammler'] is False)
    ok(st['sammler'] is False and st['ok'] is False and req('/health')[0] == 503, '/health: Sammler-Fehler → 503')
    ok(sse.wait('status', n + 1) and 'nicht erreichbar' in [e for e in sse.events if e[0] == 'status'][-1][1], 'Fehler mit Grund per SSE (nur angemeldet)')
    c, _, b = req('/life.json', headers={'Cookie': cookie}); ok(c == 200 and 'Störung · CI rot' in b.decode(), 'letzter bekannter Stand bleibt abrufbar')
finally:
    p.terminate(); p.wait(5)

# Neustart ohne Netz: gespeicherter Stand wird sofort ausgeliefert
p = start()
try:
    c, h, _ = req('/login', b'key=' + KEY.encode()); cookie = h['Set-Cookie'].split(';')[0]
    c, _, b = req('/life.json', headers={'Cookie': cookie}); ok(c == 200 and 'Störung · CI rot' in b.decode(), 'nach Neustart: letzter Stand von der Platte')
finally:
    p.terminate(); p.wait(5)

# GitHub-API fällt aus → Status sofort rot, nach Erholung wieder ok (ohne auf veraltete Daten zu warten)
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
API = {'code': 503}
class FakeAPI(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(API['code']); self.send_header('ETag', '"e1"'); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b'[]')
api = ThreadingHTTPServer(('127.0.0.1', 0), FakeAPI); threading.Thread(target=api.serve_forever, daemon=True).start()
open(modef, 'w').write('same')
p = start(dict(env, DRLIVE_GH_TOKEN='test-token', DRLIVE_API_BASE=f'http://127.0.0.1:{api.server_port}/', DRLIVE_POLL_S='0.3'))
try:
    c, h, _ = req('/login', b'key=' + KEY.encode()); cookie = h['Set-Cookie'].split(';')[0]
    sse = SSE(cookie)
    st = wait_health(lambda s: s['github_api'] is False)
    ok(st['github_api'] is False and st['ok'] is False and st['poll'] is True, 'GitHub-API-Ausfall → /health rot innerhalb eines Poll-Takts')
    ok(sse.wait('status') and any('"api_ok": false' in e[1] and 'HTTP 503' in e[1] for e in sse.events if e[0] == 'status'), 'API-Fehler mit Grund sofort per SSE')
    API['code'] = 200
    st = wait_health(lambda s: s['github_api'] is True and s['ok'])
    ok(st['github_api'] is True and st['api_at'], 'API erholt → wieder ok mit Zeit der letzten erfolgreichen Antwort')
finally:
    p.terminate(); p.wait(5); api.shutdown()

# Auch im Fehlertext des Sammlers erscheint das Token nicht
open(modef, 'w').write('fail'); GEHEIM = 'test-token-darf-nicht-erscheinen'
p = start(dict(env, DRLIVE_GH_TOKEN=GEHEIM, DRLIVE_API_BASE='http://127.0.0.1:9/', DRLIVE_POLL_S='60'))
try:
    c, h, _ = req('/login', b'key=' + KEY.encode()); sse = SSE(h['Set-Cookie'].split(';')[0])
    ok(sse.wait('status') and wait_health(lambda s: s['sammler'] is False)['sammler'] is False, 'Sammler-Fehler mit Token im Text ausgelöst')
    time.sleep(.3); gesendet = ' '.join(e[1] for e in sse.events)
    ok('nicht erreichbar' in gesendet and GEHEIM not in gesendet, 'Token im Fehlertext wird geschwärzt (SSE)')
finally:
    p.terminate(); aus = p.communicate(timeout=5)[0]
ok(GEHEIM not in aus and KEY not in aus and SECRET not in aus, 'keine Schlüssel im Protokoll')
shutil.rmtree(tmp, ignore_errors=True)

# Ohne Zugangsschlüssel und ohne LOCAL startet der Server nicht
r = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'server.py')], env={k: v for k, v in env.items() if k not in ('DRLIVE_ACCESS_KEY', 'DRLIVE_LOCAL')}, capture_output=True, text=True, timeout=10)
ok(r.returncode != 0 and 'DRLIVE_ACCESS_KEY fehlt' in r.stderr, 'ohne Zugangsschlüssel kein öffentlicher Start')
r = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'server.py')], env=dict({k: v for k, v in env.items() if k != 'DRLIVE_LOCAL'}, DRLIVE_ACCESS_KEY='zu-kurz'), capture_output=True, text=True, timeout=10)
ok(r.returncode != 0 and 'mindestens 20 Zeichen' in r.stderr and 'zu-kurz' not in r.stderr, 'zu kurzer Zugangsschlüssel: kein öffentlicher Start')
print(f'SERVER-TESTS OK · {ZAHL[0]} Prüfungen')
