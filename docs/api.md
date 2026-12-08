# API

Базовый адрес локального приложения: http://localhost:8080. Прикладные ответы используют JSON. Изменения требуют сессионную cookie и CSRF-токен из `GET /api/auth/csrf`; имя заголовка возвращается вместе с токеном.

## Публичный каталог

| Метод | Путь | Результат |
| --- | --- | --- |
| GET | `/api/info` | Название и версия |
| GET | `/actuator/health/readiness` | UP при готовой БД |
| GET | `/api/categories` | Категории по id |
| GET | `/api/events` | Опубликованные события |
| GET | `/api/events/{id}` | Опубликованная карточка, иначе 404 |
| GET | `/api/events/{id}/photo` | Изображение с проверкой видимости |

Параметры списка: `category` — slug с удалением окружающих пробелов, регистр сохраняется; `date` — `yyyy-MM-dd` в Europe/Moscow. Неизвестная категория даёт `200 []`. Фильтры сочетаются. Без даты выбираются будущие события от текущего момента; с датой — все события московских суток. Порядок: startsAt, затем id. Карточка прошедшего опубликованного события остаётся доступной.

EventDto содержит `id`, `title`, `description`, `location`, `organizerName`, `startsAt`, вложенную `category` (`id`, `slug`, `name`), необязательные `photoUrl` и `socialPostUrl`. Внутренний status, пароль и владелец в публичный DTO не входят.

## Аккаунты

- `GET /api/auth/csrf`, `GET /api/auth/me`.
- `POST /api/auth/login` с form-urlencoded username/password; успех 204.
- `POST /api/auth/logout`; успех 204.
- `POST /api/auth/register` с JSON username/displayName/password; успех 201, роль всегда STUDENT.
- `GET /api/admin/users`, `PUT /api/admin/users/{id}/role` — ADMIN. ADMIN нельзя назначить обычной сменой роли.

## Управление

- `GET /api/manage/events`, `GET /api/manage/events/{id}`.
- `POST /api/manage/events`, `PUT /api/manage/events/{id}` — multipart с JSON-частью `event` и необязательной частью `photo`.
- `DELETE /api/manage/events/{id}?version=...`.
- `POST /api/manage/events/{id}/status` с JSON status/note/version.

JSON события: title, description, location, organizerName, startsAt, categoryId, version, removePhoto, необязательный socialPostUrl. Дата будущая, в пределах пяти лет; ссылка — http/https без учётных данных, до 2048 символов. Фото — JPEG/PNG до 5 МБ и 16 Мп. Новое событие — DRAFT. Организатор отправляет DRAFT/REJECTED в PENDING. MODERATOR/ADMIN публикуют или отклоняют с причиной. Правка организатором требует повторного одобрения. Конфликт версии — 409.

## Участие

- `GET /api/events/{id}/registration`: registered и participantCount.
- `POST /api/events/{id}/registration`: записаться, успех 204.
- `DELETE /api/events/{id}/registration`: отменить свою запись, успех 204.
- `GET /api/registrations/mine`: свои регистрации.
- `GET /api/manage/events/{id}/participants`: список участников для владельца или уполномоченной роли.
- `DELETE /api/manage/events/{id}/participants/{userId}`: удалить участника.

Запись разрешена авторизованным пользователям только на опубликованное будущее событие. Повторные и конкурентные запросы не создают дубликаты. Чужой список участников недоступен.

## Ошибки

400 — неверные поля/параметры; 401 — нет действующей сессии; 403 — роль/CSRF; 404 — ресурс отсутствует или скрыт; 409 — конфликт версии/состояния; 413 — размер загрузки. Клиент читает `detail` с запасным сообщением, различает ошибку, пустую выборку и загрузку. Точные контрактные проверки: [тест-кейсы](test-cases.md).
