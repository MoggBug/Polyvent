package ru.ystu.polyvent.events;

public record ManagedEventDto(EventDto event, EventStatus status, Long ownerId, String ownerName,
        String moderationNote, long version) {
    public static ManagedEventDto from(CampusEvent event) {
        return new ManagedEventDto(EventDto.from(event), event.getStatus(),
                event.getOwner() == null ? null : event.getOwner().getId(),
                event.getOwner() == null ? null : event.getOwner().getDisplayName(),
                event.getModerationNote(), event.getVersion());
    }
}
