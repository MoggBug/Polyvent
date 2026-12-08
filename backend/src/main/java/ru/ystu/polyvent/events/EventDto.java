package ru.ystu.polyvent.events;

import java.time.Instant;

public record EventDto(Long id, String title, String description, String location,
                       String organizerName, Instant startsAt, CategoryDto category) {
    public static EventDto from(CampusEvent event) {
        return new EventDto(event.getId(), event.getTitle(), event.getDescription(),
                event.getLocation(), event.getOrganizerName(), event.getStartsAt(),
                CategoryDto.from(event.getCategory()));
    }
}
