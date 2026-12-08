package ru.ystu.polyvent.users;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.config.AdminInitializer;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class UserApiTest {
    private static final String PASSWORD = "Campus123!";
    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private UserService service;
    @Autowired
    private PasswordEncoder passwords;

    @BeforeEach
    void setUp() {
        users.deleteAllInBatch();
        String hash = passwords.encode(PASSWORD);
        users.saveAllAndFlush(List.of(
                new AppUser("student", "Студент", hash, Role.STUDENT),
                new AppUser("organizer", "Организатор", hash, Role.ORGANIZER),
                new AppUser("moderator", "Модератор", hash, Role.MODERATOR),
                new AppUser("admin", "Администратор", hash, Role.ADMIN)));
    }

    @Test
    void registrationCreatesOnlyStudentAndAllowsLogin() throws Exception {
        register("""
                {"username":"  New_Student  ","displayName":" Новый студент ",
                 "password":"Campus123!","role":"ADMIN"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("new_student"))
                .andExpect(jsonPath("$.displayName").value("Новый студент"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        AppUser saved = users.findByUsername("new_student").orElseThrow();
        assertFalse(saved.getPasswordHash().equals(PASSWORD));
        assertTrue(passwords.matches(PASSWORD, saved.getPasswordHash()));
        mvc.perform(get("/api/auth/me").session(login("new_student")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("STUDENT"));
    }

    @Test
    void registrationRejectsMissingCsrfInvalidFieldsAndTakenNames() throws Exception {
        String body = """
                {"username":"new_student","displayName":"Студент","password":"Campus123!"}
                """;
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        register(body.replace("new_student", "ab")).andExpect(status().isBadRequest());
        register(body.replace("Campus123!", "short")).andExpect(status().isBadRequest());
        register(body.replace("Campus123!", "я".repeat(40))).andExpect(status().isBadRequest());
        register(body.replace("Студент", " ")).andExpect(status().isBadRequest());
        register(body.replace("new_student", "ADMIN")).andExpect(status().isConflict());
        register(body.replace("new_student", "  STUDENT  ")).andExpect(status().isConflict());
        assertFalse(users.existsByUsername("new_student"));
    }

    @Test
    void onlyAdminCanReadUsersAndPasswordsAreNotReturned() throws Exception {
        mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
        for (String username : List.of("student", "organizer", "moderator")) {
            MockHttpSession session = login(username);
            mvc.perform(get("/api/admin/users").session(session)).andExpect(status().isForbidden());
            setRole(session, id("student"), "{\"role\":\"MODERATOR\"}")
                    .andExpect(status().isForbidden());
        }
        String body = mvc.perform(get("/api/admin/users").session(login("admin")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(4))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertFalse(body.contains("password"));
        assertEquals(Role.STUDENT, users.findByUsername("student").orElseThrow().getRole());
    }

    @Test
    void roleChangesApplyToTheExistingSession() throws Exception {
        MockHttpSession student = login("student");
        MockHttpSession admin = login("admin");
        mvc.perform(get("/api/moderation").session(student)).andExpect(status().isForbidden());
        setRole(admin, id("student"), "{\"role\":\"MODERATOR\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("MODERATOR"));
        mvc.perform(get("/api/moderation").session(student)).andExpect(status().isOk());
        mvc.perform(get("/api/organizer").session(student)).andExpect(status().isForbidden());
        setRole(admin, id("student"), "{\"role\":\"STUDENT\"}").andExpect(status().isOk());
        mvc.perform(get("/api/moderation").session(student)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/me").session(student))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("STUDENT"));
    }

    @Test
    void roleUpdatesRequireCsrfAndCannotCreateOrRemoveAdmin() throws Exception {
        MockHttpSession admin = login("admin");
        mvc.perform(put("/api/admin/users/" + id("student") + "/role").session(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"MODERATOR\"}"))
                .andExpect(status().isForbidden());
        setRole(admin, id("student"), "{\"role\":\"ADMIN\"}").andExpect(status().isBadRequest());
        setRole(admin, id("admin"), "{\"role\":\"STUDENT\"}").andExpect(status().isConflict());
        setRole(admin, id("student"), "{}").andExpect(status().isBadRequest());
        setRole(admin, id("student"), "{\"role\":\"UNKNOWN\"}").andExpect(status().isBadRequest());
        setRole(admin, Long.MAX_VALUE, "{\"role\":\"MODERATOR\"}").andExpect(status().isNotFound());
        assertEquals(Role.ADMIN, users.findByUsername("admin").orElseThrow().getRole());
        assertEquals(Role.STUDENT, users.findByUsername("student").orElseThrow().getRole());
    }

    @Test
    void adminPasswordAndIdAreNotResetOnStartup() {
        users.delete(users.findByUsername("admin").orElseThrow());
        users.flush();
        new AdminInitializer(service, PASSWORD).run(new DefaultApplicationArguments());
        AppUser admin = users.findByUsername("admin").orElseThrow();
        assertEquals(Role.ADMIN, admin.getRole());
        assertTrue(passwords.matches(PASSWORD, admin.getPasswordHash()));
        Long id = admin.getId();
        String hash = admin.getPasswordHash();
        new AdminInitializer(service, "Different123!").run(new DefaultApplicationArguments());
        AppUser saved = users.findByUsername("admin").orElseThrow();
        assertEquals(id, saved.getId());
        assertEquals(hash, saved.getPasswordHash());
    }

    @Test
    void bootstrapDoesNotPromoteAnExistingOrdinaryAccount() {
        AppUser user = users.findByUsername("admin").orElseThrow();
        user.setRole(Role.STUDENT);
        users.saveAndFlush(user);
        AdminInitializer initializer = new AdminInitializer(service, PASSWORD);
        assertThrows(IllegalStateException.class, () -> initializer.run(new DefaultApplicationArguments()));
        assertEquals(Role.STUDENT, users.findByUsername("admin").orElseThrow().getRole());
    }

    private Long id(String username) {
        return users.findByUsername(username).orElseThrow().getId();
    }

    private ResultActions register(String body) throws Exception {
        CsrfState csrf = csrf(null);
        return mvc.perform(post("/api/auth/register").session(csrf.session())
                .header("X-CSRF-TOKEN", csrf.token()).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions setRole(MockHttpSession session, Long id, String body) throws Exception {
        CsrfState csrf = csrf(session);
        return mvc.perform(put("/api/admin/users/" + id + "/role").session(csrf.session())
                .header("X-CSRF-TOKEN", csrf.token()).contentType(MediaType.APPLICATION_JSON).content(body));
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
