"""Offline release checks and isolated browser probes. No deployment authority."""
import argparse
import json
import math
import re
import threading
import time
import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROUTES = dict(home='/', aqua='/schwaketenbad/?view=app',
              therme='/bodensee-therme/?view=app', plan='/belegungsplan/?view=app',
              salon='/the-salon/app/', fresh='/freshbites/app/', dance='/dance4you/app/')
SIZES = [(320,568),(360,640),(390,844),(430,932),(1440,900)]
LIMITS = dict(errors=0, overflow=1, pixels=.005, load=2500)
REQUIRED = ['ci','review','security','ios','android','allControls','accessibility',
            'rollbackTest','wikiRegression','designReview','stack9Evidence']
CHANGES = Path(__file__).resolve().parents[1]/'visual-changes.json'
SCORES = dict(performance=95, accessibilityScore=95, seo=95, fps=60)

def numeric(n):
    return type(n) in (float,int) and math.isfinite(n) and n >= 0

def failures(row):
    bad = [k for k in ('content','reload') if row.get(k) is not True]
    if row.get('status') != 200:
        bad.append('status')
    for key,limit in LIMITS.items():
        n = row.get(key)
        if not numeric(n) or n > limit or (key=='load' and n==0):
            bad.append(key)
    return bad

def release(data, head):
    issues = []
    if not re.fullmatch('[a-f0-9]{40}',head) or data.get('head') != head:
        issues.append('stale head')
    rollback = data.get('rollback')
    if not isinstance(rollback,str) or not re.fullmatch('[a-f0-9]{40}',rollback) or rollback == head:
        issues.append('rollback')
    issues.extend(k for k in REQUIRED if data.get(k) != 'PASS')
    for k,target in SCORES.items():
        n = data.get(k)
        if not numeric(n) or n < target or (k!='fps' and n>100):
            issues.append(k)
    for k in ('openP0P1','paidCalls'):
        if type(data.get(k)) is not int or data[k]!=0:
            issues.append(k)
    return issues

def intended(rows, declared, baseline_head):
    """Routes whose look changes on purpose. Only pixels, only against the named baseline, only when measured."""
    if not declared or declared.get('base') != baseline_head or not str(declared.get('reason','')).strip():
        return []
    return [f'{name}-{w}' for name in declared.get('routes',[]) if name in ROUTES for w,_ in SIZES
            if failures(rows.get(f'{name}-{w}',{})) == ['pixels'] and numeric(rows[f'{name}-{w}'].get('pixels'))]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def difference(target,reference,size):
    from PIL import Image, ImageChops
    w,h = size
    a,b = [Image.open(p).convert('RGB') for p in (target,reference)]
    if a.size == b.size == size:
        diff = ImageChops.difference(a,b)
        red, green, blue = diff.split()
        mask = ImageChops.lighter(ImageChops.lighter(red, green), blue).point(lambda x: 255 if x>12 else 0)
        pixels = mask.histogram()[255]/(w*h)
        if pixels>LIMITS['pixels']:
            diff.save(target.with_suffix('.diff.png'))
        return pixels

def probe(browser, origin, route, size, target, reference):
    w,h = size
    ctx = browser.new_context(viewport=dict(width=w,height=h),is_mobile=w<600,
                              has_touch=w<600, locale='de-DE',timezone_id='Europe/Berlin',
                              reduced_motion='reduce',service_workers='block')
    ctx.route('**/*',lambda r: r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.clock.set_fixed_time(datetime.datetime(2026, 12, 29, 12, 0, tzinfo=datetime.timezone.utc))
    errors = []
    page.on('pageerror',lambda _: errors.append('exception'))
    page.on('console',lambda m: errors.append('console') if m.type=='error' else None)
    page.on('response',lambda r: errors.append(str(r.status)) if r.status>=400 else None)
    try:
        started = time.perf_counter()
        response = page.goto(origin+route, wait_until='load')
        elapsed_ms = (time.perf_counter() - started) * 1000
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(300)
        row = page.evaluate("""expectedWidth => ({
            overflow: Math.max(0,document.documentElement.scrollWidth-expectedWidth,innerWidth-expectedWidth),
            content: document.body.innerText.trim().length>0
        })""", w)
        row['load'] = elapsed_ms
        row['status'] = response.status
        page.screenshot(path=str(target),animations='disabled')
        if reference and reference.is_file():
            row['pixels'] = difference(target, reference, size)
        row['reload'] = page.reload().status==200 and page.evaluate('document.body.innerText.trim().length>0')
        row['errors'] = len(errors)
        return row
    finally:
        ctx.close()

def scan(args):
    from playwright.sync_api import sync_playwright
    root = args.root.resolve()
    if not (root/'index.html').is_file() or any(p.is_symlink() for p in root.rglob('*')):
        raise ValueError('Use a built static preview without symlinks')
    args.out.mkdir(parents=True,exist_ok=False)
    rows = {}
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=args.chromium)
        origin = 'http://127.0.0.1:'+str(server.server_port)
        for name,route in ROUTES.items():
            for size in SIZES:
                key = f'{name}-{size[0]}'
                file = key+'.png'
                try:
                    row = probe(browser,origin,route,size,args.out/file,args.baseline/file if args.baseline else None)
                except Exception as exc:
                    row = {'exception':type(exc).__name__, 'detail':str(exc)[:600]}
                rows[key] = row
        browser.close()
        server.shutdown()
    (args.out/'report.json').write_text(json.dumps(dict(head=args.head,rows=rows),indent=2))
    return rows

def check(rows):
    bad = {}
    for name in ROUTES:
        for w,_ in SIZES:
            key = f'{name}-{w}'
            problems = failures(rows.get(key,{}))
            if problems:
                bad[key] = problems
    return bad

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('mode',choices=['capture','compare','gate'])
    parser.add_argument('--root',type=Path,default=Path('preview'))
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--baseline',type=Path)
    parser.add_argument('--chromium')
    parser.add_argument('--head',required=True)
    parser.add_argument('--evidence',type=Path)
    args = parser.parse_args()
    if args.mode=='gate':
        if not args.evidence:
            parser.error('missing evidence')
        report = json.loads((args.out/'report.json').read_text())
        from controls12 import records
        evidence = json.loads(args.evidence.read_text())
        issues = release(evidence,args.head) + records(evidence,args.evidence.resolve().parent)
        if report['head']!=args.head:
            issues.append('stale report')
        bad = check(report['rows'])
        print(json.dumps(dict(blockers=issues, screens=bad)))
        return int(bool(issues or bad))
    if args.mode=='compare' and not args.baseline:
        parser.error('missing baseline')
    rows = scan(args)
    bad = check(rows)
    if args.mode=='capture':
        print('Baseline only. Comparison NOT RUN.')
        bad = {k:v for k,v in bad.items() if v!=['pixels']}
    if args.mode=='compare' and CHANGES.is_file():
        declared = json.loads(CHANGES.read_text())
        known = intended(rows, declared, json.loads((args.baseline/'report.json').read_text()).get('head'))
        if known:
            print('Intended visual change:', declared['reason'], json.dumps({k:round(rows[k]['pixels'],3) for k in known}))
        bad = {k:v for k,v in bad.items() if k not in known}
    print(json.dumps(bad))
    return int(bool(bad))

if __name__=='__main__':
    raise SystemExit(main())
