package ru.ystu.polyvent.events;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class EventService {
    private static final ZoneId CAMPUS_ZONE = ZoneId.of("Europe/Moscow");
    private static final Instant LAST_DATE = Instant.parse("9999-12-31T00:00:00Z");
    private final EventRepository eventRepository;
    private final Clock clock;

    public EventService(EventRepository eventRepository, Clock clock) {
        this.eventRepository = eventRepository;
        this.clock = clock;
    }

    public List<EventDto> findEvents(String category, LocalDate date) {
        // A selected date is a campus calendar day, not a UTC calendar day.
        Instant from = date == null ? clock.instant() : date.atStartOfDay(CAMPUS_ZONE).toInstant();
        Instant until = date == null ? LAST_DATE : date.plusDays(1).atStartOfDay(CAMPUS_ZONE).toInstant();
        String categorySlug = category == null ? "" : category.trim();
        return eventRepository.findPublishedEvents(EventStatus.PUBLISHED, from, until, categorySlug)
                .stream().map(EventDto::from).toList();
    }

    public EventDto findEvent(Long id) {
        return eventRepository.findByIdAndStatus(id, EventStatus.PUBLISHED)
                .map(EventDto::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие не найдено"));
    }
}
