# Тестирование

Нужны Java 21, Node.js 24 и PostgreSQL 17. База тестов должна быть отдельной от рабочей.

## Backend

Compose создаёт `polyvent_test` при инициализации нового тома. Для уже существующей установки создайте отдельную базу вручную. Укажите TEST_DATABASE_URL, TEST_DATABASE_USERNAME, TEST_DATABASE_PASSWORD.

```powershell
cd backend
$env:TEST_DATABASE_URL = 'jdbc:postgresql://127.0.0.1:5432/polyvent_test'
.\mvnw.cmd -B -ntp clean checkstyle:check package
```

На Linux/macOS используется `./mvnw`. Java API-тесты работают транзакционно и откатывают изменения. Демо в тестовом профиле выключено. Не указывайте рабочую базу даже при наличии rollback.

## Frontend

```sh
cd frontend
npm ci
npm run lint
npm test
npm run build
```

Компонентные тесты используют Vitest/Testing Library и подменяют сеть. Они не требуют PostgreSQL.

## Браузер

```sh
cd frontend
npx playwright install chromium
npm run test:e2e
```

Без E2E_BASE_URL Playwright поднимает Vite, backend нужен отдельно на :8080. Для проверки общего JAR задайте E2E_BASE_URL=http://127.0.0.1:8080. Приложение должно использовать отдельную свежую базу, APP_DEMO_DATA=true и заданный тестовый APP_ADMIN_PASSWORD. Не используйте рабочие аккаунты: сценарии создают события, пользователей и записи участия.

FULL_E2E=true добавляет Firefox и окно 360×800; установите оба браузера. GitHub CI генерирует случайный пароль администратора для каждого прогона и сохраняет отчёты. Подробности — в [CI](github-ci.md).

Неизвестный прямой URL в общем JAR получает серверный 404. Страница React-404 проверяется клиентским переходом. Актуальные числа и ограничения — в [результатах](test-results.md), конкретные проверки — в [кейcах](test-cases.md).
