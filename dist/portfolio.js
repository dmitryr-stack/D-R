"use strict";
const T={
  "de": {
    "caseTitle": "Was umgesetzt wurde",
    "caseGuideOne": "Der Chat empfiehlt ein Bad passend zu Termin und Gruppe.",
    "caseGuideTwo": "Sprachfragen und Rückfragen wie „Morgen?“ behalten den Kontext.",
    "casePlanOne": "Öffnet immer die aktuelle Kalenderwoche in Konstanz.",
    "casePlanTwo": "Getrennte Becken mit Anwesenheitsstatus und dokumentierten Ausnahmen.",
    "caseSalonOne": "Die gewählte Leistung wird in die Terminanfrage übernommen.",
    "caseSalonTwo": "Anfragen werden als E-Mail-Entwurf vorbereitet, nicht automatisch verschickt.",
    "salonRole": "Designkonzept",
    "salonLead": "Die passende Leistung finden und gezielt einen Termin anfragen.",
    "salonUse": "Schnitt, Farbe & Barber auf Website und mobiler App entdecken.",
    "projectOpen": "Demo öffnen",
    "salonApp": "Mobile App öffnen",
    "salonQr": "QR-Code zur mobilen Salon-App",
    "salonShare": "Salon-App teilen",
    "salonScan": "Scanne den Code mit der Kamera deines Smartphones, um die mobile Salon-App zu öffnen.",
    "freshRole": "Unabhängiges Konzept",
    "freshLead": "Die eigene Bowl zusammenstellen, bevor man bestellt.",
    "freshUse": "Zutaten wählen, Menü entdecken und den offiziellen Bestellweg öffnen.",
    "freshApp": "Mobile Freshbites-App öffnen",
    "freshQr": "QR-Code zur mobilen Freshbites-App",
    "freshShare": "Freshbites-App teilen",
    "freshScan": "Scanne den Code mit der Kamera deines Smartphones, um die mobile Freshbites-App zu öffnen.",
    "caseFreshOne": "Bowl-Zutaten lassen sich zusammenstellen, ohne eine Bestellung auszulösen.",
    "caseFreshTwo": "Der Entwurf bleibt auf dem Gerät; die offizielle Bestellung ist separat verlinkt.",
    "freshPhoneTitle": "Deine Bowl.",
    "danceRole": "Designkonzept",
    "danceLead": "Den passenden Tanzkurs finden statt lange im Stundenplan zu suchen.",
    "danceUse": "Kurse nach Interesse entdecken und eine Anfrage fürs Probetraining vorbereiten.",
    "danceApp": "Mobile DANCE4YOU-App öffnen",
    "danceQr": "QR-Code zur DANCE4YOU-App",
    "danceShare": "DANCE4YOU-App teilen",
    "danceScan": "Scanne den QR-Code für die mobile DANCE4YOU-App.",
    "dancePhone": "Kurs finden",
    "danceTabs": "Kurse · Probe · Besuch",
    "caseDanceOne": "Kurse lassen sich nach Tag, Stil und Gruppe filtern.",
    "caseDanceTwo": "Die App bereitet eine Probetraining-Anfrage vor, ohne einen Termin zu buchen.",
    "freshPhoneAction": "Bowl zusammenstellen",
    "freshPhoneMenu": "Karte",
    "freshPhoneBowl": "Bowl",
    "freshPhoneVisit": "Besuch",
    "ask": "Anfrage",
    "start": "Projekt anfragen",
    "askTitle": "Erzähl von deinem Projekt",
    "askLead": "Wähle aus, was du brauchst. Daraus entsteht eine fertige Nachricht.",
    "qType": "Was soll entstehen?",
    "qNeeds": "Was ist wichtig?",
    "qWhen": "Wann soll es losgehen?",
    "nLang": "Mehrere Sprachen",
    "nCalc": "Rechner oder Tool",
    "nMap": "Karte und Routen",
    "nRedo": "Überarbeitung einer Seite",
    "wSoon": "So bald wie möglich",
    "wMonths": "In 1–3 Monaten",
    "wOpen": "Noch offen",
    "qIdea": "Deine Idee in ein paar Sätzen",
    "qName": "Dein Name",
    "preview": "Deine Nachricht",
    "byMail": "Per E-Mail senden",
    "byWa": "Per WhatsApp senden",
    "copyMsg": "Nachricht kopieren",
    "privacy": "Die Seite sendet deine Anfrage nicht automatisch. Kopiere oder teile den Text, um sie zu verschicken.",
    "f1t": "Preisrechner",
    "f1b": "Vergleiche Einzel- und Familientarife für drei Stunden oder den ganzen Tag.",
    "f2t": "Routen und Fahrpläne",
    "f2b": "Routen über Apple Karten und Google Maps, Abfahrten ausgewählter Buslinien.",
    "f3t": "Sprachwechsel",
    "f3b": "Teste die Demo auf Deutsch, Englisch oder Russisch. Deine Auswahl bleibt erhalten.",
    "hello": "Hallo D | R,",
    "subject": "Projektanfrage",
    "mType": "Projekt",
    "mNeeds": "Wichtig",
    "mWhen": "Start",
    "mIdea": "Idee",
    "bye": "Viele Grüße",
    "msgCopied": "Nachricht kopiert",
    "selectIt": "Text markiert, bitte kopieren",
    "heroWeb": "Websites",
    "heroApps": "& Web-Apps",
    "services": "Arbeitsleistungen",
    "siteTitle": "Websites",
    "siteBody": "Responsive Unternehmensseiten, Landingpages und Portfolios mit klarer Navigation, hochwertiger Gestaltung und optimierten Ladezeiten.",
    "appTitle": "Web-Apps & Prozesse",
    "appBody": "Interaktive Web-Apps für Kunden und Teams: Guides, Terminplanung und digitale Arbeitsabläufe. Datenbanken und Schnittstellen nach Bedarf.",
    "uiTitle": "UX/UI & Produktdesign",
    "uiBody": "Nutzerorientierte Konzeption, Interface-Design und klickbare Prototypen. Mobile-first, konsistente Gestaltung und verständliche Bedienung.",
    "automationTitle": "Routineaufgaben automatisieren",
    "automationBody": "Anfragen aus Formularen und E-Mails in Aufgaben umwandeln, Daten übertragen und Erinnerungen auslösen. Wichtige Schritte bleiben zur Freigabe beim Team.",
    "knowledgeTitle": "KI-Assistenten für Firmenwissen",
    "knowledgeBody": "Ein Assistent beantwortet Fragen zu Handbüchern, Preislisten und Abläufen. Er zeigt die passende Quelle an und sagt, wenn in den Unterlagen keine Antwort steht.",
    "role": "D | R · Webstudio",
    "heroPurpose": "Websites & Apps",
    "heroBenefit": "Digitale Lösungen, die den Arbeitsalltag erleichtern.",
    "own": "Eigenes Projekt",
    "pp": "Familienbesuch planen, ohne drei Preislisten zu durchsuchen.",
    "open": "BäderGuide öffnen",
    "scan": "Öffne den BäderGuide auf deinem Smartphone mit der Kamera.",
    "how": "Arbeitsweise – vom Konzept zum Release",
    "copied": "Link kopiert",
    "w": [
      [
        "Analyse & Konzept",
        "Anforderungen · Nutzerwege",
        "Ziele, Zielgruppen und Abläufe verstehen. Funktionen priorisieren und den konkreten Nutzen des Produkts definieren."
      ],
      [
        "Design & Prototyp",
        "HTML · CSS · SVG · Responsive Design",
        "Passende Benutzeroberflächen entwerfen und die Bedienung auf Smartphone und Desktop prüfen."
      ],
      [
        "Entwicklung & Integration",
        "JavaScript · Worker API · D1/SQL",
        "Funktionen umsetzen, Datenflüsse planen und benötigte Schnittstellen sowie Zugriffsrechte einbinden."
      ],
      [
        "Qualitätssicherung",
        "Node.js · Python · GitHub Actions",
        "Funktionen, Eingaben, Ladezeiten und Zugänglichkeit prüfen. Abweichungen vor der Freigabe beheben."
      ],
      [
        "Bereitstellung & Weiterentwicklung",
        "Git · Service Worker · CI/CD",
        "Neue Versionen kontrolliert bereitstellen, Rückmeldungen auswerten und Verbesserungen gezielt umsetzen."
      ],
      [
        "Betrieb & Sicherheit",
        "D1 · Sessions · HTTPS",
        "Rollen und Zugriffe serverseitig prüfen, Migrationen und Rückrollmöglichkeiten vorbereiten. Produktive Freigabe erst nach Prüfung der Hosting-Konfiguration."
      ]
    ],
    "profile": "Start",
    "project": "Projekte",
    "method": "Arbeitsweise",
    "nav": "Navigation",
    "lang": "Sprache",
    "menu": "Menü",
    "skip": "Zum Inhalt",
    "discover": "Projekte ansehen",
    "use": "Passende Bäder, Eintrittspreise, Öffnungszeiten und Anfahrt vergleichen.",
    "qr": "QR-Code",
    "copy": "Link kopieren",
    "close": "Schließen",
    "top": "Zum Anfang",
    "print": "Drucken",
    "shareGuide": "BäderGuide teilen",
    "shareAction": "Teilen",
    "compare": "Bäder vergleichen",
    "langShort": "DE",
    "demo": "Live-Demo",
    "calc": "Preise vergleichen",
    "routes": "Anfahrt planen",
    "tryLang": "Sprache testen",
    "demoHome": "Hallenbad mit Rutschen und Sportbecken.",
    "demoTherme": "Thermalbad am Bodensee. Sauna separat.",
    "demoRhein": "Sommerbad am Rhein. Saisonbetrieb.",
    "dayType": "Besuchstag",
    "weekday": "Mo–Fr",
    "weekend": "Wochenende",
    "adult": "Erwachsene",
    "children": "Kinder / ermäßigt",
    "map": "Google Maps",
    "sample": "Rechenbeispiel, keine verbindlichen Preise. Aktuelle Tarife und Ermäßigungen im BäderGuide prüfen.",
    "groupTotal": "Gesamtpreis für die Gruppe",
    "lowestExample": "Niedrigster Beispielpreis",
    "riverDayRate": "Tageskarte",
    "offline": "Offline. Bereits geladene Projekte können verfügbar sein. Karten und Live-Daten benötigen Internet.",
    "shareMsg": "Anfrage teilen",
    "saveMsg": "Als Text speichern",
    "reset": "Auswahl zurücksetzen",
    "install": "App installieren",
    "installTitle": "D | R auf deinem Startbildschirm",
    "installApple": "Öffne D | R in Safari, tippe auf Teilen und wähle Zum Home-Bildschirm. Bestätige mit Hinzufügen.",
    "installOther": "Öffne das Browsermenü und wähle App installieren oder Zum Startbildschirm hinzufügen, falls verfügbar.",
    "installNote": "Die Web-App wird über HTTPS installiert. Live-Daten benötigen Internet.",
    "studio": "Webstudio",
    "prices": "Preise",
    "travel": "Anfahrt",
    "duration": "Aufenthalt",
    "short": "3 Stunden",
    "full": "Tageskarte",
    "family": "Schwaketenbad · Alle Ermäßigten sind eigene Kinder",
    "saving": "Familienrabatt im Schwaketenbad",
    "apple": "In Apple Karten öffnen",
    "undo": "Zurücksetzen rückgängig machen",
    "resetDone": "Formular zurückgesetzt",
    "bpLead": "Schulschwimmen und Vereinszeiten in einem Wochenplan.",
    "bpUse": "Belegung, Anwesenheit und Ausnahmen bearbeiten. Mit Beispieldaten.",
    "bpShare": "Belegungsplan teilen",
    "bpOpen": "Belegungsplan öffnen",
    "bpScan": "Scanne den Code mit der Kamera deines Smartphones, um den Belegungsplan zu öffnen.",
    "bpWeek": "Wochenplan",
    "planCardAction": "Wochenplan ansehen",
    "bpWeekText": "Wechsle die Kalenderwoche und vergleiche die Belegung von Sportbecken 2 und Kursbecken.",
    "bpWeekAction": "Woche auswählen",
    "bpDay": "Tagesplan",
    "bpDayText": "Plane bis zu sechs Termine pro Tag und Becken. Auch überlappende Zeiten sind möglich.",
    "bpDayAction": "Tag bearbeiten",
    "bpStatus": "Anwesenheit",
    "bpStatusText": "Halte fest, wer da war, wer gefehlt hat und warum eine Gruppe abgesagt hat.",
    "bpStatusAction": "Status ändern",
    "bpMon": "Montag",
    "bpPresent": "Anwesend",
    "bpAbsent": "Nicht erschienen",
    "bpReason": "Mit Grund",
    "bpPlanned": "Geplant",
    "bpDemo": "Belegungsplan · Demo",
    "bpFull": "Vollansicht",
    "bpMeta": "Fünf interaktive Projekt-Demos zum Ausprobieren.",
    "galleryPrompt": "Fünf interaktive Demos selbst ausprobieren",
    "wallpaperPause": "Live-Hintergründe pausieren",
    "wallpaperPlay": "Live-Hintergründe abspielen",
    "planLaptop": "Belegungsplan am Laptop öffnen (Beispielansicht)",
    "freshTablet": "Freshbites-Website am Tablet öffnen",
    "danceTablet": "DANCE4YOU-Website am Tablet öffnen",
    "salonServicesScreen": "Leistungen im Salon öffnen",
    "salonBookingScreen": "Terminanfrage im Salon öffnen",
    "salonMiniServices": "Leistungen",
    "salonMiniBooking": "Termin",
    "salonMiniName": "Name",
    "salonMiniTime": "Wunschzeit",
    "salonMiniRequest": "Anfragen",
    "salonMiniCut": "Schnitt",
    "salonMiniTrade": "FRISEUR & BARBER",
    "salonMiniOffer": "Schnitt · Farbe · Barber",
    "salonMiniIntro": "Präzise Schnitte und weiche Farbübergänge.",
    "salonMiniAsk": "Termin anfragen",
    "salonMiniHome": "Start",
    "salonMiniContact": "Kontakt",
    "dr185Title4": "Technologien im Quellcode",
    "dr185Body4": "HTML · CSS · JavaScript · Service Worker · Worker API · D1/SQL · Capacitor · Node.js · Python · GitHub Actions",
    "dr185Title5": "Perspektiven & Qualitätsziele",
    "dr185Body5": "Geplant bzw. projektabhängig: TypeScript, React, Supabase, Playwright, Lighthouse, KI-APIs. Ziele: WCAG 2.2 AA, LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Keine bestätigten Messergebnisse.",
    "compareOpen": "Projekte vergleichen",
    "compareTitle": "5 Projekte · direkt vergleichen",
    "compareLead": "Wähle die passende Funktion und öffne dieselbe Demo als Website oder App.",
    "compareWeb": "Web",
    "compareApp": "App",
    "compareGuide": "Bäder, Öffnungszeiten, Tarife und Routen",
    "comparePlan": "Belegung, Kalender und Anwesenheit",
    "compareSalon": "Services, Preise und Terminanfrage",
    "compareFresh": "Menü, Bowl-Konfigurator und Auswahl",
    "compareDance": "Kurse, Stundenplan und Probetraining",
    "serviceIntro": "Digitale Produkte aus einer Hand.",
    "serviceTitle0": "Webentwicklung",
    "serviceTitle1": "Mobile Apps & PWA",
    "serviceTitle2": "UX/UI-Design",
    "serviceTitle3": "Backend & Admin",
    "serviceTitle4": "Automatisierung & KI",
    "serviceTitle5": "Qualität & Betrieb",
    "serviceBody0": "Responsive Websites, Landingpages und interaktive Oberflächen.",
    "serviceBody1": "Installierbare Apps, Offline-Modus und native Projektstruktur.",
    "serviceBody2": "Klarer Nutzerfluss, Prototypen und konsistentes Design.",
    "serviceBody3": "Datenbanken, APIs, Rollen und verwaltbare Inhalte.",
    "serviceBody4": "Digitale Abläufe, Schnittstellen und KI nach Bedarf.",
    "serviceBody5": "Tests, Fehlerbehebung, Leistung und Wartung.",
    "techOpen": "Technologien & Qualitätsziele"
  },
  "en": {
    "caseTitle": "What was built",
    "caseGuideOne": "The guide chat suggests a venue based on the day and who’s going.",
    "caseGuideTwo": "Voice questions and follow-ups like ‘What about tomorrow?’ keep their context.",
    "casePlanOne": "Opens on the current week in Konstanz.",
    "casePlanTwo": "Separate pools with attendance tracking and recorded exceptions.",
    "caseSalonOne": "The selected service carries through to the appointment enquiry.",
    "caseSalonTwo": "Appointment requests are prepared as email drafts, not sent automatically.",
    "salonRole": "Design concept",
    "salonLead": "Find the right service and prepare an appointment enquiry.",
    "salonUse": "Explore haircuts, colour and barber services on web and mobile.",
    "projectOpen": "Open demo",
    "salonApp": "Open mobile app",
    "salonQr": "QR code for the salon app",
    "salonShare": "Share salon app",
    "salonScan": "Scan this code with your phone camera to open the salon app.",
    "freshRole": "Independent concept",
    "freshLead": "Build your own bowl before ordering.",
    "freshUse": "Choose ingredients, explore the menu and open the official ordering page.",
    "freshApp": "Open the Freshbites mobile web app",
    "freshQr": "QR code for the Freshbites app",
    "freshShare": "Share the Freshbites app",
    "freshScan": "Scan this code with your phone camera to open the Freshbites app.",
    "caseFreshOne": "Visitors can build a bowl without placing an order.",
    "caseFreshTwo": "Drafts stay on the device; official orders open separately.",
    "freshPhoneTitle": "Your bowl.",
    "danceRole": "Design concept",
    "danceLead": "Find a suitable dance class without searching a long timetable.",
    "danceUse": "Browse classes and prepare a trial lesson enquiry.",
    "danceApp": "Open the DANCE4YOU mobile app",
    "danceQr": "QR code for the DANCE4YOU app",
    "danceShare": "Share the DANCE4YOU app",
    "danceScan": "Scan the QR code to open the DANCE4YOU mobile app.",
    "dancePhone": "Find a class",
    "danceTabs": "Classes · Trial · Visit",
    "caseDanceOne": "Filter classes by day, style and group.",
    "caseDanceTwo": "The app prepares a trial enquiry without booking a place.",
    "freshPhoneAction": "Build your bowl",
    "freshPhoneMenu": "Menu",
    "freshPhoneBowl": "Bowl",
    "freshPhoneVisit": "Visit",
    "ask": "Enquiry",
    "start": "Start a project",
    "askTitle": "Tell me about your project",
    "askLead": "Pick what you need and get a ready-to-send message.",
    "qType": "What should be built?",
    "qNeeds": "What matters?",
    "qWhen": "When should it start?",
    "nLang": "Several languages",
    "nCalc": "Calculator or tool",
    "nMap": "Map and routes",
    "nRedo": "Redesign of an existing site",
    "wSoon": "As soon as possible",
    "wMonths": "In 1–3 months",
    "wOpen": "Not decided yet",
    "qIdea": "Your idea in a few sentences",
    "qName": "Your name",
    "preview": "Your message",
    "byMail": "Send by email",
    "byWa": "Send by WhatsApp",
    "copyMsg": "Copy message",
    "privacy": "This page does not send your enquiry automatically. Copy or share the text to send it.",
    "f1t": "Price calculator",
    "f1b": "Compare individual and family rates for three hours or a full day.",
    "f2t": "Routes and timetables",
    "f2b": "Routes via Apple Maps and Google Maps, departures for selected bus lines.",
    "f3t": "Language switcher",
    "f3b": "Switch between German, English and Russian without losing your selection.",
    "hello": "Hello D | R,",
    "subject": "Project enquiry",
    "mType": "Project",
    "mNeeds": "Important",
    "mWhen": "Start",
    "mIdea": "Idea",
    "bye": "Best regards",
    "msgCopied": "Message copied",
    "selectIt": "Text selected, please copy it",
    "heroWeb": "Websites",
    "heroApps": "& web apps",
    "services": "Services & deliverables",
    "siteTitle": "Websites",
    "siteBody": "Responsive company websites, landing pages and portfolios with clear navigation, refined design and optimised loading times.",
    "appTitle": "Web Apps & Workflows",
    "appBody": "Interactive web apps for customers and teams: guides, scheduling and digital workflows. Databases and integrations as needed.",
    "uiTitle": "UX/UI & Product Design",
    "uiBody": "User-centred concepts, interface design and clickable prototypes. Mobile-first, consistent design and clear interaction.",
    "automationTitle": "Routine Task Automation",
    "automationBody": "Turn form and email enquiries into tasks, transfer data and trigger reminders. Your team still approves important steps.",
    "knowledgeTitle": "AI Assistants for Company Knowledge",
    "knowledgeBody": "Ask questions about manuals, price lists and procedures. The assistant shows the relevant source and says when the documents don’t contain an answer.",
    "role": "D | R · Web studio",
    "heroPurpose": "Websites & Apps",
    "heroBenefit": "Digital products that make work simpler.",
    "own": "Personal project",
    "pp": "Plan a family swim without searching three price lists.",
    "open": "Open BäderGuide",
    "scan": "Point your phone camera at the code to open BäderGuide.",
    "how": "Workflow – concept to release",
    "copied": "Link copied",
    "w": [
      [
        "Analysis & Concept",
        "Requirements · User journeys",
        "Understand goals, audiences and workflows. Prioritise features and define the practical value of the product."
      ],
      [
        "Design & Prototype",
        "HTML · CSS · SVG · Responsive Design",
        "Design suitable interfaces and check usability on phones and desktops."
      ],
      [
        "Development & Integration",
        "JavaScript · Worker API · D1/SQL",
        "Implement functionality, plan data flows and integrate necessary connections and access rules."
      ],
      [
        "Quality Assurance",
        "Node.js · Python · GitHub Actions",
        "Check functionality, inputs, loading times and accessibility. Resolve issues before release."
      ],
      [
        "Deployment & Improvement",
        "Git · Service Worker · CI/CD",
        "Release versions in a controlled way, evaluate feedback and implement focused improvements."
      ],
      [
        "Operations & security",
        "D1 · Sessions · HTTPS",
        "Check roles and access server-side, prepare migrations and rollback. Release only after hosting configuration is verified."
      ]
    ],
    "profile": "Home",
    "project": "Projects",
    "method": "Process",
    "nav": "Navigation",
    "lang": "Language",
    "menu": "Menu",
    "skip": "Skip to content",
    "discover": "View projects",
    "use": "Compare pools, prices, opening hours and directions.",
    "qr": "QR code",
    "copy": "Copy link",
    "close": "Close",
    "top": "Back to top",
    "print": "Print",
    "shareGuide": "Share BäderGuide",
    "shareAction": "Share",
    "compare": "Compare pools",
    "langShort": "EN",
    "demo": "Try the demo",
    "calc": "Compare prices",
    "routes": "Plan a route",
    "tryLang": "Try another language",
    "demoHome": "Indoor pool with slides and lap lanes.",
    "demoTherme": "Thermal pools by Lake Constance. Sauna costs extra.",
    "demoRhein": "Open-air bathing on the Rhine in summer.",
    "dayType": "Visit day",
    "weekday": "Mon–Fri",
    "weekend": "Weekend",
    "adult": "Adults",
    "children": "Children / reduced",
    "map": "Google Maps",
    "sample": "Illustrative prices, not a binding offer. Check current fares and eligibility in BäderGuide.",
    "groupTotal": "Total for the group",
    "lowestExample": "Lowest example price",
    "riverDayRate": "Day ticket",
    "offline": "Offline. Previously opened projects may still work. Maps and live updates need a connection.",
    "shareMsg": "Share enquiry",
    "saveMsg": "Save as text",
    "reset": "Reset form",
    "install": "Install app",
    "installTitle": "D | R on your home screen",
    "installApple": "Open D | R in Safari, tap Share and select Add to Home Screen. Confirm with Add.",
    "installOther": "Open the browser menu and select Install app or Add to Home Screen, if available.",
    "installNote": "Installation uses HTTPS. Live data requires internet access.",
    "studio": "Web studio",
    "prices": "Prices",
    "travel": "Directions",
    "duration": "Duration",
    "short": "3 hours",
    "full": "Full day",
    "family": "Schwaketenbad · All reduced tickets are for your own children",
    "saving": "Family savings at Schwaketenbad",
    "apple": "Open in Apple Maps",
    "undo": "Undo reset",
    "resetDone": "Form reset",
    "bpLead": "School swimming and sports club sessions in one weekly schedule.",
    "bpUse": "Edit bookings, attendance and exceptions with sample data.",
    "bpShare": "Share Belegungsplan",
    "bpOpen": "Open Belegungsplan",
    "bpScan": "Scan the code with your phone camera to open Belegungsplan.",
    "bpWeek": "Weekly schedule",
    "planCardAction": "View weekly schedule",
    "bpWeekText": "Switch weeks and compare the schedules for the sports pool and the teaching pool.",
    "bpWeekAction": "Choose a week",
    "bpDay": "Daily schedule",
    "bpDayText": "Set up to six sessions per day for each pool, even when times overlap.",
    "bpDayAction": "Edit a day",
    "bpStatus": "Attendance",
    "bpStatusText": "Record which groups attended, who missed a session and why a group cancelled.",
    "bpStatusAction": "Change status",
    "bpMon": "Monday",
    "bpPresent": "Present",
    "bpAbsent": "Absent",
    "bpReason": "Excused",
    "bpPlanned": "Scheduled",
    "bpDemo": "Belegungsplan · Demo",
    "bpFull": "Full view",
    "bpMeta": "Five interactive project demos to explore.",
    "galleryPrompt": "Try five interactive demos",
    "wallpaperPause": "Pause live wallpapers",
    "wallpaperPlay": "Play live wallpapers",
    "planLaptop": "Open planner on laptop (sample view)",
    "freshTablet": "Open Freshbites website on tablet",
    "danceTablet": "Open DANCE4YOU website on tablet",
    "salonServicesScreen": "Open salon services",
    "salonBookingScreen": "Open salon appointment request",
    "salonMiniServices": "Services",
    "salonMiniBooking": "Appointment",
    "salonMiniName": "Name",
    "salonMiniTime": "Preferred time",
    "salonMiniRequest": "Enquire",
    "salonMiniCut": "Haircut",
    "salonMiniTrade": "HAIR & BARBER",
    "salonMiniOffer": "Cut · Colour · Barber",
    "salonMiniIntro": "Precision cuts and soft colour blends.",
    "salonMiniAsk": "Request a visit",
    "salonMiniHome": "Home",
    "salonMiniContact": "Contact",
    "dr185Title4": "Technologies in source",
    "dr185Body4": "HTML · CSS · JavaScript · Service Worker · Worker API · D1/SQL · Capacitor · Node.js · Python · GitHub Actions",
    "dr185Title5": "Roadmap & quality targets",
    "dr185Body5": "Planned or project-dependent: TypeScript, React, Supabase, Playwright, Lighthouse, AI APIs. Targets: WCAG 2.2 AA, LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Not verified measurements.",
    "compareOpen": "Compare projects",
    "compareTitle": "5 projects · compare directly",
    "compareLead": "Choose the function and open the same demo as a website or app.",
    "compareWeb": "Web",
    "compareApp": "App",
    "compareGuide": "Pools, opening hours, fares and routes",
    "comparePlan": "Allocation, calendar and attendance",
    "compareSalon": "Services, prices and appointment enquiries",
    "compareFresh": "Menu, bowl builder and selection",
    "compareDance": "Classes, timetable and trial sessions",
    "serviceIntro": "Digital products, from one team.",
    "serviceTitle0": "Web development",
    "serviceTitle1": "Mobile apps & PWA",
    "serviceTitle2": "UX/UI design",
    "serviceTitle3": "Backend & admin",
    "serviceTitle4": "Automation & AI",
    "serviceTitle5": "Quality & operations",
    "serviceBody0": "Responsive websites, landing pages and interactive interfaces.",
    "serviceBody1": "Installable apps, offline mode and native project structure.",
    "serviceBody2": "Clear user flows, prototypes and consistent design.",
    "serviceBody3": "Databases, APIs, roles and managed content.",
    "serviceBody4": "Digital workflows, integrations and AI when needed.",
    "serviceBody5": "Testing, bug fixes, performance and maintenance.",
    "techOpen": "Technologies & quality targets"
  },
  "ru": {
    "caseTitle": "Что сделано",
    "caseGuideOne": "Чат подбирает бассейн под дату и состав компании.",
    "caseGuideTwo": "Голосовые вопросы и уточнения вроде «А завтра?» не теряют контекст.",
    "casePlanOne": "При открытии показывает текущую неделю по времени Констанца.",
    "casePlanTwo": "Отдельные дорожки для чаш, отметки посещаемости и причины отсутствий.",
    "caseSalonOne": "Выбранная услуга подставляется в запрос на запись.",
    "caseSalonTwo": "Запрос записи готовится как черновик письма и не отправляется автоматически.",
    "salonRole": "Дизайн-концепт",
    "salonLead": "Выбрать подходящую услугу и подготовить запрос на запись.",
    "salonUse": "Стрижки, окрашивание и барбер на сайте и в мобильной версии.",
    "projectOpen": "Перейти к демо",
    "salonApp": "Открыть приложение",
    "salonQr": "QR-код мобильного приложения салона",
    "salonShare": "Поделиться приложением салона",
    "salonScan": "Отсканируй код камерой телефона, чтобы открыть приложение салона.",
    "freshRole": "Независимый концепт",
    "freshLead": "Собрать свой боул перед заказом.",
    "freshUse": "Выбрать ингредиенты, посмотреть меню и перейти к официальному заказу.",
    "freshApp": "Открыть веб-приложение Freshbites",
    "freshQr": "QR-код веб-приложения Freshbites",
    "freshShare": "Поделиться приложением Freshbites",
    "freshScan": "Отсканируй код камерой телефона, чтобы открыть приложение Freshbites.",
    "caseFreshOne": "Можно собрать боул, не оформляя заказ.",
    "caseFreshTwo": "Черновик остаётся на устройстве. Официальный заказ открывается отдельно.",
    "freshPhoneTitle": "Твой боул.",
    "danceRole": "Дизайн-концепция",
    "danceLead": "Найти подходящий танцевальный курс без долгого поиска по расписанию.",
    "danceUse": "Выбрать занятие и подготовить запрос на пробную тренировку.",
    "danceApp": "Открыть мобильное приложение DANCE4YOU",
    "danceQr": "QR-код приложения DANCE4YOU",
    "danceShare": "Поделиться приложением DANCE4YOU",
    "danceScan": "Отсканируй QR-код, чтобы открыть мобильное приложение DANCE4YOU.",
    "dancePhone": "Найти занятие",
    "danceTabs": "Курсы · Пробное · Визит",
    "caseDanceOne": "Занятия можно фильтровать по дню, стилю и группе.",
    "caseDanceTwo": "Приложение готовит запрос на пробное занятие, не бронируя место.",
    "freshPhoneAction": "Собрать боул",
    "freshPhoneMenu": "Меню",
    "freshPhoneBowl": "Боул",
    "freshPhoneVisit": "Как найти",
    "ask": "Заявка",
    "start": "Обсудить проект",
    "askTitle": "Расскажи о своём проекте",
    "askLead": "Выбери, что нужно, и получи готовое сообщение.",
    "qType": "Что нужно сделать?",
    "qNeeds": "Что важно?",
    "qWhen": "Когда начинать?",
    "nLang": "Несколько языков",
    "nCalc": "Калькулятор или инструмент",
    "nMap": "Карта и маршруты",
    "nRedo": "Переделать существующий сайт",
    "wSoon": "Как можно скорее",
    "wMonths": "Через 1–3 месяца",
    "wOpen": "Пока не знаю",
    "qIdea": "Идея в нескольких предложениях",
    "qName": "Твоё имя",
    "preview": "Твоё сообщение",
    "byMail": "Отправить по e-mail",
    "byWa": "Отправить в WhatsApp",
    "copyMsg": "Скопировать сообщение",
    "privacy": "Заявка не отправляется автоматически. Скопируй текст или поделись им через приложение.",
    "f1t": "Калькулятор цен",
    "f1b": "Сравни цены на три часа и на день с учётом льгот и семейного тарифа.",
    "f2t": "Маршруты и расписания",
    "f2b": "Маршруты через Apple Maps и Google Maps, отправление выбранных автобусов.",
    "f3t": "Выбор языка",
    "f3b": "Переключай демо между русским, немецким и английским. Выбранные параметры сохранятся.",
    "hello": "Здравствуйте, D | R!",
    "subject": "Заявка на проект",
    "mType": "Проект",
    "mNeeds": "Важно",
    "mWhen": "Начало",
    "mIdea": "Идея",
    "bye": "С уважением",
    "msgCopied": "Сообщение скопировано",
    "selectIt": "Текст выделен, скопируй его",
    "heroWeb": "Сайты",
    "heroApps": "и веб-приложения",
    "services": "Услуги и работы",
    "siteTitle": "Сайты",
    "siteBody": "Адаптивные сайты компаний, лендинги и портфолио с понятной навигацией, качественным оформлением и оптимизированной загрузкой.",
    "appTitle": "Веб-приложения и процессы",
    "appBody": "Интерактивные веб-приложения для клиентов и команд: гиды, расписания и цифровые рабочие процессы. Базы данных и интеграции по необходимости.",
    "uiTitle": "UX/UI и дизайн продуктов",
    "uiBody": "Проектирование под задачи пользователей, дизайн интерфейсов и интерактивные прототипы. Приоритет смартфонов, единая стилистика и понятное управление.",
    "automationTitle": "Автоматизация рутины",
    "automationBody": "Превращаем заявки из форм и писем в задачи, переносим данные и настраиваем напоминания. Важные шаги остаются на подтверждении у команды.",
    "knowledgeTitle": "ИИ-помощники по документам компании",
    "knowledgeBody": "Помощник отвечает на вопросы по инструкциям, прайсам и рабочим процессам, показывает источник и говорит, если в документах ответа нет.",
    "role": "D | R · Веб-студия",
    "heroPurpose": "Сайты и приложения",
    "heroBenefit": "Цифровые решения, которые упрощают работу.",
    "own": "Свой проект",
    "pp": "Спланировать семейный поход, не изучая три прайс-листа.",
    "open": "Открыть BäderGuide",
    "scan": "Наведи камеру телефона на код, чтобы открыть BäderGuide.",
    "how": "Методология — от концепции до релиза",
    "copied": "Ссылка скопирована",
    "w": [
      [
        "Анализ и концепция",
        "Требования · Сценарии",
        "Понять цели, аудиторию и процессы. Расставить приоритеты функций и определить практическую пользу продукта."
      ],
      [
        "Дизайн и прототип",
        "HTML · CSS · SVG · Responsive Design",
        "Спроектировать интерфейсы и проверить удобство на смартфонах и компьютерах."
      ],
      [
        "Разработка и интеграция",
        "JavaScript · Worker API · D1/SQL",
        "Реализовать функции, продумать работу с данными, подключение интеграций и права доступа."
      ],
      [
        "Проверка качества",
        "Node.js · Python · GitHub Actions",
        "Проверить функциональность, ввод данных, скорость и доступность. Исправить ошибки до выпуска."
      ],
      [
        "Публикация и развитие",
        "Git · Service Worker · CI/CD",
        "Контролируемо выпускать обновления, анализировать обратную связь и целенаправленно улучшать продукт."
      ],
      [
        "Эксплуатация и безопасность",
        "D1 · Sessions · HTTPS",
        "Проверять роли и доступ на сервере, готовить миграции и откат. Релиз после проверки конфигурации хостинга."
      ]
    ],
    "profile": "Главная",
    "project": "Проекты",
    "method": "Подход",
    "nav": "Навигация",
    "lang": "Язык",
    "menu": "Меню",
    "skip": "К содержанию",
    "discover": "Смотреть проекты",
    "use": "Сравнить бассейны, цены, часы работы и маршруты.",
    "qr": "QR-код",
    "copy": "Скопировать ссылку",
    "close": "Закрыть",
    "top": "К началу",
    "print": "Печать",
    "shareGuide": "Поделиться BäderGuide",
    "shareAction": "Поделиться",
    "compare": "Сравнить бассейны",
    "langShort": "RU",
    "demo": "Открыть демо",
    "calc": "Сравнить цены",
    "routes": "Выбрать маршрут",
    "tryLang": "Сменить язык",
    "demoHome": "Крытый бассейн с горками и спортивными дорожками.",
    "demoTherme": "Термальные бассейны у Боденского озера. Сауна оплачивается отдельно.",
    "demoRhein": "Летний открытый бассейн на Рейне.",
    "dayType": "День посещения",
    "weekday": "Пн–пт",
    "weekend": "Выходной",
    "adult": "Взрослые",
    "children": "Дети / льготники",
    "map": "Google Карты",
    "sample": "Пример расчёта, не окончательные цены. Актуальные тарифы и льготы уточняй в BäderGuide.",
    "groupTotal": "Цена за всю группу",
    "lowestExample": "Самый низкий пример цены",
    "riverDayRate": "Дневной билет",
    "offline": "Ты офлайн. Ранее открытые проекты могут быть доступны. Для карт и обновлений нужен интернет.",
    "shareMsg": "Поделиться заявкой",
    "saveMsg": "Сохранить текст",
    "reset": "Сбросить форму",
    "install": "Установить",
    "installTitle": "D | R на главном экране",
    "installApple": "Открой D | R в Safari, нажми «Поделиться», выбери «На экран Домой» и подтверди добавление.",
    "installOther": "Открой меню браузера и выбери «Установить приложение» или «На главный экран», если доступно.",
    "installNote": "Установка работает через HTTPS. Для актуальных данных нужен интернет.",
    "studio": "Веб-студия",
    "prices": "Цены",
    "travel": "Проезд",
    "duration": "Длительность",
    "short": "3 часа",
    "full": "Весь день",
    "family": "Schwaketenbad · Все льготные билеты для своих детей",
    "saving": "Экономия в Schwaketenbad по семейному тарифу",
    "apple": "Открыть в Картах Apple",
    "undo": "Вернуть заполненную заявку",
    "resetDone": "Форма очищена",
    "bpLead": "Школьное плавание и спортивные секции в одном расписании.",
    "bpUse": "Менять занятия, отмечать посещения и исключения на тестовых данных.",
    "bpShare": "Поделиться Belegungsplan",
    "bpOpen": "Открыть Belegungsplan",
    "bpScan": "Наведи камеру телефона на код, чтобы открыть Belegungsplan.",
    "bpWeek": "Неделя",
    "planCardAction": "Смотреть расписание",
    "bpWeekText": "Выбери неделю и сравни расписание спортивной и учебной чаш.",
    "bpWeekAction": "Выбрать неделю",
    "bpDay": "Расписание на день",
    "bpDayText": "Запланируй до шести занятий на день для каждой чаши. Время занятий может пересекаться.",
    "bpDayAction": "Изменить расписание",
    "bpStatus": "Посещаемость",
    "bpStatusText": "Отметь, кто пришёл, кто пропустил занятие и по какой причине его отменили.",
    "bpStatusAction": "Изменить статус",
    "bpMon": "Понедельник",
    "bpPresent": "Пришли",
    "bpAbsent": "Не пришли",
    "bpReason": "С причиной",
    "bpPlanned": "По плану",
    "bpDemo": "Belegungsplan · Демо",
    "bpFull": "На весь экран",
    "bpMeta": "Пять интерактивных демо, которые можно попробовать.",
    "galleryPrompt": "Попробуйте пять интерактивных демо",
    "wallpaperPause": "Остановить живые обои",
    "wallpaperPlay": "Запустить живые обои",
    "planLaptop": "Открыть план на ноутбуке (пример)",
    "freshTablet": "Открыть сайт Freshbites на планшете",
    "danceTablet": "Открыть сайт DANCE4YOU на планшете",
    "salonServicesScreen": "Открыть услуги салона",
    "salonBookingScreen": "Открыть запрос записи в салон",
    "salonMiniServices": "Услуги",
    "salonMiniBooking": "Запись",
    "salonMiniName": "Имя",
    "salonMiniTime": "Желаемое время",
    "salonMiniRequest": "Запросить",
    "salonMiniCut": "Стрижка",
    "salonMiniTrade": "ПАРИКМАХЕРСКАЯ",
    "salonMiniOffer": "Стрижка · Цвет · Барбер",
    "salonMiniIntro": "Точные стрижки и мягкие переходы цвета.",
    "salonMiniAsk": "Запросить запись",
    "salonMiniHome": "Главная",
    "salonMiniContact": "Контакты",
    "dr185Title4": "Технологии в исходнике",
    "dr185Body4": "HTML · CSS · JavaScript · Service Worker · Worker API · D1/SQL · Capacitor · Node.js · Python · GitHub Actions",
    "dr185Title5": "Перспективы и цели качества",
    "dr185Body5": "Планируемые или зависящие от проекта: TypeScript, React, Supabase, Playwright, Lighthouse, AI API. Цели: WCAG 2.2 AA, LCP ≤ 2,5 с, INP ≤ 200 мс, CLS ≤ 0,1. Не подтверждённые измерения.",
    "compareOpen": "Сравнить проекты",
    "compareTitle": "5 проектов · сравнение",
    "compareLead": "Выбери функцию и открой одну и ту же демоверсию как сайт или приложение.",
    "compareWeb": "Веб",
    "compareApp": "App",
    "compareGuide": "Бассейны, часы работы, тарифы и маршруты",
    "comparePlan": "Загрузка, календарь и посещаемость",
    "compareSalon": "Услуги, цены и запрос записи",
    "compareFresh": "Меню, конструктор боулов и выбор",
    "compareDance": "Курсы, расписание и пробные занятия",
    "serviceIntro": "Цифровые продукты в одном месте.",
    "serviceTitle0": "Веб-разработка",
    "serviceTitle1": "Мобильные приложения и PWA",
    "serviceTitle2": "UX/UI-дизайн",
    "serviceTitle3": "Backend и админка",
    "serviceTitle4": "Автоматизация и ИИ",
    "serviceTitle5": "Качество и поддержка",
    "serviceBody0": "Адаптивные сайты, лендинги и интерактивные интерфейсы.",
    "serviceBody1": "Устанавливаемые приложения, офлайн и нативная структура.",
    "serviceBody2": "Понятные сценарии, прототипы и единый дизайн.",
    "serviceBody3": "Базы данных, API, роли и управление контентом.",
    "serviceBody4": "Цифровые процессы, интеграции и ИИ при необходимости.",
    "serviceBody5": "Тесты, исправления, производительность и поддержка.",
    "techOpen": "Технологии и цели качества"
  }
};
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const store=(key,v)=>{try{
 const k='dr.'+key;
 if(v===undefined)return localStorage.getItem(k);
 if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
 return true
}catch{return null}};
const forcedLang=new URLSearchParams(location.search).get('lang');
const browserLang=(navigator.language||'').slice(0,2).toLowerCase();
const savedLang=store('lang')||(()=>{try{return localStorage.getItem('bogenbyte.lang')}catch{return null}})();
let lang=[forcedLang,savedLang,browserLang,'de'].find(value=>['de','en','ru'].includes(value)),t,toastId;
function notice(message){
 const n=$('#toast');n.textContent=message;n.classList.add('showing');
 clearTimeout(toastId);toastId=setTimeout(()=>n.classList.remove('showing'),2300)
}
const localizedProjectPaths=new Set(['/baederguide/','/belegungsplan/','/the-salon/','/the-salon/app/','/freshbites/','/freshbites/app/','/dance4you/','/dance4you/app/']);
function localizeProjectHref(href,lang,base){
 const dest=new URL(href,base);
 if(dest.origin!==new URL(base).origin||!localizedProjectPaths.has(dest.pathname))return href;
 dest.searchParams.set('lang',lang);return dest.href;
}
function setLanguage(l){
 lang=['de','en','ru'].includes(l)?l:'de';t=T[lang];
 document.documentElement.lang=lang;
 try{sessionStorage.setItem('dr.gallery.language',lang)}catch{}

 const dest=new URL(url);dest.searchParams.set('lang',lang);dest.searchParams.set('view','web');
 all('a[data-place]').forEach(el=>{
  dest.hash=el.dataset.place||'';el.href=dest.href
 });
 document.title='D | R';
 $('meta[property="og:title"]').content=document.title;
 $('meta[property="og:description"]').content=t.heroPurpose+' · '+t.heroBenefit+' '+t.bpMeta;
 $('meta[name=description]').content=t.heroPurpose+' · '+t.heroBenefit+' '+t.bpMeta;
 all('[data-t]').forEach(n=>n.textContent=t[n.dataset.t]);

 all('[data-label]').forEach(n=>n.setAttribute('aria-label',t[n.dataset.label]));
 all('[data-title]').forEach(n=>n.title=t[n.dataset.title]);
 all('[data-l]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.l===lang)));
 $('#lang span').textContent=lang.toUpperCase();
 const locale=({de:'de_DE',en:'en_GB',ru:'ru_RU'})[lang];
 $('meta[property="og:locale"]').content=locale;
 const alternates=['de_DE','en_GB','ru_RU'].filter(value=>value!==locale);
 all('meta[property="og:locale:alternate"]').forEach((el,i)=>el.content=alternates[i]);
 syncWallpaperControl();
 $('#lang').setAttribute('aria-label',t.lang+' · '+lang.toUpperCase());
 all('[data-plan-link]').forEach(a=>a.href=planUrl(a.classList.contains('plan-phone')));
 all('#projekt article[data-project] a[href]').forEach(a=>a.href=localizeProjectHref(a.href,lang,document.baseURI));
 renderPlanPhone();
 const steps=$('#steps'),opened=[...steps.children].map(d=>d.open);steps.replaceChildren();
 t.w.forEach(([title,tools,body],i)=>{
  const row=$('#row').content.firstElementChild.cloneNode(true);
  row.open=opened[i]??false;
  row.querySelector('summary i').append($('#tools').content.children[i % $('#tools').content.children.length].cloneNode(true));
  row.querySelector('summary span').textContent=title;
  row.querySelector('p').textContent=body;
  row.querySelector('strong').textContent=tools;
  steps.append(row)
 });
}
function menus(which){
 $('#lang').setAttribute('aria-expanded',which==='languages');$('#langpop').hidden=which!=='languages';
 $('#hamburger').setAttribute('aria-expanded',which==='nav');$('#bar').classList.toggle('open',which==='nav');
 $('#links').inert=matchMedia('(max-width:760px)').matches&&which!=='nav'
}
$('#lang').onclick=()=>{
 const open = $('#langpop').hidden;
 menus(open?'languages':null);
 if (open) $('#langpop [aria-pressed=true]').focus({preventScroll:true});
};
$('#hamburger').onclick=()=>{menus($('#bar').classList.contains('open')?null:'nav');if($('#bar').classList.contains('open'))$('#links a').focus({preventScroll:true})};
function transition(change){
 if(document.startViewTransition && !reduce.matches && !document.hidden)document.startViewTransition(change);
 else change();
}
all('[data-l]').forEach(n=>n.onclick=()=>{
 const next=n.dataset.l;
 if(!n.closest('dialog')){menus();$('#lang').focus({preventScroll:true})}
 if(next===lang){store('lang',lang);return}
 transition(()=>{
  setLanguage(next); store('lang',lang);
  const u=new URL(location.href);u.searchParams.set('lang',lang);
  try{history.replaceState(null,'',u)}catch{}
 });
});
// Move focus to the visible menu trigger before hiding the mobile navigation.
all('#links a').forEach(link=>link.addEventListener('click',()=>{
 if($('#bar').classList.contains('open')&&matchMedia('(max-width:760px)').matches) {
  $('#hamburger').focus({preventScroll:true});menus();
 }
}));
document.addEventListener('click',e=>{if((!$('#langpop').hidden||$('#bar').classList.contains('open'))&&!e.target.closest('#locale,#hamburger'))menus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#langpop').hidden)$('#lang').focus();else if($('#bar').classList.contains('open'))$('#hamburger').focus();menus()}});
document.addEventListener('focusin',e=>{if((!$('#langpop').hidden||$('#bar').classList.contains('open'))&&!e.target.closest('#bar'))menus()});
matchMedia('(max-width:760px)').addEventListener('change',()=>menus());
const header=$('#bar'),sections=all('main>section');
const sectionLinks=all('#links a');
const root=document.documentElement;
const mobileNav=matchMedia('(max-width:760px)');
const indigoReference=root.dataset.tone==='indigo'&&root.dataset.style==='reference';
let current='',scrollFrame=0,sectionBounds=[],viewport=0,limit=0,barHeight=0;
// Cache section geometry on layout changes rather than reading layout every scroll frame.
function measureNavigation(){
 const y=scrollY;
 viewport=root.clientHeight;
 limit=Math.max(0,root.scrollHeight-viewport);
 // In the expanded mobile layout only the first grid row is the persistent bar.
 const menu=header.querySelector('#links');
 barHeight=header.offsetHeight-(indigoReference&&mobileNav.matches&&header.classList.contains('open')?menu.offsetHeight:0);
 sectionBounds=sections.map(section=>{
  const r=section.getBoundingClientRect();
  return {section,top:r.top+y,bottom:r.bottom+y};
 });
 // Resize only: align the floating header with the same full-page gradient used at the top.
 if(indigoReference){
  const height=$('main').offsetHeight+'px';
  if(header.style.getPropertyValue('--indigo-canvas-height')!==height)header.style.setProperty('--indigo-canvas-height',height);
 }
 queueScrollState();
}
function scrollState(){
 scrollFrame=0;
 const y=scrollY,top=y+barHeight,bottom=y+viewport;
 let active=sections.find(s=>s.id===current)||sections[0],most=-1;
 for(const bounds of sectionBounds){
  const {section}=bounds, shown=Math.max(0,Math.min(bottom,bounds.bottom)-Math.max(top,bounds.top));
  if(shown>most||(shown===most&&section.id===current)){most=shown;active=section}
 }
 if(y<=4)active=sections[0];
 else if(y>=limit-4)active=sections.at(-1);

 if(!indigoReference)header.style.setProperty('--reading',clamp(y/Math.max(1,limit),0,1));
 header.classList.toggle('scrolled',y>18);
 if(active.id!==current){
  current=active.id;
  sectionLinks.forEach(n=>n.hash==='#'+current?n.setAttribute('aria-current','location'):n.removeAttribute('aria-current'))
 }
}
function queueScrollState(){if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollState)}
document.addEventListener('scroll',queueScrollState,{passive:true});
let measureFrame=0;
function queueMeasureNavigation(){
 if(!measureFrame)measureFrame=requestAnimationFrame(()=>{measureFrame=0;measureNavigation()});
}
addEventListener('resize',queueMeasureNavigation,{passive:true});
measureNavigation();
if(window.ResizeObserver){
 const navSize=new ResizeObserver(queueMeasureNavigation);
 [header,$('main'),...sections].forEach(element=>navSize.observe(element));
}
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
// Close only a deliberate tap on the backdrop, not a drag that ends outside.
all('dialog').forEach(d=>{
 let startedOutside=false;
 const outside=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
 d.addEventListener('pointerdown',e=>{startedOutside=outside(e)});
 d.addEventListener('pointercancel',()=>{startedOutside=false});
 d.addEventListener('click',e=>{
  if(startedOutside&&outside(e)&&d.open)d.close();
  startedOutside=false
 });
});
// Preserve the current language when following an earlier section link.
addEventListener('popstate',()=>{
 const next=new URLSearchParams(location.search).get('lang');
 if(next!==lang && ['de','en','ru'].includes(next))setLanguage(next);
});
let expansion;
addEventListener('beforeprint',()=>{expansion=all('details').map(d=>d.open);all('details').forEach(d=>d.open=true)});
addEventListener('afterprint',()=>all('details').forEach((d,i)=>d.open=expansion?.[i]??d.open));
const url=new URL('/baederguide/',document.baseURI).href;
function planUrl(app=false){
 const target=new URL('belegungsplan/',location.href);
 target.searchParams.set('lang',lang);
 target.searchParams.set('view',app?'app':'web');
 return target.href;
}
function renderPlanPhone(){
 const now=Plan.berlin(),monday=Plan.plus(now.date,-now.day);
 const fmt=new Intl.DateTimeFormat(lang,{timeZone:'Europe/Berlin',weekday:'short'});
 const dateLabel=date=>date.slice(8)+'.'+date.slice(5,7)+'.';
 $('#planDate').textContent=dateLabel(monday)+'–'+dateLabel(Plan.plus(monday,4));
 $('#lessons').replaceChildren(...Array.from({length:5},(_,i)=>{
  const day=Plan.plus(monday,i),node=document.createElement('span');
  node.className='lesson';
  const name=document.createElement('b'),date=document.createElement('span');
  name.textContent=fmt.format(new Date(day+'T12:00:00Z'));date.textContent=dateLabel(day);
  node.append(name,date);return node;
 }));
}

const wallpaperToggle=$('#wallpaperToggle');
const wallpaperMotion=matchMedia('(prefers-reduced-motion:no-preference)');
let wallpapersPaused=store('wallpaperPaused')==='1';
// Local BäderGuide preview. Day tickets in cents from BGK v80.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const cards=all('.spot');
const photo=card=>'url("'+new URL(card.dataset.img,document.baseURI).href+'")';
function showImages(){
 for(const card of cards)card.style.setProperty('--picture',photo(card));
}
if(window.IntersectionObserver){
 const lazy=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){showImages();lazy.disconnect()}
 },{rootMargin:'260px'});
 lazy.observe($('.phone'));
}else showImages();
function connection(){
 $('#offline').hidden=navigator.onLine;
}
addEventListener('offline',connection);addEventListener('online',connection);
setLanguage(lang);menus();connection();
if(root.classList.contains('returning')){
 addEventListener('pageshow',()=>requestAnimationFrame(()=>{
  root.classList.remove('returning');queueMeasureNavigation();
 }),{once:true});
}
addEventListener('pageshow',event=>{
 if(event.persisted){menus();renderPlanPhone();connection();queueMeasureNavigation();}
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)renderPlanPhone();
});

