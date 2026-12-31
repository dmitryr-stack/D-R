#!/usr/bin/env python3
# D | R Live Server: eine geschützte Serverschicht für Live-Daten ohne Sprachmodell.
#
#   GitHub-Webhook (HMAC-geprüft) ─┐
#   bedingter Poll (ETag, 304)    ─┼─► Sammler (collect.py) ─► letzter Stand (Disk) ─► SSE /events ─► Live + Stack
#   Zeitplan (alle FULL_S)        ─┘
#
# Nur Python-Standardbibliothek. Schlüssel kommen ausschließlich aus der Umgebung des Servers:
#   DRLIVE_ACCESS_KEY      Zugangsschlüssel für die Oberfläche (Pflicht ab 20 Zeichen, außer DRLIVE_LOCAL=1 → nur 127.0.0.1)
#   DRLIVE_GH_TOKEN        nur lesendes GitHub-Token (fein granuliert: Actions, Contents, Pull requests, Metadata: read)
#   DRLIVE_WEBHOOK_SECRET  Geheimnis des GitHub-Webhooks (ohne: /webhook ist aus, nur Poll)
#   PORT (8787) · DRLIVE_DATA_DIR · DRLIVE_POLL_S (60) · DRLIVE_FULL_S (600) · DRLIVE_MIN_GAP_S (90)
import hashlib, hmac, http.cookies, json, os, queue, subprocess, sys, tempfile, threading, time, urllib.error, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)                      # tools/dr-live: shell.html, theme.css, app.js, collect.py
REPO = os.environ.get('DRLIVE_REPO', 'dmitryr-stack/D-R')
LOCAL = os.environ.get('DRLIVE_LOCAL') == '1'
ACCESS_KEY = os.environ.get('DRLIVE_ACCESS_KEY', '')
WEBHOOK_SECRET = os.environ.get('DRLIVE_WEBHOOK_SECRET', '').encode()
GH_TOKEN = os.environ.get('DRLIVE_GH_TOKEN', '')
DATA_DIR = os.environ.get('DRLIVE_DATA_DIR') or os.path.join(HERE, 'data')
POLL_S = float(os.environ.get('DRLIVE_POLL_S', 60))
API_BASE = os.environ.get('DRLIVE_API_BASE', 'https://api.github.com/')  # nur für Tests umstellbar
FULL_S = float(os.environ.get('DRLIVE_FULL_S', 600))
MIN_GAP_S = float(os.environ.get('DRLIVE_MIN_GAP_S', 90))
COLLECT_CMD = json.loads(os.environ['DRLIVE_COLLECT_CMD']) if os.environ.get('DRLIVE_COLLECT_CMD') else [sys.executable, '-I', os.path.join(APP, 'collect.py')]
RELEVANT = {'push', 'workflow_run', 'workflow_job', 'check_run', 'check_suite', 'pull_request', 'pull_request_review', 'release', 'create', 'delete', 'status'}
MAX_CLIENTS = 32
MAX_BODY = {'/login': 4096, '/webhook': 5_000_000}
MIN_KEY = 20
COOKIE = 'drl'

def now_iso(): return time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def gleich(a, b): return hmac.compare_digest(a.encode('utf-8', 'replace'), b.encode('utf-8', 'replace'))  # auch bei Sonderzeichen ohne Ausnahme
def schwarz(t):  # Schlüssel nie in Fehlertext oder Protokoll
    for g in (GH_TOKEN, ACCESS_KEY, WEBHOOK_SECRET.decode()):
        if g: t = t.replace(g, '***')
    return t

