'use strict';
// D | R Live · zwei Tabs: Live (Gesamtstatus, neun Bereiche) und Stack (zoombare Ökosystem-Karte mit Komponentenkarten).
// Datenquelle: eingebaute Kopie (Schema v4), dann das Dokument life/main der Seiten-Datenbank. Kein Aufruf eines Sprachmodells.
(() => {
  const $ = id => document.getElementById(id);
  const SVG = 'http://www.w3.org/2000/svg';
  const S = s => (s === 'off' || !s ? 'none' : s);
  const WORD = { ok: 'Läuft', wait: 'Prüfen', fail: 'Rot', run: 'Läuft gerade', none: 'Keine Daten' };
  const MEAN = { ok: 'läuft und belegt', wait: 'prüfen oder Aufmerksamkeit', fail: 'Fehler oder nicht verbunden', none: 'keine belegten Daten' };
  const HERO = { ok: 'Alles grün', wait: 'Aufmerksamkeit', fail: 'Störung', none: 'Keine Daten' };
  const PATH = { ok: 'M5 12.5l4.5 4.5L19 7.5', wait: 'M12 6.5v7M12 17.2v.3', fail: 'M7 7l10 10M17 7L7 17', none: 'M7 12h10' };
  const word = (s, c) => (c && c.wort ? c.wort : S(s) === 'fail' && c && c.quelle && c.quelle !== 'github' ? 'Nicht verbunden' : S(s) === 'fail' && c && c.quelle === 'github' ? 'Fehler' : WORD[S(s)]);

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }
  function s(tag, attrs, ...kids) {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    for (const c of kids) if (c) e.append(c);
    return e;
  }
  function icon(st) {
    const v = s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    v.append(s('path', { d: PATH[S(st)] })); return v;
  }
  const pill = (st, c, text) => h('span', { class: 'st ' + S(st) }, icon(st), text || word(st, c));
  const dot = st => h('span', { class: 'dot ' + S(st), role: 'img', 'aria-label': WORD[S(st)] });

  // Zeit: immer absolut und relativ, damit veraltete Werte erkennbar sind
  const pad = n => String(n).padStart(2, '0');
  function abs(iso) {
    if (!iso) return '–';
    const d = new Date(iso); if (isNaN(d)) return '–';
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  // Der Sammler schreibt Uhrzeiten im Text in UTC; die Seite zeigt überall die Ortszeit
  const lokal = t => t.replace(/(\d\d)\.(\d\d)\. (\d\d):(\d\d) UTC/g, (_, d, m, H, M) => abs(`${DATA.at.slice(0, 4)}-${m}-${d}T${H}:${M}:00Z`));
  function rel(iso) {
    if (!iso) return '';
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (isNaN(m)) return '';
    if (m < 1) return 'gerade eben';
    if (m < 60) return `vor ${m} min`;
    if (m < 48 * 60) return `vor ${Math.round(m / 60)} h`;
    return `vor ${Math.round(m / 1440)} T`;
  }

  let DATA = null, BYID = {}, CLUSTER = {}, USED = {};
  const sheet = $('sheet'), body = $('s-body');
  // App-Höhe aus der echten Fensterhöhe (100dvh ist in eingebetteten Ansichten nicht immer richtig)
  const fit = () => document.documentElement.style.setProperty('--app-h', (window.visualViewport ? visualViewport.height : innerHeight) + 'px');
  fit(); addEventListener('resize', fit); window.visualViewport && visualViewport.addEventListener('resize', fit);
  // Gesamtstatus antippen: alle offenen Punkte
  { const hero = $('hero'); hero.setAttribute('role', 'button'); hero.tabIndex = 0; hero.setAttribute('aria-label', 'Offene Punkte anzeigen');
    hero.addEventListener('click', () => openInbox());
    hero.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInbox(); } }); }
  let ANS = {};
  const norm = k => String(k).toLowerCase().trim();
  document.addEventListener('pointerdown', e => { document.documentElement.classList.add('touch'); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.remove('touch'); }, true);

  // ---------------- Live ----------------
  function renderLive(d) {
    const z = d.system.zentrum, L = d.live, st = S(z.status);
    const b = $('g-badge'); b.className = 'badge ' + st; b.replaceChildren(icon(st), HERO[st]);
    const old = Date.now() - new Date(d.at) > STALE;
    $('g-meta').textContent = `Bestätigt ${abs(d.at)} · ${rel(d.at)}${old ? ' · Veraltet' : ''} · ${z.version}`;
    $('g-meta').classList.toggle('old', old);
    $('g-title').textContent = z.titel;
    $('g-text').textContent = lokal(L.text || '');
    const runs = (L.verlauf || []).slice(-24), mx = Math.max(1, ...runs.map(r => r.m));
    $('runs').replaceChildren(...runs.map(r => h('i', { class: S(r.s), style: `height:${Math.round(18 + 82 * Math.sqrt(r.m / mx))}%` })));
    $('runs').setAttribute('aria-label', `Letzte ${runs.length} CI-Läufe: ${runs.filter(r => r.s === 'ok').length} grün, ${runs.filter(r => r.s === 'fail').length} rot`);
    $('g-counts').replaceChildren(...['ok', 'wait', 'fail', 'none'].map(k => h('span', { class: 'chip', title: MEAN[k] }, h('b', null, dot(k), String(z.zahl[k] || 0)), h('span', { class: 'wd', text: WORD[k] }))));
    const order = L.gruppen.map((g, i) => i).sort((x, y) => (S(L.gruppen[y].status) === 'fail') - (S(L.gruppen[x].status) === 'fail') || x - y);
    $('tiles').replaceChildren(...order.map(i => [L.gruppen[i], i]).map(([g, i]) => {
      const gs = S(g.status), val = g.wert != null ? g.wert : rel(g.at).replace('vor ', '');
      return h('button', { type: 'button', class: 'tile ' + gs, 'data-key': 'tile.' + g.kurz, onclick: () => openGroup(i),
        'aria-label': `${g.kurz}: ${val} ${g.sub || ''}, ${WORD[gs]}` },
        h('span', { class: 'k' }, dot(gs), g.kurz), h('span', { class: 'v', text: val }), h('span', { class: 's', text: g.sub || '' }),
        h('span', { class: 'w' }, WORD[gs]));
    }));
  }
  // Probleme (Prüfen, Rot) öffnen eine Detailkarte mit „Mit Claude klären“; alles andere verlinkt direkt.
  function row(p, ctx) {
    const st = S(p.status), problem = (st === 'wait' || st === 'fail') && typeof ctx === 'string';
    const inner0 = [dot(st), h('span', { class: 'mid' }, h('span', { class: 't' }, p.name, ansMark(p.name)), p.info ? h('span', { class: 'i2', text: p.info }) : null),
      h('span', { class: 'r' }, p.wert ? h('span', { class: 'st ' + st, text: p.wert }) : null, p.at ? h('span', { class: 'ago', text: rel(p.at) }) : null)];
    const inner = inner0;
    if (problem) return h('li', null, h('button', { type: 'button', class: 'row', onclick: () => openItem(p, ctx) }, ...inner));
    return h('li', null, p.url ? h('a', { class: 'row', href: p.url, target: '_blank', rel: 'noopener' }, ...inner) : h('div', { class: 'row' }, ...inner));
  }
  function statsBox(stats) {
    return stats && stats.length ? h('dl', { class: 'stats' }, ...stats.map(x => h('div', null, h('dt', { text: x.k }), h('dd', { text: x.v })))) : null;
  }
  function openGroup(i) {
    const g = DATA.live.gruppen[i];
    show({ kind: 'Live · ' + WORD[S(g.status)], title: g.titel, back: null }, () => [
      statsBox(g.stats),
      h('div', { class: 'card' }, h('ul', null, ...(g.punkte || []).map(p => row(p, g.titel)))),
      !(g.punkte || []).length ? h('p', { class: 'note', text: 'Keine Einträge.' }) : null]);
  }

  // ---------------- Stack: Karte ----------------
  const C = { x: 180, y: 180 }, RING = 116;
  const ANG = { ai: -90, kit: -18, infra: 54, cases: 126, conn: 198 };
  const SHORT = { ai: 'AI Team', kit: 'Kit', infra: 'Infra', conn: 'Connect', cases: 'Cases' };
  const pos = id => { const a = (ANG[id] ?? 0) * Math.PI / 180; return { x: C.x + RING * Math.cos(a), y: C.y + RING * Math.sin(a) }; };
  let focus = null, vb = { x: 0, y: 0, w: 360, h: 360 }, anim = 0;
  const HOME = { x: 30, y: 19, w: 300, h: 300 };

  // Mitglieder auf einem Bogen, der zur Mitte D | R eine Lücke lässt (keine Überdeckung mit dem Zentrum)
  function memberPos(cl) {
    const ms = cl.members, n = ms.length, p = pos(cl.id), out = [], GAP = 70, span = 360 - GAP;
    const start = (ANG[cl.id] ?? 0) + 180 + GAP / 2;
    const two = n > 8, big = n > 12, inner = big ? Math.round(n * .4) : two ? Math.ceil(n / 2) : n;
    ms.forEach((m, i) => {
      const ring = two && i >= inner ? 1 : 0, k = ring ? n - inner : inner, j = ring ? i - inner : i;
      const r = ring ? (big ? 122 : 98) : (big ? 64 : two ? 58 : 66), a = (start + span * (k > 1 ? (j + (ring ? .5 : 0)) / (k - (ring ? 0 : 1)) : .5)) * Math.PI / 180;
      out.push({ m, x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) });
    });
    return out;
  }
  function setVB(t, ms = 320) {
    cancelAnimationFrame(anim);
    const f = { ...vb }, t0 = performance.now(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = now => {
      const k = reduce ? 1 : Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      vb = { x: f.x + (t.x - f.x) * e, y: f.y + (t.y - f.y) * e, w: f.w + (t.w - f.w) * e, h: f.h + (t.h - f.h) * e };
      $('graph').setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  const hasAns = n => !!(ANS[norm(n)] && ANS[norm(n)].text);
  const ansMark = n => hasAns(n) ? h('span', { class: 'ansmark', role: 'img', 'aria-label': 'Antwort von Claude' }) : null;
  function trunc(t, n) { return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function node(x, y, r, st, label, sub, aria, act, cls = '') {
    const g = s('g', { class: `n ${S(st)} ${cls}`, tabindex: '0', role: 'button', 'aria-label': aria, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    g.append(s('circle', { r: r + 9, fill: 'transparent' }), s('circle', { class: 'b', r }), s('circle', { class: 'ring', r: r - 1.5 }));
    const sym = s('path', { class: 'sym', d: PATH[S(st)], transform: `translate(${-r * .22} ${-r * .62 + (sub ? 0 : r * .05)}) scale(${r / 54})` });
    if (r >= 20) g.append(sym);
    const t = s('text', { y: r >= 20 ? (sub ? r * .08 : r * .18) : r + 8, 'font-size': r >= 20 ? Math.min(12, r * .4) : 8.2 }); t.textContent = label; g.append(t);
    if (sub) { const t2 = s('text', { class: 's', y: r * .48, 'font-size': Math.min(9.5, r * .3) }); t2.textContent = sub; g.append(t2); }
    if (r < 20) { const sm = s('path', { class: 'sym', d: PATH[S(st)], transform: `translate(${-r * .55} ${-r * .55}) scale(${r / 21.8})` }); g.append(sm); }
    if (cls.includes('ans')) g.append(s('circle', { class: 'ansdot', cx: r * .78, cy: -r * .78, r: Math.max(3, r * .3) }));
    g.addEventListener('click', act);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    return g;
  }
  function drawGraph() {
    const sys = DATA.system, E = $('edges'), N = $('nodes');
    E.replaceChildren(); N.replaceChildren();
    const z = sys.zentrum;
    // Abhängigkeiten zwischen Bereichen aus den Komponenten (abh) zählen
    const link = {};
    for (const cl of sys.cluster) for (const m of cl.members) for (const a of m.abh || []) {
      const to = CLUSTER[a]; if (to && to !== cl.id) { const k = [cl.id, to].sort().join('|'); link[k] = (link[k] || 0) + 1; }
    }
    for (const cl of sys.cluster) {
      const p = pos(cl.id), dim = focus && focus !== cl.id;
      if (!focus) E.append(s('line', { class: 'e', x1: C.x, y1: C.y, x2: p.x, y2: p.y }));
    }
    if (!focus) for (const [k, n] of Object.entries(link)) {
      const [a, b] = k.split('|').map(pos), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const cx = mx + (mx - C.x) * .35, cy = my + (my - C.y) * .35;
      E.append(s('path', { class: 'e dep', d: `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`, 'stroke-width': Math.min(3, .8 + n * .25) }));
    }
    if (!focus) N.append(node(C.x, C.y, 36, z.status, 'D | R', `${z.zahl.ok}/${Object.values(z.zahl).reduce((a, b) => a + b, 0)}`,
      `D | R: ${HERO[S(z.status)]}. ${z.titel}. Übersicht öffnen`, () => openCenter()));
    for (const cl of sys.cluster) {
      const p = pos(cl.id), dim = focus && focus !== cl.id, tot = cl.members.length;
      if (dim) continue;
      const n = node(p.x, p.y, 30, cl.status, SHORT[cl.id] || cl.name, `${cl.zahl.ok}/${tot}`,
        `${cl.name}: ${WORD[S(cl.status)]}, ${cl.result}. ${focus === cl.id ? 'Schließen' : 'Aufklappen'}`,
        () => (focus === cl.id ? home() : expand(cl.id)), focus === cl.id ? 'hub' : '');
      N.append(n);
    }
    if (focus) {
      const cl = sys.cluster.find(c => c.id === focus), p = pos(focus), mp = memberPos(cl), at = {};
      mp.forEach(o => (at[o.m.id] = o));
      for (const o of mp) {
        E.append(s('line', { class: 'e', x1: p.x, y1: p.y, x2: o.x, y2: o.y, opacity: .55 }));
        for (const a of o.m.abh || []) if (at[a]) E.append(s('line', { class: 'e dep', x1: o.x, y1: o.y, x2: at[a].x, y2: at[a].y }));
      }
      for (const o of mp) N.append(node(o.x, o.y, 11, o.m.status, trunc(o.m.kurz || o.m.name, 11), null,
        `${o.m.name}: ${word(o.m.status, o.m)}. ${o.m.ergebnis}.${hasAns(o.m.name) ? ' Antwort von Claude liegt vor.' : ''} Karte öffnen`, () => openMember(o.m.id), hasAns(o.m.name) ? 'ans' : ''));
    }
  }
  function expand(id) {
    focus = id; const p = pos(id), mp = memberPos(DATA.system.cluster.find(c => c.id === id));
    const xs = [p.x, ...mp.map(o => o.x)], ys = [p.y, ...mp.map(o => o.y)], pad = 30;
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad + 6, w = Math.max(x1 - x0, y1 - y0);
    drawGraph(); renderList(); setVB({ x: (x0 + x1 - w) / 2, y: (y0 + y1 - w) / 2, w, h: w });
    const m = document.querySelector('.map'); if (m.getBoundingClientRect().top < 0) m.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function home() { focus = null; drawGraph(); renderList(); setVB(HOME); }

  function renderList() {
    const sys = DATA.system;
    $('v-stack').classList.toggle('focus', !!focus);
    if (!focus) {
      $('list-label').textContent = 'Bereiche';
      $('list').replaceChildren(...sys.cluster.map(cl => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => expand(cl.id) },
        dot(cl.status), h('span', { class: 'mid' }, h('span', { class: 't', text: cl.name }), h('span', { class: 'i2', text: cl.result })),
        h('span', { class: 'r' }, pill(cl.status), h('span', { class: 'ago', text: cl.members.length + ' Teile' }))))));
    } else {
      const cl = sys.cluster.find(c => c.id === focus);
      $('list-label').textContent = cl.name + ' · ' + cl.result;
      $('list').replaceChildren(...cl.members.map(m => h('li', null, memberRow(m))));
    }
  }
  function memberRow(m, back) {
    return h('button', { type: 'button', class: 'row', onclick: () => openMember(m.id, back) }, dot(m.status),
      h('span', { class: 'mid' }, h('span', { class: 't' }, m.name, ansMark(m.name)), h('span', { class: 'i2', text: m.ergebnis })),
      h('span', { class: 'r' }, pill(m.status, m), h('span', { class: 'ago', text: m.quelle === 'bericht' ? 'Bericht' : rel(m.at || m.sync) })));
  }

  // ---------------- Blatt mit Verlauf (zurück) ----------------
  const trail = [];
  function show(meta, build, push) {
    if (!push) trail.length = 0;
    trail.push({ meta, build });
    paint();
    if (!sheet.open) sheet.showModal();
    $('s-title').focus({ preventScroll: true }); // Fokus auf den Titel, nicht auf den ×-Knopf: kein Ring beim Öffnen
    sheet.scrollTop = 0;
  }
  function paint() {
    const { meta, build } = trail[trail.length - 1], prev = trail[trail.length - 2];
    $('s-kind').textContent = meta.kind; $('s-title').textContent = meta.title;
    $('s-back').hidden = !prev; $('s-back-label').textContent = prev ? prev.meta.title : '';
    body.replaceChildren(...build().filter(Boolean));
  }
  $('s-back').onclick = () => { trail.pop(); paint(); };
  $('s-close').onclick = () => sheet.close();
  // Ein Tipp außerhalb des Blatts schließt es UND trifft gleich das Ziel darunter (kein zweiter Tipp nötig).
  sheet.addEventListener('click', e => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientY >= r.top && e.clientX >= r.left && e.clientX <= r.right) return;
    sheet.close();
    const t = document.elementFromPoint(e.clientX, e.clientY);
    const hit = t && t.closest('#graph .n, .row, .tile, .dock button, button, a');
    if (hit) hit.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY }));
  });
  sheet.addEventListener('close', () => { trail.length = 0; });

  function openCenter() {
    const z = DATA.system.zentrum;
    show({ kind: 'Ökosystem · ' + HERO[S(z.status)], title: 'D | R' }, () => [
      h('p', { class: 'lead', text: z.titel }),
      h('dl', { class: 'stats' }, ...['ok', 'wait', 'fail'].map(k => h('div', null, h('dt', { text: WORD[k] }), h('dd', { text: String(z.zahl[k] || 0) })))),
      h('dl', { class: 'facts' }, h('dt', { text: 'Zweig' }), h('dd', { text: z.zweig }), h('dt', { text: 'Head' }), h('dd', { text: z.version }),
        h('dt', { text: 'Stand' }), h('dd', { text: `${abs(DATA.at)} · ${rel(DATA.at)}` }), ...(z.zahl.none ? [h('dt', { text: 'Ohne Daten' }), h('dd', { text: String(z.zahl.none) })] : [])),
      h('p', { class: 'label', text: 'Quellen' }),
      h('dl', { class: 'facts' }, ...Object.entries(z.quellen).flatMap(([k, v]) => [h('dt', null, h('span', { class: 'src ' + k, text: k })), h('dd', { text: v })])),
      h('p', { class: 'label', text: 'Bereiche' }),
      h('div', { class: 'card' }, h('ul', null, ...DATA.system.cluster.map(cl => h('li', null, h('button', { type: 'button', class: 'row', onclick: () => openCluster(cl.id, true) },
        dot(cl.status), h('span', { class: 'mid' }, h('span', { class: 't', text: cl.name }), h('span', { class: 'i2', text: cl.result })), pill(cl.status))))))]);
  }
  function openCluster(id, push) {
    const cl = DATA.system.cluster.find(c => c.id === id);
    show({ kind: cl.kind + ' · ' + WORD[S(cl.status)], title: cl.name }, () => [
      h('p', { class: 'lead', text: cl.result }),
      h('div', { class: 'card' }, h('ul', null, ...cl.members.map(m => h('li', null, memberRow(m, true)))))], push);
  }
  // Methoden und Cases werden nicht installiert oder verbunden: eigene Ebenen, die nicht zutreffende entfällt
  const LV = ['Installiert', 'Verbunden', 'Funktioniert', 'Beteiligt'];
  const LV_ART = { kit: ['Im Repo', '', 'Angewendet', 'CI grün'], cases: ['Gebaut', '', 'Getestet', 'Offline'] };
  // Lange Listen erst auf Wunsch ganz zeigen
  const MAX = 6;
  function deps(ids, chip) {
    const box = h('div', { class: 'deps' }, ...ids.slice(0, MAX).map(chip)), rest = ids.slice(MAX);
    if (rest.length) box.append(h('button', { type: 'button', class: 'more', onclick: e => { const c = rest.map(chip); e.currentTarget.replaceWith(...c); c[0].focus(); } }, `${rest.length} weitere`));
    return box;
  }
  function openMember(id, push) {
    const m = BYID[id]; if (!m) return;
    const cl = DATA.system.cluster.find(c => c.id === CLUSTER[id]);
    const chip = d => { const t = BYID[d]; return t ? h('button', { type: 'button', onclick: () => openMember(d, true) }, dot(t.status), t.name) : h('span', { class: 'src', text: d }); };
    show({ kind: `${cl ? cl.name : ''} · ${word(m.status, m)}`, title: m.name }, () => [
      h('div', { class: 'hero-top' }, pill(m.status, m), m.art ? h('span', { class: 'src art', text: m.art }) : null, h('span', { class: 'src ' + m.quelle, text: (DATA.system.zentrum.quellen || {})[m.quelle] || m.quelle })),
      S(m.status) === 'wait' || S(m.status) === 'fail' ? askBox(problemText(cl ? cl.name : 'Stack', m.name, word(m.status, m), m.ergebnis, [m.aktiv, m.grenzen, m.info].filter(Boolean).join(' · '), m.at || m.sync), m.name) : null,
      h('div', { class: 'levels', role: 'list', 'aria-label': 'Ebenen' }, ...(LV_ART[m.gruppe] || LV).map((l, i) => {
        if (!l) return null;
        const v = (m.stufen || [])[i], c = v === true ? 'y' : v === false ? 'n' : 'u';
        return h('div', { class: 'lv ' + c, role: 'listitem', 'aria-label': `${l}: ${v === true ? 'ja' : v === false ? 'nein' : 'nicht belegt'}` },
          h('b', { text: l }), h('span', null, icon(v === true ? 'ok' : v === false ? 'fail' : 'none'), v === true ? 'ja' : v === false ? 'nein' : 'offen'));
      })),
      h('dl', { class: 'facts' },
        h('dt', { text: 'Aktivität' }), h('dd', { text: m.aktiv || '–' }),
        h('dt', { text: 'Ergebnis' }), h('dd', { text: m.ergebnis || '–' }),
        m.version ? h('dt', { text: 'Version' }) : null, m.version ? h('dd', { text: m.version }) : null,
        h('dt', { text: m.at ? 'Zuletzt' : 'Geprüft' }), h('dd', { text: m.quelle === 'bericht' ? `Bericht ${abs(m.sync)} (kein Live-Wert)` : `${abs(m.at || m.sync)} · ${rel(m.at || m.sync)}` }),
        h('dt', { text: 'Grenzen' }), h('dd', { text: m.grenzen || '–' }),
        m.info ? h('dt', { text: 'Hinweis' }) : null, m.info ? h('dd', { text: m.info }) : null),
      (m.abh || []).length ? h('p', { class: 'label', text: 'Hängt ab von' }) : null,
      (m.abh || []).length ? h('div', { class: 'deps' }, ...m.abh.map(chip)) : null,
      (USED[id] || []).length ? h('p', { class: 'label', text: 'Genutzt von' }) : null,
      (USED[id] || []).length ? deps(USED[id], chip) : null,
      m.teile ? h('p', { class: 'label', text: 'Bestandteile' }) : null,
      m.teile ? h('div', { class: 'card' }, h('ul', null, ...m.teile.map(p => row(p, m.name)))) : null,
      probeBox(m),
      m.url ? h('div', { class: 'acts' }, h('a', { class: 'btn primary', href: m.url, target: '_blank', rel: 'noopener' }, 'Quelle öffnen')) : null], push);
  }
  // Direkte Probe über die claude.ai-Connectoren des Betrachters (nur auf Knopfdruck; zeigt nur Antwortzeit, nie Kontodaten)
  let mcp; const mcpReady = (async () => { try { mcp = window.claude && window.claude.use ? await window.claude.use('mcp') : null; } catch { mcp = null; } })();
  function probeBox(m) {
    if (!m.probe) return null;
    const out = h('p', { class: 'probe-out', role: 'status' }), box = h('div', null, out);
    mcpReady.then(() => {
      if (!mcp) { out.textContent = 'Direkte Probe nur für den Owner in claude.ai möglich; angezeigt wird die letzte Probe von Claude Code.'; return; }
      const btn = h('button', { type: 'button', class: 'btn', onclick: async () => {
        btn.disabled = true; out.textContent = 'Prüfe …'; const t0 = performance.now();
        try { await mcp.callTool(m.probe.server, m.probe.tool, m.probe.input || {}); out.textContent = `Antwortet · ${Math.round(performance.now() - t0)} ms · ${abs(new Date().toISOString())}`; }
        catch (e) { out.textContent = 'Keine Antwort: ' + ((e && e.code) || 'Fehler'); }
        btn.disabled = false;
      } }, 'Verbindung jetzt prüfen');
      box.prepend(h('div', { class: 'acts' }, btn));
    });
    return box;
  }

  // Alle offenen Punkte (Prüfen, Rot) aus Live und Stack, je Name einmal, Rot zuerst
  function problems() {
    const out = new Map();
    for (const c of DATA.system.cluster) for (const m of c.members) if (['wait', 'fail'].includes(S(m.status)) && !out.has(norm(m.name))) out.set(norm(m.name), { kind: 'm', m, c, st: S(m.status) });
    for (const g of DATA.live.gruppen) for (const p of g.punkte || []) if (['wait', 'fail'].includes(S(p.status)) && !out.has(norm(p.name))) out.set(norm(p.name), { kind: 'p', p, g, st: S(p.status) });
    return [...out.values()].sort((x, y) => (y.st === 'fail') - (x.st === 'fail'));
  }
  function openInbox() {
    show({ kind: 'Zu klären', title: 'Offene Punkte' }, () => {
      const list = problems(), done = list.filter(x => hasAns(x.kind === 'm' ? x.m.name : x.p.name)).length;
      return [h('p', { class: 'lead', text: `${list.length} offen · ${done} mit Antwort von Claude. Antippen öffnet den Punkt; ohne Antwort geht er einmal an Claude.` }),
        h('div', { class: 'card' }, h('ul', null, ...list.map(x => h('li', null, x.kind === 'm' ? memberRow(x.m, true)
          : h('button', { type: 'button', class: 'row', onclick: () => openItem(x.p, x.g.titel, true) }, dot(x.p.status),
              h('span', { class: 'mid' }, h('span', { class: 't' }, x.p.name, ansMark(x.p.name)), h('span', { class: 'i2', text: x.g.titel + (x.p.info ? ' · ' + x.p.info : '') })),
              h('span', { class: 'r' }, pill(x.p.status)))))))];
    });
  }
  function badges() {
    const list = DATA ? problems() : [], open = list.filter(x => !hasAns(x.kind === 'm' ? x.m.name : x.p.name)).length;
    for (const b of document.querySelectorAll('.dock button')) {
      let t = b.querySelector('.cnt'); if (!t) { t = h('span', { class: 'cnt' }); b.append(t); }
      const n = b.dataset.v === 'live' ? open : list.filter(x => x.kind === 'm' && x.st === 'fail').length;
      t.textContent = n ? String(n) : ''; t.hidden = !n;
      t.setAttribute('aria-label', b.dataset.v === 'live' ? `${n} offene Punkte ohne Antwort` : `${n} rot`);
    }
  }
  function openItem(p, ctx, push) {
    const st = S(p.status);
    show({ kind: ctx + ' · ' + WORD[st], title: p.name }, () => [
      h('div', { class: 'hero-top' }, pill(st, null, WORD[st] + (p.wert ? ' · ' + p.wert : ''))),
      askBox(problemText(ctx, p.name, WORD[st], p.wert, p.info, p.at), p.name),
      p.info ? h('p', { class: 'lead', text: p.info }) : null,
      h('dl', { class: 'facts' }, h('dt', { text: 'Stand' }), h('dd', { text: p.at ? `${abs(p.at)} · ${rel(p.at)}` : '–' })),
      p.url && /^https:\/\//.test(p.url) ? h('div', { class: 'acts' }, h('a', { class: 'btn', href: p.url, target: '_blank', rel: 'noopener' }, 'Quelle öffnen')) : null], push !== false);
  }
  function problemText(ctx, name, status, wert, info, at) {
    return ['D | R Live: Problem zur Klärung', 'Bereich: ' + ctx, 'Punkt: ' + name, 'Status: ' + status + (wert ? ' (' + wert + ')' : ''),
      info ? 'Details: ' + info : '', at ? 'Stand: ' + abs(at) : '', 'Bitte erklären, was los ist, und eine Lösung vorschlagen.'].filter(Boolean).join('\n').slice(0, 3500);
  }
  // Senden an Claude über die Kommentare der Seite: ein Thread für alle Meldungen, damit die Seite nicht volläuft.
  let comments = null;
  const commentsReady = (async () => { try { comments = window.claude && window.claude.use ? await window.claude.use('comments') : null; } catch { comments = null; } })();
  const ASK_ERR = { consent_required: 'Nicht gesendet: die Erlaubnis zum Kommentieren fehlt.', forbidden: 'Nicht gesendet: hier nicht erlaubt.', claude_unavailable: 'Nicht gesendet: Claude ist gerade nicht erreichbar.',
    rate_limited: 'Nicht gesendet: bitte kurz warten.', writers_only: 'Nur der Owner kann an Claude senden.', thread_limit: 'Nicht gesendet: zu viele Kommentare auf der Seite.', unavailable: 'Nicht gesendet: gerade nicht möglich.' };
  // Gedächtnis über Neuladen hinaus: checks/sent (was gesendet wurde) und checks/answers (Claudes Antworten).
  // Beide liegen unter checks/ und sind nur für den Owner lesbar und schreibbar.
  let DB = null, THREAD = null, SENT_DB = {}, sentWrite = Promise.resolve();
  const MEM = {};
  const sentAt = key => MEM[key] || SENT_DB[key] || 0;
  async function sendText(text) {
    const send = async t => (t ? comments.sendToClaude({ threadId: t, text }) : comments.sendToClaude({ anchor: await comments.anchorFor($('title')), text }));
    let r, tid = THREAD || SENT_DB._thread || null;
    try { r = await send(tid); } catch (e) { if (tid && e && ['not_found', 'reply_limit', 'invalid'].includes(e.code)) r = await send(null); else throw e; }
    THREAD = r.threadId;
  }
  function remember(key, ts) {
    MEM[key] = ts;
    if (!DB) return;
    const body = Object.assign({}, SENT_DB, MEM, THREAD ? { _thread: THREAD } : {});
    sentWrite = sentWrite.then(() => DB.doc('checks/sent').set(body)).catch(() => {});
  }
  // An Dot (ChatGPT): öffnet ChatGPT mit fertigem Text (Problem + Antwort von Claude) und kopiert ihn zusätzlich.
  // ChatGPT bietet keinen offiziellen Weg, in einen bestehenden Chat zu schreiben; abgeschickt wird in ChatGPT.
  const DOT_URL = 'https://chatgpt.com/';
  function dotText(problem, answer) {
    return `Für Dot (D | R Live):\n\n${problem}\n\nAntwort von Claude:\n${answer}\n\nBitte prüfen und deine Sicht ergänzen.`.slice(0, 6000);
  }
  function dotButton(problem, answer) {
    const t = dotText(problem, answer), href = DOT_URL + '?q=' + encodeURIComponent(t);
    const a = h('a', { class: 'dot-send', href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'An Dot in ChatGPT senden', title: 'An Dot in ChatGPT' },
      s('svg', { viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': 'true' }, s('path', { d: 'M3 11.5 20.5 4l-7.5 17.5-2.2-7.8L3 11.5Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' })),
      h('span', { text: 'An Dot' }));
    a.addEventListener('click', () => { try { navigator.clipboard && navigator.clipboard.writeText(t).catch(() => {}); } catch {} });
    return a;
  }
  function askBox(text, key) {
    key = norm(key);
    const a = ANS[key];
    if (a && a.text) {   // Antwort liegt vor: zeigen, nichts senden
      return h('div', { class: 'ask answer' }, h('p', { class: 'label', text: 'Antwort von Claude' }), h('p', { class: 'lead', text: a.text }),
        h('div', { class: 'ask-foot' }, a.at ? h('p', { class: 'probe-out', text: 'Stand ' + abs(a.at) + ' · ' + rel(a.at) }) : h('span'), dotButton(text, a.text)));
    }
    if (!comments) return null;
    const out = h('p', { class: 'probe-out ask-out', role: 'status' }), box = h('div', { class: 'ask' }, out);
    const last = sentAt(key);
    if (last) { out.textContent = `An Claude gesendet (${rel(new Date(last).toISOString())}) · Antwort erscheint hier.`; return box; }
    out.textContent = 'An Claude gesendet …';
    const ts = Date.now(); MEM[key] = ts; // sofort merken: erneutes Zeichnen sendet nicht doppelt
    sendText(text).then(() => { remember(key, ts); out.textContent = 'An Claude gesendet · Antwort erscheint hier.'; })
      .catch(e => { delete MEM[key]; out.textContent = ASK_ERR[e && e.code] || 'Senden nicht bestätigt.'; });
    return box;
  }

  // ---------------- Ansichten ----------------
  const VIEWS = ['live', 'stack'], TITLE = { live: 'Live', stack: 'Stack' };
  let current = 'live';
  function go(v, quiet) {
    if (!VIEWS.includes(v)) v = 'live';
    current = v;
    for (const x of VIEWS) { const sec = $('v-' + x); sec.hidden = x !== v; if (x === v && !quiet) { sec.classList.remove('enter'); void sec.offsetWidth; sec.classList.add('enter'); } }
    document.querySelectorAll('.dock button').forEach(b => (b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    $('title').textContent = TITLE[v];
    try { history.replaceState(null, '', '#' + v); } catch {}
  }
  document.querySelectorAll('.dock button').forEach(b => (b.onclick = () => go(b.dataset.v)));
  document.addEventListener('keydown', e => {
    if (sheet.open || e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight') go('stack'); else if (e.key === 'ArrowLeft') go('live');
  });
  let sw = null;
  const mainEl = document.querySelector('main');
  mainEl.addEventListener('touchstart', e => { sw = e.touches.length === 1 && !e.target.closest('.map') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
  mainEl.addEventListener('touchend', e => {
    if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, quick = Date.now() - sw.t < 700; sw = null;
    if (quick && Math.abs(dx) > 70 && Math.abs(dy) < 50) go(dx < 0 ? 'stack' : 'live');
  }, { passive: true });
  { let y0 = null, dy = 0;
    sheet.addEventListener('touchstart', e => { if (!e.target.closest('.grab,.sheet-head') || e.target.closest('button')) return; y0 = e.touches[0].clientY; dy = 0; sheet.classList.add('drag'); }, { passive: true });
    sheet.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
    const end = () => { if (y0 == null) return; y0 = null; sheet.classList.remove('drag'); sheet.style.transform = ''; if (dy > 90) sheet.close(); };
    sheet.addEventListener('touchend', end, { passive: true }); sheet.addEventListener('touchcancel', end, { passive: true }); }

  // ---------------- Daten ----------------
  function valid(d) {
    return d && d.v === 4 && d.live && Array.isArray(d.live.gruppen) && d.system && d.system.zentrum && Array.isArray(d.system.cluster);
  }
  function render(d) {
    if (!valid(d)) return false;
    try {
      DATA = d; BYID = {}; CLUSTER = {}; USED = {};
      for (const cl of d.system.cluster) for (const m of cl.members) { BYID[m.id] = m; CLUSTER[m.id] = cl.id; }
      for (const m of Object.values(BYID)) for (const a of m.abh || []) (USED[a] = USED[a] || []).push(m.id);
      if (focus && !d.system.cluster.some(c => c.id === focus)) focus = null;
      renderLive(d); drawGraph(); renderList(); badges();
      if (!focus && !anim) { vb = { ...HOME }; $('graph').setAttribute('viewBox', '30 19 300 300'); }
      if (sheet.open && trail.length) paint();
      return true;
    } catch (e) { console.error(e); return false; }
  }
  const state = (text, cls) => { const l = $('link'); l.textContent = text; l.className = 'state' + (cls ? ' ' + cls : ''); };
  let live = false, SERVER = null;
  const STALE = 15 * 60000;
  let sse = null;
  // Ein Fehler des Servers oder der GitHub-API ersetzt „Live“ sofort, nicht erst nach 15 Minuten
  function net() {
    const hm = abs(DATA.at).split(' ')[1], old = Date.now() - new Date(DATA.at) > STALE;
    if (!navigator.onLine) state('Offline · ' + hm, 'off');
    else if (sse && sse.readyState !== 1) state('Getrennt · ' + hm, 'off');
    else if (SERVER && SERVER.api_ok === false) state('GitHub-Fehler · ' + hm, 'off');
    else if (SERVER && SERVER.ok === false) state('Sammler-Fehler · ' + hm, 'off');
    else if (old) state('Veraltet · ' + hm, 'old');
    else state(live ? 'Live' : 'Kopie · ' + hm, live ? 'on' : '');
    if (sheet.open && trail.length && trail[trail.length - 1].meta.conn) paint();
  }
  const when = iso => iso ? `${abs(iso)} · ${rel(iso)}` : '–';
  function openConn() {
    show({ kind: 'Verbindung · ' + $('link').textContent, title: 'Datenquelle', conn: true }, () => {
      const f = (k, v, st) => [h('dt', { text: k }), st ? h('dd', { class: 'cv ' + S(st) }, icon(st), h('span', { text: v })) : h('dd', { text: v })];
      if (!sse) return [
        h('p', { class: 'lead', text: live ? 'Kopie aus der Seiten-Datenbank, von Claude geschrieben. Kein eigener Server: GitHub wird beim Öffnen nicht abgefragt.' : 'Eingebaute Kopie. Kein eigener Server verbunden.' }),
        h('dl', { class: 'facts' }, ...f('Stand', when(DATA.at)), ...f('Quelle', live ? 'Seiten-Datenbank (life/main)' : 'in die Seite eingebaut', 'none'),
          ...f('Server', 'nicht verbunden', 'none'))];
      const S0 = SERVER || {}, up = sse.readyState === 1;
      return [
        h('p', { class: 'lead', text: 'Eigener Server: liest GitHub direkt über die API, empfängt Webhooks und sendet jede Änderung sofort hierher.' }),
        h('dl', { class: 'facts' },
          ...f('Server', up ? 'verbunden' : 'getrennt', up ? 'ok' : 'fail'),
          ...f('Letzte Synchronisierung', when(S0.sync_at || S0.at), S0.ok === false ? 'fail' : S0.ok ? 'ok' : 'none'),
          ...f('GitHub-API', S0.poll === false ? 'kein Token: nur Zeitplan und Webhooks' : S0.api_ok === false ? `Fehler: ${S0.api_fehler || 'unbekannt'} · ${when(S0.api_fehler_at)}` : S0.api_ok ? `antwortet · ${when(S0.api_at)}` : 'noch keine Antwort',
            S0.api_ok === false ? 'fail' : S0.api_ok ? 'ok' : 'none'),
          ...f('Ratenlimit', S0.rest != null ? `${S0.rest} Anfragen übrig` : '–'),
          ...f('Webhook', !S0.webhook ? 'aus (kein Geheimnis gesetzt)' : S0.webhook_at ? `zuletzt ${when(S0.webhook_at)}${S0.webhook_event ? ' · ' + S0.webhook_event : ''}` : 'an, noch keiner empfangen',
            !S0.webhook ? 'none' : S0.webhook_at ? 'ok' : 'none'),
          S0.ok === false ? f('Fehler beim Sammeln', `${S0.fehler || 'unbekannt'} · ${when(S0.fehler_at)}`, 'fail') : null,
          ...f('Angezeigter Stand', when(DATA.at)))];
    });
  }
  $('link').onclick = openConn;
  addEventListener('online', net); addEventListener('offline', net);
  setInterval(() => { if (DATA) { renderLive(DATA); net(); } }, 60000);

  let start = null;
  try { start = JSON.parse($('life-data').textContent); } catch {}
  if (!render(start)) { $('fail').hidden = false; document.querySelectorAll('main section,.dock').forEach(e => e.remove()); return; }
  go(location.hash === '#stack' ? 'stack' : 'live', true); net(); connect();

  // Eigener Server (D | R Live Server): Server-Sent Events, eine Verbindung, automatisch neu verbunden
  function connectSSE(url) {
    sse = new EventSource(url);
    sse.addEventListener('life', e => { try { const d = JSON.parse(e.data); if (valid(d) && render(d)) { live = true; net(); } } catch {} });
    sse.addEventListener('confirm', e => { try { const c = JSON.parse(e.data); if (DATA && c.at) { DATA = Object.assign({}, DATA, { at: c.at }); live = true; renderLive(DATA); net(); } } catch {} });
    sse.addEventListener('status', e => { try { const s = JSON.parse(e.data); SERVER = s; net(); } catch {} });
    sse.onopen = () => net();
    sse.onerror = () => { live = false; net(); };
  }
  async function connect() {
    const sseUrl = (document.querySelector('meta[name="drlive-sse"]') || {}).content;
    if (sseUrl) return connectSSE(sseUrl);
    let db = null;
    try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch {}
    if (!db) return;
    const late = setTimeout(() => { if (!live) state('Evtl. veraltet', ''); }, 10000);
    DB = db;
    // Owner-Gedächtnis: für alle anderen unsichtbar (exists: false)
    db.doc('checks/sent').onSnapshot(s => { SENT_DB = s.exists ? Object.assign({}, s.data()) : {}; }, () => {});
    db.doc('checks/answers').onSnapshot(s => { ANS = s.exists ? Object.assign({}, s.data()) : {}; drawGraph(); renderList(); badges(); if (sheet.open && trail.length) paint(); }, () => {});
    db.doc('life/main').onSnapshot(snap => {
      if (snap.exists && valid(snap.data())) { if (render(snap.data()) && !snap.metadata.fromCache) { live = true; clearTimeout(late); } }
      if (!snap.metadata.fromCache) clearTimeout(late);
      net();
    }, () => { clearTimeout(late); live = false; state('Getrennt', 'off'); });
  }
})();