let promptInstall;
const installedMode=matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: window-controls-overlay)');
function isInstalled(){return navigator.standalone===true||installedMode.matches||window.Capacitor?.isNativePlatform?.()===true}
function isAppleTouch(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)}
function syncInstall(){ $('#install').hidden=isInstalled()||!window.isSecureContext }
function openInstallHelp(){
 $('#installInstructions').textContent=isAppleTouch()?t.installApple:t.installOther;
 const panel=$('#installDialog');panel.hidden=!panel.hidden;$('#install').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)panel.scrollIntoView({block:'nearest'});
}
addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();promptInstall=event;syncInstall();
});
addEventListener('appinstalled',()=>{promptInstall=null;$('#install').hidden=true});
installedMode.addEventListener('change',syncInstall);
$('#install').onclick=async()=>{
 if(isInstalled())return;
 if(!promptInstall){openInstallHelp();return;}
 const offer=promptInstall;promptInstall=null;
 try {await offer.prompt()} catch {openInstallHelp()}
};
syncInstall();
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 addEventListener('load',()=>{
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
  .then(()=>{document.documentElement.dataset.offlineReady='true'})
  .catch(()=>{document.documentElement.dataset.offlineReady='false'});
 });
}

// Position the floating word slightly above the center of the ink-to-card gap.
{
 const word=$('.dr-statement__you');
 const ink=$('.dr-statement__underline path');
 const card=$('.gallery-intro')||$('#guideProject .show');
 const front=$('.dr-statement__front');
 if(word&&ink&&card&&front){
  const screen=matchMedia('screen and (forced-colors:none)');
  let pending=0;
  function place(){
   pending=0;
   word.style.removeProperty('--dr-you-offset');
   if(!screen.matches)return;
   const lower=card.getBoundingClientRect().top;
   const upper=ink.getBoundingClientRect().bottom;
   if(lower<=upper)return;
   const target=(lower+upper)/2-Math.min(16,Math.max(8,(lower-upper)*.085));
   const center=()=>{const r=word.getBoundingClientRect();return (r.top+r.bottom)/2};
   const initial=center();
   if(Math.abs(target-initial)<1)return;
   const zero=initial;
   word.style.setProperty('--dr-you-offset','calc(-.12em + 10px)');
   const ratio=(center()-zero)/10;
   if(ratio<=0){word.style.removeProperty('--dr-you-offset');return}
   const base=-.12*parseFloat(getComputedStyle(word).fontSize);
   const offset=clamp(base+(target-zero)/ratio,-32,32);
   word.style.setProperty('--dr-you-offset',offset+'px');
  }
  const schedule=()=>{if(!pending)pending=requestAnimationFrame(place)};
  if('ResizeObserver' in window){
   const observe=new ResizeObserver(schedule);
   [front,card,$('#profil')].filter(Boolean).forEach(el=>observe.observe(el));
  }
  screen.addEventListener('change',schedule);
  addEventListener('resize',schedule,{passive:true});
  document.fonts?.ready.then(schedule);
  schedule();
 }
}

