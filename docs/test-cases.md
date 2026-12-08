# Функциональные тест-кейсы

Проверено 9 декабря 2026 года на Java 21, Node.js 24 и изолированной PostgreSQL 17. Данные API-тестов откатываются транзакцией. Каждый кейс ниже выполнен; точные входные данные и ожидаемые HTTP-статусы/поля закреплены в исполняемом тесте.

| Кейс | Проверка | Источник | Результат |
| --- | --- | --- | --- |
| TC-001 | login Requires Csrf Protection | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-002 | logout Requires Csrf And Invalidates Session | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-003 | successful Login Changes Session Id | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-004 | roles Cannot Access Each Others Workspaces | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-005 | demo Users Keep Ids And Password Hashes When Initialized Again | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-006 | username Ignores Case And Surrounding Spaces | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-007 | token From Before Login Cannot Be Used For Logout | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-008 | role Submitted With Login Cannot Escalate Privileges | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-009 | visitor Can Read Catalog But Cannot Read Profiles | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-010 | long Password Is Rejected Without Server Error | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-011 | incorrect And Unknown Credentials Return The Same Error | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-012 | correct Login Creates Session And Returns Only Public User Fields | [AuthApiTest](../backend/src/test/java/ru/ystu/polyvent/auth/AuthApiTest.java) | Passed |
| TC-013 | catalog Shows Only Published Upcoming Events | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-014 | invalid Card Id Returns Bad Request | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-015 | date Filter Uses Moscow Calendar Day Boundaries | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-016 | category Surrounding Spaces Are Ignored | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-017 | closed Cards Are Not Found | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-018 | invalid Date Returns Bad Request | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-019 | past Published Event Appears For Its Moscow Day | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-020 | published Card Is Returned With Public Fields | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-021 | past Published Card Stays Accessible | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-022 | categories Are Returned In Seed Order | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-023 | category And Date Filters Work Together | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-024 | blank Category Returns Whole Catalog | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-025 | unknown Category Returns Empty Array | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-026 | write Requests Are Forbidden Without Csrf | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-027 | empty Catalog Returns Empty Array | [EventApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventApiTest.java) | Passed |
| TC-028 | replacing And Removing Cover Updates The Photo Url And Keeps Event Data | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-029 | social Post Url Is Saved Published Updated And Removed | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-030 | guests Students Other Owners And Demoted Organizers Cannot Manage Events | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-031 | invalid Social Post Urls Are Rejected Without Changing The Event | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-032 | admin And Moderator Can Create Edit Publish And Delete Events And Their Photos | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-033 | all Writing Operations Require Csrf | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-034 | organizer Creates Owned Draft With Real Photo And Cannot Publish It | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-035 | invalid Fields And Disguised Or Oversized Photos Do Not Leave Partial Events | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-036 | social Post Url Is Optional And Accepts Null Or Empty Values | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-037 | stale Versions Cannot Overwrite Approve Or Delete Newer Content | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-038 | moderation Rejects Resubmits Publishes And Requires Review After Organizer Edit | [EventManagementApiTest](../backend/src/test/java/ru/ystu/polyvent/events/EventManagementApiTest.java) | Passed |
| TC-039 | event Is Mapped To Public Dto | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-040 | closed Or Unknown Card Is Reported As Not Found | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-041 | published Card Is Returned By Id | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-042 | selected Date Covers Whole Moscow Calendar Day | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-043 | category And Date Are Passed Together | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-044 | upcoming Events Start From Current Moment | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-045 | blank Category Means All Categories | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-046 | category Surrounding Spaces Are Trimmed | [EventServiceTest](../backend/src/test/java/ru/ystu/polyvent/events/EventServiceTest.java) | Passed |
| TC-047 | admin And Moderator Can Manage Any Events Participants And Removal Is Idempotent | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-048 | anonymous Requests Require Authentication And All Writes Require Csrf | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-049 | demotion Immediately Removes Participant Management Rights From Existing Sessions | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-050 | current User Can Cancel After Event Starts Or Becomes Hidden | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-051 | organizer Sees Own Public Participant Data And Cannot Read Or Change Foreign Participants | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-052 | deleting Event Cascades Registrations And Keeps Registrations For Other Events | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-053 | joining Is Idempotent And Cancellation Only Removes Current User | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-054 | my Registrations Contain Only Current Users Events Including Hidden And Past Ones | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-055 | hidden Missing And Started Events Cannot Accept Registrations | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-056 | every Authenticated Role Can Register Including The Event Owner | [EventRegistrationApiTest](../backend/src/test/java/ru/ystu/polyvent/registrations/EventRegistrationApiTest.java) | Passed |
| TC-057 | registration Creates Only Student And Allows Login | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-058 | bootstrap Does Not Promote An Existing Ordinary Account | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-059 | admin Password And Id Are Not Reset On Startup | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-060 | role Changes Apply To The Existing Session | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-061 | only Admin Can Read Users And Passwords Are Not Returned | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-062 | role Updates Require Csrf And Cannot Create Or Remove Admin | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
| TC-063 | registration Rejects Missing Csrf Invalid Fields And Taken Names | [UserApiTest](../backend/src/test/java/ru/ystu/polyvent/users/UserApiTest.java) | Passed |
