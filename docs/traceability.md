# Связь возможностей с тестами

| Код | Возможность | Исполняемая проверка |
| --- | --- | --- |
| ФТ-01 | Вход и завершение сеанса | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) |
| ФТ-02 | Серверные роли и ограничения доступа | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) |
| ФТ-03 | Только опубликованные мероприятия в афише | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) |
| ФТ-04 | Категория и московская дата со сбросом | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) |
| ФТ-05 | Публичная карточка мероприятия | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) |
| ФТ-06 | Запись на опубликованное мероприятие | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) |
| ФТ-07 | Защита от повторной и конкурентной записи | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) |
| ФТ-08 | Список своих регистраций | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) |
| ФТ-09 | Отмена записи | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) |
| ФТ-10 | Создание события с валидацией полей | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) |
| ФТ-11 | Черновик и отправка на модерацию | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) |
| ФТ-12 | Публикация и отклонение с причиной | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) |
| ФТ-13 | Публичная видимость после одобрения | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) |
| ФТ-14 | Список созданных событий и статусы | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) |
| ФТ-15 | Список участников своего события | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) |

Полные результаты: [протокол](test-results.md). Клиентские сценарии дополнительно проверяются компонентными тестами в `frontend/src/pages` и Playwright в `frontend/tests/e2e`. Фото, версии и ссылка на пост проверяются в `EventManagementApiTest`; регистрация аккаунта и защита роли ADMIN — в `UserApiTest`.

ФТ-16: сохранение состояния проверено отдельным перезапуском PostgreSQL и приложения, включая участие и фотографии; результат — в [приёмке](release-checklist.md).
