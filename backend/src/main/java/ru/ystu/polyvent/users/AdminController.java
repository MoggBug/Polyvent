package ru.ystu.polyvent.users;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.ystu.polyvent.auth.CurrentUser;

@RestController
@RequestMapping("/api/admin/users")
public class AdminController {
    private final UserService users;

    public AdminController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public List<CurrentUser> getUsers() {
        return users.getUsers();
    }

    @PutMapping("/{id}/role")
    public CurrentUser changeRole(@PathVariable Long id, @RequestBody RoleRequest request) {
        return users.changeRole(id, request.role());
    }

    public record RoleRequest(Role role) {
    }
}
