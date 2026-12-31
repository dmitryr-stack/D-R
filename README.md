# D | R · Mobile Product System (RC210 baseline)

Публичная версия RC210 (проверена 29.12.2026) — https://dr-design-preview.courageousbowl3.chatgpt.site/

**RC199 (история):** новый мобильный каталог и шесть приложений с приоритетом реальных задач. [Архитектура и критерии проверки](docs/dr-rc199-mobile-product.md) · [Медиапроцесс](docs/dr-media-workflow.md).

**Текущая архитектура:** [RC210: мобильные вкладки и маршруты](docs/rc210-mobile-tab-architecture.md). [Engineering Kit](engineering-team/README_RU.md) отделён от продукта.

**Master v1 (история):** единый кандидат на релиз на базе Flagship и Focus. Автоматические проверки пройдены; физическое устройство, live ingress/D1 и независимое ревью остаются отдельными критериями. Прежние версии сохранены в истории Git. См. `docs/dr-master.md`.

**Разработка:** одна постоянная ветка `main`; все проверки — в `.github/workflows/quality.yml` (итоговая job `ci`). История решений — [docs/history.md](docs/history.md), изменения — [CHANGELOG.md](CHANGELOG.md).

## Быстрый запуск на компьютере

Распакуй ZIP и открой терминал в папке этого README. Нужен Python 3.11+ для инженерных проверок. На Windows вместо python3 можно использовать py.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Открой http://127.0.0.1:8000/ в браузере. Для русской версии добавь ?lang=ru к адресу. Для остановки нажми Ctrl+C.
При открытии HTML двойным щелчком абсолютные пути и офлайн-кеш работать не будут.
Статический просмотр использует встроенные данные. Для /api/ и /admin/ нужен сервер. При статическом просмотре запросы к этим адресам могут возвращать 404.

## Где вносить изменения

| Раздел | Исходники | Адрес от корня сайта |
| --- | --- | --- |
| D | R | dist/index.html, dist/portfolio.js, dist/assets/studio.css | / |
| Schwaketenbad | dist/schwaketenbad/ | /schwaketenbad/ |
| Bodensee-Therme | dist/bodensee-therme/ | /bodensee-therme/ |
| Belegungsplan | dist/belegungsplan/ | /belegungsplan/ |
| THE SALON | dist/the-salon/ | /the-salon/ и /the-salon/app/ |
| Freshbites | dist/freshbites/ | /freshbites/ и /freshbites/app/ |
| DANCE4YOU | dist/dance4you/ | /dance4you/ и /dance4you/app/ |

Общие элементы управления и обновления данных лежат в dist/assets/. В DESIGN.md описан фирменный стиль. Старые проекты Happy Fit, Hofliebe и Sukanya находятся в archived-demos/ и не публикуются вместе с витриной.

## Сборка и тесты

Проверено на Node.js 24 и Python 3.11+ (CI использует Python 3.12). Для локальных unit-тестов дополнительные пакеты не нужны. Из корня проекта выполни по порядку

```sh
npm test
npm run test:team
python3 tests/check-project-paths.py
```

npm test сначала собирает отсутствующие серверные файлы. Для локального синтетического серверного превью: `npm run dev` (127.0.0.1:3000). Проверить чистый запуск и восемь маршрутов: `npm run check:startup`. Никаких живых баз, пользовательских данных или сетевых внешних интеграций.

Сборка пересоздаёт dist/client, dist/server и dist/.openai. Редактируй оригиналы в dist и admin-worker. Генерируемые копии в ZIP не дублируются.

## Сервер и данные

Серверный код находится в admin-worker/. Для развёртывания нужны совместимый Worker, статические файлы ASSETS и привязка D1 с именем DB. На пустой базе применяй миграции из drizzle/ по порядку от 0000 до 0006 через миграционный журнал хостинга. Не исполняй уже применённые SQL-файлы повторно. Локальный идентификатор базы в сгенерированном wrangler.json служит заглушкой.
По умолчанию live-администрирование отключено. Только после проверки, что весь трафик проходит через доверенный ChatGPT Sites ingress, входящие заголовки посетителя очищаются и прямой Worker недоступен, настрой на хостинге DR_ADMIN_AUTH_MODE=sites-ingress и точный DR_SITE_ORIGIN. При переносе на прямой Worker требуется независимо проверяемая серверная идентификация; не включай этот режим. Флаг не заменяет проверку ingress. Проверь project_id в .openai/hosting.json перед публикацией.
Параметры окружения задаются на хостинге. Владелец — DR_PILOT_OWNER_EMAIL. Новый отдельный секрет DR_ADMIN_LIVE_SECRET должен быть случайным (24–128 символов из base64url, минимум 12 различных символов); старый DR_ADMIN_LIVE_PIN и прежний демо-PIN не принимаются даже без переменной DR_PILOT_DEMO_PIN. Сгенерируйте 32 криптографически случайных байта в base64url и задайте секрет через защищённые переменные хостинга. Не сообщайте его в чат и не сохраняйте в Git. Серверный вход использует поле secret, а не pin. Демо не требует серверного входа. Для локального dev-server можно передать только собственный синтетический секрет через переменную окружения; иначе сервер использует случайный непечатаемый секрет. Переменные редакторов перечислены в envNames. Пароли, ключи, сессии, содержимое рабочей базы и локальное хранилище устройств в ZIP не входят.

