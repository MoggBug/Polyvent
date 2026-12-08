package ru.ystu.polyvent.registrations;

import java.time.Clock;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.ystu.polyvent.events.CampusEvent;
import ru.ystu.polyvent.events.EventRepository;
import ru.ystu.polyvent.events.EventStatus;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@Service
@Transactional
public class RegistrationService {
    private final RegistrationRepository registrations;
    private final EventRepository events;
    private final UserRepository users;
    private final Clock clock;

    public RegistrationService(RegistrationRepository registrations, EventRepository events,
            UserRepository users, Clock clock) {
        this.registrations = registrations;
        this.events = events;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public RegistrationStatusDto status(Long eventId, String username) {
        AppUser user = currentUser(username);
        CampusEvent event = events.findById(eventId).orElseThrow(this::notFound);
        boolean registered = registrations.existsByEventIdAndUserId(eventId, user.getId());
        if (event.getStatus() != EventStatus.PUBLISHED && !registered) {
            throw notFound();
        }
        boolean open = event.getStatus() == EventStatus.PUBLISHED && event.getStartsAt().isAfter(clock.instant());
        return new RegistrationStatusDto(registered, registrations.countByEventId(eventId), open);
    }

    public void register(Long eventId, String username) {
        AppUser user = currentUser(username);
        CampusEvent event = events.findByIdForUpdate(eventId).orElseThrow(this::notFound);
        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw notFound();
        }
        if (!event.getStartsAt().isAfter(clock.instant())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Мероприятие уже началось. Запись закрыта");
        }
        if (!registrations.existsByEventIdAndUserId(eventId, user.getId())) {
            registrations.save(new EventRegistration(event, user, clock.instant()));
        }
    }

    public void cancel(Long eventId, String username) {
        AppUser user = currentUser(username);
        events.findByIdForUpdate(eventId).orElseThrow(this::notFound);
        registrations.deleteByEventIdAndUserId(eventId, user.getId());
    }

    @Transactional(readOnly = true)
    public List<MyRegistrationDto> mine(String username) {
        return registrations.findForUser(currentUser(username).getId()).stream()
                .map(MyRegistrationDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ParticipantDto> participants(Long eventId, String username) {
        AppUser user = editor(username);
        accessible(events.findById(eventId).orElseThrow(this::notFound), user);
        return registrations.findParticipants(eventId).stream().map(ParticipantDto::from).toList();
    }

    public void cancelParticipant(Long eventId, Long userId, String username) {
        AppUser user = editor(username);
        accessible(events.findByIdForUpdate(eventId).orElseThrow(this::notFound), user);
        registrations.deleteByEventIdAndUserId(eventId, userId);
    }

    private AppUser currentUser(String username) {
        return users.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Необходимо войти"));
    }

    private AppUser editor(String username) {
        AppUser user = currentUser(username);
        if (user.getRole() != Role.ORGANIZER && user.getRole() != Role.MODERATOR && user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Нет прав на управление участниками");
        }
        return user;
    }

    private void accessible(CampusEvent event, AppUser user) {
        if (user.getRole() == Role.ORGANIZER
                && (event.getOwner() == null || !event.getOwner().getId().equals(user.getId()))) {
            throw notFound();
        }
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие не найдено");
    }
}
