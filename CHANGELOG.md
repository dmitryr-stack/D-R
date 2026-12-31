# Changelog

## CHANGELOG-v188.md

### D | R v188 — Daily-use studio / private pilot
- Direct website and app actions on all five portfolio cards; removed redundant gallery dialogs, QR/share and copy controls, and duplicate price-preview flow. Three BGK pool previews open the corresponding actual case directly; PWA installation guidance is inline.
- Web case lock opens a dedicated server-validated admin login rather than a second popup. Five editors now have per-case colours, a compact saved-revision indicator, tactile controls and responsive layout, without inserting new navigation.
- Enabled browser pinch zoom while retaining ordinary touch gestures and accessibility focus. Updated shared asset versions and all six service workers; same-origin configuration reads allow authentication of a private preview.
- Independently provisioned new, empty D1 database for v188; original site and v185–v187 remain unchanged. Live configuration updates are polled every four seconds (not a measured hosted SLA). All public demo data are examples. No actual orders, reservations or customer records.
- 155 automated tests, internal route/asset checks and nine asset-size budget gates passed. Static and native sample assets built. Native binaries and physical device checks still require devices/SDKs.
- Browser QA: gallery → BGK Web → admin → test login → save a note into local in-memory database → return to BGK → displayed note verified; no horizontal overflow at 1363 CSS px in the tested case. Actual iPhone/Android and hosted admin identity still require verification.
- Shared agent development contract: AGENTS.md and CLAUDE.md, ready for a private GitHub repository.

## CHANGELOG-v187.md

### D | R v187 — Projects & Arbeitsleistungen

- Replaced the local “Projekt planen” form with a direct comparison of all five existing projects: a short purpose, distinct accessible Web/App links and automatic DE/EN/RU link localization. Belegungsplan remains an active project.
- Consolidated 11 previous services/technical blocks into six compact, responsive work categories; technical stack and future quality targets now live in a single optional disclosure. At phone widths the grid adapts between one and two columns, on desktop it uses three.
- Removed unused planning form markup, behavior, translations and styles. Retained all five case routes, existing branding, language selection, live wallpaper toggle and the v186 offline/admin improvements.
- Bumped the portfolio CSS/JS and cache versions. No active production site or real customer data changed.
- 155 automated tests passed; all route and initial asset budget checks passed; static and Capacitor demo builds completed. Browser/device layout, native binaries and live admin migration are not confirmed.

## CHANGELOG-v186.md

### D | R v186 — Optimized Source

Changes from v185, with the original five cases and visual baseline preserved:
- Refined Indigo technical-services layout: readable hierarchy, responsive grid, existing warm-to-slate palette; keyboard skip navigation where missing and common visible focus.
- Static Vercel and native build targets now have explicit read-only mode; no live auth UI or erroneous project-configuration polling. This avoids up to 15 attempted background polling requests per minute on an active demo page (when a usable API would be polled every 4 seconds); failure backoff previously lowered the actual count on an unavailable API. Live Cloudflare mode keeps its four-second update cadence and gains request timeouts.
- Added durable shared five-attempt PIN gate per authenticated identity over ten minutes for both real admin login routes. Local migration 0003 must precede any live Worker update; no production DB touched.
- Offline navigation handles DANCE4YOU index.html bookmarks and 5xx/network failures consistently while returning authentication-denied responses, not cached content in their place. All changed PWA cache versions are bumped.
- Lossless PNG optimization: 15 icons/assets, pixel-identical RGBA, 67,727 bytes saved. Original photo content unchanged. Restored estimated compressed initial asset budget checks (nine routes).
- 154 automated tests passed on Node 24, including new rate-limit, offline and build-mode regressions; path check and static/native build passed. No APK/IPA build, live admin migration or browser/physical-device retest claimed.

