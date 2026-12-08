package ru.ystu.polyvent.users;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.ystu.polyvent.auth.CurrentUser;

@Service
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final String adminUsername;

    public UserService(UserRepository users, PasswordEncoder passwords,
            @Value("${app.admin.username}") String adminUsername) {
        this.users = users;
        this.passwords = passwords;
        this.adminUsername = normalize(adminUsername);
    }

    @Transactional
    public CurrentUser register(String username, String displayName, String password) {
        String login = normalize(username);
        String name = displayName == null ? "" : displayName.strip();
        if (!login.matches("[a-z0-9_]{3,32}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Логин: от 3 до 32 латинских букв, цифр или знаков подчёркивания");
        }
        if (name.isEmpty() || name.length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Укажите имя длиной до 100 символов");
        }
        validatePassword(password);
        if (login.equals(adminUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Этот логин зарезервирован");
        }
        if (users.existsByUsername(login)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Этот логин уже занят");
        }
        try {
            AppUser user = new AppUser(login, name, passwords.encode(password), Role.STUDENT);
            return CurrentUser.from(users.saveAndFlush(user));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Этот логин уже занят");
        }
    }

    @Transactional(readOnly = true)
    public List<CurrentUser> getUsers() {
        return users.findAll(Sort.by("id")).stream().map(CurrentUser::from).toList();
    }

    @Transactional
    public CurrentUser changeRole(Long id, Role role) {
        if (role == null || role == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Выберите роль студента, организатора или модератора");
        }
        AppUser user = users.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));
        if (user.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Роль администратора нельзя изменить через этот раздел");
        }
        user.setRole(role);
        return CurrentUser.from(users.save(user));
    }

    @Transactional
    public void createAdministrator(String password) {
        AppUser existing = users.findByUsername(adminUsername).orElse(null);
        if (existing != null) {
            if (existing.getRole() != Role.ADMIN) {
                throw new IllegalStateException("Логин администратора уже занят обычным пользователем");
            }
            return;
        }
        if (!adminUsername.matches("[a-z0-9_]{3,32}")) {
            throw new IllegalStateException("Некорректный логин администратора");
        }
        validatePassword(password);
        users.save(new AppUser(adminUsername, "Администратор", passwords.encode(password), Role.ADMIN));
    }

    private static String normalize(String username) {
        return username == null ? "" : username.strip().toLowerCase(Locale.ROOT);
    }

    private static void validatePassword(String password) {
        if (password == null || password.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Пароль должен содержать не меньше 8 символов");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Пароль слишком длинный. Сократите его");
        }
    }
}
