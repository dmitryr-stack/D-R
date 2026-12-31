# Mobiler Standard D | R

Vom Eigentümer am 31.12.2026 festgelegt. Reihenfolge: erst Funktion und Einfachheit, dann visueller Charakter, dann Animation.

| Punkt | Regel | Gemessen mit | Grenze |
| --- | --- | --- | --- |
| 1 UX | Hauptaktion ohne Scrollen, mit einer Hand erreichbar | `one-task-qa`, `standard-qa` | 1 Tipp bis zum Ergebnis, Aktion in den unteren zwei Dritteln, Reaktion bis 200 ms bei vierfach gebremster CPU |
| 2 UI | Ein System, lesbare Schrift, weiche Übergänge, eigene Palette je Fall | `standard-qa`, `rc208-mobile-motion-qa`, `compile-pilot-case-css` | Inhalt ab 12 px, Tableiste und Wortmarke ab 11 px |
| 3 Tempo | Schneller Start, leichte Bilder, wenig Code | `standard-qa`, `check-budgets` | Größter Inhalt bis 2,5 s bei 1,6 Mbit/s und gebremster CPU, Bilder beim Start bis 160 KB, Budget je Weg |
| 4 Zuverlässigkeit | Offline, gespeicherte Eingaben, klare Fehlerzustände | `standard-qa`, `eval-browser-qa` | Jeder Bereich startet ohne Netz, die Eingabe übersteht einen Neustart, volle Ablage führt zu keinem Absturz |
| 5 Anpassung | iPhone und Android, alle Größen, Zugänglichkeit, Tippflächen | `width-qa`, `standard-qa`, `eval-a11y`, `webkit-phone` | 320 bis 430 px, Querformat, Schrift 130 %, Tippfläche ab 44 px, Zoom erlaubt |
| 6 Qualität | Echte Abläufe, automatische Tests, echte Geräte | CI bei jedem PR | Geräteprüfung bleibt „nicht geprüft“, bis der Eigentümer sie bestätigt |

## Was auf dem Gerät bleibt

Nur die Auswahl, nie Name oder Telefon: Schwaketenbad und Bodensee-Therme (Personen, Dauer), Belegungsplan (Status), The Salon (Leistung, Stufe, Personen), Freshbites (Bowl-Entwurf), Dance4You (Kurskennung).

## Grenzen der Messung

Chromium und WebKit auf einem Rechner, kein Telefon. Startzeiten gelten für die simulierte Verbindung, nicht für ein bestimmtes Gerät. Ein großer Schriftgrad wird über die Grundschrift nachgestellt.
