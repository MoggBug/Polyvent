package ru.ystu.polyvent.events;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import ru.ystu.polyvent.users.AppUser;

@Entity
@Table(name = "events")
public class CampusEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String description;

    @Column(nullable = false)
    private String location;

    @Column(name = "organizer_name", nullable = false)
    private String organizerName;

    @Column(name = "social_post_url", length = 2048)
    private String socialPostUrl;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventStatus status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private AppUser owner;

    @Column(length = 1000)
    private String moderationNote;
    private UUID photoVersion;

    @Version
    private long version;

    protected CampusEvent() {
    }

    public CampusEvent(String title, String description, String location, String organizerName,
                       Instant startsAt, Category category, EventStatus status) {
        this.title = title;
        this.description = description;
        this.location = location;
        this.organizerName = organizerName;
        this.startsAt = startsAt;
        this.category = category;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getLocation() {
        return location;
    }

    public String getOrganizerName() {
        return organizerName;
    }

    public String getSocialPostUrl() { return socialPostUrl; }
    public void setSocialPostUrl(String socialPostUrl) { this.socialPostUrl = socialPostUrl; }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Category getCategory() {
        return category;
    }

    public EventStatus getStatus() { return status; }
    public AppUser getOwner() { return owner; }
    public String getModerationNote() { return moderationNote; }
    public UUID getPhotoVersion() { return photoVersion; }
    public long getVersion() { return version; }

    public void setOwner(AppUser owner) { this.owner = owner; }
    public void setPhotoVersion(UUID photoVersion) { this.photoVersion = photoVersion; }

    public void update(String title, String description, String location, String organizerName,
            Instant startsAt, Category category) {
        this.title = title;
        this.description = description;
        this.location = location;
        this.organizerName = organizerName;
        this.startsAt = startsAt;
        this.category = category;
    }

    public void changeStatus(EventStatus status, String note) {
        this.status = status;
        this.moderationNote = note;
    }
}
