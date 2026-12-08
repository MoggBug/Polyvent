# Локальный запуск

## Docker

```sh
docker compose up --build --wait --wait-timeout 180
```

Приложение: http://localhost:8080, БД: localhost:5432. Порты опубликованы только на локальном интерфейсе. `.env.example` содержит локальные настройки; сохраните свои значения в игнорируемом `.env`. Остановка `docker compose down` сохраняет именованный том `pgdata`.

При первом создании БД инициализируется `polyvent_test`, схема каждой базы создаётся Flyway при запуске соответствующего приложения/тестов. При старом томе создание тестовой базы выполняется отдельно. Изменение пароля в .env не меняет пароль уже существующей роли PostgreSQL.

## JAR

Нужны Java 21, Node.js 24 и доступная PostgreSQL. Соберите frontend: `cd frontend`, `npm ci`, `npm run build`. Для backend задайте отдельную тестовую базу и выполните `mvnw clean checkstyle:check package`. В PowerShell используйте `mvnw.cmd`. Скрипт `scripts/build.ps1` выполняет обе сборки и Java-тесты.

Из корня с заданными DB_URL, DB_USERNAME и DB_PASSWORD:

```sh
java -jar backend/target/polyvent.jar --spring.profiles.active=local
```

APP_PORT задаёт порт, APP_VERSION — версию в `/api/info`. Readiness: `/actuator/health/readiness`. Работают прямые адреса `/events`, `/events/{id}`, `/about`, вход, кабинеты и формы управления.

## Демо

APP_DEMO_DATA=true включает шесть будущих событий и подготовленные STUDENT/ORGANIZER/MODERATOR аккаунты. Их пароли задаются APP_DEMO_STUDENT_PASSWORD, APP_DEMO_ORGANIZER_PASSWORD, APP_DEMO_MODERATOR_PASSWORD. Имена пользователей: student, organizer, moderator. Демо используется только для локальной проверки.

Для первого администратора задайте APP_ADMIN_USERNAME и собственный APP_ADMIN_PASSWORD. Пустой пароль не создаёт администратора. Наполнение не сбрасывает существующие пароли, события или участие. Отключение флага не удаляет уже созданные данные.
