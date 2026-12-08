package ru.ystu.polyvent.events;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EventPhotoController {
    private final EventManagementService events;

    public EventPhotoController(EventManagementService events) { this.events = events; }

    @GetMapping("/api/events/{id}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long id, Authentication auth) {
        EventPhoto photo = events.photo(id, auth == null ? null : auth.getName());
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.getContentType()))
                .cacheControl(CacheControl.noStore()).body(photo.getData());
    }
}
