ALTER TABLE events
    ADD COLUMN owner_id BIGINT REFERENCES app_users(id),
    ADD COLUMN moderation_note VARCHAR(1000),
    ADD COLUMN photo_version UUID,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

CREATE INDEX idx_events_owner ON events(owner_id);

CREATE TABLE event_photos (
    event_id BIGINT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png')),
    data BYTEA NOT NULL
);
