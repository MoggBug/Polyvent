package ru.ystu.polyvent.registrations;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RegistrationController {
    private final RegistrationService registrations;

    public RegistrationController(RegistrationService registrations) {
        this.registrations = registrations;
    }

    @GetMapping("/api/events/{id}/registration")
    public RegistrationStatusDto status(@PathVariable Long id, Authentication auth) {
        return registrations.status(id, auth.getName());
    }

    @PostMapping("/api/events/{id}/registration")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(@PathVariable Long id, Authentication auth) {
        registrations.register(id, auth.getName());
    }

    @DeleteMapping("/api/events/{id}/registration")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, Authentication auth) {
        registrations.cancel(id, auth.getName());
    }

    @GetMapping("/api/registrations/mine")
    public List<MyRegistrationDto> mine(Authentication auth) {
        return registrations.mine(auth.getName());
    }
}
