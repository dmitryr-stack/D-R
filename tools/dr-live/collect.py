# D | R Live: einziger Sammler aller Zustände. Liest nur (GitHub REST über `gh api`, Tool-Registry, Bericht vom 31.12.)
# und schreibt life.json: Live-Kacheln und das Komponentenmodell für die Stack-Karte. Kein Aufruf eines Sprachmodells.
# Aufruf: python3 -I collect.py   → life.json im selben Ordner (nicht eingecheckt)
import json, subprocess, datetime as dt, re, base64, os, collections, time
from concurrent.futures import ThreadPoolExecutor
T0 = time.time()

REPO, BR = 'dmitryr-stack/D-R', os.environ.get('DRLIVE_BRANCH', 'main')
G = 'https://github.com/' + REPO
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('DRLIVE_OUT') or os.path.join(HERE, 'life.json')
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
NOWS = NOW.strftime('%Y-%m-%dT%H:%M:%SZ')

CACHE, CALLS = {}, [0]
import urllib.error, urllib.parse
TOKEN = os.environ.get('DRLIVE_GH_TOKEN')  # Server: nur lesendes Token aus der Umgebung; sonst die angemeldete gh-CLI
def _get_token(path):
    import urllib.request, urllib.error
    url = path if path.startswith('https://') else 'https://api.github.com/' + path.lstrip('/')
    for attempt in range(3):
        req = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/vnd.github+json',
                                                   'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'dr-live'})
        CALLS[0] += 1
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
                return json.loads(body) if body[:1] in (b'{', b'[') else body.decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code < 500: raise SystemExit(f'GET {path}: HTTP {e.code}')
        except (urllib.error.URLError, TimeoutError) as e:
            last = e
        time.sleep(1 + attempt)
    raise SystemExit(f'GET {path}: Netzwerkfehler')
def job_log(job_id):
    """Job-Log mit Token: GitHub leitet auf einen Speicher-Link um, der ohne Authorization-Header geladen wird. Ohne Token: gh-CLI."""
    import urllib.request
    if not TOKEN:
        try: return subprocess.run(['gh', 'api', f'repos/{REPO}/actions/jobs/{job_id}/logs'], capture_output=True, text=True, timeout=60).stdout
        except (OSError, subprocess.TimeoutExpired): return ''
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k): return None
    req = urllib.request.Request(f'https://api.github.com/repos/{REPO}/actions/jobs/{job_id}/logs',
                                 headers={'Authorization': 'Bearer ' + TOKEN, 'User-Agent': 'dr-live', 'Accept': 'application/vnd.github+json'})
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=60) as r:  # manche Netze liefern das Log direkt
            return r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        loc = e.headers.get('Location') if e.code in (301, 302, 303, 307, 308) else None
    if not loc or not loc.startswith('https://'): return ''
    with urllib.request.urlopen(urllib.request.Request(loc, headers={'User-Agent': 'dr-live'}), timeout=60) as r:
        return r.read().decode('utf-8', 'replace')
def _get(path):
    if TOKEN: return _get_token(path)
    for attempt in range(3):  # kurze Wiederholung bei 5xx/Netz, sonst ehrlich abbrechen
        r = subprocess.run(['gh', 'api', path], capture_output=True, text=True, timeout=60)
        CALLS[0] += 1
        if not r.returncode:
            return json.loads(r.stdout)
        if not re.search(r'HTTP 5\d\d|timeout|connection', r.stderr, re.I):
            break
        time.sleep(1 + attempt)
    raise SystemExit('gh api ' + path + ': ' + r.stderr.strip())
def api(path):
    if path not in CACHE:
        CACHE[path] = _get(path)
    return CACHE[path]
def prefetch(paths, soft=False):
    """Lädt viele Pfade parallel in den Cache (8 gleichzeitig). soft: Fehler einzelner Pfade ignorieren."""
    todo = [p for p in dict.fromkeys(paths) if p not in CACHE]
    def one(p):
        try:
            return p, _get(p)
        except SystemExit:
            if soft: return p, None
            raise
    with ThreadPoolExecutor(8) as ex:
        for p, v in ex.map(one, todo):
            if v is not None: CACHE[p] = v

iso = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
mins = lambda a, b: round((iso(b) - iso(a)).total_seconds() / 60, 1)
de = lambda x: f'{x:.1f}'.replace('.', ',')
day = lambda s: iso(s).strftime('%d.%m.')
NAMES = {'D | R quality checks': 'Quality checks', 'D | R isolated browser QA': 'Browser-QA', 'D | R free AI team': 'Free AI Team',
         'D | R Gemini Free Tier check': 'Gemini-Check', 'D | R Nemotron Ultra free check': 'Nemotron-Check',
         'D | R free AI API check': 'OpenRouter-Check', 'One-time D-R v188 source import': 'v188-Import'}
short = lambda n: NAMES.get(n, n)
STATE = lambda c: 'ok' if c == 'success' else ('fail' if c in ('failure', 'timed_out', 'startup_failure') else 'wait')

DAYS = 14
SINCE = (NOW - dt.timedelta(days=DAYS - 1)).strftime('%Y-%m-%d')
prefetch([f'repos/{REPO}', f'repos/{REPO}/actions/runs?per_page=100', f'repos/{REPO}/actions/workflows',
          f'repos/{REPO}/commits?sha={BR}&per_page=100', f'repos/{REPO}/pulls?state=open&per_page=50',
          f'repos/{REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=3', f'repos/{REPO}/releases?per_page=5',
          f'repos/{REPO}/tags?per_page=5', f'repos/{REPO}/git/trees/{BR}?recursive=1', f'repos/{REPO}/branches?per_page=100',
          f'repos/{REPO}/actions/runs?per_page=100&created=%3E%3D{SINCE}', f'repos/{REPO}/actions/runs?per_page=100&page=2&created=%3E%3D{SINCE}',
          f'repos/{REPO}/pulls?state=all&sort=created&direction=desc&per_page=100',
          f'repos/{REPO}/commits?sha={BR}&path=AGENTS.md&per_page=1', f'repos/{REPO}/commits?sha={BR}&path=docs/rc210-mobile-tab-architecture.md&per_page=1'])
prefetch([f'repos/{REPO}/contents/engineering-team/TOOL-REGISTRY.json?ref={BR}', f'repos/{REPO}/contents/.github/workflows/quality.yml?ref={BR}',
          f'repos/{REPO}/contents/dist/sw.js?ref={BR}', f'repos/{REPO}/contents/dist/assets/project-admin.js?ref={BR}',
          f'repos/{REPO}/commits?sha={BR}&path=engineering-team&per_page=1'], soft=True)
repo = api(f'repos/{REPO}')
runs = api(f'repos/{REPO}/actions/runs?per_page=100')['workflow_runs']
done = [r for r in runs if r['status'] == 'completed']
running = [r for r in runs if r['status'] != 'completed']
wfs = [w for w in api(f'repos/{REPO}/actions/workflows')['workflows'] if w['state'] == 'active']
prefetch([f'repos/{REPO}/actions/workflows/{w["id"]}/runs?per_page=1' for w in wfs])
last = {}
for w in wfs:
    rs = api(f'repos/{REPO}/actions/workflows/{w["id"]}/runs?per_page=1')
    last[w['id']] = (rs['workflow_runs'] or [None])[0], rs['total_count']
commits = api(f'repos/{REPO}/commits?sha={BR}&per_page=100')
prs = api(f'repos/{REPO}/pulls?state=open&per_page=50')
closed = api(f'repos/{REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=3')
releases = api(f'repos/{REPO}/releases?per_page=5')
tags = api(f'repos/{REPO}/tags?per_page=5')
blobs = [t for t in api(f'repos/{REPO}/git/trees/{BR}?recursive=1')['tree'] if t['type'] == 'blob']
tree = [t['path'] for t in blobs]
SIZE = {t['path']: t.get('size', 0) for t in blobs}
try:
    reg = json.loads(base64.b64decode(CACHE[f'repos/{REPO}/contents/engineering-team/TOOL-REGISTRY.json?ref={BR}']['content']))
    tools = len(reg.get('tools', reg) if isinstance(reg, dict) else reg)
except (KeyError, ValueError):
    reg, tools = {}, None
branches = api(f'repos/{REPO}/branches?per_page=100').copy()
page = 2
while len(branches) == (page - 1) * 100:
    branches.extend(api(f'repos/{REPO}/branches?per_page=100&page={page}'))
    page += 1