#### Commands
node scripts/build-admin.mjs
node --test tests/*.test.cjs
python3 tests/check-project-paths.py
node scripts/check-budgets.mjs
node scripts/build-preview.mjs
node scripts/prepare-mobile.mjs

## CHANGELOG-v185.md

### D | R v185 — Professional Studio

- Expanded Leistungsbereiche & Arbeitsleistungen in DE/EN/RU with four technical service areas and two technology/roadmap cards.
- Added a sixth workflow stage covering operations and security; clarified actual source stack (Worker, D1, Node, Python) versus planned tools.
- Responsive service grid, updated portfolio asset and service worker cache versions.
- Preserved all five active projects and archived demos. No production data or hosting changes.
- Verification: Node 22.16.0, admin build, 149 automated tests, project path check. Browser visual checks and live deployment not performed.
- Existing source contains Capacitor native project structure; no native binaries built.

## RELEASE_REPORT.md

### D | R · Premium pilot quality pass (22.12.2026)

**Назначение:** клиентская презентация пяти независимых пилотов. Дизайн D | R, слоган Built around you, стеклянные карточки, живые обои и объёмная композиция сохранены. Не официальные продукты организаций и не рабочие системы заказа/бронирования.

#### Результат по кейсам

| Кейс | Реализованные улучшения | Перед коммерческим запуском |
| --- | --- | --- |
| D | R | Единый язык при переходе в демо; помощь по установке PWA в Safari/других браузерах; переход возвращает на выбранный кейс; явно обозначены демонстрационные цены; проектный бриф остаётся локальным до явного копирования/отправки. | Деловой контакт, право использования материалов, юридические данные и SEO-индексация. |
| BäderGuide | Сравнение сохраняет дату, группу и семейный тариф; корректная смена дня по времени Констанца, сезонный Rheinstrandbad без выдуманной даты, устойчивость к повреждённым сохранениям. Пересчёт не запускается каждую секунду. PWA иконки 192/512. | Подтверждение тарифов/часов оператором, транспортные интеграции и официальные ссылки. |
| Belegungsplan | Часы 08–15 для школ/14–20 для клубов в обоих редакторах; стабильные переводимые причины; централизованные записи защищены от локальных правок; локальное демо с вымышленными данными. | Индивидуальные роли сотрудников, централизованная база, политики хранения и резервные копии. |
| THE SALON | DE/EN/RU; одинаковые услуги и проверка полей на сайте и в PWA; локальные черновики без отправки, сохранение введённых полей при смене языка; управляемые услуги и одноимённые предложения не конфликтуют. | Подтверждение актуальных контактов, услуг, цен, фото и разрешения на их использование; реальный календарь записи. Официальный сайт не удалось повторно прочитать в этом проходе. |
| Fresh Bites | DE/EN/RU; выбранный боул сохраняется при смене языка; устаревшие/распроданные предложения не превращаются в обычный заказ; дубли ингредиентов исключены; локальные черновики. Прайс PDF 19.07.2023 явно датирован. | Подтверждение текущего меню, цен, аллергенов, актуальной доступности; авторизованная система заказов. |
| DANCE4YOU | DE/EN/RU; 27 регулярных занятий из опубликованного расписания; учёт паузы на праздники, следующее подходящее время, фильтры, явное отличие демонстрационных мест. Пробная заявка — черновик. | Согласованные вместимость, расписание, цены и авторизованная запись. Противоречивое время House не добавлено. |

#### Проверки

- **149/149** автоматизированных тестов в Node.js 24.24.0: бизнес-логика, локализация, навигация, офлайн-кеш, права доступа, валидация, история/откат версий, взаимодействие форм. Проверки включают изолированную SQLite и DOM-модели; это не 149 физических устройств.
- `python3 tests/check-project-paths.py`: внутренние пути, ресурсы, манифесты и ссылки на секции проходят проверку.
- `node scripts/build-admin.mjs`: Worker и клиентская сборка созданы. `git diff --check`: чисто.
- Chrome, локальная статическая копия: витрина 320/390/430/768/1024/1348/1920 CSS px (ширина за вычетом полосы прокрутки в iframe); горизонтального переполнения не обнаружено. Все пять мобильных кейсов на 390 CSS px — русский UI, без горизонтального переполнения. Это проверка адаптивной ширины в Chrome, не эмуляция конкретного устройства и не физический телефон.
- В браузере проверено: установка показывает инструкцию; BäderGuide 29.12.2026, 2 взрослых + 2 ребёнка 6–17, собственные дети: Schwaketenbad 26,40 € в расчёте демо, дата сохраняется при переходе к ценам; Belegungsplan открывает день; THE SALON черновик с примером данных после смены RU→EN; Fresh Bites Chicken сохранён после смены RU→EN без заказа; DANCE4YOU Heels 2 выбран после смены языка, следующий визит учитывает праздничное расписание. Реальные действия не отправлялись.
- Capacitor 8.7.1: зависимости закреплены lock-файлом, сгенерированы нативные проекты Android Studio и Xcode/SPM, `npm run sync` успешно скопировал данные в обе платформы. Приложения **не собраны в APK/IPA** и не запущены на физических устройствах: Xcode/Android SDK отсутствуют.
- Не измерены Lighthouse Performance / Accessibility / Best Practices / SEO: локальный Chromium executable отсутствует, поэтому баллы 95+ остаются целью, а не результатом. Safari, Firefox и Edge на физических платформах не прогнаны. Ограничение pinch-to-zoom сохранено по требованию владельца, это известный компромисс доступности; при коммерческом запуске рекомендуется отказаться от блокировки масштаба или отдельно согласовать её.

#### Источники и коммерческие подключения

- Проверяемые первичные источники DANCE4YOU: https://www.d4y-konstanz.com/stundenplan, https://www.d4y-konstanz.com/preise, https://www.d4y-konstanz.com/kontakt. Fresh Bites: https://freshbites-coffee.de/. Расписание и цены следует сверить с владельцами перед использованием в официальном продукте.
- Администрирование: D1 миграции в `drizzle/`; авторизация конкретного проекта на ChatGPT Sites; код тестового доступа не даёт прав сам по себе. Дополнительный отдельный `DR_ADMIN_LIVE_PIN` поддерживается, но перед клиентским выпуском нужны индивидуальные аккаунты и устойчивый ограничитель перебора. Производственные записи и секреты в архив не входят.
- Требуются: договор/согласие клиента, права на фото/знаки, подтверждённые контактные данные, управляемое хранилище и бэкапы, отдельные сервисы реальной записи/заказов при необходимости, защищённые API и доступы. Платёжные сервисы не подключались.
- Для Германии: оператор должен предоставить реальные сведения для Impressum и проверить Datenschutz, правовые основания обработки, требования к хранению и cookie consent. Официальные источники: https://www.gesetze-im-internet.de/ddg/__5.html; https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en. Настоящие юридические реквизиты не придуманы и не опубликованы. Демо пока закрыты от индексации `noindex,nofollow`; это не означает приватный доступ.
- Инструкция по нативной сборке: README.md, https://capacitorjs.com/docs/getting-started, https://capacitorjs.com/docs/getting-started/environment-setup. GitHub CI в `.github/workflows/quality.yml`, работающий локальный скрипт; GitHub workflow пока не запущен на аккаунте клиента.