## Офлайн и обновления

Сначала открой нужный проект при наличии сети и дождись установки его service worker. Для возврата в DR без сети сначала открой также главную. Вне localhost нужен HTTPS. При изменении ресурсов обновляй версии ссылок в HTML и соответствующем sw.js, включая имя кеша. Закрой старые вкладки и открой страницу снова.
Кеш хранит статические страницы и ресурсы. Обновления из базы, авторизация, внешние сервисы и актуальные данные транспорта требуют сети. Офлайн могут отображаться исходные демонстрационные данные.

## Нативная оболочка: iOS и Android (подготовка, не релиз)

В `mobile/` лежат конфигурация Capacitor 8 и зависимости; `node scripts/prepare-mobile.mjs` собирает локальный комплект для демонстрации всех шести кейсов. В этой сборке не работает серверное администрирование и не запрашиваются данные клиента. Она включает локальные примеры, а публичные ссылки ведут на опубликованный D | R. Это намеренно отделено от полноценной PWA с сервером.

```sh
cd mobile
npm ci
npm run sync
npx cap open android       # Android Studio
npx cap open ios           # Xcode на Mac
```

См. официальную документацию: https://capacitorjs.com/docs/getting-started и https://capacitorjs.com/docs/getting-started/environment-setup. App ID для прототипа `com.dryzhkov.dr.pilot` перед релизом согласовывается с владельцем. Для сборки под брендом клиента нужны отдельные идентификатор, иконки, разрешения, проверка внешних ссылок и авторизация через безопасный API — не переносить доверенные заголовки Sites в клиентское приложение. Нельзя использовать `server.url` для постоянной боевой оболочки. Проекты Xcode (SPM) и Android Studio с фирменными иконками уже сгенерированы в `mobile/ios` и `mobile/android`; `cap add` повторять не нужно. Подписи и IPA/APK не сгенерированы (нет Xcode/Android SDK); запуск на устройствах не проверен.

## Подготовка к коммерческому выпуску

- Данные клиентов, права на фотографии, цены, часы работы и происхождение материалов подтверждаются владельцами; демонстрационные заявки ничего автоматически не отправляют.
- `DR_ADMIN_LIVE_SECRET` обязателен, случайный и только в защищённых переменных хостинга; PIN больше не поддерживается. Для реальных клиентов требуется индивидуальная авторизация и регламент резервного копирования.
- Для публичного бизнеса сначала согласовать юридическое название, адрес, доступный контакт, сведения о хостинге/обработке данных; проверить Impressum, Datenschutz, необходимость cookie consent. Пока демо намеренно используют `noindex,nofollow` и не выдают себя за официальные сайты. См. https://www.gesetze-im-internet.de/ddg/__5.html и https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en.
- `.github/workflows/quality.yml` содержит CI-проверки при push/PR; для их запуска исходники надо разместить в репозитории GitHub. Личный аккаунт не подключался и не изменялся.

## v186: безопасное превью и нативный демо-режим

`node scripts/build-preview.mjs` создаёт `preview/` для Vercel. Статический режим содержит шесть кейсов, локальные данные, без формы live-администрирования и опроса API каждые 4 секунды. Перед публикацией включите Vercel Authentication для всех развёртываний. Это не перенос Cloudflare/D1: серверный код остаётся в `admin-worker/`, исходные данные не копируются.