# Läufe der letzten 14 Tage (bis 200) für Trends und Tagesverlauf
_p1 = api(f'repos/{REPO}/actions/runs?per_page=100&created=%3E%3D{SINCE}')
_pages = range(2, min(6, -(-_p1['total_count'] // 100)) + 1)  # alle Läufe der 14 Tage, höchstens 500
prefetch([f'repos/{REPO}/actions/runs?per_page=100&page={n}&created=%3E%3D{SINCE}' for n in _pages])
recent = _p1['workflow_runs'] + [r_ for n in _pages for r_ in api(f'repos/{REPO}/actions/runs?per_page=100&page={n}&created=%3E%3D{SINCE}')['workflow_runs']]
# Zweite Welle parallel: PR-Details, Reviews, Checks, Case-Commits, Jobs roter Läufe, RC-Zweige
CASE_DIRS = ['schwaketenbad', 'bodensee-therme', 'belegungsplan', 'the-salon', 'freshbites', 'dance4you']
RC = sorted([b for b in branches if re.fullmatch(r'dot/dr-rc\d+', b['name'])], key=lambda b: int(re.sub(r'\D', '', b['name'])), reverse=True)[:3]
prefetch([f"repos/{REPO}/pulls/{p['number']}" for p in prs] + [f"repos/{REPO}/pulls/{p['number']}/reviews" for p in prs]
         + [f"repos/{REPO}/commits/{p['head']['sha']}/check-runs?per_page=100" for p in prs]
         + [f'repos/{REPO}/commits?sha={BR}&path=dist/{d}&per_page=1' for d in CASE_DIRS]
         + [f"repos/{REPO}/commits/{b['commit']['sha']}" for b in RC])
FAIL_JOBS = {}
def fail_cause(run):
    """Erster rote Job und Schritt eines Laufs (nur GitHub-Daten)."""
    if run['id'] not in FAIL_JOBS:
        try:
            jobs = api(f"repos/{REPO}/actions/runs/{run['id']}/jobs")['jobs']
        except SystemExit:
            jobs = []
        job = next((j for j in jobs if j.get('conclusion') in ('failure', 'timed_out')), None)
        step = next((s_['name'] for s_ in (job or {}).get('steps', []) if s_.get('conclusion') in ('failure', 'timed_out')), None) if job else None
        FAIL_JOBS[run['id']] = (job, step)
    return FAIL_JOBS[run['id']]

# ---------- Workflows: jeweils der letzte Lauf ----------
prefetch([f"repos/{REPO}/actions/runs/{r_['id']}/jobs" for r_, _ in last.values() if r_ and r_['status'] == 'completed' and STATE(r_['conclusion']) == 'fail'], soft=True)
wf_items = []
# GitHub führt Workflows weiter, deren Datei nirgends mehr liegt. Solche Reste zählen nicht mit: die Datei muss im
# Arbeitszweig oder im Zweig des letzten Laufs stehen. Nur ein klares 404 zählt als „weg“, kein Netzfehler.
def wf_da(w):
    r = last[w['id']][0]
    if w['path'] in tree or not r: return True
    try: api(f"repos/{REPO}/contents/{w['path']}?ref={urllib.parse.quote(r['head_branch'] or BR, safe='')}")
    except SystemExit as e: return 'HTTP 404' not in str(e)
    return True
with ThreadPoolExecutor(6) as ex: wfs = [w for w, da in zip(wfs, ex.map(wf_da, wfs)) if da]
# Maßgeblich ist der Arbeitszweig: ein roter PR steht bei den PRs und macht den Workflow nicht rot.
# Workflows, die auf dem Arbeitszweig nie liefen (manuelle Prüfungen), zählen mit ihrem letzten Lauf.
_all = sorted({r_['id']: r_ for r_ in runs + recent}.values(), key=lambda r_: r_['created_at'], reverse=True)
def wf_runs(w):
    rs = [r_ for r_ in _all if r_['workflow_id'] == w['id']]
    return [r_ for r_ in rs if r_['head_branch'] == BR] or rs
for w in sorted(wfs, key=lambda w: -(last[w['id']][1])):
    r, total = last[w['id']]
    eigene = wf_runs(w)
    if eigene: r = eigene[0]
    if not r:
        wf_items.append({'name': short(w['name']), 'info': 'Noch nie gelaufen', 'status': 'wait', 'at': NOWS, 'url': G + '/actions'}); continue
    # Ein laufender Workflow ist kein Problem: es gilt sein letztes Ergebnis, ohne Ergebnis der neutrale Stand „läuft“.
    jetzt = r['status'] != 'completed'
    if jetzt: r = next((x for x in eigene if x['status'] == 'completed'), r)
    s = STATE(r['conclusion']) if r['status'] == 'completed' else 'run'
    item = {'name': short(w['name']), 'info': f"{de(mins(r['run_started_at'], r['updated_at']))} min · {r['head_branch']} · {total} {'Lauf' if total == 1 else 'Läufe'}",
            'status': s, 'at': r['updated_at'], 'url': r['html_url']}
    if jetzt: item['wert'] = 'läuft'; item['info'] = 'Läuft gerade · letztes Ergebnis: ' + item['info'] if s != 'run' else 'Läuft gerade · noch kein Ergebnis'
    if s == 'fail':
        job, step = fail_cause(r)
        att = r.get('run_attempt') or 1
        item['ursache'] = (f'Schritt „{step}“ rot' if step else (f'Job „{job["name"]}“ rot' if job else 'Ursache unbekannt')) + f' · Versuch {att}'
        item['info'] = item['ursache'] + ' · ' + item['info']
        if job: item['url'] = job['html_url']  # direkt zum Log des roten Jobs
    wf_items.append(item)
green_wf = sum(i['status'] == 'ok' for i in wf_items)
red_wf = [i for i in wf_items if i['status'] == 'fail']

# ---------- Verlauf (letzte 24 abgeschlossene Läufe, älteste zuerst) ----------
v24 = list(reversed(done[:24]))
verlauf = [{'s': 'ok' if r['conclusion'] == 'success' else 'fail', 'm': mins(r['run_started_at'], r['updated_at']), 't': r['updated_at'], 'n': short(r['name'])} for r in v24]

# ---------- Trends (14 Tage) und Tagesstand je Knoten ----------
TAGE = [(NOW - dt.timedelta(days=DAYS - 1 - i)).strftime('%Y-%m-%d') for i in range(DAYS)]
dkey = lambda s_: s_[:10]
rec_done = [r_ for r_ in recent if r_['status'] == 'completed']
t_runs = [sum(dkey(r_['created_at']) == d for r_ in rec_done) for d in TAGE]
t_red = [sum(dkey(r_['created_at']) == d and STATE(r_['conclusion']) == 'fail' for r_ in rec_done) for d in TAGE]
t_commits = [sum(dkey(c['commit']['author']['date']) == d for c in commits) for d in TAGE]
all_prs = api(f'repos/{REPO}/pulls?state=all&sort=created&direction=desc&per_page=100')
t_prs = [sum(dkey(p['created_at']) == d for p in all_prs) + sum(dkey(p.get('closed_at') or 'x') == d for p in all_prs) for d in TAGE]
AI_WF = {'Free AI Team', 'Gemini-Check', 'OpenRouter-Check', 'Nemotron-Check'}
by_wf = collections.defaultdict(list)
for r_ in rec_done:
    by_wf[short(r_['name'])].append(r_)
older = {short(w['name']): last[w['id']][0] for w in wfs if last[w['id']][0]}
tage = []
for d in TAGE:
    end = d + 'T23:59:59Z'
    st = {}
    for w in wfs:
        n = short(w['name'])
        cand = [r_ for r_ in by_wf.get(n, []) if r_['created_at'] <= end]
        cand = [r_ for r_ in cand if r_['head_branch'] == BR] or cand
        if cand:
            st[n] = STATE(max(cand, key=lambda r_: r_['created_at'])['conclusion'])
        elif older.get(n) and older[n]['created_at'] <= end:
            st[n] = STATE(older[n]['conclusion'])
    rot = sorted(n for n, v in st.items() if v == 'fail')
    tage.append({'d': d, 'rot': rot, 'commits': t_commits[TAGE.index(d)], 'laeufe': t_runs[TAGE.index(d)],
                 's': {'actions': 'fail' if rot else 'ok', 'ai': 'fail' if any(n in AI_WF for n in rot) else 'ok',
                       'kit': st.get('Quality checks', 'wait'), 'github': 'ok'}})

# ---------- Commits ----------
def who(c):
    a = (c['commit']['author'] or {}).get('name', '')
    return 'Claude' if a in ('Claude', 'Claude Code') else 'Owner'
cm_items = [{'name': c['commit']['message'].split('\n')[0], 'info': c['sha'][:7] + ' · ' + who(c), 'wert': who(c), 'status': 'ok',
             'at': c['commit']['author']['date'], 'url': c['html_url']} for c in commits[:5]]
claude_commits = [c for c in commits if who(c) == 'Claude' or 'Co-Authored-By: Claude' in c['commit']['message']]
codex = [c for c in commits if re.search(r'codex|chatgpt|openai', (c['commit']['author'] or {}).get('name', '') + c['commit']['message'], re.I)]

# ---------- Pull Requests ----------
# Wie GitHub Mobile: Umfang der Änderung und Stand des Reviews je offenem PR.
REVIEW = {'APPROVED': 'freigegeben', 'CHANGES_REQUESTED': 'Änderungen gewünscht', 'COMMENTED': 'kommentiert'}
def checks(p):
    """Je Check-Name der jüngste Lauf auf dem PR-Kopf: (grün, rot, laufend)."""
    try:
        cr = api(f"repos/{REPO}/commits/{p['head']['sha']}/check-runs?per_page=100")['check_runs']
    except SystemExit:
        return None
    latest = {}
    for c in sorted(cr, key=lambda c: c.get('completed_at') or c.get('started_at') or ''):
        latest[c['name']] = c
    k = collections.Counter('run' if c['status'] != 'completed' else STATE(c['conclusion']) for c in latest.values())
    return k['ok'], k['fail'], k['run'] + k['wait']
PR_STAT = collections.Counter()
def pr_item(p):
    d = api(f"repos/{REPO}/pulls/{p['number']}")
    rv = [x for x in api(f"repos/{REPO}/pulls/{p['number']}/reviews") if x.get('state') in REVIEW]
    review = REVIEW[rv[-1]['state']] if rv else 'kein Review'
    ck = checks(p)
    idle = (NOW - iso(p['updated_at'])).days
    red = bool(ck and ck[1])
    ready = not p.get('draft') and not red and d.get('mergeable') is not False and ck is not None and not ck[2]
    ruht = idle > 7
    if red: tag, st = 'Checks rot', 'fail'
    elif ready: tag, st = 'bereit', 'ok'
    elif d.get('mergeable') is False: tag, st = 'Konflikt', 'wait'
    elif p.get('draft'): tag, st = 'Entwurf', 'off'  # Entwurf ist kein Problem: neutral, nicht gelb
    elif ruht: tag, st = f'ruht {idle} T', 'wait'
    elif ck and ck[2]: tag, st = 'Checks laufen', 'run'
    else: tag, st = 'offen', 'wait'
    PR_STAT['Konflikt'] += tag == 'Konflikt'
    PR_STAT['Bereit'] += ready; PR_STAT['Rot'] += red; PR_STAT['Ruht'] += ruht and not red; PR_STAT[review] += 1
    ck_txt = (f'Checks {ck[0]}/{sum(ck)} grün' if ck and sum(ck) else 'keine Checks') if ck is not None else 'Checks unbekannt'
    merge = {'clean': 'mergebar', 'dirty': 'Konflikt', 'blocked': 'blockiert', 'behind': 'veraltet'}.get(d.get('mergeable_state'), '')
    info = ' · '.join(x for x in [ck_txt, merge, review, f"+{d['additions']} −{d['deletions']}", f"{d['changed_files']} Dateien",
                                  'Entwurf' if p.get('draft') else '', f'ruht {idle} T' if ruht else ''] if x)
    # Rang: rot zuerst, dann bereit (Handlung möglich), dann offen, ruhend zuletzt
    rank = 0 if red else 1 if tag == 'Konflikt' else 2 if ready else 4 if ruht or p.get('draft') else 3
    return {'name': f"#{p['number']} {p['title']}", 'info': info, 'wert': tag, 'status': st, 'at': p['updated_at'], 'url': p['html_url'], '_r': rank}
pr_items = sorted((pr_item(p) for p in prs), key=lambda x: (x['_r'], -iso(x['at']).timestamp()))
for x in pr_items: x.pop('_r')
reviews = PR_STAT
closed_items = []
for p in closed:
    m = bool(p.get('merged_at'))
    closed_items.append({'name': f"#{p['number']} {p['title']}", 'info': p['head']['ref'] + (' · zusammengeführt' if m else ' · ohne Merge geschlossen'),
                     'wert': 'merged' if m else 'zu', 'status': 'ok', 'at': p['merged_at'] or p['closed_at'], 'url': p['html_url']})
pr_items += sorted(closed_items, key=lambda x: x['at'], reverse=True)
if not releases:
    pr_items.append({'name': 'Keine Releases', 'info': f'{len(tags)} Tags, 0 Releases auf GitHub', 'status': 'off', 'at': NOWS, 'url': G + '/releases'})

# ---------- Fehler: je Workflow der jüngste Fehlschlag; offen, solange der letzte Lauf dieses Workflows rot ist ----------
latest_wf = {short(w['name']): i for w, i in zip(sorted(wfs, key=lambda w: -(last[w['id']][1])), wf_items)}
seen, err_items = set(), []
for r in done:
    n = short(r['name'])
    if STATE(r['conclusion']) != 'fail' or n in seen:
        continue
    seen.add(n)
    open_ = latest_wf.get(n, {}).get('status') == 'fail'
    err_items.append({'name': n, 'info': r['head_branch'] + ('' if open_ else ' · danach grün'),
                      'wert': 'rot' if open_ else 'behoben', 'status': 'fail' if open_ else 'ok', 'at': r['updated_at'], 'url': r['html_url']})
for i in red_wf:
    if i['name'] not in seen:
        err_items.append({**i, 'wert': 'rot', 'info': i['info'].split(' · ')[1]})
err_items.sort(key=lambda x: (x['status'] == 'fail', x['at']), reverse=True)
if not err_items:
    err_items = [{'name': 'Keine Fehler', 'info': 'In den letzten 100 Läufen', 'status': 'ok', 'at': NOWS, 'url': G + '/actions'}]

# ---------- Kopf ----------
main_runs = [r for r in done if r['head_branch'] == BR]
main_ok = main_runs and STATE(main_runs[0]['conclusion']) == 'ok'
titel = f'{green_wf} von {len(wf_items)} Workflows grün'
text = (f"{BR} {'grün' if main_ok else 'rot'}, letzter Lauf {day(main_runs[0]['updated_at']) if main_runs else '–'} " + (iso(main_runs[0]['updated_at']).strftime('%H:%M') + ' UTC. ' if main_runs else '. ')
        + ('Rot: ' + ', '.join(f"{i['name']} ({day(i['at'])})" for i in red_wf) + '.' if red_wf else 'Keine roten Workflows.')
        + (f" Läuft gerade: {len(running)}." if running else ''))

# ---------- Stack ----------
# Quality-Lauf genau für den aktuellen Commit von BR (nicht der letzte Lauf irgendeines Zweigs)
_qwf = next((w for w in wfs if w['path'].endswith('quality.yml')), None)
_qb = f"repos/{REPO}/actions/workflows/{_qwf['id']}/runs?branch={urllib.parse.quote(BR, safe='')}&status=completed&per_page=1" if _qwf else None
HEAD_FULL = commits[0]['sha'] if commits else ''
quality = ((api(_qb + '&head_sha=' + HEAD_FULL)['workflow_runs'] or [None])[0] if _qb and HEAD_FULL else None)
Q_HEAD = bool(quality)
if not quality and _qb: quality = (api(_qb)['workflow_runs'] or [None])[0]  # Head-Lauf läuft noch: letzter abgeschlossener Lauf von BR
Q_NOTE = (f" · Quality-Lauf für Head {HEAD_FULL[:7]}" if Q_HEAD else ' · Quality-Lauf für älteren Commit, Head noch ohne Ergebnis') if quality else ' · Kein Quality-Lauf auf ' + BR
q_ok = bool(quality) and STATE(quality['conclusion']) == 'ok'
st15 = all('engineering-team/' + f in tree for f in ('SOURCES.json', 'WORKFLOW.md', 'tests/test_stack15_integration.py'))
ST15_OK = st15 and Q_HEAD and q_ok
def wf(name):
    return next((i for i in wf_items if i['name'] == name), None)
# Nemotron Ultra: grün nur mit bestätigter API-Antwort (Zeile DR_ULTRA_RESULT im Log), nicht nach der Farbe des Workflows
ULTRA_IT, ULTRA = wf('Nemotron-Check'), None
_m = re.search(r'/runs/(\d+)', (ULTRA_IT or {}).get('url', ''))
if _m:
    try:
        for _j in api(f'repos/{REPO}/actions/runs/{_m.group(1)}/jobs')['jobs']:
            _r = re.search(r'DR_ULTRA_RESULT (\{.*\})', job_log(_j['id']) or '')
            if _r: ULTRA = json.loads(_r.group(1)); break
    except (SystemExit, ValueError):
        ULTRA = None
ULTRA_OK = bool(ULTRA) and ULTRA.get('status') == 'PASS' and (ULTRA.get('output_tokens') or 0) > 0
ULTRA_ST = 'ok' if ULTRA_OK else 'fail' if ULTRA and ULTRA.get('status') == 'FAIL' else 'none'
ULTRA_TXT = (f"API antwortet · {ULTRA['output_tokens']} Token in {ULTRA.get('seconds', '?')} s · Kosten {ULTRA.get('cost_usd', '?')} USD" if ULTRA_OK else
             f"API-Fehler HTTP {ULTRA.get('http_status', '?')} · {ULTRA.get('reason', 'ohne Grund')}" if ULTRA_ST == 'fail' else 'Keine bestätigte API-Antwort im letzten Lauf')
ULTRA_ITEM = dict(ULTRA_IT, status=ULTRA_ST, ursache=ULTRA_TXT) if ULTRA_IT else None
# ---------- Bericht: Handoff-Schnappschuss von Dot (manuell, kein Live-Wert) ----------
REP_AT, REP = '2026-12-31T01:00:00Z', 'Bericht 31.12.'
def rep(name, s, wert, info):
    return {'name': name, 'info': f'{REP}: {info}', 'wert': wert, 'status': s, 'at': REP_AT, 'quelle': 'bericht'}

def browser_evidence():
    if not Q_HEAD: return None
    try:
        jobs = api(f"repos/{REPO}/actions/runs/{quality['id']}/jobs")['jobs']
    except SystemExit:
        return None
    results = {j['name']: j.get('conclusion') for j in jobs}
    pair = [results.get(k) for k in ('browser', 'webkit-phone')]
    if not all(pair) or 'skipped' in pair: return None
    return {'name': 'Browser-QA', 'info': HEAD_FULL[:7], 'url': quality['html_url'],
            'at': quality['updated_at'], 'status': 'ok' if pair == ['success', 'success'] else 'fail'}
qa_item = browser_evidence()
def beleg(name, item, what):
    """Zeile mit Beleg aus einem Workflow-Lauf."""
    if not item: return {'name': name, 'info': f'{what} · kein Lauf gefunden', 'status': 'wait', 'at': NOWS, 'url': G + '/actions'}
    return {'name': name, 'info': f"Beleg: {item['name']} · {item.get('ursache') or item['info'].split(' · ')[0]}", 'wert': {'ok': 'läuft', 'fail': 'Fehler'}.get(item['status'], 'läuft gerade'),
            'status': item['status'], 'at': item['at'], 'url': item['url'], 'beleg': 1}
# AI Team: jedes Mitglied mit Verbindung und belegtem Beitrag; live nur aus GitHub, sonst Bericht
ai_parts = [
    {'name': 'Claude Code', 'info': f'Beitrag: {len(claude_commits)} der letzten 100 Commits auf {BR} · PR-Arbeit in Zweigen claude/*', 'wert': 'läuft' if claude_commits else 'offen',
     'status': 'ok' if claude_commits else 'wait', 'at': claude_commits[0]['commit']['author']['date'] if claude_commits else NOWS,
     'url': claude_commits[0]['html_url'] if claude_commits else G, 'beleg': 1},
    rep('Codex', 'ok', 'Bericht', f'Code, Tests und Architektur; Commits ohne Codex-Kennung ({len(codex)} Treffer)'),
    beleg('Gemini API', wf('Gemini-Check'), 'Free Tier'),
    beleg('OpenRouter', wf('OpenRouter-Check'), 'freies Modell'),
    beleg('Nemotron Ultra', ULTRA_ITEM, 'über OpenRouter'),
    beleg('Free AI Team', wf('Free AI Team'), 'offline Plan'),
]
ai_parts += [rep('Dot / ChatGPT', 'ok', 'Bericht', 'Koordination und Abnahme; Beitrag nicht als Commit trennbar'),
             rep('Nemotron Super', 'none', 'Keine Daten', 'keine eigene Prüfung; früher geprüfter Architektur-Weg'),
             rep('Grok', 'none', 'manuell', 'manueller Reviewer für Randfälle und UX; kein automatischer Beitrag'),
             rep('Perplexity', 'wait', 'manuell', 'Quellenrecherche von Hand; keine Verbindung zu GitHub'),
             rep('Antigravity', 'fail', 'Bericht', 'früher HTTP 403, Anbindung nicht bestätigt')]
has = lambda pre: any(p.startswith(pre) for p in tree)
CASES = [('schwaketenbad', 'Schwaketenbad', 'Bad · inoffizielles Konzept', 'schwaketen'), ('bodensee-therme', 'Bodensee-Therme', 'Therme · inoffizielles Konzept', 'therme'),
         ('belegungsplan', 'Belegungsplan', 'Wochenplan für Bäder', 'plan'), ('the-salon', 'THE SALON', 'Salon-App', 'salon'),
         ('freshbites', 'Freshbites', 'Bowls und Kaffee', 'fresh'), ('dance4you', 'DANCE4YOU', 'Tanzstudio-App', 'dance')]
# ---------- Konnektoren: jede Verbindung der Tool-Registry plus die freien APIs; grün/rot nur mit GitHub-Beleg ----------
REG = [t for t in (reg.get('tools', []) if isinstance(reg, dict) else []) if isinstance(t, dict) and t.get('name')]
REG_URL = f'{G}/blob/{BR}/engineering-team/TOOL-REGISTRY.json'
conn_parts = [
    {'name': 'GitHub', 'info': f'REST-API antwortet · {BR} @ {commits[0]["sha"][:7]}', 'wert': 'läuft', 'status': 'ok', 'at': repo['pushed_at'], 'url': G, 'beleg': 1},
    beleg('OpenRouter API', wf('OpenRouter-Check'), 'freies Modell'),
    beleg('Gemini API', wf('Gemini-Check'), 'Free Tier'),
    beleg('NVIDIA Nemotron', ULTRA_ITEM, 'über OpenRouter'),
    beleg('Playwright · WebKit · axe', qa_item, 'Browser-Tests'),
]
SEEN = {'GitHub connector', 'Playwright + Chromium / WebKit + axe'}
REP_CONN = {  # Verbindung laut Bericht; Beitrag zu D | R nur, wo genannt
    'Sites': rep('Sites', 'ok', 'Bericht', 'öffentliche RC210-Version läuft; Veröffentlichung von RC211 blockiert'),
    'Figma / Context7': rep('Figma / Context7', 'off', 'installiert', 'Konten lesbar, Beitrag zu D | R nicht belegt'),
    'Google Drive': rep('Google Drive', 'ok', 'Bericht', 'Wiki-Revisionen lesbar; keine Live-Synchronisierung mit GitHub'),
}
EXTRA_CONN = [
    rep('Supabase', 'wait', 'inaktiv', 'Anmeldung geht, Projekt inaktiv; kein Backend-Abgleich'),
    rep('Vercel', 'wait', 'nicht verknüpft', 'Konto da, alte Vorschau ohne Git-Verknüpfung'),
    rep('Notion', 'off', 'installiert', 'Konto lesbar, Beitrag zu D | R nicht belegt'),
    rep('Lovable', 'off', 'installiert', 'Konto lesbar, Beitrag zu D | R nicht belegt'),
    rep('AppDeploy', 'off', 'installiert', 'Konto lesbar, Beitrag zu D | R nicht belegt'),
    rep('Canva', 'off', 'installiert', 'Design-Werkzeug, nicht Teil von Live'),
    rep('Runway', 'off', 'installiert', 'Medien-Werkzeug, nicht Teil von Live'),
]
MODE = {'active': ('Verbunden laut Registry · über GitHub nicht prüfbar', 'nicht prüfbar', 'wait'), 'active-local-pilot': ('Lokaler Pilot · kein CI-Beleg', 'Pilot', 'wait'),
        'evaluated': ('Geprüft, nicht eingebunden', 'aus', 'off'), 'available-reference': ('Nur als Referenz, nicht eingebunden', 'aus', 'off'),
        'not-connected': ('Laut Registry bewusst nicht verbunden', 'aus', 'off')}
for t in REG:
    if t['name'] in SEEN or t.get('mode') == 'applied': continue
    info, wert, s = MODE.get(t.get('mode'), (t.get('mode') or 'ohne Angabe', 'offen', 'wait'))
    nm = t['name'].replace(' connector', '').replace(' / internal engineering roles', '').split(' / separate')[0]
    if nm == 'Codex': continue  # Codex steht im AI Team
    conn_parts.append(dict(REP_CONN[nm], url=REG_URL) if nm in REP_CONN else {'name': nm, 'info': info, 'wert': wert, 'status': s, 'at': NOWS, 'url': REG_URL})
conn_parts += EXTRA_CONN
methods = [t['name'] for t in REG if t.get('mode') == 'applied']
off = [t['name'].split(' / ')[0] for t in REG if t.get('mode') == 'not-connected']
if methods:
    conn_parts.append({'name': f'{len(methods)} Methoden', 'info': f"Nur Regeln, keine Laufzeit · geprüft von Quality checks {'grün' if q_ok else 'rot'}", 'wert': 'läuft' if q_ok else 'Fehler',
                       'status': 'ok' if q_ok else 'fail', 'at': quality['updated_at'] if quality else NOWS, 'url': quality['html_url'] if quality else REG_URL, 'beleg': 1})
ORD = {'fail': 0, 'ok': 1, 'wait': 2, 'off': 3}
conn_parts.sort(key=lambda p: (ORD[p['status']], not p.get('beleg'), p.get('quelle') == 'bericht', 'Methoden' in p['name']))
C = {k: [p['name'] for p in conn_parts if p['status'] == k and (k != 'ok' or p.get('beleg'))] for k in ORD}
C_rep = [p['name'] for p in conn_parts if p['status'] == 'ok' and p.get('quelle') == 'bericht']
for p in conn_parts: p.pop('beleg', None)
conn_node = {'id': 'conn', 'name': 'Konnektoren', 'kind': 'Verbindungen', 'status': 'fail' if C['fail'] else 'ok',
             'info': ('Fehler: ' + ', '.join(C['fail']) + '. ' if C['fail'] else 'Kein Konnektor rot. ') + 'Grün „läuft“ nur mit Beleg aus GitHub, „Bericht“ aus dem Handoff vom 31.12.; orange offen, grau installiert ohne belegten Beitrag.',
             'result': f"{len(C['ok'])} laufen · {len(C['fail'])} Fehler", 'at': max(p['at'] for p in conn_parts), 'url': REG_URL,
             'stats': [{'k': 'Live', 'v': str(len(C['ok']))}, {'k': 'Bericht', 'v': str(len(C_rep))}, {'k': 'Offen', 'v': str(len(C['wait']) + len(C['fail']))}, {'k': 'Grau', 'v': str(len(C['off']))}],
             'links': ['github', 'ai', 'kit'], 'teile_titel': 'Alle Konnektoren: läuft, Fehler, offen, aus', 'teile': conn_parts}

def _txt(path):
    try: return base64.b64decode(CACHE[f'repos/{REPO}/contents/{path}?ref={BR}']['content']).decode('utf-8', 'replace')
    except (KeyError, ValueError, TypeError): return ''
ROOT_SW, PROJ_ADMIN = _txt('dist/sw.js'), _txt('dist/assets/project-admin.js')
def shared_sw(d):
    """Fall wird vom gemeinsamen /sw.js (Scope /) bedient: Seite steht im Cache-Plan und die Seite registriert /sw.js selbst."""
    return f"'{d}/'" in ROOT_SW and ":'/sw.js'" in PROJ_ADMIN
case_nodes = []
for i, (d, name, what, key) in enumerate(CASES):
    files = [p for p in tree if p.startswith(f'dist/{d}/')]
    tests = [p for p in tree if p.startswith('tests/') and any(k in p for k in ((key, 'facility', 'pool') if key in ('schwaketen', 'therme') else (key,)))]
    man, own = any(p.endswith('.webmanifest') for p in files), any(p.endswith('sw.js') for p in files)
    shared = not own and shared_sw(d)
    sw = own or shared
    lc = api(f'repos/{REPO}/commits?sha={BR}&path=dist/{d}&per_page=1')
    lc = lc[0] if lc else None
    kb = round(sum(SIZE.get(p, 0) for p in files) / 1024)
    parts = [
        {'name': 'Web-App gebaut', 'info': f'{len(files)} Dateien in dist/{d}', 'wert': f'{kb} KB', 'status': 'ok' if files else 'fail', 'at': lc['commit']['author']['date'] if lc else NOWS, 'url': f'{G}/tree/{BR}/dist/{d}'},
        {'name': 'Offline (PWA)', 'info': ('Offline-Test läuft in der CI' if man and shared else 'Manifest und Service Worker' if man and sw else 'Service Worker ohne Manifest' if sw else 'Manifest ohne Service Worker' if man else 'Nicht offline-fähig'),
         'status': 'ok' if man and sw else 'wait', 'at': NOWS},
        {'name': 'Tests', 'info': (f"Testdatei{'' if len(tests) == 1 else 'en'}, Quality checks {'grün' if q_ok else 'rot'}" if tests else 'Keine eigene Testdatei gefunden'),
         'wert': str(len(tests)), 'status': ('ok' if q_ok else 'fail') if tests else 'wait', 'at': quality['updated_at'] if quality else NOWS, 'url': quality['html_url'] if quality else G + '/actions'},
        {'name': 'Letzte Änderung', 'info': (lc['commit']['message'].split('\n')[0] if lc else '–'), 'wert': (lc['sha'][:7] if lc else ''), 'status': 'ok', 'at': lc['commit']['author']['date'] if lc else NOWS, 'url': lc['html_url'] if lc else G},
        {'name': 'Abnahme am Gerät', 'info': 'Nicht bestätigt', 'status': 'wait', 'at': NOWS}]
    works = files and tests and q_ok
    fehlt = [x for x, cond in (('Build', not files), ('eigene Tests', not tests), ('grüne CI', tests and not q_ok)) if cond]
    case_nodes.append({'id': f'c{i + 1}', 'name': name, 'kind': 'Case', 'status': 'ok' if works else 'wait',
                       'info': ('Gebaut und getestet' if works else ('Gebaut, ohne eigene Tests' if files else 'Nicht gebaut')) + f" · {kb} KB · {len(tests)} Test{'' if len(tests) == 1 else 's'} · " + what,
                       'result': ('Läuft im Web-Build' if works else 'Teilweise: ohne ' + ', '.join(fehlt)), 'at': lc['commit']['author']['date'] if lc else NOWS,
                       'url': f'{G}/tree/{BR}/dist/{d}', 'teile': parts})

AI_SORTED = sorted(ai_parts, key=lambda p: ({'fail': 0, 'ok': 1, 'wait': 2, 'none': 3, 'off': 3}[p['status']], not p.get('beleg'), p.get('quelle') == 'bericht'))
nodes = [
    {'id': 'github', 'name': 'GitHub', 'kind': 'Repository', 'status': 'ok', 'info': f"{REPO} · {'öffentlich' if not repo['private'] else 'privat'}",
     'result': '@ ' + commits[0]['sha'][:7], 'at': repo['pushed_at'], 'url': G, 'links': ['actions', 'ai', 'kit', 'conn'],
     'teile': [{'name': 'Arbeitszweig', 'info': BR, 'wert': commits[0]['sha'][:7], 'status': 'ok', 'at': commits[0]['commit']['author']['date'], 'url': f'{G}/tree/{BR}'},
               {'name': 'Offene Pull Requests', 'info': ', '.join('#%d' % p['number'] for p in prs[:6]) or '–', 'wert': str(len(prs)), 'status': 'wait' if prs else 'ok', 'at': prs[0]['updated_at'] if prs else NOWS, 'url': G + '/pulls'},
               {'name': 'Letzter Push', 'info': 'Repository', 'status': 'ok', 'at': repo['pushed_at'], 'url': G}]},
    {'id': 'actions', 'name': 'Actions', 'kind': 'CI', 'status': 'fail' if red_wf else 'ok', 'info': f'{len(wf_items)} aktive Workflows',
     'result': f'{green_wf} von {len(wf_items)} grün', 'at': done[0]['updated_at'], 'url': G + '/actions', 'links': ['github', 'kit', 'ai'], 'teile': wf_items},
    {'id': 'ai', 'name': 'AI Team', 'kind': 'Agenten', 'status': 'fail' if any(p['status'] == 'fail' and p.get('beleg') for p in ai_parts) else 'ok',
     'info': 'Grün „läuft“ nur mit Beleg aus GitHub; „Bericht“ und „manuell“ stammen aus dem Handoff vom 31.12. und sind kein Live-Wert.',
     'result': f"{sum(p['status'] == 'ok' and bool(p.get('beleg')) for p in ai_parts)} live · {sum(p['status'] == 'ok' and p.get('quelle') == 'bericht' for p in ai_parts)} Bericht",
     'stats': [{'k': 'Live', 'v': str(sum(p['status'] == 'ok' and bool(p.get('beleg')) for p in ai_parts))}, {'k': 'Bericht', 'v': str(sum(p['status'] == 'ok' and p.get('quelle') == 'bericht' for p in ai_parts))},
               {'k': 'Offen', 'v': str(sum(p['status'] == 'wait' for p in ai_parts))}, {'k': 'Rot', 'v': str(sum(p['status'] == 'fail' for p in ai_parts))}],
     'teile_titel': 'Mitglieder: Verbindung und Beitrag', 'at': ai_parts[0]['at'], 'url': f'{G}/commits/{BR}', 'links': ['github', 'actions', 'kit'], 'teile': AI_SORTED},
    {'id': 'kit', 'name': 'Engineering Kit', 'kind': 'Werkzeuge', 'status': 'ok', 'info': 'engineering-team/ mit Tool-Registry und Methoden',
     'result': f'{tools} Tools registriert' if tools else 'Registry nicht lesbar', 'at': repo['pushed_at'], 'url': f'{G}/tree/{BR}/engineering-team', 'links': ['github', 'actions', 'ai'],
     'teile': [{'name': 'Tool-Registry', 'info': 'engineering-team/TOOL-REGISTRY.json', 'wert': str(tools or '?'), 'status': 'ok' if tools else 'wait', 'at': NOWS, 'url': f'{G}/blob/{BR}/engineering-team/TOOL-REGISTRY.json'},
               {'name': 'Dateien im Kit', 'info': 'engineering-team/', 'wert': str(sum(p.startswith('engineering-team/') for p in tree)), 'status': 'ok', 'at': NOWS, 'url': f'{G}/tree/{BR}/engineering-team'},
               {'name': 'Testdateien gesamt', 'info': 'tests/', 'wert': str(sum(p.startswith('tests/') for p in tree)), 'status': 'ok' if q_ok else 'fail', 'at': quality['updated_at'] if quality else NOWS, 'url': quality['html_url'] if quality else G}]},
    conn_node,
] + case_nodes
def beitrag(text, at, url): return {'text': text[:90], 'at': at, 'url': url}
try: kit_c = (api(f'repos/{REPO}/commits?sha={BR}&path=engineering-team&per_page=1') or [None])[0]
except SystemExit: kit_c = None
live_conn = [p for p in conn_parts if p['status'] in ('ok', 'fail') and p.get('quelle') != 'bericht' and p.get('at') and p['at'] != NOWS]
BEITRAG = {
    'github': beitrag(f"Push · {commits[0]['commit']['message'].splitlines()[0]}", repo['pushed_at'], G),
    'actions': beitrag(f"{short(done[0]['name'])} · {done[0]['head_branch']} · {'grün' if STATE(done[0]['conclusion']) == 'ok' else 'rot'}", done[0]['updated_at'], done[0]['html_url']) if done else None,
    'ai': beitrag('Claude · ' + claude_commits[0]['commit']['message'].splitlines()[0], claude_commits[0]['commit']['author']['date'], claude_commits[0]['html_url']) if claude_commits else None,
    'kit': beitrag(kit_c['commit']['message'].splitlines()[0], kit_c['commit']['author']['date'], kit_c['html_url']) if kit_c else None,
    'conn': (lambda p: beitrag(f"{p['name']} · {p['info']}", p['at'], p.get('url', G)))(max(live_conn, key=lambda p: p['at'])) if live_conn else None,
}
for n in nodes:
    if BEITRAG.get(n['id']): n['beitrag'] = BEITRAG[n['id']]
for p in ai_parts + conn_parts: p.pop('beleg', None); p.pop('quelle', None)

# ---------- Prozesse: was jetzt läuft und was in den letzten 24 Stunden lief (nur GitHub-Daten) ----------
H24 = (NOW - dt.timedelta(hours=24)).strftime('%Y-%m-%dT%H:%M:%SZ')
proc, seen_p = [], {}
for r_ in sorted({x['id']: x for x in runs + recent}.values(), key=lambda x: x['created_at'], reverse=True):
    if r_['status'] == 'completed' and r_['updated_at'] < H24: continue
    k = (r_['name'], r_['head_branch'])
    if k in seen_p: seen_p[k]['n'] += 1; continue
    run_now = r_['status'] != 'completed'
    s_ = 'run' if run_now else STATE(r_['conclusion'])
    item = {'name': short(r_['name']), 'n': 1, 'status': s_, 'at': r_['run_started_at'] if run_now else r_['updated_at'], 'url': r_['html_url'],
            'wert': ('läuft' if r_['status'] == 'in_progress' else 'wartet') if run_now else {'ok': 'grün', 'fail': 'rot'}.get(s_, 'offen'), 'branch': r_['head_branch'],
            'm': None if run_now else mins(r_['run_started_at'], r_['updated_at'])}
    seen_p[k] = item; proc.append(item)
for x in proc:
    x['info'] = f"{x.pop('branch')} · " + (f"{de(x['m'])} min · " if x['m'] is not None else 'gestartet · ') + f"{x['n']} {'Lauf' if x['n'] == 1 else 'Läufe'} in 24 h"
    del x['m'], x['n']
for p in prs:
    if p['updated_at'] >= H24:
        proc.append({'name': f"PR #{p['number']}", 'info': p['title'][:70] + ' · aktualisiert', 'wert': 'Entwurf' if p.get('draft') else 'offen', 'status': 'off', 'at': p['updated_at'], 'url': p['html_url']})
c24 = [c for c in commits if c['commit']['author']['date'] >= H24]
if c24:
    proc.append({'name': f"{len(c24)} Commit{'' if len(c24) == 1 else 's'} auf {BR}", 'info': c24[0]['commit']['message'].split('\n')[0][:70], 'wert': c24[0]['sha'][:7], 'status': 'ok', 'at': c24[0]['commit']['author']['date'], 'url': c24[0]['html_url']})
P_ORD = {'run': 0, 'wait': 0, 'fail': 1, 'ok': 2, 'off': 3}
proc.sort(key=lambda x: (P_ORD.get(x['status'], 3) if x['wert'] in ('läuft', 'wartet', 'rot') else 3, x['at']), reverse=False)
proc = sorted([x for x in proc if x['wert'] in ('läuft', 'wartet')], key=lambda x: x['at'], reverse=True) + \
       sorted([x for x in proc if x['wert'] == 'rot'], key=lambda x: x['at'], reverse=True) + \
       sorted([x for x in proc if x['wert'] not in ('läuft', 'wartet', 'rot')], key=lambda x: x['at'], reverse=True)
p_run = sum(x['wert'] in ('läuft', 'wartet') for x in proc); p_red = sum(x['wert'] == 'rot' for x in proc)
proc_group = {'kurz': 'Prozesse', 'titel': 'Prozesse jetzt und in 24 h', 'feed': True, 'wert': str(p_run), 'sub': 'laufen jetzt',
              'status': 'fail' if any(x['status'] == 'fail' and x['info'].startswith(BR + ' · ') for x in proc) else 'wait' if p_red else 'ok',
              'stats': [{'k': 'Laufen', 'v': str(p_run)}, {'k': 'Rot', 'v': str(p_red)}, {'k': '24 h', 'v': str(len(proc))}], 'punkte': proc}

# ---------- Doku (aus Repo-Dokumenten und CI-Läufen; Testzahlen aus den Job-Logs) ----------
def src(path):
    """Quelle einer Entscheidung: der letzte Commit, der die Datei geändert hat."""
    c = (api(f'repos/{REPO}/commits?sha={BR}&path={path}&per_page=1') or [None])[0]
    if not c: return {'status': 'wait', 'wert': 'ohne Quelle', 'url': f'{G}/blob/{BR}/{path}'}
    return {'status': 'ok', 'wert': c['sha'][:7], 'at': c['commit']['author']['date'], 'url': f'{G}/blob/{c["sha"]}/{path}'}
try: Q_YML = base64.b64decode(CACHE[f'repos/{REPO}/contents/.github/workflows/quality.yml?ref={BR}']['content']).decode('utf-8', 'replace')
except (KeyError, ValueError): Q_YML = ''
UNIT_IN_CI = bool(re.search(r'npm (run )?test\b|node --test', Q_YML))
# CI-Stand eines Commits: nur Läufe genau für diesen Commit auf dem Arbeitszweig
def ci_stand(sha):
    laeufe = {r_['workflow_id']: r_ for r_ in reversed(_all) if r_['head_branch'] == BR and r_['head_sha'] == sha}.values()
    st = [STATE(r_['conclusion']) if r_['status'] == 'completed' else 'run' for r_ in laeufe]
    return 'ohne Lauf' if not st else 'rot' if 'fail' in st else 'läuft' if 'run' in st else 'grün' if set(st) == {'ok'} else 'unklar'
BR_CI = ci_stand(HEAD_FULL)
# Kandidat für den Release: letzter vollständig geprüfter Stand, geführt im Auftrag des Owners. FREIGABE bleibt leer, bis der Owner genau diesen Commit freigibt (nach der Prüfung am Telefon).
# Verlauf: 0f41091 am 31.12. freigegeben und am selben Tag vom Owner zurückgezogen.
# 44be1c7 abgelöst durch #88, #89, #91 und #92.
KANDIDAT, KANDIDAT_AT = 'a1c7c1c2d6aad36dddd9a73d1d1e76208362367b', '2026-12-31T10:38:52Z'
FREIGABE = ''
FREI = FREIGABE == KANDIDAT
KAND_CI = ci_stand(KANDIDAT)
# Zahlen und Farbe je Prüfung stehen in den Zeilen *_RESULT der Job-Logs; ohne Zeile keine Zahl
def qa_zahlen():
    q = next((r_ for r_ in _all if r_['path'].endswith('quality.yml') and r_['head_branch'] == BR and r_['status'] == 'completed'), None)
    if not q: return None, {}
    try: jobs = [j for j in api(f"repos/{REPO}/actions/runs/{q['id']}/jobs")['jobs'] if j['name'] in ('browser', 'webkit-phone')]
    except SystemExit: return q, {}
    z = {}
    for j in jobs:
        for name, t, p in re.findall(r'\b([A-Z][A-Z0-9_]*)_RESULT \{(?:"engine":"[^"]*",)?"total":(\d+),"pass":(\d+)', job_log(j['id']) or ''): z[name] = (int(p), int(t))
    return q, z
QA_RUN, QA_Z = qa_zahlen()
def qa_punkt(name, info, *namen):
    werte = [QA_Z[n] for n in namen if n in QA_Z]
    p, t = sum(w[0] for w in werte), sum(w[1] for w in werte)
    voll = len(werte) == len(namen) and t > 0
    return {'name': name, 'info': info if voll else info + ' · keine Zahl im letzten Lauf', 'wert': f'{p}/{t}' if voll else '–',
            'status': ('ok' if p == t else 'fail') if voll else 'wait', 'at': QA_RUN['updated_at'] if QA_RUN else NOWS, 'url': QA_RUN['html_url'] if QA_RUN else G}
drafts = sum(bool(p.get('draft')) for p in prs)
sw_plan = any(p == 'dist/belegungsplan/sw.js' for p in tree) or shared_sw('belegungsplan')
# Nachweis statt Behauptung: nur ein Lauf auf dem Server (Zugangsschlüssel und Token in seiner Umgebung) meldet Betrieb
def server_item():
    n = {'name': 'Produktiver Serverbetrieb', 'at': NOWS}
    if TOKEN and os.environ.get('DRLIVE_SERVER') == '1':
        return n | {'info': 'Dieser Stand kommt direkt vom Server', 'wert': 'live', 'status': 'ok'}
    url = os.environ.get('DRLIVE_HEALTH_URL', '')  # Adresse steht nicht im öffentlichen Repo
    if not url.startswith('https://'): return n | {'info': 'In diesem Lauf nicht geprüft', 'wert': 'ungeprüft', 'status': 'wait'}
    import urllib.request
    try:
        with urllib.request.urlopen(url, timeout=10) as r: h = json.loads(r.read(20000))
    except (OSError, ValueError): h = {}  # auch HTTP 503: Server meldet sich selbst als gestört
    if isinstance(h, dict) and h.get('ok') and h.get('github_api') and h.get('sammler'):
        return n | {'info': 'Antwortet und liest GitHub direkt', 'wert': 'läuft', 'status': 'ok'}
    return n | {'info': '/health meldet keinen gesunden Zustand', 'wert': 'P0', 'status': 'fail'}
SERVER_ITEM = server_item()
offen = [
    SERVER_ITEM,
    {'name': 'Unit-Tests in CI' if UNIT_IN_CI else 'Unit-Tests nicht in CI', 'info': f"{sum(p.startswith('tests/') and p.endswith('.test.cjs') for p in tree)} Testdateien " + ('laufen bei jedem Push und PR; Wächter ci-runs-unit-tests' if UNIT_IN_CI else 'laufen nur lokal; Quality checks prüft CSS, Eval-Engine und Team'),
     'wert': 'in CI' if UNIT_IN_CI else 'P0', 'status': 'ok' if UNIT_IN_CI else 'wait', 'at': NOWS, 'url': f'{G}/blob/{BR}/.github/workflows/quality.yml'},
    {'name': 'Neue Version nicht veröffentlicht', 'info': f"Kandidat {KANDIDAT[:7]}, CI {KAND_CI}. " + ('Freigegeben, Dot veröffentlicht' if FREI else 'Nächster Schritt: geschlossene Vorschau und Prüfung am Telefon'), 'wert': 'P0', 'status': 'wait', 'at': KANDIDAT_AT, 'url': f'{G}/commit/{KANDIDAT}'},
    {'name': 'Echte Geräte', 'info': 'Test auf iPhone und Android fehlt, bisher nur Emulation', 'wert': 'P0', 'status': 'wait', 'at': NOWS},
    {'name': 'Offene PRs aufräumen', 'info': ', '.join([f'{len(prs)} offen'] + [f'{n} {t}' for n, t in ((PR_STAT['Rot'], 'rot'), (PR_STAT['Konflikt'], 'mit Konflikt'), (PR_STAT['Bereit'], 'bereit'), (drafts, 'Entwurf' if drafts == 1 else 'Entwürfe')) if n]), 'wert': 'P1', 'status': 'wait' if PR_STAT['Konflikt'] or PR_STAT['Rot'] or PR_STAT['Bereit'] else 'ok', 'at': NOWS, 'url': G + '/pulls'},
    {'name': 'Belegungsplan offline', 'info': 'Manifest ohne Service Worker' if not sw_plan else 'Gemeinsamer /sw.js bedient den Plan; offline im Browser geprüft (Kaltstart, Speichern, Cache-Update)', 'wert': 'P1' if not sw_plan else 'ok', 'status': 'ok' if sw_plan else 'wait', 'at': NOWS, 'url': f'{G}/tree/{BR}/dist/belegungsplan'},
]
offen.sort(key=lambda p: p['status'] == 'ok')
def enthalten(b):
    try: c = api(f"repos/{REPO}/compare/{b['commit']['sha']}...{HEAD_FULL}?per_page=1")
    except SystemExit: return b['name']
    return f'In {BR} enthalten' if c.get('status') in ('ahead', 'identical') else f'Nicht in {BR} enthalten'
# Server und Stack15 sind Nachweise, keine Versionen
STACK15 = {'name': 'Stack15', 'info': 'Integrationstest im Quality-Lauf ' + ('grün' if ST15_OK else 'nicht grün'), 'wert': 'integriert' if ST15_OK else 'prüfen',
           'status': 'ok' if ST15_OK else 'wait', 'at': quality['updated_at'] if quality else NOWS, 'url': quality['html_url'] if quality else f'{G}/actions'}
doku = [
    {'kurz': 'Versionen', 'titel': 'Versionen', 'punkte': [
        {'name': 'Release-Kandidat', 'info': f"CI {KAND_CI}. " + ('Vom Owner freigegeben' if FREI else 'Freigabe offen'), 'wert': KANDIDAT[:7], 'status': 'fail' if KAND_CI == 'rot' else 'ok' if FREI and KAND_CI == 'grün' else 'wait', 'at': KANDIDAT_AT, 'url': f'{G}/commit/{KANDIDAT}'},
        {'name': BR, 'info': f'Arbeitszweig, CI {BR_CI}', 'wert': HEAD_FULL[:7], 'status': 'ok' if BR_CI == 'grün' else 'fail' if BR_CI == 'rot' else 'wait', 'at': commits[0]['commit']['author']['date'], 'url': commits[0]['html_url']}]
        + [{'name': 'RC' + re.sub(r'\D', '', b['name']), 'info': enthalten(b), 'wert': b['commit']['sha'][:7], 'status': 'ok',
            'at': rc_c['commit']['author']['date'], 'url': rc_c['html_url']} for b in RC for rc_c in [api(f"repos/{REPO}/commits/{b['commit']['sha']}")]]},
    {'kurz': 'Beschlüsse', 'titel': 'Entscheidungen', 'punkte': [
        {'name': 'Arbeitszweig ' + BR, 'info': 'AGENTS.md · Neue Branches starten hier, PRs zielen hierhin', **src('AGENTS.md')},
        {'name': 'Kein Force-Push, keine Geheimnisse', 'info': 'AGENTS.md · Regeln für alle Agenten', **src('AGENTS.md')},
        {'name': 'Release nur über den Owner', 'info': 'AGENTS.md · Kein Merge oder Veröffentlichen ohne Freigabe', **src('AGENTS.md')},
        {'name': 'Mobile-Tab-Architektur', 'info': 'docs/rc210-mobile-tab-architecture.md', **src('docs/rc210-mobile-tab-architecture.md')}]},
    {'kurz': 'Nachweise', 'titel': 'Nachweise', 'punkte': [
        {'name': 'Unit-Tests', 'info': ('Laufen in Quality checks' if UNIT_IN_CI else 'Lokal auf 0cf3551 · CI führt npm test nicht aus'), 'wert': ('in CI' if UNIT_IN_CI else '444/444 lokal'),
         'status': ('ok' if q_ok else 'fail') if UNIT_IN_CI else 'wait', 'at': quality['updated_at'] if (UNIT_IN_CI and quality) else '2026-12-31T01:10:00Z', 'url': f'{G}/blob/{BR}/.github/workflows/quality.yml'},
        qa_punkt('Browser-Tests', 'Chromium, isolierte QA', 'BROWSER_QA'),
        qa_punkt('Mobile-QA und axe', 'Mobile Navigation und Barrierefreiheit', 'PRE_PR_MOBILE_QA', 'AXE_QA'),
        qa_punkt('WebKit', 'iPhone-Emulation, kein echtes Gerät', 'WEBKIT_PHONE_QA'),
        {'name': 'Echte Geräte', 'info': 'Test auf iPhone und Android fehlt', 'wert': 'offen', 'status': 'wait', 'at': NOWS},
        {'name': 'App Store und Google Play', 'info': 'Keine Veröffentlichung belegt', 'wert': 'nicht begonnen', 'status': 'off', 'at': NOWS},
        {'name': 'Zahlungen', 'info': 'In den sechs Cases bewusst nicht enthalten', 'wert': 'entfällt', 'status': 'off', 'at': NOWS}]},
    {'kurz': 'Offen', 'titel': 'Offene Fragen und Blocker', 'punkte': offen}]

def strip_now(x):
    if isinstance(x, dict):
        if x.get('at') == NOWS and 'name' in x: del x['at']
        for v in x.values(): strip_now(v)
    elif isinstance(x, list):
        for v in x: strip_now(v)

# ======================= Komponentenmodell (Stack) =======================
# Vier Ebenen je Komponente, getrennt nach Beleg: installiert, autorisiert, integriert, Beitrag (True / False / None = unbekannt).
# Farbe: ok = läuft und belegt, wait = prüfen oder Aufmerksamkeit, fail = nicht verbunden oder Fehler, none = keine belegten Daten.
SRC = {'github': 'GitHub-API live', 'registry': 'Tool-Registry im Repo', 'bericht': REP + ' (Snapshot, kein Live-Wert)', 'claude': 'claude.ai-Connector, live beim Öffnen'}
REGN = {t['name']: t for t in REG}
try:
    PROBES = json.load(open(os.path.join(HERE, 'probes.json')))
except (OSError, ValueError):
    PROBES = {'at': None, 'ergebnis': {}, 'verzeichnis': {}}
ROUTE = 'claude.ai → Einstellungen → Connectoren → Durchsuchen → {} → Verbinden (Owner meldet sich selbst an)'
def probed(cid):
    return (PROBES.get('ergebnis') or {}).get(cid)
ART = {'ai': 'KI', 'kit': 'Methode', 'infra': 'Dienst', 'cases': 'App'}
ART_ID = {'ghconn': 'Connector', 'figma': 'Connector', 'canva': 'Connector', 'notion': 'Connector', 'expo': 'Connector', 'context7': 'Connector', 'lovable': 'Connector',
          'todoist': 'Connector', 'runway': 'Connector', 'outlook': 'Connector', 'drive': 'Connector', 'extra': 'Connector', 'appdeploy': 'Connector',
          'playwright': 'Werkzeug', 'reverseapi': 'Werkzeug', 'graphify': 'Werkzeug', 'ponytail': 'Plugin', 'abgelehnt': 'Werkzeug', 'stack15': 'Werkzeug',
          'freeai': 'Workflow', 'gemini': 'Workflow', 'openrouter': 'Workflow', 'nultra': 'Workflow', 'actions': 'Dienst', 'ecc': 'Methode'}
def comp(id, name, kurz, gruppe, status, stufen, aktiv, ergebnis, quelle, sync, version='', abh=(), grenzen='', url='', probe=None, info=''):
    c = {'id': id, 'name': name, 'kurz': kurz, 'art': ART_ID.get(id) or ART.get(gruppe, 'Komponente'), 'gruppe': gruppe, 'status': status, 'stufen': list(stufen), 'aktiv': aktiv, 'ergebnis': ergebnis,
         'version': version, 'abh': list(abh), 'grenzen': grenzen, 'sync': sync, 'quelle': quelle, 'info': info}
    if url: c['url'] = url
    if probe: c['probe'] = probe
    return c
def wf_comp(id, name, kurz, gruppe, item, what, abh, grenzen=''):
    if not item:
        return comp(id, name, kurz, gruppe, 'none', (True, None, None, None), 'Kein Lauf gefunden', '–', 'github', NOWS, abh=abh, grenzen=grenzen, info=what)
    s = item['status'] if item['status'] in ('ok', 'fail') else 'wait'
    return comp(id, name, kurz, gruppe, s, (True, True, True, s == 'ok'), f"{item['name']} · {item['info'].split(' · ')[0]}",
                {'ok': 'Letzter Lauf grün', 'fail': 'Letzter Lauf rot' + (': ' + item['ursache'] if item.get('ursache') else '')}.get(s, 'Läuft gerade'),
                'github', NOWS, abh=abh, grenzen=grenzen, url=item['url'], info=what) | {'at': item['at']}
# Registertexte sind englisch. Die Übersetzung hängt am genauen Wortlaut: ändert sich das Register, erscheint wieder das Original.
DE = {
    'scope, evidence, TDD, audit-first, independent review and visual system': 'Umfang klären, Nachweise, TDD, unabhängiges Review, visuelles System',
    'Diff review, mutation proof, evidence and rollback, release security': 'Diff-Review, Mutationsnachweis, Rollback, sichere Releases',
    'Smallest behavior-preserving change, scope invariants and comparable measurements': 'Kleinste sichere Änderung, fester Umfang, vergleichbare Messungen',
    'integrated methodology: scoped roles, TDD and verification loop, context and cost discipline; selected principles rewritten for D | R': 'Abgegrenzte Rollen, TDD und Prüfschleife, sparsamer Kontext',
    'Contract glossary, public-seam TDD, fresh standards/spec reviewers': 'Begriffsglossar, TDD an öffentlichen Schnittstellen, frische Reviewer',
    'Dated knowledge index, source-linked claims, supersession, lint': 'Datierter Wissensindex, Aussagen mit Quelle, Prüfung auf Veraltetes',
    'Small product brief, limits, scenarios and measurable acceptance': 'Kurzes Produktbriefing, Grenzen, Szenarien, messbare Abnahme',
    'Requirement-to-task-to-exact-head evidence and contract trace': 'Nachweis von der Anforderung über die Aufgabe bis zum Commit',
    'Isolated scoped execution envelope and bounded tool/evidence policy': 'Abgegrenzte Ausführung, feste Regeln für Werkzeuge und Nachweise',
    'Exact-head required check evidence, CI triage and bounded recheck': 'Pflichtprüfungen je Commit, CI-Fehler einordnen, begrenzt neu prüfen',
    'Affected-diff review of gate leakage, developer experience, complexity and atomicity': 'Review der Änderung auf Lücken, Bedienbarkeit, Komplexität und Umfang',
    'Deterministic local discovery, mirrored instructions, startup, validation and docs checks': 'Lokale Prüfung von Anleitungen, Start, Validierung und Dokumentation',
    'Dependency graph, scoped writes and verified handoffs': 'Abhängigkeiten planen, Schreibrechte begrenzen, Übergaben prüfen',
    'Measured checkpoints, retrospectives and evidence-linked practice': 'Messbare Zwischenstände, Rückblicke, Übung mit Nachweisen',
}
def kit_quelle(t):
    d = re.search(r'[A-Z][A-Z0-9-]*\.(?:md|json)', t.get('evidence', ''))
    return 'Beschrieben in ' + d.group(0) if d else ''
def kit_grenzen(t):
    r = t.get('restriction', '')
    if re.match(r'No upstream|Offline method only|methodology only', r): return 'Nur Methode: keine fremden Skripte, keine bezahlten Aufrufe'
    return r or 'Nur Methode, keine Laufzeit'
def ecc_comp():
    """ECC ist eine integrierte Methodik (PROVENANCE.json), kein installiertes ausführbares Plugin."""
    t = next((x for n, x in REGN.items() if n.startswith('ECC')), None)
    if not t:
        return comp('ecc', 'ECC', 'ECC', 'kit', 'wait' if 'engineering-team/ECC-LICENSE.txt' in tree else 'none', ('engineering-team/ECC-LICENSE.txt' in tree, None, None, None),
                    'Lizenzdatei im Kit', 'Kein eigener Registry-Eintrag', 'registry', NOWS, abh=('github',), url=f'{G}/blob/{BR}/engineering-team/ECC-LICENSE.txt')
    ok = t.get('mode') == 'applied' and q_ok
    ver = re.search(r'release ([\d.]+)', t.get('evidence', ''))
    return comp('ecc', 'ECC', 'ECC', 'kit', 'ok' if ok else 'wait', (True, None, t.get('mode') == 'applied', ok),
                DE.get(t.get('flow', ''), t.get('flow', '')), 'Kompatibilitätsprüfung ' + ('grün' if q_ok else 'nicht grün'),
                'registry', NOWS, version=ver.group(1) if ver else '', abh=('github',),
                grenzen=kit_grenzen(t),
                url=f'{G}/blob/{BR}/engineering-team/PROVENANCE.json', info=kit_quelle(t))
def reg_comp(id, name, kurz, regname, abh=('github',)):
    t = REGN.get(regname)
    if not t:
        return comp(id, name, kurz, 'kit', 'none', (None, None, None, None), 'Kein Eintrag in der Tool-Registry', '–', 'registry', NOWS, abh=abh,
                    info='Nicht in engineering-team/TOOL-REGISTRY.json')
    pin = re.search(r'pinned ([0-9a-f]{7})', t.get('evidence', '')) or re.search(r'/tag/(v[\w.]+)', t.get('url', ''))
    applied = t.get('mode') == 'applied'
    return comp(id, name, kurz, 'kit', 'ok' if applied and q_ok else 'wait', (True, None, applied, applied and q_ok),
                DE.get(t.get('flow', ''), t.get('flow', '')), ('Kompatibilitätsprüfung grün' if applied and q_ok else 'Kompatibilitätsprüfung nicht grün' if applied else 'Modus: ' + t.get('mode', '?')),
                'registry', NOWS, version=pin.group(1) if pin else '', abh=abh, grenzen=kit_grenzen(t),
                url=f'{G}/blob/{BR}/engineering-team/TOOL-REGISTRY.json', info=kit_quelle(t))

head_sha = commits[0]['sha'][:7] if commits else ''
cl = claude_commits[0] if claude_commits else None
AI = [
    comp('dot', 'Dot', 'Dot', 'ai', 'ok', (True, True, True, True), 'Koordination, Abnahme, Projektstand', 'Handoff 31.12. geliefert', 'bericht', REP_AT,
         abh=('chatgpt', 'github', 'sites', 'drive'), grenzen='Beitrag nicht als eigener Commit trennbar', info='Koordinator im ChatGPT-Projekt'),
    comp('chatgpt', 'ChatGPT', 'ChatGPT', 'ai', 'ok', (True, True, True, None), 'Plattform für Dot, Codex, Sites und Connectoren', 'Laut Bericht aktiv', 'bericht', REP_AT,
         abh=(), grenzen='Kein API-Zugriff von hier', info='Konto und Connectoren auf ChatGPT-Seite'),
    comp('codex', 'Codex', 'Codex', 'ai', 'ok', (True, True, True, None), 'Code, Tests, Architektur', f'Laut Bericht aktiv · {len(codex)} Commits mit Codex-Kennung', 'bericht', REP_AT,
         abh=('chatgpt', 'github'), grenzen='Commits tragen keine Codex-Kennung'),
    comp('claude', 'Claude Code', 'Claude', 'ai', 'ok' if cl else 'wait', (True, True, True, bool(cl)),
         ('Letzter Commit: ' + cl['commit']['message'].splitlines()[0]) if cl else 'Kein Commit in den letzten 100',
         f'{len(claude_commits)} der letzten 100 Commits auf {BR}', 'github', NOWS, abh=('github', 'actions'),
         grenzen='Privates Repository nicht sichtbar', url=cl['html_url'] if cl else G) | ({'at': cl['commit']['author']['date']} if cl else {}),
    wf_comp('gemini', 'Gemini', 'Gemini', 'ai', wf('Gemini-Check'), 'Free Tier, ein fiktiver Eingabetext je Prüfung', ('actions',), 'Kein Review echter Repo-Inhalte; Gemini-App-Connector nicht bestätigt, hier nur die API'),
    comp('grok', 'Grok', 'Grok', 'ai', 'none', (True, True, False, None), 'Manueller Reviewer: Randfälle und UX', 'Manuell · kein automatischer Beitrag (Owner, 31.12.)', 'bericht', REP_AT,
         grenzen='Keine Verbindung zu GitHub; xAI-API kostenpflichtig, nicht verbunden') | {'wort': 'Manuell'},
    comp('perplexity', 'Perplexity', 'Perplexity', 'ai', 'wait', (True, True, False, None), 'Quellenrecherche von Hand', 'Kein automatischer Beitrag', 'bericht', REP_AT, grenzen='Keine Verbindung zu GitHub'),
    wf_comp('openrouter', 'OpenRouter', 'OpenRouter', 'ai', wf('OpenRouter-Check'), 'Freies Modell, gedeckelte Prüfung', ('actions',), 'Nur kostenlose Modelle'),
    comp('nsuper', 'Nemotron Super', 'Nemo Super', 'ai', 'none', (None, None, None, None), 'Keine eigene Prüfung', 'Keine Daten · Quelle: Bericht von Dot', 'bericht', REP_AT, abh=('openrouter',),
         grenzen='Keine doppelte Prüfung nur für einen grünen Punkt', info='Früher geprüfter Architektur-Weg; Status allein aus dem Bericht von Dot'),
    wf_comp('freeai', 'Free AI Team', 'Free AI', 'ai', wf('Free AI Team'), 'Drei freie Review-Rollen mit Null-Preis-Wächter; Standard offline', ('actions', 'openrouter'), 'Nur kostenlose Anbieter; Notbremse aktiv'),
    (comp('nultra', 'Nemotron Ultra', 'Nemo Ultra', 'ai', ULTRA_ST, (True, ULTRA_OK or (False if ULTRA_ST == 'fail' else None), True, ULTRA_OK or None),
          f"{ULTRA_IT['name']} · {ULTRA.get('model', '') if ULTRA else ''}", ULTRA_TXT, 'github', NOWS, abh=('openrouter', 'actions'),
          grenzen='Bei Anbieter-Ausfall nur Warnung, kein Fallback', url=ULTRA_IT['url'],
          info='Eine freie Architektur-Anfrage über OpenRouter · grün nur bei bestätigter API-Antwort (DR_ULTRA_RESULT PASS), früher HTTP 404') | {'at': ULTRA_IT['at']}
     if ULTRA_IT else wf_comp('nultra', 'Nemotron Ultra', 'Nemo Ultra', 'ai', None, 'Eine freie Architektur-Anfrage über OpenRouter', ('openrouter', 'actions'))),
]
KIT = [
    comp('stack15', 'Stack15+', 'Stack15+', 'kit', 'ok' if ST15_OK else 'wait', (True, None, True, bool(st15)),
         'Rollen, Methoden und Prüfungen in engineering-team/', 'Integrationstest test_stack15_integration im Quality-Lauf', 'github', NOWS,
         version=HEAD_FULL[:7] if st15 else '', abh=('github', 'actions'), grenzen='30 Rollen-Vorlagen, keine 30 laufenden Bots',
         url=f'{G}/blob/{HEAD_FULL}/engineering-team/SOURCES.json', info=f'{BR} · SOURCES.json'),
    reg_comp('superpowers', 'Superpowers · Taste', 'Superpowers', 'Engineering Team Kit / Superpowers / Taste'),
    reg_comp('gstack', 'gstack', 'gstack', 'gstack'),
    reg_comp('pstack', 'pstack', 'pstack', 'pstack'),
    ecc_comp(),
    reg_comp('pocock', 'Matt Pocock Skills', 'Pocock', 'Matt Pocock Skills'),
    reg_comp('wiki', 'LLM Wiki', 'LLM Wiki', 'Karpathy LLM Wiki', abh=('github', 'drive')),
    reg_comp('bmad', 'BMAD', 'BMAD', 'BMAD Method'),
    reg_comp('speckit', 'Spec Kit', 'Spec Kit', 'GitHub Spec Kit'),
    reg_comp('openhands', 'OpenHands', 'OpenHands', 'OpenHands SDK'),
    reg_comp('cursor', 'Cursor Team Kit', 'Cursor Kit', 'Cursor Team Kit'),
    reg_comp('thermos', 'Thermos', 'Thermos', 'Thermos'),
    reg_comp('agentcompat', 'Agent Compatibility', 'Agent Compat', 'Agent Compatibility'),
    reg_comp('orchestrate', 'Orchestrate', 'Orchestrate', 'Orchestrate'),
    reg_comp('teaching', 'Teaching', 'Teaching', 'Teaching'),
]
gh_ok = bool(repo)
AUS_GRUND = 'Bewusst aus (Owner, 31.12.): Monitoring braucht nur freien Lesezugriff, ohne Projekte anzulegen oder Geld auszugeben'
def aus(c, grund=AUS_GRUND, weg='Begonnene oder bestehende Anmeldung in claude.ai unter Einstellungen → Connectoren trennen'):
    """Vom Owner bewusst ausgeschaltet: grau, kein Blocker; der Grund steht in der Karte."""
    return c | {'status': 'none', 'wort': 'Aus', 'ergebnis': grund, 'info': (c.get('info') or '') + ' · ' + weg}
def INC(name):  # begonnene, nicht abgeschlossene Anmeldung = keine Verbindung (rot), sonst wie bisher Aufmerksamkeit
    return 'fail' if ((PROBES.get('verzeichnis') or {}).get('status') or {}).get(name) == 'connect_incomplete' else 'wait'
def CONN_TXT(name):
    return 'claude.ai: Anmeldung begonnen, nicht abgeschlossen' if INC(name) == 'fail' else 'in claude.ai nicht verbunden'
INFRA = [
    comp('github', 'GitHub', 'GitHub', 'infra', ('wait' if PR_STAT['Rot'] else 'ok') if gh_ok else 'fail', (True, True, True, True),
         ('Kein PR offen' if not prs else f"{len(prs)} {'PR' if len(prs) == 1 else 'PRs'} offen") + (f", {PR_STAT['Rot']} mit roten Checks" if PR_STAT['Rot'] else ''),
         f'Arbeitszweig {BR}', 'github', NOWS, version=head_sha, grenzen='main enthält nur den ersten Commit', url=G,
         info='Veröffentlichung nur nach Freigabe durch den Owner') | {'at': repo['pushed_at']},
    comp('actions', 'GitHub Actions', 'Actions', 'infra', 'fail' if red_wf else 'ok', (True, True, True, not red_wf),
         f'{len(wf_items)} Workflows · {sum(1 for r_ in recent if r_["status"] != "completed")} laufen gerade', f'{green_wf} von {len(wf_items)} grün',
         'github', NOWS, abh=('github',), grenzen='Nur lesende Rechte, Aktionen fest gepinnt', url=G + '/actions'),
    comp('sites', 'Sites', 'Sites', 'infra', 'ok', (True, True, True, True), 'Öffentliche RC210-Version', 'RC211 noch nicht veröffentlicht', 'bericht', REP_AT,
         version='RC210', abh=('chatgpt',), grenzen='Status nur über Dot prüfbar'),
    aus(comp('vercel', 'Vercel', 'Vercel', 'infra', INC('Vercel'), (True, True, False, False), 'Laut Bericht: alte Vorschau dr-v185-preview (ChatGPT-Seite)', 'Nicht mit dem aktuellen Repo verknüpft · ' + CONN_TXT('Vercel'), 'bericht', REP_AT,
         abh=('github',), grenzen='Connector kann Projekte anlegen und Deployments auslösen; Hobby-Konto; nur ein Backend wählen', info='Nicht mit dem aktuellen Repo verknüpft')),
    comp('supabase', 'Supabase', 'Supabase', 'infra', 'none', (True, False, False, False), 'Laut Bericht: Projekt BGK Test inaktiv (ChatGPT-Seite)',
         'Bewusst aus: nur Lesezugriff auf Status erlaubt (Owner, 31.12.)', 'bericht', REP_AT,
         grenzen='Der Verzeichnis-Connector darf Projekte anlegen und Kosten auslösen: nicht bestätigen',
         info='Nur so zulässig: eigener Connector mit https://mcp.supabase.com/mcp?project_ref=<Projekt-ID>&read_only=true&features=database,docs '
              '(read_only entfernt schreibende Werkzeuge, project_ref entfernt Konto-Werkzeuge wie Projekt anlegen; laut offizieller Supabase-MCP-Doku) · '
              'Begonnene Anmeldung in claude.ai abbrechen') | {'wort': 'Aus'},
    comp('drive', 'Google Drive', 'Drive', 'infra', 'ok' if probed('drive') else 'wait', (True, bool(probed('drive')), None, True), 'Engineering Wiki und Prüfjournal',
         (probed('drive') or {}).get('info', 'Keine Probe') , 'claude', PROBES.get('at') or REP_AT,
         abh=(), grenzen='Keine Synchronisierung mit GitHub', probe={'server': 'Google Drive', 'tool': 'list_recent_files', 'input': {'pageSize': 1, 'excludeContentSnippets': True}}),
]
def VZ_STATE(name):
    s = ((PROBES.get('verzeichnis') or {}).get('status') or {}).get(name)
    return {'connected': 'Probe am ' + day(PROBES['at']), 'connect_incomplete': 'Anmeldung nicht abgeschlossen'}.get(s, 'nicht geprüft') if PROBES.get('at') else 'nicht geprüft'
def cai(id, name, kurz, info, beitrag=None, probe_id=None):
    p = probed(probe_id or id)
    return comp(id, name, kurz, 'conn', 'none', (True, bool(p) if p else None, False, beitrag), 'Verbunden in claude.ai · ' + (p['info'] if p else 'nicht geprüft'),
                'Antwortet; Arbeit mit D | R nicht belegt' if p else 'Keine Probe', 'claude', PROBES.get('at') or NOWS,
                grenzen='Nur lesende Probe; keine Kontodaten in D | R Live', info=info)
VZ = PROBES.get('verzeichnis') or {}
def vz_state(name):
    """Zustand laut letzter Verzeichnis-Probe: connected, connect_incomplete, absent oder None (nicht geprüft)."""
    st = (VZ.get('status') or {}).get(name)
    if st: return st
    if any(n == name or n.startswith(name + ' ') for n in (VZ.get('nicht_installiert') or []) + (VZ.get('nicht_gefunden') or [])): return 'absent'
    return None
def fehlt(id, name, kurz, info, grenzen, dir_ok=True):
    st, at = vz_state(name), VZ.get('at') or NOWS
    if st == 'connected':
        return comp(id, name, kurz, 'conn', 'none', (True, True, None, None), 'Verbunden in claude.ai · Probe am ' + day(at), 'Antwortet; Arbeit mit D | R nicht belegt', 'claude', at, grenzen=grenzen, info=info)
    if st is None:
        return comp(id, name, kurz, 'conn', 'none', (None, None, None, None), 'Nicht geprüft', 'Keine Verzeichnis-Probe', 'claude', at, grenzen=grenzen, info=info)
    return comp(id, name, kurz, 'conn', 'fail', (False, False, False, False),
                'claude.ai: Anmeldung begonnen, nicht abgeschlossen' if st == 'connect_incomplete' else 'In claude.ai nicht verbunden · Probe am ' + day(at),
                ('Offizieller Connector im Verzeichnis' if dir_ok else 'Kein offizieller Connector gefunden'), 'claude', at,
                grenzen=grenzen, info=info + (' · Weg: ' + ROUTE.format(name) if dir_ok else ''))
def qa_step(prefix):
    """Ergebnis eines benannten Schritts im letzten abgeschlossenen Browser-QA-Lauf auf BR (eine Anfrage)."""
    q = next((r_ for r_ in recent if r_['path'].endswith('quality.yml') and r_['head_branch'] == BR and r_['status'] == 'completed'), None)
    if not q: return None
    try: jobs = api(f"repos/{REPO}/actions/runs/{q['id']}/jobs")['jobs']
    except SystemExit: return None
    st = next((s for j in jobs for s in j.get('steps', []) if s['name'].startswith(prefix)), None)
    return st and {'ok': st['conclusion'] == 'success', 'name': st['name'], 'at': q['updated_at'], 'url': q['html_url']}
def reverse_api_comp():
    s = qa_step('Reverse API observation')
    base = dict(abh=('github', 'actions', 'playwright'), grenzen='Upstream-CLI nicht installiert; nur lokale synthetische GET-Endpunkte, keine externen oder schreibenden Anfragen')
    if not s:
        return comp('reverseapi', 'Reverse API Engineer', 'Reverse API', 'conn', 'wait', (True, None, True, None), 'Lokaler Pilot: Beobachtung der Admin-API',
                    'Kein CI-Beleg', 'registry', NOWS, url=f'{G}/blob/{BR}/engineering-team/REVERSE-API-WORKFLOW.md', **base)
    return comp('reverseapi', 'Reverse API Engineer', 'Reverse API', 'conn', 'ok' if s['ok'] else 'fail', (True, None, True, s['ok']),
                'Lokaler Pilot: Beobachtung der Admin-API in Browser-QA', ('CI-Schritt grün' if s['ok'] else 'CI-Schritt rot') + ' · ' + s['name'][:60],
                'github', NOWS, version='0.20.0 · dca472c', url=s['url'], **base) | {'at': s['at']}
CONN = [
    wf_comp('playwright', 'Playwright · WebKit · axe', 'Playwright', 'conn', qa_item, 'Browser-QA in Chromium und WebKit, Barrierefreiheit mit axe', ('actions',), 'Emulation, kein echtes Gerät'),
    comp('ghconn', 'GitHub-Connector', 'GitHub-Conn.', 'conn', 'none', (False, False, None, None), 'Optional · bewusst nicht verbunden',
         'Live-Daten liest der eigene Server direkt über die GitHub-API', 'claude', VZ.get('at') or NOWS, abh=('github',),
         grenzen='Keine zusätzlichen GitHub-Rechte; die claude.ai-Anbindung synchronisiert nur Dateien, ohne Commit-Verlauf und PRs',
         info='Entscheidung Dot 31.12.: vorerst deaktiviert · Den GitHub-Zugriff des Servers zeigt der Status oben rechts') | {'wort': 'Optional'},
    cai('figma', 'Figma', 'Figma', 'Design-Dateien; laut Registry nur Referenz'),
    cai('canva', 'Canva', 'Canva', 'Design-Werkzeug'),
    cai('notion', 'Notion', 'Notion', 'Notizen; Engineering Wiki liegt in Google Drive'),
    comp('expo', 'Expo', 'Expo', 'conn', 'none', (True, True, False, None), 'Verbunden in claude.ai · ' + VZ_STATE('Expo'),
         'Kein Expo-Projekt: die D | R-App in mobile/ nutzt Capacitor', 'claude', PROBES.get('at') or NOWS,
         grenzen='Funktionstest braucht ein Expo-Projekt; Builds verbrauchen Kontingent, nur nach Freigabe', info='Kein Handlungsbedarf, solange mobile/ bei Capacitor bleibt'),
    fehlt('context7', 'Context7', 'Context7', 'Aktuelle Bibliotheks-Doku für Reviews', 'Nur lesend; kostenlos'),
    aus(fehlt('lovable', 'Lovable', 'Lovable', 'Laut Bericht auf ChatGPT-Seite verbunden, ohne Bezug zu D | R', 'Kann Projekte anlegen und veröffentlichen; nur nach Freigabe')),
    comp('appdeploy', 'AppDeploy', 'AppDeploy', 'conn', 'none', (None, None, False, None), 'Laut Bericht auf ChatGPT-Seite lesbar', 'Kein claude.ai-Connector gefunden', 'bericht', REP_AT,
         grenzen='Status nur über Dot'),
    aus(fehlt('todoist', 'Todoist', 'Todoist', 'Nur für konkrete freigegebene Aufgaben', 'Kein Kontozugriff im Allgemeinen'), 'Bewusst aus: nur für konkrete freigegebene Aufgaben, nicht für Monitoring'),
    aus(fehlt('runway', 'Runway', 'Runway', 'Nur für konkrete freigegebene Aufgaben (Video)', 'Generierung kostet Credits; nur nach Freigabe'),
        'Bewusst aus (Owner, 31.12.): in D | R nicht genutzt; für BRUU! nur je Videoaufgabe mit vereinbartem Credit-Budget'),
    (cai('outlook', 'Outlook E-Mail', 'Outlook', 'Über den Microsoft-365-Connector; nur für konkrete freigegebene Aufgaben', probe_id='m365')
     | {'grenzen': 'Connector hat weite Rechte (Mail.Send, Files.ReadWrite.All); D | R nutzt nur Lesen und nur auf Auftrag'}
     if probed('m365') else
     fehlt('outlook', 'Outlook E-Mail', 'Outlook', 'Über den Microsoft-365-Connector; nur für konkrete freigegebene Aufgaben', 'Kein allgemeiner Postfachzugriff')),
    comp('ponytail', 'Ponytail', 'Ponytail', 'conn', 'none', (None, None, None, None), 'Weder im Repo noch im Connector-Verzeichnis gefunden', 'Nicht installiert', 'registry', NOWS,
         grenzen='Erst nach Quelle und Prüfung aufnehmen'),
    comp('graphify', 'Graphify', 'Graphify', 'conn', 'none', (True, None, True, None), 'Lokaler Pilot: Abhängigkeitsgraph ohne Sprachmodell', 'Keine Daten · nur lokal, Quelle: Tool-Registry', 'registry', NOWS,
         grenzen='Keine eigene CI-Prüfung; keine doppelte Prüfung nur für einen grünen Punkt',
         version='0.9.137', abh=('github',), url=f'{G}/blob/{BR}/engineering-team/TOOL-REGISTRY.json'),
    reverse_api_comp(),
    comp('extra', 'Weitere Connectoren', 'Weitere', 'conn', 'none', (True, True, False, False),
         ', '.join((PROBES.get('verzeichnis') or {}).get('weitere') or []) or '–', 'Verbunden in claude.ai, nicht Teil von D | R', 'claude', (PROBES.get('verzeichnis') or {}).get('at') or NOWS,
         grenzen='Nicht für D | R genutzt; generierende Dienste können Credits kosten', info='Getrennt geführt, damit nichts doppelt zählt'),
    comp('abgelehnt', 'Bewusst nicht verbunden', 'Abgelehnt', 'conn', 'none', (False, False, False, False),
         ', '.join(t['name'].split(' / ')[0] for t in REG if t.get('mode') in ('not-connected', 'evaluated')), 'Laut Registry absichtlich draußen', 'registry', NOWS,
         grenzen='Kein Handlungsbedarf'),
]
CASE_K = {'Schwaketenbad': 'Schwaketen', 'Bodensee-Therme': 'Therme', 'Belegungsplan': 'Belegung', 'THE SALON': 'Salon', 'Freshbites': 'Freshbites', 'DANCE4YOU': 'Dance4You'}
CASEC = []
for n in case_nodes:
    P = {p['name']: p for p in n['teile']}
    off = P['Offline (PWA)']['status'] == 'ok'
    CASEC.append(comp('case-' + n['id'], n['name'], CASE_K.get(n['name'], n['name']), 'cases', 'ok' if n['status'] == 'ok' and off else 'wait',
                      (P['Web-App gebaut']['status'] == 'ok', None, n['status'] == 'ok', off), n['info'].split(' · ')[0] + ' · ' + P['Web-App gebaut']['wert'],
                      n['result'] + ('' if off else ' · nicht offline'), 'github', NOWS, version=P['Letzte Änderung'].get('wert', ''),
                      abh=('github', 'actions', 'playwright', 'sites'), grenzen='Nicht am echten Gerät geprüft' + ('' if n['name'] == 'Belegungsplan' else '; inoffizielles Konzept'),
                      url=n['url'], info=n['info'].split(' · ')[3]) | {'at': n.get('at'), 'teile': n['teile']})
# Owner, 31.12.: nur funktionierende Werkzeuge zeigen. Nicht verbunden, bewusst aus, manuell oder ohne Beleg wird ausgeblendet.
# Ein Ausfall eines genutzten Werkzeugs (Beleg aus GitHub) bleibt sichtbar.
# Nur Quellen, die der Sammler selbst abruft: kein Bericht (Snapshot) und keine einmalige Probe (Owner, 31.12.).
LIVE_Q = ('github', 'registry')
def zeigen(m): return m['quelle'] in LIVE_Q and (m['status'] == 'ok' or (m['quelle'] == 'github' and m['status'] in ('fail', 'wait')))
AUSGEBLENDET = [m['id'] for m in AI + INFRA + CONN if not zeigen(m)]
AI, INFRA, CONN = ([m for m in ms if zeigen(m)] for ms in (AI, INFRA, CONN))
for _m in AI + KIT + INFRA + CONN + CASEC: _m['abh'] = [a for a in _m['abh'] if a not in AUSGEBLENDET]
CL = [('ai', 'AI Team', 'Agenten', AI), ('kit', 'Engineering Kit', 'Methoden', KIT), ('infra', 'Infrastruktur', 'Plattform', INFRA),
      ('conn', 'Plugins und Connectoren', 'Werkzeuge', CONN), ('cases', 'Sechs Cases', 'Mobile Web-Apps', CASEC)]
ORD = {'fail': 0, 'wait': 1, 'ok': 2, 'none': 3}
def cnt(ms): return {k: sum(m['status'] == k for m in ms) for k in ORD}
cluster = []
for cid, name, kind, ms in CL:
    c = cnt(ms)
    live_fail = any(m['status'] == 'fail' and m['quelle'] == 'github' for m in ms)
    worst = 'fail' if live_fail else 'wait' if c['wait'] or c['fail'] else 'ok' if c['ok'] else 'none'
    cluster.append({'id': cid, 'name': name, 'kind': kind, 'status': worst, 'zahl': c,
                    'result': f"{c['ok']} läuft" + (f" · {c['wait']} prüfen" if c['wait'] else '') + (f" · {c['fail']} nicht verbunden" if c['fail'] else '') + (f" · {c['none']} ohne Daten" if c['none'] else ''),
                    'members': sorted(ms, key=lambda m: ORD[m['status']])})
ALL = [m for c in cluster for m in c['members']]
CORE_FAIL = [m['name'] for m in ALL if m['status'] == 'fail' and m['quelle'] == 'github']
P0 = [p for p in offen if p.get('wert') == 'P0' and p['status'] != 'ok']
G_ST = 'fail' if CORE_FAIL else 'wait' if P0 else 'ok'
system = {'zentrum': {'id': 'dr', 'name': 'D | R', 'status': G_ST,
                      'titel': ('Störung: ' + ', '.join(CORE_FAIL[:3])) if CORE_FAIL else (f'Läuft · {len(P0)} Blocker P0' if P0 else 'Läuft, nichts offen'),
                      'zahl': cnt(ALL), 'ausgeblendet': AUSGEBLENDET, 'quellen': {k: v for k, v in SRC.items() if any(m['quelle'] == k for m in ALL)}, 'version': head_sha, 'zweig': BR, 'probe_at': PROBES.get('at')},
          'cluster': cluster}

# ======================= Live-Kacheln =======================
ai_live = [m for m in AI if m['quelle'] == 'github' and m['status'] == 'ok']
nach = next(g for g in doku if g['kurz'] == 'Nachweise')['punkte']
vers = next(g for g in doku if g['kurz'] == 'Versionen')['punkte']
def ci_counts():
    q = next((r_ for r_ in recent if r_['path'].endswith('quality.yml') and r_['head_branch'] == BR and r_['status'] == 'completed'), None)
    if not q: return None
    try:
        jobs = api(f"repos/{REPO}/actions/runs/{q['id']}/jobs")['jobs']
        verify = next((j for j in jobs if j['name'] == 'verify'), None)
        if not verify or verify.get('conclusion') == 'skipped': return None
        log = job_log(verify['id']) or ''
    except (SystemExit, subprocess.TimeoutExpired):
        return None
    g = lambda rx: (lambda m: int(m.group(1)) if m else None)(re.search(rx, log))
    return {'tests': g(r'(?:ℹ|#) tests (\d+)'), 'pass': g(r'(?:ℹ|#) pass (\d+)'), 'fail': g(r'(?:ℹ|#) fail (\d+)'), 'team': g(r'Ran (\d+) tests'),
            'compat': (lambda m: m.group(1) + '/' + m.group(2) if m else None)(re.search(r'"passed": (\d+), "total": (\d+)', log)),
            'at': q['updated_at'], 'url': q['html_url'], 'sha': q['head_sha'][:7]}
CI_N = ci_counts()
for p in nach:
    if p['name'] == 'Unit-Tests' and CI_N and CI_N['tests']:
        p.update({'wert': f"{CI_N['pass']}/{CI_N['tests']}", 'info': f"npm test im Quality-Lauf @ {CI_N['sha']} · Team {CI_N['team']} · Kompatibilität {CI_N['compat']}",
                  'status': 'ok' if not CI_N['fail'] else 'fail', 'at': CI_N['at'], 'url': CI_N['url']})
nach[4:4] = ([dict(SERVER_ITEM)] if SERVER_ITEM['status'] == 'ok' else []) + [STACK15]
cases_ok = sum(m['status'] == 'ok' for m in CASEC)
todo = [p for p in offen if p['status'] != 'ok']
CSTAT = {c['id']: c['status'] for c in cluster}
live_more = [
    {'kurz': 'Cases', 'titel': 'Sechs mobile Cases', 'wert': f'{cases_ok}/{len(CASEC)}', 'sub': 'bereit', 'status': CSTAT['cases'],
     'punkte': [{'name': m['name'], 'info': m['ergebnis'], 'wert': m['version'], 'status': m['status'], 'at': m.get('at'), 'url': m.get('url')} for m in CASEC]},
    {'kurz': 'AI Team', 'titel': 'AI Team: Aktivität und Beitrag', 'wert': f'{len(ai_live)} live', 'sub': 'belegt in GitHub',
     'status': CSTAT['ai'],
     'punkte': [{'name': m['name'], 'info': ('Bericht · ' if m['quelle'] == 'bericht' else '') + m['aktiv'], 'wert': {'ok': 'läuft', 'wait': 'prüfen', 'fail': 'Fehler', 'none': '–'}[m['status']],
                 'status': m['status'] if m['status'] != 'none' else 'off', 'at': m.get('at') or (REP_AT if m['quelle'] == 'bericht' else None), 'url': m.get('url')} for m in sorted(AI, key=lambda m: (m['quelle'] != 'github', ORD[m['status']]))]},
    {'kurz': 'Tests', 'titel': 'Tests und Nachweise', 'wert': f"{CI_N['pass']}/{CI_N['tests']}" if CI_N and CI_N['tests'] else '–', 'sub': 'Unit in CI' if CI_N and CI_N['tests'] else 'nicht in CI',
     'status': 'fail' if any(p['status'] == 'fail' for p in nach) else 'ok' if UNIT_IN_CI else 'wait', 'punkte': nach},
    {'kurz': 'Blocker', 'titel': 'Offene Fragen und Blocker', 'wert': str(len(todo)), 'sub': f'{len(P0)} davon P0', 'status': 'wait' if todo else 'ok', 'punkte': todo},
    {'kurz': 'Versionen', 'titel': 'Versionen und Releases', 'wert': KANDIDAT[:7], 'sub': 'freigegeben' if FREI else 'Kandidat',
     'status': 'wait', 'punkte': vers},
]
proc_group['kurz'] = 'Prozesse'; proc_group['sub'] = f"laufen · {len(proc_group['punkte'])} in 24 h"
data = {'v': 4, 'at': NOWS, 'dauer': round(time.time() - T0, 1), 'anfragen': CALLS[0], 'quelle': 'GitHub REST API · ' + REPO,
        'live': {'titel': titel, 'text': text, 'verlauf': verlauf, 'tage': TAGE, 'gruppen': [
            {'kurz': 'CI', 'titel': 'Workflows', 'wert': f'{len(red_wf)}' if red_wf else f'{green_wf}/{len(wf_items)}',
             'sub': f'rot von {len(wf_items)}' if red_wf else 'alle grün', 'status': 'fail' if red_wf else 'ok',
             'stats': [{'k': 'Erfolg', 'v': f"{round(100 * sum(x['s'] == 'ok' for x in verlauf) / max(1, len(verlauf)))} %"},
                       {'k': 'Ø Dauer', 'v': de(round(sum(x['m'] for x in verlauf) / max(1, len(verlauf)), 1)) + ' min'},
                       {'k': 'Läufe', 'v': str(len(verlauf))}],
             'punkte': sorted(wf_items, key=lambda i: (i['status'] == 'fail', i.get('at') or ''), reverse=True)},
            {'kurz': 'Commits', 'titel': 'Commits auf ' + BR, 'at': cm_items[0]['at'] if cm_items else None, 'sub': 'letzter', 'status': 'ok', 'punkte': cm_items,
             'stats': [{'k': 'Claude', 'v': str(sum(i['wert'] == 'Claude' for i in cm_items))}, {'k': 'Owner', 'v': str(sum(i['wert'] == 'Owner' for i in cm_items))},
                       {'k': 'Head', 'v': head_sha or '–'}]},
            {'kurz': 'PRs', 'titel': 'Pull Requests', 'wert': str(len(prs)), 'sub': (f"offen · {PR_STAT['Rot']} rot" if PR_STAT['Rot'] else 'offen'), 'status': 'wait' if PR_STAT['Rot'] or PR_STAT['Konflikt'] else 'ok',
             'stats': [{'k': 'Bereit', 'v': str(PR_STAT['Bereit'])}, {'k': 'Rot', 'v': str(PR_STAT['Rot'])}, {'k': 'Ruht', 'v': str(PR_STAT['Ruht'])}],
             'punkte': pr_items}, proc_group] + live_more},
        'system': system}
strip_now(data['live'])
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(OUT, len(json.dumps(data, ensure_ascii=False)), f'{data["dauer"]} s', f'{CALLS[0]} Anfragen', system['zentrum']['titel'])
