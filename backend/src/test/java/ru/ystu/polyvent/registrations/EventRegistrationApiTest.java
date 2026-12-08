package ru.ystu.polyvent.registrations;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.events.CampusEvent;
import ru.ystu.polyvent.events.CategoryRepository;
import ru.ystu.polyvent.events.EventRepository;
import ru.ystu.polyvent.events.EventStatus;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EventRegistrationApiTest {
    private static final String PASSWORD = "Campus123!";
    @Autowired private MockMvc mvc;
    @Autowired private EventRepository events;
    @Autowired private CategoryRepository categories;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder passwords;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entityManager;

    @BeforeEach
    void setUp() {
        events.deleteAll();
        events.flush();
        users.deleteAllInBatch();
        String hash = passwords.encode(PASSWORD);
        users.saveAllAndFlush(List.of(new AppUser("student", "Студент", hash, Role.STUDENT),
                new AppUser("organizer", "Организатор", hash, Role.ORGANIZER),
                new AppUser("other", "Другой организатор", hash, Role.ORGANIZER),
                new AppUser("moderator", "Модератор", hash, Role.MODERATOR),
                new AppUser("admin", "Администратор", hash, Role.ADMIN)));
    }

    @Test
    void joiningIsIdempotentAndCancellationOnlyRemovesCurrentUser() throws Exception {
        CampusEvent event = futureEvent("organizer");
        MockHttpSession student = login("student");
        MockHttpSession other = login("other");
        state(student, event, false, 0, true);
        join(student, event).andExpect(status().isNoContent());
        String registeredAt = JsonPath.read(body(mine(student)), "$[0].registeredAt");
        join(student, event).andExpect(status().isNoContent());
        mine(student).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].registeredAt").value(registeredAt));
        assertEquals(1, registrationCount(event));
        state(student, event, true, 1, true);
        state(other, event, false, 1, true);
        mine(other).andExpect(jsonPath("$.length()").value(0));
        join(other, event).andExpect(status().isNoContent());
        cancel(student, event).andExpect(status().isNoContent());
        cancel(student, event).andExpect(status().isNoContent());
        state(student, event, false, 1, true);
        state(other, event, true, 1, true);
        join(student, event).andExpect(status().isNoContent());
        assertEquals(2, registrationCount(event));
        mine(student).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void everyAuthenticatedRoleCanRegisterIncludingTheEventOwner() throws Exception {
        CampusEvent event = futureEvent("organizer");
        int count = 0;
        for (String username : List.of("student", "organizer", "other", "moderator", "admin")) {
            MockHttpSession session = login(username);
            join(session, event).andExpect(status().isNoContent());
            state(session, event, true, ++count, true);
        }
        assertEquals(5, registrationCount(event));
    }

    @Test
    void hiddenMissingAndStartedEventsCannotAcceptRegistrations() throws Exception {
        MockHttpSession student = login("student");
        for (EventStatus hidden : List.of(EventStatus.DRAFT, EventStatus.PENDING, EventStatus.REJECTED)) {
            CampusEvent event = event("organizer", hidden, Instant.now().plusSeconds(86400));
            join(student, event).andExpect(status().isNotFound());
            mvc.perform(get("/api/events/" + event.getId() + "/registration").session(student))
                    .andExpect(status().isNotFound());
            assertEquals(0, registrationCount(event));
        }
        CampusEvent past = event("organizer", EventStatus.PUBLISHED, Instant.now().minusSeconds(60));
        state(student, past, false, 0, false);
        join(student, past).andExpect(status().isConflict());
        mvc.perform(post("/api/events/9223372036854775807/registration").session(student)
                .header("X-CSRF-TOKEN", csrf(student).token())).andExpect(status().isNotFound());
        assertEquals(0, registrationCount(past));
    }

    @Test
    void myRegistrationsContainOnlyCurrentUsersEventsIncludingHiddenAndPastOnes() throws Exception {
        MockHttpSession student = login("student");
        MockHttpSession other = login("other");
        CampusEvent past = futureEvent("organizer");
        CampusEvent hidden = futureEvent("organizer");
        CampusEvent unrelated = futureEvent("other");
        join(student, past).andExpect(status().isNoContent());
        join(student, hidden).andExpect(status().isNoContent());
        join(other, unrelated).andExpect(status().isNoContent());
        reschedule(past, Instant.now().minusSeconds(3600));
        hidden.changeStatus(EventStatus.DRAFT, null);
        events.flush();
        mine(student).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].event.id").value(past.getId()))
                .andExpect(jsonPath("$[0].status").value("PUBLISHED"))
                .andExpect(jsonPath("$[1].event.id").value(hidden.getId()))
                .andExpect(jsonPath("$[1].status").value("DRAFT"))
                .andExpect(jsonPath("$[0].registeredAt").isString())
                .andExpect(jsonPath("$[0].event.category.slug").value("sport"))
                .andExpect(jsonPath("$[0].event.description").value("Описание события"))
                .andExpect(jsonPath("$[0].event.location").value("Корпус А"))
                .andExpect(jsonPath("$[0].event.organizerName").value("Студклуб"))
                .andExpect(jsonPath("$[0].event.startsAt").isString());
        mine(other).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].event.id").value(unrelated.getId()));
    }

    @Test
    void currentUserCanCancelAfterEventStartsOrBecomesHidden() throws Exception {
        MockHttpSession student = login("student");
        CampusEvent past = futureEvent("organizer");
        CampusEvent hidden = futureEvent("organizer");
        join(student, past).andExpect(status().isNoContent());
        join(student, hidden).andExpect(status().isNoContent());
        reschedule(past, Instant.now().minusSeconds(3600));
        hidden.changeStatus(EventStatus.REJECTED, "Снято с публикации");
        events.flush();
        state(student, past, true, 1, false);
        state(student, hidden, true, 1, false);
        join(student, past).andExpect(status().isConflict());
        join(student, hidden).andExpect(status().isNotFound());
        for (CampusEvent event : List.of(past, hidden)) {
            cancel(student, event).andExpect(status().isNoContent());
            cancel(student, event).andExpect(status().isNoContent());
            assertEquals(0, registrationCount(event));
        }
        mine(student).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void organizerSeesOwnPublicParticipantDataAndCannotReadOrChangeForeignParticipants() throws Exception {
        MockHttpSession student = login("student");
        MockHttpSession organizer = login("organizer");
        CampusEvent own = futureEvent("organizer");
        CampusEvent foreign = futureEvent("other");
        join(student, own).andExpect(status().isNoContent());
        join(student, foreign).andExpect(status().isNoContent());
        participants(organizer, own).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].length()").value(4))
                .andExpect(jsonPath("$[0].userId").value(user("student").getId()))
                .andExpect(jsonPath("$[0].username").value("student"))
                .andExpect(jsonPath("$[0].displayName").value("Студент"))
                .andExpect(jsonPath("$[0].registeredAt").isString())
                .andExpect(jsonPath("$[0].password").doesNotExist())
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist());
        participants(organizer, foreign).andExpect(status().isNotFound());
        removeParticipant(organizer, foreign, "student").andExpect(status().isNotFound());
        participants(student, own).andExpect(status().isForbidden());
        removeParticipant(student, own, "student").andExpect(status().isForbidden());
        assertEquals(1, registrationCount(own));
        assertEquals(1, registrationCount(foreign));
        removeParticipant(organizer, own, "student").andExpect(status().isNoContent());
        assertEquals(0, registrationCount(own));
    }

    @Test
    void adminAndModeratorCanManageAnyEventsParticipantsAndRemovalIsIdempotent() throws Exception {
        MockHttpSession student = login("student");
        CampusEvent first = futureEvent("organizer");
        CampusEvent second = futureEvent("other");
        for (String username : List.of("admin", "moderator")) {
            MockHttpSession manager = login(username);
            for (CampusEvent event : List.of(first, second)) {
                event.changeStatus(EventStatus.PUBLISHED, null);
                events.flush();
                join(student, event).andExpect(status().isNoContent());
                event.changeStatus(EventStatus.DRAFT, null);
                events.flush();
                participants(manager, event).andExpect(status().isOk())
                        .andExpect(jsonPath("$.length()").value(1));
                removeParticipant(manager, event, "student").andExpect(status().isNoContent());
                removeParticipant(manager, event, "student").andExpect(status().isNoContent());
                participants(manager, event).andExpect(status().isOk())
                        .andExpect(jsonPath("$.length()").value(0));
            }
        }
    }

    @Test
    void demotionImmediatelyRemovesParticipantManagementRightsFromExistingSessions() throws Exception {
        CampusEvent event = futureEvent("organizer");
        join(login("student"), event).andExpect(status().isNoContent());
        for (String username : List.of("organizer", "moderator", "admin")) {
            MockHttpSession session = login(username);
            participants(session, event).andExpect(status().isOk());
            AppUser user = user(username);
            user.setRole(Role.STUDENT);
            users.saveAndFlush(user);
            participants(session, event).andExpect(status().isForbidden());
            removeParticipant(session, event, "student").andExpect(status().isForbidden());
            join(session, event).andExpect(status().isNoContent());
        }
        assertEquals(4, registrationCount(event));
    }

    @Test
    void anonymousRequestsRequireAuthenticationAndAllWritesRequireCsrf() throws Exception {
        CampusEvent event = futureEvent("organizer");
        String registrationPath = "/api/events/" + event.getId() + "/registration";
        String participantPath = "/api/manage/events/" + event.getId() + "/participants";
        for (String path : List.of(registrationPath, "/api/registrations/mine", participantPath)) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
        CsrfState anonymous = csrf(null);
        mvc.perform(post(registrationPath).session(anonymous.session()).header("X-CSRF-TOKEN", anonymous.token()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(registrationPath).session(anonymous.session()).header("X-CSRF-TOKEN", anonymous.token()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(participantPath + "/" + user("student").getId()).session(anonymous.session())
                .header("X-CSRF-TOKEN", anonymous.token())).andExpect(status().isUnauthorized());
        MockHttpSession student = login("student");
        mvc.perform(post(registrationPath).session(student)).andExpect(status().isForbidden());
        join(student, event).andExpect(status().isNoContent());
        mvc.perform(delete(registrationPath).session(student)).andExpect(status().isForbidden());
        mvc.perform(delete(participantPath + "/" + user("student").getId()).session(login("admin")))
                .andExpect(status().isForbidden());
        state(student, event, true, 1, true);
    }

    @Test
    void deletingEventCascadesRegistrationsAndKeepsRegistrationsForOtherEvents() throws Exception {
        CampusEvent deleted = futureEvent("organizer");
        CampusEvent retained = futureEvent("other");
        MockHttpSession student = login("student");
        MockHttpSession other = login("other");
        MockHttpSession admin = login("admin");
        join(student, deleted).andExpect(status().isNoContent());
        join(other, deleted).andExpect(status().isNoContent());
        join(student, retained).andExpect(status().isNoContent());
        assertEquals(2, registrationCount(deleted));
        entityManager.flush();
        entityManager.clear();
        mvc.perform(delete("/api/manage/events/" + deleted.getId()).session(admin)
                .param("version", String.valueOf(deleted.getVersion()))
                .header("X-CSRF-TOKEN", csrf(admin).token())).andExpect(status().isNoContent());
        assertFalse(events.existsById(deleted.getId()));
        assertEquals(0, registrationCount(deleted));
        assertEquals(1, registrationCount(retained));
        mine(student).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].event.id").value(retained.getId()));
        mine(other).andExpect(jsonPath("$.length()").value(0));
    }

    private CampusEvent futureEvent(String owner) {
        return event(owner, EventStatus.PUBLISHED, Instant.now().plusSeconds(86400));
    }

    private CampusEvent event(String owner, EventStatus status, Instant startsAt) {
        CampusEvent event = new CampusEvent("Кампусная встреча", "Описание события", "Корпус А", "Студклуб",
                startsAt, categories.findBySlug("sport").orElseThrow(), status);
        event.setOwner(user(owner));
        return events.saveAndFlush(event);
    }

    private void reschedule(CampusEvent event, Instant startsAt) {
        event.update(event.getTitle(), event.getDescription(), event.getLocation(), event.getOrganizerName(),
                startsAt, event.getCategory());
        events.flush();
    }

    private AppUser user(String username) {
        return users.findByUsername(username).orElseThrow();
    }

    private int registrationCount(CampusEvent event) {
        events.flush();
        return jdbc.queryForObject("select count(*) from event_registrations where event_id = ?", Integer.class,
                event.getId());
    }

    private ResultActions state(MockHttpSession session, CampusEvent event, boolean registered, int count,
            boolean open) throws Exception {
        return mvc.perform(get("/api/events/" + event.getId() + "/registration").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.registered").value(registered))
                .andExpect(jsonPath("$.participantCount").value(count))
                .andExpect(jsonPath("$.registrationOpen").value(open));
    }

    private ResultActions join(MockHttpSession session, CampusEvent event) throws Exception {
        return mvc.perform(post("/api/events/" + event.getId() + "/registration").session(session)
                .header("X-CSRF-TOKEN", csrf(session).token()));
    }

    private ResultActions cancel(MockHttpSession session, CampusEvent event) throws Exception {
        return mvc.perform(delete("/api/events/" + event.getId() + "/registration").session(session)
                .header("X-CSRF-TOKEN", csrf(session).token()));
    }

    private ResultActions mine(MockHttpSession session) throws Exception {
        return mvc.perform(get("/api/registrations/mine").session(session)).andExpect(status().isOk());
    }

    private ResultActions participants(MockHttpSession session, CampusEvent event) throws Exception {
        return mvc.perform(get("/api/manage/events/" + event.getId() + "/participants").session(session));
    }

    private ResultActions removeParticipant(MockHttpSession session, CampusEvent event, String username) throws Exception {
        return mvc.perform(delete("/api/manage/events/" + event.getId() + "/participants/" + user(username).getId())
                .session(session).header("X-CSRF-TOKEN", csrf(session).token()));
    }

    private String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    private MockHttpSession login(String username) throws Exception {
        CsrfState csrf = csrf(null);
        MvcResult result = mvc.perform(post("/api/auth/login").session(csrf.session())
                        .header("X-CSRF-TOKEN", csrf.token()).param("username", username).param("password", PASSWORD))
                .andExpect(status().isNoContent()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private CsrfState csrf(MockHttpSession session) throws Exception {
        MvcResult result = mvc.perform(session == null ? get("/api/auth/csrf")
                : get("/api/auth/csrf").session(session)).andExpect(status().isOk()).andReturn();
        String token = JsonPath.read(result.getResponse().getContentAsString(StandardCharsets.UTF_8), "$.token");
        return new CsrfState((MockHttpSession) result.getRequest().getSession(false), token);
    }

    private record CsrfState(MockHttpSession session, String token) {
    }
}
