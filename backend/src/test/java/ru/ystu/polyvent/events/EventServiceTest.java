package ru.ystu.polyvent.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class EventServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-08T10:15:00Z");
    private static final Instant FAR_FUTURE = Instant.parse("9999-12-31T00:00:00Z");
    private static final ZoneId MOSCOW = ZoneId.of("Europe/Moscow");

    private final EventRepository eventRepository = mock(EventRepository.class);
    private final EventService eventService =
            new EventService(eventRepository, Clock.fixed(NOW, MOSCOW));

    @Test
    void upcomingEventsStartFromCurrentMoment() {
        when(eventRepository.findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, ""))
                .thenReturn(List.of());

        assertThat(eventService.findEvents(null, null)).isEmpty();

        verify(eventRepository).findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, "");
    }

    @Test
    void selectedDateCoversWholeMoscowCalendarDay() {
        when(eventRepository.findPublishedEvents(
                EventStatus.PUBLISHED,
                Instant.parse("2026-03-14T21:00:00Z"),
                Instant.parse("2026-03-15T21:00:00Z"),
                ""))
                .thenReturn(List.of());

        assertThat(eventService.findEvents(null, LocalDate.of(2026, 3, 15))).isEmpty();

        verify(eventRepository).findPublishedEvents(
                EventStatus.PUBLISHED,
                Instant.parse("2026-03-14T21:00:00Z"),
                Instant.parse("2026-03-15T21:00:00Z"),
                "");
    }

    @Test
    void categorySurroundingSpacesAreTrimmed() {
        when(eventRepository.findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, "sport"))
                .thenReturn(List.of());

        eventService.findEvents("  sport  ", null);

        verify(eventRepository).findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, "sport");
    }

    @Test
    void blankCategoryMeansAllCategories() {
        when(eventRepository.findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, ""))
                .thenReturn(List.of());

        eventService.findEvents("   ", null);

        verify(eventRepository).findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, "");
    }

    @Test
    void categoryAndDateArePassedTogether() {
        when(eventRepository.findPublishedEvents(
                EventStatus.PUBLISHED,
                Instant.parse("2026-12-09T21:00:00Z"),
                Instant.parse("2026-12-10T21:00:00Z"),
                "sport"))
                .thenReturn(List.of());

        eventService.findEvents(" sport ", LocalDate.of(2026, 12, 10));

        verify(eventRepository).findPublishedEvents(
                EventStatus.PUBLISHED,
                Instant.parse("2026-12-09T21:00:00Z"),
                Instant.parse("2026-12-10T21:00:00Z"),
                "sport");
    }

    @Test
    void eventIsMappedToPublicDto() {
        Category category = mock(Category.class);
        when(category.getId()).thenReturn(3L);
        when(category.getSlug()).thenReturn("sport");
        when(category.getName()).thenReturn("Спорт");
        CampusEvent event = mock(CampusEvent.class);
        when(event.getId()).thenReturn(42L);
        when(event.getTitle()).thenReturn("Волейбол после пар");
        when(event.getDescription()).thenReturn("Дружеская игра");
        when(event.getLocation()).thenReturn("Спортивный зал");
        when(event.getOrganizerName()).thenReturn("Спортклуб");
        when(event.getStartsAt()).thenReturn(Instant.parse("2026-12-05T15:00:00Z"));
        when(event.getCategory()).thenReturn(category);
        when(eventRepository.findPublishedEvents(EventStatus.PUBLISHED, NOW, FAR_FUTURE, ""))
                .thenReturn(List.of(event));

        List<EventDto> events = eventService.findEvents(null, null);

        assertThat(events).hasSize(1);
        EventDto dto = events.getFirst();
        assertThat(dto.id()).isEqualTo(42L);
        assertThat(dto.title()).isEqualTo("Волейбол после пар");
        assertThat(dto.description()).isEqualTo("Дружеская игра");
        assertThat(dto.location()).isEqualTo("Спортивный зал");
        assertThat(dto.organizerName()).isEqualTo("Спортклуб");
        assertThat(dto.startsAt()).isEqualTo(Instant.parse("2026-12-05T15:00:00Z"));
        assertThat(dto.category().slug()).isEqualTo("sport");
        assertThat(dto.category().name()).isEqualTo("Спорт");
    }

    @Test
    void publishedCardIsReturnedById() {
        CampusEvent event = mock(CampusEvent.class);
        Category category = mock(Category.class);
        when(event.getTitle()).thenReturn("Настолки");
        when(event.getCategory()).thenReturn(category);
        when(eventRepository.findByIdAndStatus(7L, EventStatus.PUBLISHED))
                .thenReturn(Optional.of(event));

        EventDto dto = eventService.findEvent(7L);

        assertThat(dto.title()).isEqualTo("Настолки");
    }

    @Test
    void closedOrUnknownCardIsReportedAsNotFound() {
        when(eventRepository.findByIdAndStatus(9L, EventStatus.PUBLISHED))
                .thenReturn(Optional.empty());

        assertThatExceptionOfType(ResponseStatusException.class)
                .isThrownBy(() -> eventService.findEvent(9L))
                .satisfies(exception ->
                        assertThat(exception.getStatusCode().value()).isEqualTo(404));
    }
}
