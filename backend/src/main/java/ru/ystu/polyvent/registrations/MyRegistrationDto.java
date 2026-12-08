package ru.ystu.polyvent.registrations;

import java.time.Instant;
import ru.ystu.polyvent.events.EventDto;
import ru.ystu.polyvent.events.EventStatus;

public record MyRegistrationDto(EventDto event, EventStatus status, Instant registeredAt) {
    public static MyRegistrationDto from(EventRegistration registration) {
        return new MyRegistrationDto(EventDto.from(registration.getEvent()),
                registration.getEvent().getStatus(), registration.getRegisteredAt());
    }
}
