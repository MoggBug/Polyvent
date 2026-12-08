package ru.ystu.polyvent.registrations;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manage/events/{id}/participants")
public class ParticipantController {
    private final RegistrationService registrations;

    public ParticipantController(RegistrationService registrations) {
        this.registrations = registrations;
    }

    @GetMapping
    public List<ParticipantDto> list(@PathVariable Long id, Authentication auth) {
        return registrations.participants(id, auth.getName());
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, @PathVariable Long userId, Authentication auth) {
        registrations.cancelParticipant(id, userId, auth.getName());
    }
}
