package ru.ystu.polyvent.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.ystu.polyvent.events.CampusEvent;
import ru.ystu.polyvent.events.Category;
import ru.ystu.polyvent.events.CategoryRepository;
import ru.ystu.polyvent.events.EventRepository;
import ru.ystu.polyvent.events.EventStatus;

@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataInitializer implements ApplicationRunner {
    private final EventRepository events;
    private final CategoryRepository categories;
    private final Clock clock;

    public DemoDataInitializer(EventRepository events, CategoryRepository categories, Clock clock) {
        this.events = events;
        this.categories = categories;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (events.count() != 0) {
            return;
        }
        add("culture", "Кино, которое объединяет", "Посмотрим короткометражные фильмы, обсудим любимые сцены и познакомимся с теми, кто тоже любит кино. Можно прийти одному или с друзьями.", "Студенческий центр, зал 2", "Киноклуб ЯГТУ", 1, 18);
        add("science", "Идея. Код. Первый прототип.", "Открытая встреча для тех, кому интересно создавать полезные вещи. Разберём путь от идеи до первого прототипа и соберём команды по интересам. Опыт программирования не обязателен.", "Корпус Г, аудитория 201", "Проектное сообщество", 2, 17);
        add("sport", "Волейбол после пар", "Дружеская игра для студентов любого уровня подготовки. Разомнёмся, разделимся на команды и проведём вечер в движении. Возьмите спортивную форму и сменную обувь.", "Спортивный зал ЯГТУ", "Студенческий спортклуб", 3, 18);
        add("community", "Настолки и новые знакомства", "Откладываем дедлайны на пару часов и встречаемся за настольными играми. Правила объясним на месте. Выбирайте спокойные стратегии или шумные игры для большой компании.", "Студенческий центр, гостиная", "Студенческий совет", 4, 17);
        add("career", "Первое резюме без паники", "Практическая встреча о первом резюме и поиске стажировки. Обсудим, как рассказать об учебных проектах, выделить сильные стороны и подготовиться к знакомству с работодателем.", "Корпус А, аудитория 305", "Карьерное сообщество", 5, 16);
        add("volunteer", "Маленькие дела. Большая помощь.", "Знакомимся с волонтёрскими инициативами и планируем совместные добрые дела. Расскажем, как участвовать, даже если свободного времени совсем немного.", "Студенческий центр, зал 1", "Волонтёры кампуса", 6, 16);
    }

    private void add(String slug, String title, String description, String location,
                     String organizer, int daysAhead, int hour) {
        Category category = categories.findBySlug(slug).orElseThrow();
        ZoneId zone = ZoneId.of("Europe/Moscow");
        LocalDate day = LocalDate.now(clock.withZone(zone)).plusDays(daysAhead);
        events.save(new CampusEvent(title, description, location, organizer,
                day.atTime(LocalTime.of(hour, 0)).atZone(zone).toInstant(), category, EventStatus.PUBLISHED));
    }
}
