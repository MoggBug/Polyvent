package ru.ystu.polyvent.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {
    @GetMapping({"/", "/about"})
    public String index() {
        return "forward:/index.html";
    }
}
