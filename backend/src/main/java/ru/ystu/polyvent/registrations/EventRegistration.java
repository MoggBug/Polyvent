package ru.ystu.polyvent.registrations;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import ru.ystu.polyvent.events.CampusEvent;
import ru.ystu.polyvent.users.AppUser;

@Entity
@Table(name = "event_registrations", uniqueConstraints =
        @UniqueConstraint(name = "uq_event_registrations_event_user", columnNames = {"event_id", "user_id"}))
public class EventRegistration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private CampusEvent event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "registered_at", nullable = false)
    private Instant registeredAt;

    protected EventRegistration() {
    }

    public EventRegistration(CampusEvent event, AppUser user, Instant registeredAt) {
        this.event = event;
        this.user = user;
        this.registeredAt = registeredAt;
    }

    public Long getId() {
        return id;
    }

    public CampusEvent getEvent() {
        return event;
    }

    public AppUser getUser() {
        return user;
    }

    public Instant getRegisteredAt() {
        return registeredAt;
    }
}
