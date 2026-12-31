# D | R Live

Mobiles Beobachtungszentrum für das Engineering-Ökosystem D | R. Zwei Tabs:

- **Live**: Gesamtstatus, CI/CD, Commits, Pull Requests, Prozesse, sechs Cases, AI Team, Tests, Blocker, Versionen.
- **Stack**: zoombare Karte mit D | R in der Mitte. Bereiche AI Team, Engineering Kit, Infrastruktur, Plugins und Connectoren, Cases.
  Jede Komponente zeigt vier Ebenen (installiert, autorisiert, integriert, Beitrag), Aktivität, Ergebnis, Version,
  Abhängigkeiten in beide Richtungen, Grenzen, Sync-Zeit und Quelle.

Laufende Prüfungen sind neutral („Läuft gerade“), der Workflow behält sein letztes Ergebnis.
Status: Läuft (grün, belegt) · Prüfen (orange) · Rot (Fehler oder nicht verbunden) · Keine Daten (grau). Immer mit Wort und Symbol.

## Datenfluss (ein Datenstand, kein Sprachmodell)

```
GitHub REST API (gh api, nur lesend) ┐
engineering-team/TOOL-REGISTRY.json  ├─ collect.py ─► life.json (Schema v4) ─► Seiten-Datenbank life/main ─► Seite (onSnapshot)
probes.json (claude.ai-Connectoren)  │                                     └─ build.py ─► index.html (eingebaute Kopie)
Bericht 31.12. (als „Bericht“ markiert)┘
```

- `python3 -I collect.py` → `life.json` (rund 65 GitHub-Anfragen, etwa 8 s, 0 KI-Token).
  Mit `DRLIVE_HEALTH_URL=https://…/health` prüft der Lauf auch den Server; ohne die Variable steht er als „ungeprüft“ da.
- `python3 -I build.py` → `index.html`.
- `node test.cjs $PWD/index.html [axe.min.js]` → Verhaltenstest bei 320/390/430 px, Offline, Live-Daten, optional axe.

`probes.json` enthält nur „antwortet“ und Zeitpunkte der Proben, nie Kontodaten.

## Grenzen

- Die Seite selbst darf GitHub nicht abfragen (Sandbox ohne fremde Hosts). Den Stand schreibt Claude Code.
  Mit dem GitHub-Connector in claude.ai könnte die Seite für den Owner beim Öffnen selbst lesen.
- Der Release-Kandidat steht mit genauem Commit in `collect.py` (`KANDIDAT`). `FREIGABE` bleibt leer, bis der Owner genau diesen Commit freigibt; jeder spätere Commit braucht eine neue Freigabe.
- Supabase, Vercel, Sites, Lovable und AppDeploy sind nur über den Bericht von Dot belegt (ChatGPT-Seite).
- Werte mit Quelle „Bericht“ sind Schnappschüsse, keine Live-Werte.
