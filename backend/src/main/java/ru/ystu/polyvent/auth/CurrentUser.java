package ru.ystu.polyvent.auth;

import ru.ystu.polyvent.users.AppUser;
import ru.ystu.polyvent.users.Role;

public record CurrentUser(Long id, String username, String displayName, Role role) {
    public static CurrentUser from(AppUser user) {
        return new CurrentUser(user.getId(), user.getUsername(), user.getDisplayName(), user.getRole());
    }
}
