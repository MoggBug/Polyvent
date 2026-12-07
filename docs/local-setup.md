# Локальный запуск Polyvent

## Запуск в Docker

Нужны Docker и Docker Compose v2. Из корня репозитория запустите:

```sh
docker compose up --build --wait --wait-timeout 120
```

В PowerShell та же команда доступна через `./scripts/start-local.ps1`. При необходимости скопируйте `.env.example` в `.env` и измените порты или учётные данные. По умолчанию приложение и PostgreSQL доступны только на локальном интерфейсе, на портах 8080 и 5432 соответственно.

При первом запуске PostgreSQL 17 создаёт базы `polyvent` и `polyvent_test`. Приложение использует `polyvent`. Для подключения тестов из системы укажите `jdbc:postgresql://localhost:5432/polyvent_test` и учётные данные из локальной конфигурации.

Проверки после запуска:

| Адрес | Результат |
| --- | --- |
| http://localhost:8080/ | Главная страница |
| http://localhost:8080/about | Раздел «О сервисе», доступный при прямом открытии и обновлении |
| http://localhost:8080/api/info | JSON с названием и версией приложения |
| http://localhost:8080/actuator/health/readiness | Статус `UP` при доступной БД |

Остановите окружение командой `docker compose down`. Именованный том `pgdata` сохраняет обе базы между запусками. PostgreSQL применяет настройки инициализации при создании пустого тома. При изменении пароля существующей базы обновите и настройки PostgreSQL, и `.env`.

## Сборка общего JAR

Нужны Java 21 и Node.js 24. В PowerShell из корня репозитория выполните `./scripts/build.ps1`. Те же шаги можно выполнить вручную:

```sh
(cd frontend && npm ci && npm run build)
(cd backend && ./mvnw -B -ntp clean package)
```

На Windows при ручном запуске используйте `mvnw.cmd`. Maven включает содержимое `frontend/dist` в `BOOT-INF/classes/static/` файла `backend/target/polyvent.jar`.

Чтобы запустить JAR отдельно, поднимите только PostgreSQL командой `docker compose up --wait db` и выполните из корня:

```sh
java -jar backend/target/polyvent.jar --spring.profiles.active=local
```

Для базы с изменёнными портом или учётными данными передайте процессу Java переменные `DB_URL`, `DB_USERNAME` и `DB_PASSWORD`. Compose читает `.env` сам, а при прямом запуске Java переменные задаются в оболочке. `APP_PORT` задаёт порт приложения, `APP_VERSION` отображается в `/api/info`.
