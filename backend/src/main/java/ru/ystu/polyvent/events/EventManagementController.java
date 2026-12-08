package ru.ystu.polyvent.events;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/manage/events")
public class EventManagementController {
    private final EventManagementService events;

    public EventManagementController(EventManagementService events) { this.events = events; }

    @GetMapping
    public List<ManagedEventDto> list(Authentication auth) { return events.list(auth.getName()); }

    @GetMapping("/{id}")
    public ManagedEventDto find(@PathVariable Long id, Authentication auth) {
        return events.find(id, auth.getName());
    }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public ManagedEventDto create(@RequestPart EventRequest event,
            @RequestPart(required = false) MultipartFile photo, Authentication auth) {
        return events.save(null, event, photo, auth.getName());
    }

    @PutMapping(value = "/{id}", consumes = "multipart/form-data")
    public ManagedEventDto update(@PathVariable Long id, @RequestPart EventRequest event,
            @RequestPart(required = false) MultipartFile photo, Authentication auth) {
        return events.save(id, event, photo, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestParam Long version, Authentication auth) {
        events.delete(id, version, auth.getName());
    }

    @PostMapping("/{id}/status")
    public ManagedEventDto status(@PathVariable Long id, @RequestBody StatusRequest request, Authentication auth) {
        return events.changeStatus(id, request.status(), request.note(), request.version(), auth.getName());
    }

    public record StatusRequest(EventStatus status, String note, Long version) {
    }
}
