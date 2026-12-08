package ru.ystu.polyvent.registrations;

public record RegistrationStatusDto(boolean registered, long participantCount, boolean registrationOpen) {
}
