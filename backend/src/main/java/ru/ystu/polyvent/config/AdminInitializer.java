package ru.ystu.polyvent.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import ru.ystu.polyvent.users.UserService;

@Component
public class AdminInitializer implements ApplicationRunner {
    private final UserService users;
    private final String password;

    public AdminInitializer(UserService users, @Value("${app.admin.password}") String password) {
        this.users = users;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!password.isBlank()) {
            users.createAdministrator(password);
        }
    }
}
