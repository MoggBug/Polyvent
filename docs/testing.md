# Тестирование Polyvent

Документ начат на этапе 09 (проверки афиши и фильтров) 8 декабря 2026 года. Здесь фиксируются только фактически выполненные команды и полученные результаты; проверки будущих этапов добавляются вместе с их кодом. Результаты исходного GitLab-контура сюда не переносятся.

## Что уже проверяется

| Уровень | Файлы | Что покрыто |
| --- | --- | --- |
| Модульные тесты backend | `backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java` | Фильтры и их сочетание, московские сутки, публикация только `PUBLISHED`, отображение в `EventDto`, 404 для закрытой карточки |
| API-тесты backend | `backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java` | HTTP-контракт каталога на отдельной PostgreSQL: пустая афиша, порядок категорий и событий, скрытые черновики, границы суток, неверные параметры, 404/400/403, отсутствие служебных полей |
| Компонентные тесты UI | `frontend/src/pages/CatalogPage.test.tsx` | Загрузка афиши, пустая афиша и пустой фильтр как разные состояния, фильтры из URL, клик по категории, дата, сброс, сетевая ошибка и повтор |
| Браузерные тесты | `frontend/tests/e2e/catalog.spec.ts`, `smoke.spec.ts` | Реальные backend и PostgreSQL: афиша, фильтр категории, пустой день, карточка, F5, неизвестный ID, главная и 404 |

Тестовые зависимости: Vitest 5.1.2, Testing Library (React 16.3.3, jest-dom 8.0.0, user-event 14.6.14), jsdom 29.1.1, Playwright 1.65.2. Версии закреплены без диапазонов в `frontend/package.json`, `package-lock.json` обновлён.

## Отдельная тестовая база

Тесты backend не должны работать с действующей базой приложения. `backend/src/test/resources/application-test.yml` по умолчанию использует `jdbc:postgresql://127.0.0.1:5432/polyvent_test`; базу создаёт инициализация Compose из `scripts/init-test-db.sql`. Параметры подключения переопределяются переменными `TEST_DATABASE_URL`, `TEST_DATABASE_USERNAME`, `TEST_DATABASE_PASSWORD`.

API-тесты выполняются в транзакции и откатывают свои данные; перед каждым тестом таблица событий очищается внутри этой же транзакции. Демо-наполнение в тестовом профиле выключено (`app.demo-data: false`).

Пример с отдельным контейнером PostgreSQL 17 на порту 55432:

```sh
docker run --name polyvent-test-db \
  -e POSTGRES_DB=polyvent_test -e POSTGRES_USER=polyvent -e POSTGRES_PASSWORD=polyvent_local \
  -p 127.0.0.1:55432:5432 -v polyvent-test-data:/var/lib/postgresql/data -d postgres:17
```

## Backend

Нужны Java 21 и сетевой доступ к Maven Central; Maven Wrapper скачает Maven 3.9.11 сам. В Git Bash:

```sh
cd backend
export TEST_DATABASE_URL="jdbc:postgresql://127.0.0.1:5432/polyvent_test"
./mvnw -B -ntp test
```

В PowerShell:

```powershell
cd backend
$env:TEST_DATABASE_URL = "jdbc:postgresql://127.0.0.1:5432/polyvent_test"
.\mvnw.cmd -B -ntp test
```

Checkstyle с тестовыми исходниками:

```sh
cd backend
./mvnw -B -ntp checkstyle:check
```

## Frontend

```sh
cd frontend
npm ci
npm run test        # Vitest, один прогон
npm run test:watch  # Vitest в режиме наблюдения
npm run lint
npm run build
```

Компонентные тесты не ходят в сеть: `fetch` подменяется в самих тестах, проверяется поведение страницы, а не сервер.

## Браузерные проверки

Один раз установить браузер:

```sh
cd frontend
npx playwright install chromium
```

Предусловия для `catalog.spec.ts`: доступна отдельная PostgreSQL 17 и запущен backend на `127.0.0.1:8080` с демонстрационными событиями. Пример с тем же тестовым контейнером:

```sh
cd backend
./mvnw -B -ntp -DskipTests package
DB_URL="jdbc:postgresql://127.0.0.1:55432/polyvent_test" \
DB_USERNAME=polyvent DB_PASSWORD=polyvent_local \
APP_DEMO_DATA=true APP_PORT=8080 \
java -jar target/polyvent.jar --spring.profiles.active=local
```