# ---------------- Zustand ----------------
class State:
    def __init__(self):
        self.lock = threading.Lock()
        self.data, self.body, self.sig = None, b'', ''
        self.status = {'ok': None, 'at': None, 'fehler': None, 'grund': None, 'webhook': bool(WEBHOOK_SECRET), 'webhook_at': None,
                       'poll': None, 'poll_at': None, 'api_ok': None, 'api_at': None, 'api_fehler': None, 'api_fehler_at': None, 'rest': None}
        self.clients = set()
        os.makedirs(DATA_DIR, exist_ok=True)
        self.path = os.path.join(DATA_DIR, 'last.json')
        try:
            d = json.load(open(self.path, encoding='utf-8'))
            if d.get('v') == 4: self.set(d, announce=False)
        except (OSError, ValueError):
            pass

    @staticmethod
    def signature(d):  # Inhalt ohne Zeitstempel: gleiche Lage = gleiche Signatur
        c = {k: v for k, v in d.items() if k not in ('at', 'dauer', 'anfragen')}
        return hashlib.sha256(json.dumps(c, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

    def set(self, d, announce=True):
        sig = self.signature(d)
        with self.lock:
            changed = sig != self.sig
            self.data, self.sig = d, sig
            self.body = json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode()
        if announce:
            tmp = self.path + '.tmp'
            with open(tmp, 'wb') as f: f.write(self.body)
            os.replace(tmp, self.path)
            # Geänderte Lage: ganzer Stand. Unveränderte: nur die Bestätigung (Zeit), spart Datenvolumen auf dem Telefon.
            self.broadcast('life', self.body.decode()) if changed else self.broadcast('confirm', json.dumps({'at': d['at']}))
        return changed

    def set_status(self, **kw):
        with self.lock: self.status.update(kw); s = dict(self.status)
        self.broadcast('status', json.dumps(s))

    def broadcast(self, event, data):
        msg = f'event: {event}\ndata: {data}\n\n'.encode()
        with self.lock: cl = list(self.clients)
        for q in cl:
            try: q.put_nowait(msg)
            except queue.Full: pass

STATE = State()
WAKE = threading.Event()
REASON = ['start']

def wake(reason):
    REASON[0] = reason
    WAKE.set()

# ---------------- Sammler ----------------
def collector():
    last = 0.0
    while True:
        WAKE.wait(timeout=FULL_S)
        reason = REASON[0] if WAKE.is_set() else 'zeitplan'
        WAKE.clear()
        rest = STATE.status.get('rest')
        gap = MIN_GAP_S if rest is None or rest > 1500 else max(MIN_GAP_S, 300)  # Ratenlimit schonen
        wait = last + gap - time.time()
        if wait > 0: time.sleep(wait)
        last = time.time()
        fd, out = tempfile.mkstemp(suffix='.json', dir=DATA_DIR); os.close(fd)
        # Der Sammler bekommt nur, was er braucht: das Lese-Token, nicht Zugangsschlüssel oder Webhook-Geheimnis
        env = dict({k: v for k, v in os.environ.items() if k not in ('DRLIVE_ACCESS_KEY', 'DRLIVE_WEBHOOK_SECRET')}, DRLIVE_OUT=out, DRLIVE_SERVER='0' if LOCAL else '1')
        try:
            r = subprocess.run(COLLECT_CMD, env=env, capture_output=True, text=True, timeout=300)
            if r.returncode: raise RuntimeError(schwarz((r.stderr or r.stdout).strip().splitlines()[-1])[:300] if (r.stderr or r.stdout).strip() else f'Exit {r.returncode}')
            d = json.load(open(out, encoding='utf-8'))
            if d.get('v') != 4 or 'live' not in d or 'system' not in d: raise RuntimeError('Ungültiges Datenformat')
            changed = STATE.set(d)
            STATE.set_status(ok=True, at=d['at'], fehler=None, grund=reason, sync_at=now_iso())
            log('gesammelt', reason, 'neu' if changed else 'unverändert', d.get('anfragen'), 'Anfragen')
        except Exception as e:  # letzter Stand bleibt; Oberfläche zeigt Fehler und Alter
            fehler = schwarz(str(e))[:300]
            STATE.set_status(ok=False, fehler=fehler, grund=reason, fehler_at=now_iso())
            log('Sammeln fehlgeschlagen', reason, fehler)
        finally:
            try: os.remove(out)
            except OSError: pass

# ---------------- bedingter Poll (304 zählt nicht gegen das Ratenlimit) ----------------
def token():
    if GH_TOKEN: return GH_TOKEN
    if LOCAL:
        try: return subprocess.run(['gh', 'auth', 'token'], capture_output=True, text=True, timeout=10).stdout.strip()
        except OSError: return ''
    return ''

def poller():
    paths = [f'repos/{REPO}/events?per_page=5', f'repos/{REPO}/actions/runs?per_page=10']
    etags = {}
    tok = token()
    if not tok: STATE.set_status(poll=False); log('Kein GitHub-Token: Poll aus, nur Zeitplan und Webhooks'); return
    STATE.set_status(poll=True)
    while True:
        fehler = None
        for p in paths:
            req = urllib.request.Request(API_BASE + p, headers={
                'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json', 'User-Agent': 'dr-live',
                **({'If-None-Match': etags[p]} if p in etags else {})})
            try:
                with urllib.request.urlopen(req, timeout=20) as r:
                    new = r.headers.get('ETag'); rest = r.headers.get('X-RateLimit-Remaining')
                    if p in etags and new != etags[p]: wake('poll:' + p.split('/')[-1].split('?')[0])
                    etags[p] = new
                    if rest: STATE.status['rest'] = int(rest)
            except urllib.error.HTTPError as e:
                if e.code != 304:  # 304 = unverändert, also erreichbar
                    rest = e.headers.get('X-RateLimit-Remaining')
                    fehler = 'Ratenlimit erreicht' if e.code in (403, 429) and rest == '0' else 'Anmeldung abgelehnt (HTTP %d)' % e.code if e.code in (401, 403) else 'HTTP %d' % e.code
                    log('Poll', p, fehler)
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                fehler = 'Netz: ' + type(getattr(e, 'reason', e)).__name__; log('Poll Netz', e)
        t = now_iso()
        if fehler: STATE.set_status(api_ok=False, api_fehler=fehler, api_fehler_at=t, poll_at=t)
        else: STATE.set_status(api_ok=True, api_at=t, api_fehler=None, poll_at=t)
        time.sleep(POLL_S)

# ---------------- Zugang ----------------
def cookie_value():  # vom Schlüssel abgeleitet; Schlüsselwechsel macht alle Sitzungen ungültig
    return hmac.new(ACCESS_KEY.encode(), b'dr-live-session-v1', hashlib.sha256).hexdigest()

LOGIN = '''<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>D | R Live · Zugang</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(160deg,#3a3d44,#16171b);color:#eef0f3;font:16px/1.4 -apple-system,system-ui,sans-serif}
form{width:min(92vw,340px);padding:22px;border-radius:22px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}
h1{margin:0 0 14px;font-size:24px}input,button{width:100%;box-sizing:border-box;font:inherit;border-radius:14px;padding:12px 14px;border:1px solid rgba(255,255,255,.2)}
input{background:rgba(0,0,0,.25);color:inherit;margin-bottom:10px}button{background:#eef0f3;color:#16171b;font-weight:700;border:0}p{color:#f0a45a;min-height:1.2em;margin:8px 0 0}
</style></head><body><form method="post" action="/login"><h1>D | R Live</h1><label for="k">Zugangsschlüssel</label>
<input id="k" name="key" type="password" autocomplete="current-password" required><button>Öffnen</button><p>%s</p></form></body></html>'''

# ---------------- Seite ----------------
def page():
    r = lambda n: open(os.path.join(APP, n), encoding='utf-8').read()
    s = r('shell.html').replace('/*CSS*/', r('theme.css'))
    with STATE.lock: body = STATE.body.decode() if STATE.body else ''
    if not body:
        try: body = r('life.json')
        except OSError: body = '{}'
    s = s.replace('/*DATA*/', body.replace('<', '\\u003c'))
    s = s.replace('<script src="app.js"></script>', '<script>\n' + r('app.js') + '</script>')
    return s.replace('<head>', '<head>\n<meta name="drlive-sse" content="/events">', 1).encode()

SEC = {'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
       'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'",
       'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
       **({} if LOCAL else {'Strict-Transport-Security': 'max-age=31536000'})}

class H(BaseHTTPRequestHandler):
    server_version = 'dr-live'
    sys_version = ''
    timeout = 30  # langsame oder stumme Verbindungen belegen keinen Thread auf Dauer
    def log_message(self, fmt, *a): pass

    def send(self, code, body=b'', ctype='text/plain; charset=utf-8', extra=None):
        self.send_response(code)
        for k, v in {**SEC, 'Content-Type': ctype, 'Content-Length': str(len(body)), 'Cache-Control': 'no-store', **(extra or {})}.items(): self.send_header(k, v)
        self.end_headers()
        if self.command != 'HEAD': self.wfile.write(body)

    def authed(self):
        if LOCAL and not ACCESS_KEY: return True
        try: c = http.cookies.SimpleCookie(self.headers.get('Cookie', ''))
        except http.cookies.CookieError: return False
        return COOKIE in c and gleich(c[COOKIE].value, cookie_value())

    def do_HEAD(self): self.do_GET()

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == '/health':
            with STATE.lock: daten, st = STATE.data is not None, dict(STATE.status)
            ok = daten and st['ok'] is not False and st['api_ok'] is not False
            out = {'ok': ok, 'daten': daten, 'stand': st['at'], 'sammler': st['ok'], 'sync_at': st.get('sync_at'), 'github_api': st['api_ok'],
                   'api_at': st['api_at'], 'poll': st['poll'], 'webhook': st['webhook'], 'webhook_at': st['webhook_at'], 'sse_clients': len(STATE.clients)}
            return self.send(200 if ok else 503, json.dumps(out).encode(), 'application/json', {'Cache-Control': 'no-store'})
        if path == '/login': return self.send(200, LOGIN.replace('%s', '').encode(), 'text/html; charset=utf-8')
        if not self.authed():
            return self.send(303, b'', extra={'Location': '/login'}) if path == '/' else self.send(401, b'Zugang erforderlich')
        if path == '/': return self.send(200, page(), 'text/html; charset=utf-8')
        if path == '/life.json':
            with STATE.lock: body, sig = STATE.body, STATE.sig
            if not body: return self.send(503, b'Noch keine Daten')
            if self.headers.get('If-None-Match') == f'"{sig}"': return self.send(304)
            return self.send(200, body, 'application/json; charset=utf-8', {'ETag': f'"{sig}"'})
        if path == '/events': return self.events()
        self.send(404, b'Nicht gefunden')

    def do_POST(self):
        path = urllib.parse.urlsplit(self.path).path
        if path not in MAX_BODY: return self.send(404, b'Nicht gefunden')
        n = self.headers.get('Content-Length') or '0'
        if not (n.isascii() and n.isdigit() and len(n) < 12): return self.send(400, b'Content-Length ungueltig')
        n = int(n)
        if n > MAX_BODY[path]: return self.send(413, b'Zu gross')
        body = self.rfile.read(n)
        if path == '/login':
            key = urllib.parse.parse_qs(body.decode('utf-8', 'replace')).get('key', [''])[0]
            if ACCESS_KEY and gleich(key, ACCESS_KEY):
                secure = '' if LOCAL else '; Secure'
                return self.send(303, b'', extra={'Location': '/', 'Set-Cookie': f'{COOKIE}={cookie_value()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000{secure}'})
            time.sleep(1)  # bremst Raten
            return self.send(401, LOGIN.replace('%s', 'Schlüssel stimmt nicht.').encode(), 'text/html; charset=utf-8')
        if path == '/webhook':
            if not WEBHOOK_SECRET: return self.send(404, b'Webhook aus')
            want = 'sha256=' + hmac.new(WEBHOOK_SECRET, body, hashlib.sha256).hexdigest()
            if not gleich(self.headers.get('X-Hub-Signature-256', ''), want): return self.send(401, b'Signatur ungueltig')
            ev = self.headers.get('X-GitHub-Event', '')
            STATE.set_status(webhook_at=now_iso(), webhook_event=ev[:40])
            if ev in RELEVANT: wake('webhook:' + ev)
            return self.send(202 if ev in RELEVANT else 200, b'ok')

    def events(self):
        with STATE.lock:
            if len(STATE.clients) >= MAX_CLIENTS: return self.send(503, b'Zu viele Verbindungen')
            q = queue.Queue(maxsize=50); STATE.clients.add(q)
            first = STATE.body.decode() if STATE.body else None
            st = json.dumps(STATE.status)
        try:
            self.send_response(200)
            for k, v in {**SEC, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', 'Connection': 'keep-alive'}.items(): self.send_header(k, v)
            self.end_headers()
            self.wfile.write(b'retry: 4000\n\n')
            if first: self.wfile.write(f'event: life\ndata: {first}\n\n'.encode())
            self.wfile.write(f'event: status\ndata: {st}\n\n'.encode()); self.wfile.flush()
            while True:
                try: msg = q.get(timeout=20)
                except queue.Empty: msg = b': hb\n\n'   # hält Proxys offen, Client erkennt Abbruch
                self.wfile.write(msg); self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            with STATE.lock: STATE.clients.discard(q)

def main():
    if not ACCESS_KEY and not LOCAL:
        sys.exit('DRLIVE_ACCESS_KEY fehlt. Für einen Test nur auf diesem Rechner: DRLIVE_LOCAL=1')
    if not LOCAL and len(ACCESS_KEY) < MIN_KEY:
        sys.exit(f'DRLIVE_ACCESS_KEY ist zu kurz: mindestens {MIN_KEY} Zeichen')
    host = '127.0.0.1' if LOCAL else '0.0.0.0'
    port = int(os.environ.get('PORT', 8787))
    for f in (collector, poller): threading.Thread(target=f, daemon=True).start()
    wake('start')
    srv = ThreadingHTTPServer((host, port), H); srv.daemon_threads = True
    log(f'D | R Live auf http://{host}:{port} · Repo {REPO} · Webhook {"an" if WEBHOOK_SECRET else "aus"} · Poll {POLL_S:.0f}s · Zeitplan {FULL_S:.0f}s')
    srv.serve_forever()

if __name__ == '__main__':
    main()
