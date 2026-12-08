package ru.ystu.polyvent.events;

import java.time.Instant;

public record EventRequest(String title, String description, String location, String organizerName,
        Instant startsAt, Long categoryId, Long version, boolean removePhoto, String socialPostUrl) {
}
