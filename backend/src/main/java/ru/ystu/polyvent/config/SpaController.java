package ru.ystu.polyvent.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {
    @GetMapping({"/", "/about", "/events", "/events/{id:[0-9]+}", "/login", "/account", "/organizer", "/moderation", "/register", "/admin", "/manage/events", "/manage/events/new", "/manage/events/{id:[0-9]+}/edit"})
    public String index() {
        return "forward:/index.html";
    }
}
