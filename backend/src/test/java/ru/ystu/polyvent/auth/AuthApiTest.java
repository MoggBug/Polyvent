package ru.ystu.polyvent.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.config.DemoUserInitializer;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthApiTest {
    private static final String PASSWORD = "Campus123!";
    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordEncoder passwords;

    @BeforeEach
    void setUp() {
        users.deleteAll();
        String hash = passwords.encode(PASSWORD);
        users.saveAll(List.of(
                new AppUser("student", "Студент", hash, Role.STUDENT),
                new AppUser("organizer", "Организатор", hash, Role.ORGANIZER),
                new AppUser("moderator", "Модератор", hash, Role.MODERATOR)));
    }

    @Test
    void visitorCanReadCatalogButCannotReadProfiles() throws Exception {
        mvc.perform(get("/api/events")).andExpect(status().isOk());
        for (String path : List.of("/api/auth/me", "/api/organizer", "/api/moderation")) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void correctLoginCreatesSessionAndReturnsOnlyPublicUserFields() throws Exception {
        MockHttpSession session = login("student");
        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.username").value("student"))
                .andExpect(jsonPath("$.displayName").value("Студент"))
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void usernameIgnoresCaseAndSurroundingSpaces() throws Exception {
        mvc.perform(get("/api/auth/me").session(login("  StUdEnT  ")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("student"));
    }

    @Test
    void incorrectAndUnknownCredentialsReturnTheSameError() throws Exception {
        for (String username : List.of("student", "unknown")) {
            CsrfState csrf = csrf(null);
            mvc.perform(post("/api/auth/login").session(csrf.session())
                            .header("X-CSRF-TOKEN", csrf.token())
                            .param("username", username).param("password", "wrong-password"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Неверный логин или пароль"));
            mvc.perform(get("/api/auth/me").session(csrf.session()))
                    .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void longPasswordIsRejectedWithoutServerError() throws Exception {
        CsrfState csrf = csrf(null);
        mvc.perform(post("/api/auth/login").session(csrf.session())
                        .header("X-CSRF-TOKEN", csrf.token())
                        .param("username", "student").param("password", "x".repeat(1000)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginRequiresCsrfProtection() throws Exception {
        mvc.perform(post("/api/auth/login").param("username", "student").param("password", PASSWORD))
                .andExpect(status().isForbidden());
    }

    @Test
    void successfulLoginChangesSessionId() throws Exception {
        CsrfState csrf = csrf(null);
        String previousId = csrf.session().getId();
        mvc.perform(post("/api/auth/login").session(csrf.session())
                        .with(request -> {
                            request.setRequestedSessionId(previousId);
                            request.setRequestedSessionIdValid(true);
                            return request;
                        })
                        .header("X-CSRF-TOKEN", csrf.token())
                        .param("username", "student").param("password", PASSWORD))
                .andExpect(status().isNoContent());
        assertNotEquals(previousId, csrf.session().getId());
    }

    @Test
    void rolesCannotAccessEachOthersWorkspaces() throws Exception {
        for (String username : List.of("student", "organizer", "moderator")) {
            MockHttpSession session = login(username);
            mvc.perform(get("/api/organizer").session(session))
                    .andExpect(username.equals("organizer") ? status().isOk() : status().isForbidden());
            mvc.perform(get("/api/moderation").session(session))
                    .andExpect(username.equals("moderator") ? status().isOk() : status().isForbidden());
        }
    }

    @Test
    void roleSubmittedWithLoginCannotEscalatePrivileges() throws Exception {
        CsrfState csrf = csrf(null);
        mvc.perform(post("/api/auth/login").session(csrf.session())
                        .header("X-CSRF-TOKEN", csrf.token()).param("role", "MODERATOR")
                        .param("username", "student").param("password", PASSWORD))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/moderation").session(csrf.session())).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/me").session(csrf.session()))
                .andExpect(jsonPath("$.role").value("STUDENT"));
    }

    @Test
    void logoutRequiresCsrfAndInvalidatesSession() throws Exception {
        MockHttpSession session = login("student");
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
        CsrfState csrf = csrf(session);
        mvc.perform(post("/api/auth/logout").session(session).header("X-CSRF-TOKEN", csrf.token()))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenFromBeforeLoginCannotBeUsedForLogout() throws Exception {
        CsrfState csrf = csrf(null);
        mvc.perform(post("/api/auth/login").session(csrf.session()).header("X-CSRF-TOKEN", csrf.token())
                        .param("username", "student").param("password", PASSWORD))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/logout").session(csrf.session()).header("X-CSRF-TOKEN", csrf.token()))
                .andExpect(status().isForbidden());
    }

    @Test
    void demoUsersKeepIdsAndPasswordHashesWhenInitializedAgain() {
        users.deleteAll();
        DemoUserInitializer initializer = new DemoUserInitializer(users, passwords,
                "Student123!", "Organizer123!", "Moderator123!");
        initializer.run(new DefaultApplicationArguments());
        AppUser student = users.findByUsername("student").orElseThrow();
        Long id = student.getId();
        String hash = student.getPasswordHash();
        assertFalse(hash.equals("Student123!"));
        assertTrue(passwords.matches("Student123!", hash));
        initializer.run(new DefaultApplicationArguments());
        assertEquals(3, users.count());
        AppUser saved = users.findByUsername("student").orElseThrow();
        assertEquals(id, saved.getId());
        assertEquals(hash, saved.getPasswordHash());
    }

    private MockHttpSession login(String username) throws Exception {
        CsrfState csrf = csrf(null);
        MvcResult result = mvc.perform(post("/api/auth/login").session(csrf.session())
                        .header("X-CSRF-TOKEN", csrf.token())
                        .param("username", username).param("password", PASSWORD))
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