// Five living glass cards: one finite entrance per visit, pointer depth only on fine pointers.
// Layout and hit targets remain stable on touch; reduced-motion users get the still design.
{
 const items=all('#projekt > article[data-project]');
 const motion=matchMedia('(prefers-reduced-motion: no-preference)');
 const fine=matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');
 const initialCard=location.hash.slice(1);
 if(window.IntersectionObserver){
  const inView=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(!isIntersecting||!motion.matches||wallpapersPaused)continue;
    target.classList.add('case-arrived');
    inView.unobserve(target); // one entrance per page, never replay on scroll
   }
  },{threshold:.12});
  const screensInView=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)target.classList.toggle('wallpaper-visible',isIntersecting);
  },{threshold:.08});
  items.forEach(item=>{
   if(item.id!==initialCard)inView.observe(item);
   const stage=item.querySelector('.project-media');
   if(stage)screensInView.observe(stage);
  });

 }
 for(const item of items){
  const tile=item.querySelector('.show');let frame=0,point=null;
  const reset=()=>{point=null;if(frame)cancelAnimationFrame(frame);frame=0;tile.classList.remove('case-reacting');tile.style.removeProperty('--case-rx');tile.style.removeProperty('--case-ry')};
  item.addEventListener('pointermove',e=>{
   if(wallpapersPaused||!motion.matches||!fine.matches||e.pointerType!=='mouse'||e.target.closest('button,a,input,summary')||item.matches(':focus-within')){reset();return}
   point={x:e.clientX,y:e.clientY};if(frame)return;
   frame=requestAnimationFrame(()=>{frame=0;if(!point)return;const r=item.getBoundingClientRect();const x=clamp((point.x-r.left)/r.width*2-1,-1,1),y=clamp((point.y-r.top)/r.height*2-1,-1,1);tile.style.setProperty('--case-rx',(-y*3.2).toFixed(2)+'deg');tile.style.setProperty('--case-ry',(x*4.2).toFixed(2)+'deg');tile.classList.add('case-reacting')});
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  wallpaperToggle.addEventListener('click',()=>{reset();item.classList.remove('case-arrived')});
  item.addEventListener('pointerleave',reset);item.addEventListener('pointercancel',reset);
  item.addEventListener('focusin',()=>{reset();item.classList.remove('case-arrived')});
  item.addEventListener('animationend',e=>{if(e.animationName==='dr-device-float')item.classList.remove('case-arrived')});
  motion.addEventListener('change',()=>{reset();if(!motion.matches)item.classList.remove('case-arrived')});fine.addEventListener('change',reset);
 }
}

// Live wallpaper layers are decorative; only visible devices animate, never the buttons.
function syncWallpaperControl(){
 const control=$('#wallpaperToggle');
 if(!control||!t)return;
 const paused=wallpapersPaused;
 control.hidden=!wallpaperMotion.matches;
 control.setAttribute('aria-pressed',String(paused));
 const label=paused?t.wallpaperPlay:t.wallpaperPause;
 control.setAttribute('aria-label',label);control.title=label;
 document.documentElement.classList.toggle('wallpapers-paused',paused||document.hidden);
}
wallpaperToggle.onclick=()=>{wallpapersPaused=!wallpapersPaused;store('wallpaperPaused',wallpapersPaused?'1':'0');syncWallpaperControl()};
wallpaperMotion.addEventListener('change',syncWallpaperControl);
document.addEventListener('visibilitychange',syncWallpaperControl);
syncWallpaperControl();
