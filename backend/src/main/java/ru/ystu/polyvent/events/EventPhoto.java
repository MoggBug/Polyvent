package ru.ystu.polyvent.events;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "event_photos")
public class EventPhoto {
    @Id
    @Column(name = "event_id")
    private Long eventId;
    private String contentType;
    @Column(columnDefinition = "bytea", nullable = false)
    private byte[] data;

    protected EventPhoto() {
    }

    public EventPhoto(Long eventId, String contentType, byte[] data) {
        this.eventId = eventId;
        this.contentType = contentType;
        this.data = data;
    }

    public String getContentType() { return contentType; }
    public byte[] getData() { return data; }
}