На Cloudflare перед обновлением Worker проверьте журнал применённых миграций (D1: d1_migrations; [официальная документация](https://developers.cloudflare.com/d1/reference/migrations/)). Сгенерированный wrangler.json содержит migrations_dir: ../drizzle (миграции копируются в dist/drizzle, вне публичного dist/client); сначала локально проверьте list/apply, затем с разрешения владельца примените только оставшиеся миграции на нужной базе. Не переписывайте 0000–0006 и не запускайте все SQL вручную поверх существующих таблиц. Если журнал и схема расходятся, остановитесь до согласованного восстановления. Миграция 0003 нужна для общего лимита пяти попыток за 10 минут на нормализованный разрешённый email; новые сессии привязаны к email и стабильному ID, старые сессии недействительны. Локальная проверка не доказывает состояние живой D1. До выпуска независимо проверьте защиту ingress и отсутствие прямого доступа, а также реальный лимит на отдельной тестовой базе. Живая инфраструктура не проверена и не менялась.

`node scripts/check-budgets.mjs` проверяет оценку размера начальных HTML/CSS/JS/предзагруженных шрифтов. Это не замер Lighthouse и не сетевой тест.

## v188 — новая закрытая версия
Превью со свежей серверной базой: https://dr-v188-studio.courageousbowl3.chatgpt.site/
Старая витрина и предыдущие версии не изменяются. Веб-кейс открывает админку по замку; на App-странице админка скрыта, чтение управляемых данных остаётся. Исторический способ входа из v188 устарел и не поддерживается. Для текущего локального QA используй `npm run dev` и только синтетический высокоэнтропийный секрет, если нужен вход; данные хранятся в памяти и сбрасываются. Для реального хостинга применяются исключительно текущие правила раздела «Сервер и данные», включая проверку защищённого ingress и миграций 0000–0006. Доступ клиентов, цены, правовые сведения и фактические транзакции требуют отдельной настройки.

## Private Flowdesk (owner workspace)

Flowdesk is an internal CRM with no sample/customer data in Git. It is rendered exclusively by the live Worker at `/admin/flowdesk`, accessed from the existing owner administration menu. Public project APIs, local pilot mode, static preview and native sample assets do not expose its data or navigation. All CRM requests, including export and its UI script, require the existing Sites identity assertion, exact configured origin, owner email, and valid server session bound to the identity. Mutation forms additionally use the existing bounded same-origin form parser. Data is isolated by hashed owner actor in D1; user-entered search is local and is not placed in the URL. No new key, PIN or role is added. CSV exports the full owner list and guards spreadsheet formula injection. The per-owner cap is 500 orders. Delete is explicit and permanent; use exports for backups.

`DR_FLOWDESK_ENABLED=true` is an explicit opt-in at runtime and must remain unset until the existing live ingress boundary is independently verified (no caller-supplied identity headers and no direct Worker path), production admin/auth configuration and revocation readiness are reviewed, and tracked D1 migration `0004_flowdesk_orders.sql` is actually applied and verified on the live D1. The existing migration-discovery gap remains a release gate; do not assume deployment applies migrations. The database is empty on migration. Test on a private host and a real iPhone before releasing. No hosting or migration action is performed by this PR.

### Credential rotation and migration 0005

Migration 0005 adds the durable credential epoch and a nullable session-epoch column. Legacy sessions have no epoch and are rejected. Only the typed high-entropy credential is accepted; no fallback to either old PIN variable. The owner identity hash used by Flowdesk orders stays unchanged. Existing rate limit remains shared per normalized allowlisted email. On the first authorized request observing a changed secret (including disabled state), an atomic epoch update generates a new session generation. On subsequent requests only sessions with that generation are accepted. Rotating back after a change has been observed does not revive old cookies. Authorized same-origin logout deletes the current actor/token and clears the cookie even when no secret is configured.

Rotate using a newly generated independent random secret. Drain/disable old Worker versions before enabling the new one; concurrent incompatible secret configuration can cause denial of service through epoch thrashing. A secret change that never reaches a request is not observable by the Worker; never reuse an old secret. Do not roll back to the four-digit PIN Worker (disable live administration instead). Keep Flowdesk disabled until the actual ingress and D1 migration ledger have been verified. No hosted secret or real DB was changed in this branch.

### Отдельные проекты бассейнов
Schwaketenbad и Bodensee-Therme используют общий модуль `dist/pools/`, но отдельные маршруты, локальные данные и понятные режимы `?view=app`/`?view=web`. Это независимые демонстрации, без живой статистики, бронирования или серверной администрации. Старый объединённый путеводитель и его маршруты удалены из активного исходника/сборки; прежние источники доступны в Git. Исходные D1 миграции и исторические записи остаются нетронутыми; прежний ключ конфигурации закрыт для HTTP API и не переносится автоматически. Для четырёх остальных проектов действуют прежние административные права, Flowdesk защищён существующей owner-сессией. Реальная проверка ingress и удалённой D1 по-прежнему обязательна перед публикацией.

### Workflow: vier Auftragsstufen
Migration 0006 erweitert die lokale Workflow-Statusliste um `waiting` (Wartet auf Rückmeldung) ohne historische Einträge zu ändern. Historische `cancelled` bleiben sichtbar; keine neuen Stornierungen. Der interne kompatible Pfad `/admin/flowdesk`, Tabellenname und Owner-Sicherheit bleiben gleich; nur die sichtbare Produktbezeichnung ist Workflow. Alte Workflows werden nicht automatisch als erledigt markiert. Vor einem Live-Rollout alle sieben Migrationen lokal testen, Backup/Ingress/Remote-Status verifizieren, erst nach dokumentierter Freigabe remote anwenden.
