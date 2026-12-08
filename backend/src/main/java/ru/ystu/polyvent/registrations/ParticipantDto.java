package ru.ystu.polyvent.registrations;

import java.time.Instant;

public record ParticipantDto(Long userId, String username, String displayName, Instant registeredAt) {
    public static ParticipantDto from(EventRegistration registration) {
        return new ParticipantDto(registration.getUser().getId(), registration.getUser().getUsername(),
                registration.getUser().getDisplayName(), registration.getRegisteredAt());
    }
}
