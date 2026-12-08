package ru.ystu.polyvent.events;

import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EventController {
    private final EventService eventService;
    private final CategoryRepository categoryRepository;

    public EventController(EventService eventService, CategoryRepository categoryRepository) {
        this.eventService = eventService;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/api/events")
    public List<EventDto> events(@RequestParam(required = false) String category,
                                 @RequestParam(required = false)
                                 @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return eventService.findEvents(category, date);
    }

    @GetMapping("/api/events/{id}")
    public EventDto event(@PathVariable Long id) {
        return eventService.findEvent(id);
    }

    @GetMapping("/api/categories")
    public List<CategoryDto> categories() {
        return categoryRepository.findAllByOrderByIdAsc().stream().map(CategoryDto::from).toList();
    }
}
