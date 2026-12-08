package ru.ystu.polyvent.events;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<CampusEvent, Long> {
}
