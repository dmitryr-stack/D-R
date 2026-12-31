// D | R Live: Verhaltenstest im Browser (Playwright, Chromium). Aufruf: node test.cjs <index.html> [axe.min.js]
// Prüft zwei Tabs, neun Kacheln, Blätter, Karte (Aufklappen, Zoom, Karten, Abhängigkeiten), Offline, Live-Daten v4 und Breiten 320/390/430.
const { chromium } = require('playwright');
const fs = require('fs');
const assert = (c, m) => { if (!c) { console.error('FEHLER: ' + m); process.exitCode = 1; throw new Error(m); } };
(async () => {
  const file = process.argv[2], axePath = process.argv[3];
  const data = JSON.parse(fs.readFileSync(file, 'utf8').match(/<script type="application\/json" id="life-data">\n([\s\S]*?)\n<\/script>/)[1]);
  const b = await chromium.launch();
  try {
    for (const [w, hgt] of [[320, 568], [390, 844], [430, 932]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: hgt } });
      const p = await ctx.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
      await p.goto('file://' + file);
      // 1. Grundgerüst
      assert(await p.locator('.dock button').count() === 2, 'genau zwei Tabs');
      assert(await p.locator('#tiles .tile').count() === 9, 'neun Kacheln');
      assert((await p.textContent('#g-title')) === data.system.zentrum.titel, 'Gesamtstatus aus den Daten');
      assert(await p.locator('#g-counts .chip').count() === 4, 'vier Statuszähler');
      for (const t of await p.locator('#tiles .tile .w').allTextContents()) assert(['Läuft', 'Prüfen', 'Rot', 'Keine Daten'].includes(t), 'Statuswort an jeder Kachel: ' + t);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert(sw <= 0, `kein waagrechter Überlauf bei ${w}px (${sw})`);
      // alle neun Kacheln über dem Dock sichtbar
      const last = await p.locator('#tiles .tile').nth(8).boundingBox(), dock = await p.locator('.dock nav').boundingBox();
      assert(last.y + last.height <= dock.y + 4, `letzte Kachel über dem Dock bei ${w}x${hgt}`);
      // 2. Kachel → Blatt
      for (let i = 0; i < 9; i++) {
        const g = data.live.gruppen[i];
        await p.locator(`#tiles .tile[data-key="tile.${g.kurz}"]`).click();
        await p.waitForSelector('#sheet[open]');
        assert((await p.textContent('#s-title')) === g.titel, 'Blatt-Titel ' + g.kurz);
        assert(await p.locator('#s-body ul > li').count() === (g.punkte || []).length, 'Zeilen im Blatt ' + g.kurz);
        await p.keyboard.press('Escape'); await p.waitForSelector('#sheet:not([open])', { state: 'attached' });
      }
      // 3. Stack: Karte
      await p.click('.dock button[data-v=stack]');
      assert(!(await p.isHidden('#v-stack')) && await p.isHidden('#v-live'), 'Stack sichtbar');
      assert(await p.locator('#nodes .n').count() === 1 + data.system.cluster.length, 'Zentrum und Bereiche');
      const tot = data.system.cluster.flatMap(c => c.members).filter(m => m.gruppe !== 'cases' && !(['github', 'registry'].includes(m.quelle) && (m.status === 'ok' || (m.quelle === 'github' && ['fail', 'wait'].includes(m.status)))));
      assert(!tot.length, 'nur funktionierende Werkzeuge: ' + tot.map(m => m.id));
      assert(!/Bericht|Snapshot/.test(JSON.stringify(data)), 'keine Werte aus dem Bericht');
      const da = new Set(data.system.cluster.flatMap(c => c.members.map(m => m.id)));
      assert(data.system.cluster.every(c => c.members.every(m => (m.abh || []).every(a => da.has(a)))), 'keine Abhängigkeit auf ausgeblendete Komponenten');
      assert(await p.locator('#z-in, #z-out, #z-home').count() === 0, 'keine Zoom-Knöpfe');
      // Ein Tipp: Karte offen → Knoten dahinter antippen öffnet sofort dessen Karte; Fokus nicht auf dem ×
      {
        const cl0 = data.system.cluster.find(c => c.members.length >= 3);
        await p.locator('#graph .n').filter({ hasText: cl0.kurz || cl0.name }).first().click().catch(() => {});
        await p.waitForTimeout(400);
        const nodes = p.locator('#graph .n');
        if (await nodes.count() > 3) {
          await nodes.nth(1).click(); await p.waitForSelector('#sheet[open]');
          assert((await p.evaluate(() => document.activeElement && document.activeElement.id)) === 's-title', 'Fokus auf Titel, nicht auf ×');
          const t1 = await p.textContent('#s-title');
          const bb = await nodes.nth(2).boundingBox(), sb = await p.locator('#sheet').boundingBox();
          if (bb && bb.y + bb.height / 2 < sb.y - 4) {
            await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(250);
            assert(await p.isVisible('#sheet[open]') && (await p.textContent('#s-title')) !== t1, 'ein Tipp öffnet den nächsten Knoten');
          }
          await p.keyboard.press('Escape'); await p.waitForTimeout(100);
          await nodes.first().click(); await p.waitForTimeout(400);
        }
      }
      // Kein Seiten-Scroll: Dokument genau so hoch wie das Fenster, auf beiden Tabs und im aufgeklappten Bereich
      for (const v of ['live', 'stack']) {
        await p.click(`.dock button[data-v=${v}]`); await p.waitForTimeout(250);
        const ov = await p.evaluate(() => [document.documentElement.scrollHeight - innerHeight, (s => s.scrollHeight - s.clientHeight)(document.querySelector('main>section:not([hidden])'))]);
        assert(ov[0] <= 0 && ov[1] <= 1, `kein Scroll auf ${v}: ${ov}`);
      }
      // Gesamtstatus antippen → offene Punkte
      await p.click('.dock button[data-v=live]'); await p.click('#hero'); await p.waitForSelector('#sheet[open]');
      const offen = new Set([...data.system.cluster.flatMap(c => c.members), ...data.live.gruppen.flatMap(g => g.punkte || [])].filter(x => ['wait', 'fail'].includes(x.status)).map(x => x.name.toLowerCase().trim()));
      assert((await p.textContent('#s-title')) === 'Offene Punkte' && await p.locator('#s-body .row').count() === offen.size, `Posteingang zeigt alle ${offen.size} offenen Punkte je einmal`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      assert(/^\d+$/.test((await p.textContent('.dock button[data-v=live] .cnt')) || ''), 'Zähler am Live-Tab');
      await p.click('.dock button[data-v=stack]'); await p.waitForTimeout(250);
      // Karte ist statisch: Mausrad und Ziehen verändern den Ausschnitt nicht
      const vb0 = await p.getAttribute('#graph', 'viewBox'), gb = await p.locator('#graph').boundingBox();
      await p.mouse.move(gb.x + 20, gb.y + 20); await p.mouse.wheel(0, -400); await p.mouse.down(); await p.mouse.move(gb.x + 120, gb.y + 120); await p.mouse.up();
      await p.waitForTimeout(250);
      assert((await p.getAttribute('#graph', 'viewBox')) === vb0, 'Karte bleibt statisch');
      // Live und Stack zeigen denselben Status je Bereich
      const tile = k => p.locator('#tiles .tile').filter({ hasText: k }).first().getAttribute('class');
      for (const [k, id] of [['AI Team', 'ai'], ['Cases', 'cases']]) {
        const cl = data.system.cluster.find(c => c.id === id);
        assert((await tile(k)).includes(cl.status), `Status ${k} gleich in Live und Stack`);
      }
      for (const cl of data.system.cluster) {
        await p.locator('#list .row').filter({ hasText: cl.name }).first().click(); await p.waitForTimeout(380);
        assert(await p.locator('#nodes .n').count() === 1 + cl.members.length, 'Mitglieder aufgeklappt: ' + cl.id);
        assert(!(await p.isVisible('#list')), 'aufgeklappt: keine Liste, nur Karte: ' + cl.id);
        // Knoten überdecken sich nicht
        const boxes = await p.$$eval('#nodes .n circle.b', cs => cs.map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width / 2]; }));
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const [x1, y1, r1] = boxes[i], [x2, y2, r2] = boxes[j];
          assert(Math.hypot(x1 - x2, y1 - y2) >= r1 + r2 - 1, `Knoten überdecken sich in ${cl.id}`);
        }
        // Mitte erneut antippen → zurück zur Übersicht
        await p.locator('#nodes .n').first().click(); await p.waitForTimeout(380);
        assert(await p.locator('#nodes .n').count() === 1 + data.system.cluster.length, 'Mitte schließt: ' + cl.id);
        assert(!(await p.isVisible('#sheet[open]')), 'kein Blatt beim Schließen');
      }
      // 4. Karte einer Komponente: vier Ebenen, Abhängigkeit mit Zurück
      await p.locator('#list .row').filter({ hasText: 'Sechs Cases' }).click(); await p.waitForTimeout(380);
      await p.locator('#nodes .n').nth(1).click(); await p.waitForSelector('#sheet[open]');
      assert(await p.locator('#s-body .lv').count() === 3, 'drei Ebenen bei Cases');
      await p.locator('#sheet').evaluate(e => { e.scrollTop = 400; }); assert(await p.locator('#s-close, #sheet .close').first().evaluate(e => { const r = e.getBoundingClientRect(), s = e.closest('dialog').getBoundingClientRect(); return r.top >= s.top - 1 && r.bottom <= innerHeight; }), 'Schließen bleibt beim Scrollen sichtbar');
      for (const k of ['Aktivität', 'Ergebnis', 'Version', 'Zuletzt', 'Grenzen']) assert(await p.locator('#s-body dt', { hasText: k }).count() === 1, 'Feld ' + k);
      const first = await p.textContent('#s-title');
      await p.locator('#s-body .deps button').first().click();
      assert((await p.textContent('#s-title')) !== first && await p.isVisible('#s-back'), 'Abhängigkeit öffnet Karte mit Zurück');
      await p.click('#s-back'); assert((await p.textContent('#s-title')) === first, 'Zurück');
      await p.keyboard.press('Escape');
      await p.locator('#nodes .n').first().click(); await p.waitForTimeout(380);
      // 5. Zentrum
      await p.locator('#nodes .n').first().click(); await p.waitForSelector('#sheet[open]');
      assert((await p.textContent('#s-title')) === 'D | R', 'Zentrum öffnet Übersicht');
      await p.keyboard.press('Escape');
      // 6. Tastatur und Offline
      await p.keyboard.press('ArrowLeft'); assert(await p.isHidden('#v-stack'), 'Pfeil links → Live');
      await ctx.setOffline(true); await p.waitForTimeout(100);
      assert((await p.textContent('#link')).startsWith('Offline'), 'Offline-Anzeige');
      await ctx.setOffline(false); await p.waitForTimeout(100);
      const old = Date.now() - new Date(data.at) > 15 * 60000;
      assert((await p.textContent('#link')).startsWith(old ? 'Veraltet' : 'Kopie'), 'zurück online, alter Stand ' + (old ? 'Veraltet' : 'Kopie'));
      assert(!old || (await p.textContent('#g-meta')).includes('Veraltet'), 'Veraltet auch im Gesamtstatus');
      // Kritisches zuerst: rote Kacheln stehen vor allen anderen
      const cls = await p.$$eval('#tiles .tile', t => t.map(x => x.classList.contains('fail')));
      assert(cls.indexOf(false) === -1 || !cls.slice(cls.indexOf(false)).includes(true), 'rote Kacheln zuerst');
      if (axePath && w === 390) {
        await p.addScriptTag({ path: axePath });
        for (const v of ['live', 'stack']) {
          await p.click(`.dock button[data-v=${v}]`); await p.waitForTimeout(300);
          const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }));
          const bad = r.violations.filter(x => x.id !== 'color-contrast' || x.nodes.some(n => !/gradient|backdrop/i.test(n.failureSummary)));
          console.log('axe', v, r.violations.map(x => `${x.id}:${x.nodes.length}`).join(' ') || 'keine Verstöße');
          assert(!bad.filter(x => x.id !== 'color-contrast').length, 'axe ' + v);
        }
      }
      assert(!errs.length, 'Konsole ohne Fehler: ' + errs.join(' | '));
      await ctx.close();
      console.log(w + 'px ok');
    }
    // 7. Live-Daten: v4 wird übernommen, fremdes Schema ignoriert
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
    // Feste Beispielprobleme: der Test hängt nicht davon ab, wie viele Blocker gerade offen sind
    data.live.gruppen.find(g => g.kurz === 'Blocker').punkte = ['Testproblem A', 'Testproblem B'].map(name => ({ name, info: 'Beispiel', wert: 'P0', status: 'wait' }));
    await p.addInitScript(d => {
      const subs = []; window.__push = x => subs.forEach(f => f({ exists: true, data: () => x, metadata: { fromCache: false } }));
      window.__sent = [];
      const comments = { canSendToClaude: async () => 'available', anchorFor: async () => ({ path: 'h1', x: 0, y: 0 }),
        sendToClaude: async o => { window.__sent.push(o); return { threadId: o.threadId || 't1', commentId: 'c' + window.__sent.length }; } };
      window.__docs = {}; const dsubs = {};
      window.__pushDoc = (path, x) => (dsubs[path] || []).forEach(f => f({ exists: true, data: () => x, metadata: { fromCache: false } }));
      const doc = path => ({
        onSnapshot: f => { if (path === 'life/main') subs.push(f); else (dsubs[path] = dsubs[path] || []).push(f); },
        set: async x => { window.__docs[path] = x; (dsubs[path] || []).forEach(f => f({ exists: true, data: () => x, metadata: { fromCache: false } })); } });
      window.claude = { use: async n => (n === 'db' ? { doc } : n === 'comments' ? comments : null) };
      window.__d = d;
    }, data);
    await p.goto('file://' + file); await p.waitForTimeout(100);
    await p.evaluate(() => window.__push({ v: 3, live: {} }));
    assert((await p.textContent('#g-title')) === data.system.zentrum.titel, 'Schema v3 wird ignoriert');
    await p.evaluate(() => { const d = structuredClone(window.__d); d.system.zentrum.titel = 'Test-Titel'; d.at = new Date().toISOString(); window.__push(d); });
    assert((await p.textContent('#g-title')) === 'Test-Titel', 'Live-Dokument v4 übernommen');
    assert((await p.textContent('#link')) === 'Live', 'Zustand Live');
    // 8. Problem antippen → sofort an Claude (erst neuer Thread, dann derselbe Thread), kein Doppelversand
    const gi = data.live.gruppen.findIndex(g => g.kurz === 'Blocker');
    await p.locator(`#tiles .tile[data-key="tile.${data.live.gruppen[gi].kurz}"]`).click(); await p.waitForSelector('#sheet[open]');
    await p.locator('#s-body button.row').nth(0).click(); await p.waitForTimeout(150);
    assert(await p.isVisible('#s-back'), 'Detailkarte mit Zurück');
    let sent = await p.evaluate(() => window.__sent);
    assert(sent.length === 1 && sent[0].anchor && /Problem zur Klärung/.test(sent[0].text), 'Antippen sendet sofort mit Anker');
    await p.evaluate(() => { const d = structuredClone(window.__d); d.at = new Date().toISOString(); window.__push(d); }); await p.waitForTimeout(100);
    assert((await p.evaluate(() => window.__sent.length)) === 1, 'neue Daten senden nicht erneut');
    await p.evaluate(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
    await p.evaluate(() => { const d = structuredClone(window.__d); d.at = new Date(Date.now() + 1000).toISOString(); window.__push(d); }); await p.waitForTimeout(100);
    assert((await p.evaluate(() => window.__sent.length)) === 1, 'ohne localStorage kein Doppelversand');
    await p.click('#s-back'); await p.locator('#s-body button.row').nth(0).click(); await p.waitForTimeout(150);
    assert((await p.evaluate(() => window.__sent.length)) === 1, 'gleiches Problem nicht doppelt');
    assert(await p.getByRole('button', { name: 'Erneut senden' }).count() === 0, 'kein Erneut-senden-Knopf');
    assert(/An Claude gesendet \(/.test(await p.textContent('#s-body')), 'Hinweis bereits gesendet');
    await p.click('#s-back'); await p.locator('#s-body button.row').nth(1).click(); await p.waitForTimeout(150);
    sent = await p.evaluate(() => window.__sent);
    assert(sent.length === 2 && sent[1].threadId === 't1', 'zweites Problem im selben Thread');
    await p.waitForTimeout(100);
    const mem = await p.evaluate(() => window.__docs['checks/sent']);
    assert(mem && mem._thread === 't1' && Object.keys(mem).length === 3, 'Gedächtnis in checks/sent');
    const nm = (await p.textContent('#s-title')).toLowerCase().trim();
    await p.evaluate(k => window.__pushDoc('checks/answers', { [k]: { text: 'Testantwort von Claude', at: new Date().toISOString() } }), nm);
    await p.waitForTimeout(100);
    assert(/Antwort von Claude[\s\S]*Testantwort/.test(await p.textContent('#s-body')), 'Antwort erscheint in der Karte');
    const dotHref = await p.getAttribute('#s-body .dot-send', 'href');
    assert(dotHref && dotHref.startsWith('https://chatgpt.com/?q=') && decodeURIComponent(dotHref).includes('Testantwort') && decodeURIComponent(dotHref).includes('Problem zur Klärung'), 'An Dot: ChatGPT-Link mit Problem und Antwort');
    assert((await p.getAttribute('#s-body .dot-send', 'target')) === '_blank', 'An Dot öffnet neuen Tab');
    await p.keyboard.press('Escape');
    // Komponente mit Status Prüfen hat den Knopf, grüne nicht
    // Echte Daten zeigen nur funktionierende Werkzeuge: für diese Prüfung bekommt eine Komponente den Status Prüfen
    const D = JSON.parse(JSON.stringify(data)); D.at = new Date().toISOString().replace(/\.\d+Z/, 'Z');
    const wcl = D.system.cluster.find(c => c.id === 'infra'), warn = wcl.members.find(m => m.id === 'actions'); warn.status = 'wait'; wcl.status = 'wait';
    await p.evaluate(d => window.__push(d), D); await p.waitForTimeout(150);
    await p.click('.dock button[data-v=stack]');
    await p.locator('#list .row').filter({ hasText: wcl.name }).click(); await p.waitForTimeout(380);
    const n0 = await p.evaluate(() => window.__sent.length);
    await p.locator(`#nodes .n[aria-label^="${warn.name}:"]`).first().click(); await p.waitForTimeout(150);
    assert((await p.evaluate(() => window.__sent.length)) === n0 + 1, 'Komponente mit Status Prüfen wird gesendet');
    await p.keyboard.press('Escape');
    const ok = wcl.members.find(m => m.status === 'ok');
    if (ok) { await p.locator(`#nodes .n[aria-label^="${ok.name}:"]`).first().click(); await p.waitForTimeout(150);
      assert((await p.evaluate(() => window.__sent.length)) === n0 + 1, 'grüne Komponente wird nicht gesendet'); }
    // Laufende Prüfung ist neutral: kein „Prüfen“, kein Senden an Claude
    const R = JSON.parse(JSON.stringify(D)); R.at = new Date(Date.now() + 1000).toISOString().replace(/\.\d+Z/, 'Z');
    const rg = R.live.gruppen.find(g => g.kurz === 'Prozesse'); rg.punkte = [{ name: 'Testlauf', status: 'run', wert: 'läuft', info: 'gestartet' }, ...rg.punkte];
    await p.keyboard.press('Escape'); await p.evaluate(d => window.__push(d), R); await p.waitForTimeout(150);
    await p.click('.dock button[data-v=live]'); await p.locator('#tiles .tile[data-key="tile.Prozesse"]').click(); await p.waitForSelector('#sheet[open]');
    const rr = p.locator('#s-body .row').filter({ hasText: 'Testlauf' });
    assert((await rr.evaluate(e => e.tagName)) !== 'BUTTON', 'laufende Prüfung öffnet keine Problemkarte');
    assert((await rr.locator('.dot').getAttribute('aria-label')) === 'Läuft gerade', 'laufende Prüfung heißt „Läuft gerade“');
    await ctx.close();
    console.log('ALLE TESTS OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
