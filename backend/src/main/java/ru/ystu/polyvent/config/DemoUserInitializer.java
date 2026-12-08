package ru.ystu.polyvent.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;
import ru.ystu.polyvent.users.UserRepository;

@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoUserInitializer implements ApplicationRunner {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final String studentPassword;
    private final String organizerPassword;
    private final String moderatorPassword;

    public DemoUserInitializer(UserRepository users, PasswordEncoder passwords,
            @Value("${app.demo-users.student-password}") String studentPassword,
            @Value("${app.demo-users.organizer-password}") String organizerPassword,
            @Value("${app.demo-users.moderator-password}") String moderatorPassword) {
        this.users = users;
        this.passwords = passwords;
        this.studentPassword = studentPassword;
        this.organizerPassword = organizerPassword;
        this.moderatorPassword = moderatorPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        add("student", "Студент кампуса", studentPassword, Role.STUDENT);
        add("organizer", "Организатор кампуса", organizerPassword, Role.ORGANIZER);
        add("moderator", "Модератор кампуса", moderatorPassword, Role.MODERATOR);
    }

    private void add(String username, String displayName, String password, Role role) {
        if (!users.existsByUsername(username)) {
            users.save(new AppUser(username, displayName, passwords.encode(password), role));
        }
    }
}
