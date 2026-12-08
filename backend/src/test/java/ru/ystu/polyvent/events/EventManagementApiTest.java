package ru.ystu.polyvent.events;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EventManagementApiTest {
    @Autowired private MockMvc mvc;
    @Autowired private EventRepository events;
    @Autowired private EventPhotoRepository photos;
    @Autowired private CategoryRepository categories;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder passwords;
    private long categoryId;

    @BeforeEach
    void setUp() {
        events.deleteAll();
        events.flush();
        users.deleteAllInBatch();
        String hash = passwords.encode("Campus123!");
        users.saveAllAndFlush(List.of(new AppUser("student", "Студент", hash, Role.STUDENT),
                new AppUser("organizer", "Организатор", hash, Role.ORGANIZER),
                new AppUser("other", "Другой организатор", hash, Role.ORGANIZER),
                new AppUser("moderator", "Модератор", hash, Role.MODERATOR),
                new AppUser("admin", "Администратор", hash, Role.ADMIN)));
        categoryId = categories.findBySlug("sport").orElseThrow().getId();
    }

    @Test
    void organizerCreatesOwnedDraftWithRealPhotoAndCannotPublishIt() throws Exception {
        MockHttpSession organizer = login("organizer");
        String body = body(0).replace("\"removePhoto\":false", "\"removePhoto\":false,\"status\":\"PUBLISHED\",\"ownerId\":999");
        Snapshot created = snapshot(save(organizer, null, body, image("png"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.ownerId").value(users.findByUsername("organizer").orElseThrow().getId())));
        mvc.perform(get("/api/events/" + created.id())).andExpect(status().isNotFound());
        mvc.perform(get("/api/events/" + created.id() + "/photo")).andExpect(status().isNotFound());
        mvc.perform(get("/api/events/" + created.id() + "/photo").session(organizer))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        change(organizer, created, "PUBLISHED", "").andExpect(status().isForbidden());
        mvc.perform(get("/api/manage/events").session(organizer))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/manage/events").session(login("other")))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void moderationRejectsResubmitsPublishesAndRequiresReviewAfterOrganizerEdit() throws Exception {
        MockHttpSession organizer = login("organizer");
        MockHttpSession moderator = login("moderator");
        Snapshot draft = snapshot(save(organizer, null, body(0), image("png")));
        Snapshot pending = snapshot(change(organizer, draft, "PENDING", "").andExpect(status().isOk()));
        save(organizer, pending.id(), body(pending.version()), null).andExpect(status().isConflict());
        change(moderator, pending, "REJECTED", " ").andExpect(status().isBadRequest());
        Snapshot rejected = snapshot(change(moderator, pending, "REJECTED", "Уточните место")
                .andExpect(jsonPath("$.moderationNote").value("Уточните место")));
        mvc.perform(get("/api/events/" + draft.id())).andExpect(status().isNotFound());
        Snapshot submitted = snapshot(change(organizer, rejected, "PENDING", ""));
        Snapshot published = snapshot(change(moderator, submitted, "PUBLISHED", "")
                .andExpect(jsonPath("$.moderationNote").isEmpty()));
        mvc.perform(get("/api/events/" + draft.id())).andExpect(status().isOk());
        mvc.perform(get("/api/events/" + draft.id() + "/photo")).andExpect(status().isOk());
        Snapshot edited = snapshot(save(organizer, published.id(), body(published.version()), null)
                .andExpect(jsonPath("$.status").value("DRAFT")));
        assertTrue(edited.version() > published.version());
        mvc.perform(get("/api/events/" + draft.id())).andExpect(status().isNotFound());
        mvc.perform(get("/api/events/" + draft.id() + "/photo")).andExpect(status().isNotFound());
    }

    @Test
    void adminAndModeratorCanCreateEditPublishAndDeleteEventsAndTheirPhotos() throws Exception {
        for (String username : List.of("admin", "moderator")) {
            MockHttpSession manager = login(username);
            Snapshot draft = snapshot(save(manager, null, body(0), image("jpeg")));
            Snapshot edited = snapshot(save(manager, draft.id(), body(draft.version())
                    .replace("Кампусная встреча", "Обновлённое событие"), null));
            Snapshot published = snapshot(change(manager, edited, "PUBLISHED", ""));
            mvc.perform(get("/api/events/" + draft.id())).andExpect(status().isOk())
                    .andExpect(jsonPath("$.title").value("Обновлённое событие"));
            mvc.perform(get("/api/events/" + draft.id() + "/photo")).andExpect(content().contentType("image/jpeg"));
            remove(manager, published).andExpect(status().isNoContent());
            assertFalse(events.existsById(draft.id()));
            assertFalse(photos.existsById(draft.id()));
        }
    }

    @Test
    void guestsStudentsOtherOwnersAndDemotedOrganizersCannotManageEvents() throws Exception {
        mvc.perform(get("/api/manage/events")).andExpect(status().isUnauthorized());
        MockHttpSession organizer = login("organizer");
        Snapshot own = snapshot(save(organizer, null, body(0), image("png")));
        for (String name : List.of("student", "other")) {
            MockHttpSession session = login(name);
            int expected = name.equals("student") ? 403 : 404;
            mvc.perform(get("/api/manage/events/" + own.id()).session(session)).andExpect(status().is(expected));
            save(session, own.id(), body(own.version()), null).andExpect(status().is(expected));
            change(session, own, "PENDING", "").andExpect(status().is(expected));
            remove(session, own).andExpect(status().is(expected));
            mvc.perform(get("/api/events/" + own.id() + "/photo").session(session)).andExpect(status().isNotFound());
        }
        AppUser user = users.findByUsername("organizer").orElseThrow();
        user.setRole(Role.STUDENT); users.saveAndFlush(user);
        mvc.perform(get("/api/manage/events").session(organizer)).andExpect(status().isForbidden());
    }

    @Test
    void invalidFieldsAndDisguisedOrOversizedPhotosDoNotLeavePartialEvents() throws Exception {
        MockHttpSession organizer = login("organizer");
        for (String invalid : List.of(body(0).replace("Кампусная встреча", " "),
                body(0).replace("Описание события", " "), body(0).replace("2030-12-10", "2000-12-10"),
                body(0).replace("\"categoryId\":" + categoryId, "\"categoryId\":999999"))) {
            save(organizer, null, invalid, null).andExpect(status().isBadRequest());
        }
        save(organizer, null, body(0), "<svg onload='alert(1)'/>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isBadRequest());
        save(organizer, null, body(0), new byte[5 * 1024 * 1024 + 1]).andExpect(status().isBadRequest());
        assertEquals(0, events.count()); assertEquals(0, photos.count());
    }

    @Test
    void staleVersionsCannotOverwriteApproveOrDeleteNewerContent() throws Exception {
        MockHttpSession manager = login("admin");
        Snapshot original = snapshot(save(manager, null, body(0), null));
        Snapshot updated = snapshot(save(manager, original.id(), body(original.version())
                .replace("Кампусная встреча", "Новая версия"), null));
        save(manager, original.id(), body(original.version()), null).andExpect(status().isConflict());
        change(manager, original, "PUBLISHED", "").andExpect(status().isConflict());
        remove(manager, original).andExpect(status().isConflict());
        assertEquals("Новая версия", events.findById(updated.id()).orElseThrow().getTitle());
    }

    @Test
    void replacingAndRemovingCoverUpdatesThePhotoUrlAndKeepsEventData() throws Exception {
        MockHttpSession admin = login("admin");
        Snapshot created = snapshot(save(admin, null, body(0), image("png")));
        String first = events.findById(created.id()).orElseThrow().getPhotoVersion().toString();
        Snapshot replaced = snapshot(save(admin, created.id(), body(created.version()), image("jpeg", 3000, 2)));
        assertEquals(1500, ImageIO.read(new ByteArrayInputStream(photos.findById(created.id())
                .orElseThrow().getData())).getWidth());
        assertNotEquals(first, events.findById(created.id()).orElseThrow().getPhotoVersion().toString());
        mvc.perform(get("/api/events/" + created.id() + "/photo").session(admin))
                .andExpect(content().contentType("image/jpeg"));
        save(admin, created.id(), body(replaced.version()).replace("\"removePhoto\":false", "\"removePhoto\":true"), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.event.photoUrl").isEmpty());
        assertFalse(photos.existsById(created.id()));
        assertTrue(events.existsById(created.id()));
    }

    @Test
    void socialPostUrlIsSavedPublishedUpdatedAndRemoved() throws Exception {
        MockHttpSession admin = login("admin");
        String originalUrl = "https://vk.com/wall-123456_789?from=event#post";
        Snapshot draft = snapshot(save(admin, null, body(0, "  " + originalUrl + "  "), null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.event.socialPostUrl").value(originalUrl)));
        Snapshot published = snapshot(change(admin, draft, "PUBLISHED", ""));
        mvc.perform(get("/api/events/" + draft.id()))
                .andExpect(jsonPath("$.socialPostUrl").value(originalUrl));
        mvc.perform(get("/api/events"))
                .andExpect(jsonPath("$[0].socialPostUrl").value(originalUrl));
        mvc.perform(get("/api/manage/events/" + draft.id()).session(admin))
                .andExpect(jsonPath("$.event.socialPostUrl").value(originalUrl));

        String updatedUrl = "http://ok.ru/group/123/topic/456";
        Snapshot updated = snapshot(save(admin, draft.id(), body(published.version(), updatedUrl), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.socialPostUrl").value(updatedUrl)));
        mvc.perform(get("/api/events/" + draft.id()))
                .andExpect(jsonPath("$.socialPostUrl").value(updatedUrl));
        save(admin, draft.id(), body(updated.version(), "   "), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.event.socialPostUrl").isEmpty());
        mvc.perform(get("/api/events/" + draft.id()))
                .andExpect(jsonPath("$.socialPostUrl").isEmpty());
    }

    @Test
    void socialPostUrlIsOptionalAndAcceptsNullOrEmptyValues() throws Exception {
        MockHttpSession organizer = login("organizer");
        save(organizer, null, body(0), null)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.event.socialPostUrl").isEmpty());
        save(organizer, null, body(0, null), null)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.event.socialPostUrl").isEmpty());
        for (String empty : List.of("", "   ")) {
            save(organizer, null, body(0, empty), null)
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.event.socialPostUrl").isEmpty());
        }
    }

    @Test
    void invalidSocialPostUrlsAreRejectedWithoutChangingTheEvent() throws Exception {
        MockHttpSession organizer = login("organizer");
        String originalUrl = "https://vk.com/wall-123456_789";
        Snapshot draft = snapshot(save(organizer, null, body(0, originalUrl), null));
        for (String invalid : List.of("javascript:alert(1)", "data:text/html,test", "ftp://vk.com/post",
                "//vk.com/post", "vk.com/wall-1_2", "https:///post", "https://vk.com/a b",
                "https://user:password@vk.com/post", "https://vk.com/" + "a".repeat(2048))) {
            save(organizer, null, body(0, invalid), null).andExpect(status().isBadRequest());
            save(organizer, draft.id(), body(draft.version(), invalid), null).andExpect(status().isBadRequest());
        }
        assertEquals(1, events.count());
        mvc.perform(get("/api/manage/events/" + draft.id()).session(organizer))
                .andExpect(jsonPath("$.event.socialPostUrl").value(originalUrl))
                .andExpect(jsonPath("$.version").value(draft.version()));
    }

    @Test
    void allWritingOperationsRequireCsrf() throws Exception {
        MockHttpSession admin = login("admin");
        Snapshot created = snapshot(save(admin, null, body(0), null));
        mvc.perform(multipart("/api/manage/events").file(json(body(0))).session(admin))
                .andExpect(status().isForbidden());
        mvc.perform(multipart(HttpMethod.PUT, "/api/manage/events/" + created.id()).file(json(body(created.version())))
                .session(admin)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/manage/events/" + created.id()).param("version", "0").session(admin))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/manage/events/" + created.id() + "/status").session(admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PUBLISHED\",\"version\":0}"))
                .andExpect(status().isForbidden());
    }

    private String body(long version) {
        return """
                {"title":"Кампусная встреча","description":"Описание события","location":"Корпус А",
                 "organizerName":"Студклуб","startsAt":"2030-12-10T15:30:00Z","categoryId":%d,
                 "version":%d,"removePhoto":false}
                """.formatted(categoryId, version);
    }

    private String body(long version, String socialPostUrl) {
        String value = socialPostUrl == null ? "null" : "\"" + socialPostUrl + "\"";
        return body(version).replace("\"removePhoto\":false", "\"removePhoto\":false,\"socialPostUrl\":" + value);
    }

    private MockMultipartFile json(String body) {
        return new MockMultipartFile("event", "event.json", "application/json", body.getBytes(StandardCharsets.UTF_8));
    }

    private ResultActions save(MockHttpSession session, Long id, String body, byte[] image) throws Exception {
        var request = multipart(id == null ? HttpMethod.POST : HttpMethod.PUT,
                "/api/manage/events" + (id == null ? "" : "/" + id)).file(json(body));
        if (image != null) { request.file(new MockMultipartFile("photo", "../../cover.png", "image/png", image)); }
        return mvc.perform(request.session(session).header("X-CSRF-TOKEN", csrf(session)));
    }

    private ResultActions change(MockHttpSession session, Snapshot entry, String status, String note) throws Exception {
        String body = "{\"status\":\"%s\",\"version\":%d,\"note\":\"%s\"}".formatted(status, entry.version(), note);
        return mvc.perform(post("/api/manage/events/" + entry.id() + "/status").session(session)
                .header("X-CSRF-TOKEN", csrf(session)).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions remove(MockHttpSession session, Snapshot entry) throws Exception {
        return mvc.perform(delete("/api/manage/events/" + entry.id()).param("version", String.valueOf(entry.version()))
                .session(session).header("X-CSRF-TOKEN", csrf(session)));
    }

    private Snapshot snapshot(ResultActions result) throws Exception {
        String body = result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return new Snapshot(((Number) JsonPath.read(body, "$.event.id")).longValue(),
                ((Number) JsonPath.read(body, "$.version")).longValue());
    }

    private byte[] image(String format) throws Exception {
        return image(format, 4, 4);
    }

    private byte[] image(String format, int width, int height) throws Exception {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, output);
        return output.toByteArray();
    }

    private MockHttpSession login(String username) throws Exception {
        var token = mvc.perform(get("/api/auth/csrf")).andReturn();
        MockHttpSession session = (MockHttpSession) token.getRequest().getSession(false);
        mvc.perform(post("/api/auth/login").session(session).header("X-CSRF-TOKEN", csrf(session))
                .param("username", username).param("password", "Campus123!")).andExpect(status().isNoContent());
        return session;
    }

    private String csrf(MockHttpSession session) throws Exception {
        String body = mvc.perform(get("/api/auth/csrf").session(session)).andReturn()
                .getResponse().getContentAsString(StandardCharsets.UTF_8);
        return JsonPath.read(body, "$.token");
    }

    private record Snapshot(Long id, long version) {
    }
}
