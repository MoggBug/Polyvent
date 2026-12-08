package ru.ystu.polyvent.events;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@Service
@Transactional
public class EventManagementService {
    private final EventRepository events;
    private final CategoryRepository categories;
    private final UserRepository users;
    private final EventPhotoRepository photos;
    private final PhotoReader photoReader;
    private final Clock clock;

    public EventManagementService(EventRepository events, CategoryRepository categories, UserRepository users,
            EventPhotoRepository photos, PhotoReader photoReader, Clock clock) {
        this.events = events;
        this.categories = categories;
        this.users = users;
        this.photos = photos;
        this.photoReader = photoReader;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ManagedEventDto> list(String username) {
        AppUser user = editor(username);
        return (isManager(user) ? events.findAllByOrderByStartsAtDescIdDesc()
                : events.findByOwnerIdOrderByStartsAtDescIdDesc(user.getId()))
                .stream().map(ManagedEventDto::from).toList();
    }

    @Transactional(readOnly = true)
    public ManagedEventDto find(Long id, String username) {
        return ManagedEventDto.from(accessible(id, editor(username)));
    }

    public ManagedEventDto save(Long id, EventRequest request, MultipartFile photo, String username) {
        AppUser user = editor(username);
        CampusEvent event = id == null ? new CampusEvent() : accessible(id, user);
        if (id != null) {
            checkVersion(event, request.version());
            if (!isManager(user) && event.getStatus() == EventStatus.PENDING) {
                throw conflict("Событие на модерации. Дождитесь решения");
            }
        }
        String title = text(request.title(), 255, "Укажите название до 255 символов");
        String description = text(request.description(), 10000, "Укажите описание до 10000 символов");
        String location = text(request.location(), 255, "Укажите место до 255 символов");
        String organizer = text(request.organizerName(), 255, "Укажите организатора до 255 символов");
        String socialPostUrl = socialPostUrl(request.socialPostUrl());
        if (request.startsAt() == null || !request.startsAt().isAfter(clock.instant())
                || request.startsAt().isAfter(clock.instant().plusSeconds(5L * 366 * 24 * 60 * 60))) {
            throw badRequest("Выберите будущую дату в пределах пяти лет");
        }
        Category category = request.categoryId() == null ? null : categories.findById(request.categoryId()).orElse(null);
        if (category == null) {
            throw badRequest("Выберите категорию");
        }
        EventPhoto image = photo == null ? null : photoReader.read(id, photo);
        event.update(title, description, location, organizer, request.startsAt(), category);
        event.setSocialPostUrl(socialPostUrl);
        if (id == null) {
            event.setOwner(user);
            event.changeStatus(EventStatus.DRAFT, null);
        } else if (!isManager(user)) {
            event.changeStatus(EventStatus.DRAFT, null);
        }
        if (image != null) {
            event.setPhotoVersion(UUID.randomUUID());
        } else if (request.removePhoto()) {
            event.setPhotoVersion(null);
        }
        events.saveAndFlush(event);
        if (image != null) {
            photos.save(new EventPhoto(event.getId(), image.getContentType(), image.getData()));
        } else if (request.removePhoto()) {
            photos.deleteById(event.getId());
        }
        return ManagedEventDto.from(event);
    }

    public void delete(Long id, Long version, String username) {
        CampusEvent event = accessible(id, editor(username));
        checkVersion(event, version);
        events.delete(event);
        events.flush();
    }

    public ManagedEventDto changeStatus(Long id, EventStatus status, String note, Long version, String username) {
        AppUser user = editor(username);
        CampusEvent event = accessible(id, user);
        checkVersion(event, version);
        if (status == null || status == event.getStatus()) {
            throw conflict("Статус уже изменён. Обновите список");
        }
        if (status == EventStatus.PENDING) {
            if (event.getStatus() != EventStatus.DRAFT && event.getStatus() != EventStatus.REJECTED) {
                throw conflict("На модерацию можно отправить черновик или отклонённое событие");
            }
        } else {
            if (!isManager(user)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Публикация доступна модератору и администратору");
            }
            if (status == EventStatus.REJECTED) {
                if (event.getStatus() != EventStatus.PENDING) {
                    throw conflict("Отклонить можно только заявку на модерации");
                }
                note = text(note, 1000, "Укажите причину отклонения до 1000 символов");
            }
        }
        if ((status == EventStatus.PENDING || status == EventStatus.PUBLISHED)
                && !event.getStartsAt().isAfter(clock.instant())) {
            throw badRequest("Обновите дату: мероприятие уже началось");
        }
        event.changeStatus(status, status == EventStatus.REJECTED ? note : null);
        events.flush();
        return ManagedEventDto.from(event);
    }

    @Transactional(readOnly = true)
    public EventPhoto photo(Long id, String username) {
        CampusEvent event = events.findById(id).orElseThrow(this::notFound);
        if (event.getStatus() != EventStatus.PUBLISHED) {
            AppUser user = username == null ? null : users.findByUsername(username).orElse(null);
            if (user == null || (!isManager(user) && (user.getRole() != Role.ORGANIZER || !owns(event, user)))) {
                throw notFound();
            }
        }
        return photos.findById(id).orElseThrow(this::notFound);
    }

    private AppUser editor(String username) {
        AppUser user = users.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (!isManager(user) && user.getRole() != Role.ORGANIZER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Нет прав на управление мероприятиями");
        }
        return user;
    }

    private CampusEvent accessible(Long id, AppUser user) {
        CampusEvent event = events.findById(id).orElseThrow(this::notFound);
        if (!isManager(user) && !owns(event, user)) {
            throw notFound();
        }
        return event;
    }

    private boolean owns(CampusEvent event, AppUser user) {
        return event.getOwner() != null && event.getOwner().getId().equals(user.getId());
    }

    private boolean isManager(AppUser user) {
        return user.getRole() == Role.ADMIN || user.getRole() == Role.MODERATOR;
    }

    private void checkVersion(CampusEvent event, Long version) {
        if (version == null || event.getVersion() != version) {
            throw conflict("Событие изменилось. Обновите страницу перед сохранением");
        }
    }

    private String text(String value, int maximum, String message) {
        if (value == null || value.isBlank() || value.strip().length() > maximum) {
            throw badRequest(message);
        }
        return value.strip();
    }

    private String socialPostUrl(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String url = value.strip();
        if (url.length() <= 2048) {
            try {
                URI uri = new URI(url);
                if (("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))
                        && uri.getHost() != null && uri.getRawUserInfo() == null) {
                    return url;
                }
            } catch (URISyntaxException ignored) {
                // Invalid URLs are reported with the same message as unsupported schemes.
            }
        }
        throw badRequest("Укажите ссылку на пост в формате http:// или https:// длиной до 2048 символов");
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие или фотография не найдены");
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
