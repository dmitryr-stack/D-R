# D | R Live Server

Eine geschützte Serverschicht für D | R Live. Sie liefert dieselbe Oberfläche (Live und Stack) aus, aber mit echten Live-Daten.

- **GitHub-Webhook** `/webhook`: Die Signatur (HMAC SHA-256) wird geprüft. Ereignisse wie `push`, `workflow_run`, `workflow_job`, `check_suite`, `check_run`, `pull_request`, `release` lösen das Sammeln aus.
- **Bedingter Poll**: Alle 60 s mit ETag. Eine unveränderte Antwort ist ein 304 und zählt nicht gegen das Ratenlimit. Er fängt verpasste Webhooks auf.
- **Zeitplan**: Alle 10 min wird vollständig gesammelt.
- **Sammler**: `collect.py`, ohne Sprachmodell und ohne Tokens. Ein Lauf macht etwa 70 Anfragen und dauert 7 s. Ist das Ratenlimit knapp, wird automatisch seltener gesammelt.
- **SSE** `/events`:
  - Eine geänderte Lage wird als ganzer Stand gesendet.
  - Bei unveränderter Lage geht nur die Bestätigung mit Zeit raus.
  - Fehler werden mit Grund gemeldet.
  - Der Browser verbindet sich selbst neu.
- **Letzter Stand** liegt in `data/last.json`. Nach einem Neustart oder bei Fehlern bleibt er abrufbar. Die Oberfläche zeigt dann `Getrennt` oder `Veraltet` (ab 15 min) mit Uhrzeit.
- **Zugang** über einen Zugangsschlüssel. Danach gilt ein HttpOnly-Cookie (SameSite=Strict, Secure). Dazu kommen CSP und `frame-ancestors 'none'`.

Nur Python 3 Standardbibliothek, keine Abhängigkeiten.

## Start

```sh
export DRLIVE_ACCESS_KEY='<langer Zufallswert>'   # z. B. python3 -c "import secrets;print(secrets.token_urlsafe(24))"
export DRLIVE_GH_TOKEN='<fein granuliertes Token, nur lesen>'
export DRLIVE_WEBHOOK_SECRET='<Zufallswert, gleich wie im GitHub-Webhook>'
python3 -I tools/dr-live/server/server.py      # Port 8787, oder PORT setzen
```

Lokaler Test ohne Schlüssel: `DRLIVE_LOCAL=1`. Dann lauscht der Server nur auf 127.0.0.1 und nutzt die angemeldete `gh`-CLI.

**Token**: Ein fein granuliertes Token, nur für `dmitryr-stack/D-R`, mit diesen Rechten (nur lesen):

- Actions
- Contents
- Metadata
- Pull requests

Keine Schreibrechte.

**Webhook** im Repo unter Settings → Webhooks → Add webhook:

- Payload URL: `https://<host>/webhook`
- Content type: `application/json`
- Secret: wie `DRLIVE_WEBHOOK_SECRET`
- Ereignisse:
  - Pushes
  - Workflow runs
  - Workflow jobs
  - Check suites
  - Pull requests
  - Releases

## Prüfen

```sh
python3 -I tools/dr-live/server/test_server.py
```

Der Test ist eigenständig: erfundene Daten, nur 127.0.0.1, keine Schlüssel. In CI (`quality.yml`) läuft er in einem Netz-Namensraum ohne Internet.

Der Test prüft:

- Zugang
- Webhook-Signatur
- SSE-Lieferung
- Bestätigung ohne Änderung
- Fehler des Sammlers (der letzte Stand bleibt)
- Neustart mit gespeichertem Stand
- dass der Server ohne Schlüssel nicht startet

## Ehrliche Grenzen

- Die Werte von KI-Diensten und Connectors ohne Telemetrie stammen weiter aus `probes.json`, mit Datum. Grau heißt: keine bestätigten Daten. Es wird keine Aktivität vorgetäuscht.
- Für einen öffentlichen Webhook braucht der Server eine HTTPS-Adresse. Welcher Host, entscheidet der Besitzer. Ohne Webhook bleibt der Poll, mit höchstens 60 s Verzögerung.