Демо-инициализатор добавляет события только в пустую таблицу `events`. Если в тестовой базе остались записи прошлых запусков, сквозные проверки категории и даты нужно выполнять на свежей базе или очищенной таблице.

Запуск против собранного JAR (frontend включён в `target/polyvent.jar`):

```sh
cd frontend
E2E_BASE_URL=http://127.0.0.1:8080 npm run test:e2e
```

Без `E2E_BASE_URL` Playwright сам поднимает Vite на `127.0.0.1:5173`, а `/api` проксируется в backend на `127.0.0.1:8080`; backend при этом запускается отдельно теми же командами.

`smoke.spec.ts` не требует API и проверяет главную страницу, переход в «О сервисе» и клиентскую страницу 404. Прямой запрос неизвестного адреса к собранному JAR возвращает серверную 404: `SpaController` перенаправляет только известные маршруты, поэтому UI-страница 404 проверяется переходом внутри приложения.

## Результат прогона 8 декабря 2026 года

Основание — `main` коммита `3cdac05a66fef01fb3d8eaf146b995c6b80dadcb` (принятые PR №6 и №7). Ветка проверки — `catalog-tests`.

Окружение: Windows 10, JDK 21.0.8 (JetBrains Runtime из локальной установки PyCharm), Maven Wrapper 3.9.11, Node.js 22.15.0, npm 10.9.2, PostgreSQL 17.12 в Docker (`postgres:17`, отдельный контейнер, том и база `polyvent_test` на 127.0.0.1:55432), Chromium 159.0.8154.6 (Playwright headless shell).

| Проверка | Команда | Результат |
| --- | --- | --- |
| Unit-тесты сервиса | `./mvnw -B -ntp test` | 8 из 8 пройдено |
| API-тесты каталога | `./mvnw -B -ntp test` | 15 из 15 пройдено |
| Checkstyle | `./mvnw -B -ntp checkstyle:check` | BUILD SUCCESS, 0 нарушений |
| Компонентные тесты UI | `npm run test` | 7 из 7 пройдено |
| ESLint | `npm run lint` | 0 ошибок |
| Production-сборка | `npm run build` | успешно |
| Чистая установка | `npm ci` | успешно, lock-файл не расходится |
| Браузерные тесты | `E2E_BASE_URL=http://127.0.0.1:8080 npm run test:e2e` | 7 из 7 пройдено |

Замечания по окружению: проект объявляет Node.js `>=24 <25`, на проверочной машине стоял Node.js 22.15.0. `npm ci`, `npm test`, `npm run lint`, `npm run build` и Playwright выполнились с предупреждением `EBADENGINE`; для GitHub CI нужен Node.js 24. Maven сообщает предупреждения Mockito о динамической загрузке Java-агента — это ограничение проверочного JDK, на результат не влияет.

## Пока не выполняется

- Первая настройка GitHub Actions запланирована в этапе 13; расширение CI и обязательных проверок — в 26. Сейчас прогон выполняется локально.
- Firefox/WebKit, мобильная ширина 360 px и полный регресс ролей, CRUD, модерации и фото — этапы 27–29 и последующие части.
- Нагрузочные и производительные измерения не проводятся; тесты не обращаются к действующей базе приложения.

## Независимая проверка координатора 9 декабря 2026 года

Проверен коммит Смольянова `e3ec725` перед принятием PR №8. На Node.js 24, Java 21 и новой изолированной PostgreSQL 17 воспроизведены `npm ci`, `npm run test` (7/7), `npm run lint`, `npm run build`, Maven `clean checkstyle:check package` (23/23, 0 ошибок/пропусков и нарушений Checkstyle). Maven использовал отдельную `polyvent_test`; браузерные тесты — другую базу с шестью демо-событиями.

Все 7 Playwright-тестов прошли против общего JAR. Вместо скачанного Chromium использован установленный Chrome: только временная внешняя конфигурация задавала `channel: chrome`, адрес JAR и каталог отчётов; тестовые файлы не менялись. Проверочные процессы Java, PostgreSQL и Chrome остановлены. Docker runtime не запускался. `npm ci` сообщил о 10 уязвимостях зависимостей (9 high, 1 critical); это предупреждение не является результатом тестов и требует отдельного разбора зависимостей.

После проверки добавлены только документационные уточнения координатора. Исторический прогон автора на Node.js 22 сохранён выше как отдельный результат; текущая проверка соответствует требованию Node.js 24.
