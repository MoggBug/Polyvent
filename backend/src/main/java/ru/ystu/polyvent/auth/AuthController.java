package ru.ystu.polyvent.auth;

import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import ru.ystu.polyvent.users.UserRepository;
import ru.ystu.polyvent.users.UserService;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final UserRepository users;
    private final UserService userService;

    public AuthController(UserRepository users, UserService userService) {
        this.users = users;
        this.userService = userService;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public CurrentUser register(@RequestBody RegistrationRequest request) {
        return userService.register(request.username(), request.displayName(), request.password());
    }

    @GetMapping("/auth/csrf")
    public CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getHeaderName(), token.getToken());
    }

    @GetMapping({"/auth/me", "/organizer", "/moderation"})
    public CurrentUser currentUser(Authentication authentication) {
        return users.findByUsername(authentication.getName()).map(CurrentUser::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public record CsrfResponse(String headerName, String token) {
    }

    public record RegistrationRequest(String username, String displayName, String password) {
    }
}
