package ru.ystu.polyvent.events;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(EventApiTest.FixedClockConfiguration.class)
@Transactional
class EventApiTest {
    private static final Instant NOW = Instant.parse("2026-12-08T10:15:00Z");

    @TestConfiguration(proxyBeanMethods = false)
    static class FixedClockConfiguration {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(NOW, ZoneId.of("Europe/Moscow"));
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @BeforeEach
    void cleanEvents() {
        eventRepository.deleteAll();
    }

    @Test
    void emptyCatalogReturnsEmptyArray() throws Exception {
        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void categoriesAreReturnedInSeedOrder() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[*].slug", contains(
                        "culture", "science", "sport", "community", "career", "volunteer")));
    }

    @Test
    void catalogShowsOnlyPublishedUpcomingEvents() throws Exception {
        save("Черновик", "culture", Instant.parse("2026-12-09T12:00:00Z"), EventStatus.DRAFT);
        save("На модерации", "culture", Instant.parse("2026-12-09T13:00:00Z"), EventStatus.PENDING);
        save("Отклонено", "culture", Instant.parse("2026-12-09T14:00:00Z"), EventStatus.REJECTED);
        save("Прошедшее", "culture", Instant.parse("2026-12-07T12:00:00Z"), EventStatus.PUBLISHED);
        save("Завтра", "sport", Instant.parse("2026-12-09T15:00:00Z"), EventStatus.PUBLISHED);
        save("Послезавтра", "sport", Instant.parse("2026-12-10T15:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title").value("Завтра"))
                .andExpect(jsonPath("$[1].title").value("Послезавтра"))
                .andExpect(jsonPath("$[0].status").doesNotExist());
    }

    @Test
    void pastPublishedEventAppearsForItsMoscowDay() throws Exception {
        save("Вчерашняя встреча", "community", Instant.parse("2026-12-07T12:00:00Z"),
                EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/events").param("date", "2026-12-07"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Вчерашняя встреча"));
    }

    @Test
    void dateFilterUsesMoscowCalendarDayBoundaries() throws Exception {
        save("До полуночи", "culture", Instant.parse("2026-03-14T20:59:59Z"), EventStatus.PUBLISHED);
        save("Начало суток", "culture", Instant.parse("2026-03-14T21:00:00Z"), EventStatus.PUBLISHED);
        save("Конец суток", "culture", Instant.parse("2026-03-15T20:59:59Z"), EventStatus.PUBLISHED);
        save("Следующие сутки", "culture", Instant.parse("2026-03-15T21:00:00Z"),
                EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events").param("date", "2026-03-15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title").value("Начало суток"))
                .andExpect(jsonPath("$[1].title").value("Конец суток"));
    }

    @Test
    void categoryAndDateFiltersWorkTogether() throws Exception {
        save("Спорт в четверг", "sport", Instant.parse("2026-12-10T09:00:00Z"), EventStatus.PUBLISHED);
        save("Культура в четверг", "culture", Instant.parse("2026-12-10T10:00:00Z"),
                EventStatus.PUBLISHED);
        save("Спорт в пятницу", "sport", Instant.parse("2026-12-11T09:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events")
                        .param("category", "sport")
                        .param("date", "2026-12-10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Спорт в четверг"));
    }

    @Test
    void categorySurroundingSpacesAreIgnored() throws Exception {
        save("Спорт", "sport", Instant.parse("2026-12-09T15:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events").param("category", "  sport  "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void blankCategoryReturnsWholeCatalog() throws Exception {
        save("Спорт", "sport", Instant.parse("2026-12-09T15:00:00Z"), EventStatus.PUBLISHED);
        save("Культура", "culture", Instant.parse("2026-12-09T16:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events").param("category", "   "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void unknownCategoryReturnsEmptyArray() throws Exception {
        save("Спорт", "sport", Instant.parse("2026-12-09T15:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events").param("category", "unknown"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void publishedCardIsReturnedWithPublicFields() throws Exception {
        CampusEvent event = save("Идея. Код. Первый прототип.", "science",
                Instant.parse("2026-12-09T14:00:00Z"), EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events/{id}", event.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(event.getId()))
                .andExpect(jsonPath("$.title").value("Идея. Код. Первый прототип."))
                .andExpect(jsonPath("$.description").value("Описание Идея. Код. Первый прототип."))
                .andExpect(jsonPath("$.location").value("Аудитория 201"))
                .andExpect(jsonPath("$.organizerName").value("Тестовый организатор"))
                .andExpect(jsonPath("$.startsAt").value("2026-12-09T14:00:00Z"))
                .andExpect(jsonPath("$.category.slug").value("science"))
                .andExpect(jsonPath("$.status").doesNotExist());
    }

    @Test
    void closedCardsAreNotFound() throws Exception {
        CampusEvent draft = save("Черновик", "culture", Instant.parse("2026-12-09T12:00:00Z"),
                EventStatus.DRAFT);
        CampusEvent pending = save("На модерации", "culture", Instant.parse("2026-12-09T13:00:00Z"),
                EventStatus.PENDING);
        CampusEvent rejected = save("Отклонено", "culture", Instant.parse("2026-12-09T14:00:00Z"),
                EventStatus.REJECTED);

        for (CampusEvent hidden : new CampusEvent[] {draft, pending, rejected}) {
            mockMvc.perform(get("/api/events/{id}", hidden.getId()))
                    .andExpect(status().isNotFound());
        }

        mockMvc.perform(get("/api/events/{id}", 999_999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void pastPublishedCardStaysAccessible() throws Exception {
        CampusEvent event = save("Прошедшая лекция", "science", Instant.parse("2026-12-06T12:00:00Z"),
                EventStatus.PUBLISHED);

        mockMvc.perform(get("/api/events/{id}", event.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Прошедшая лекция"));
    }

    @Test
    void invalidDateReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/events").param("date", "2026-02-30"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("date")))
                .andExpect(jsonPath("$.instance").value("/api/events"));

        mockMvc.perform(get("/api/events").param("date", "wrong-date"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("date")));
    }

    @Test
    void invalidCardIdReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/events/{id}", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("id")));
    }

    @Test
    void writeRequestsAreForbiddenWithoutCsrf() throws Exception {
        mockMvc.perform(post("/api/events"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    private CampusEvent save(String title, String slug, Instant startsAt, EventStatus status) {
        Category category = categoryRepository.findBySlug(slug).orElseThrow();
        return eventRepository.save(new CampusEvent(title, "Описание " + title, "Аудитория 201",
                "Тестовый организатор", startsAt, category, status));
    }
}
