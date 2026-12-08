package ru.ystu.polyvent.events;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface EventRepository extends JpaRepository<CampusEvent, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select event from CampusEvent event where event.id = :id")
    Optional<CampusEvent> findByIdForUpdate(Long id);

    @EntityGraph(attributePaths = "category")
    @Query("""
            select event from CampusEvent event
            where event.status = :status
              and event.startsAt >= :from
              and event.startsAt < :until
              and (:category = '' or event.category.slug = :category)
            order by event.startsAt, event.id
            """)
    List<CampusEvent> findPublishedEvents(EventStatus status, Instant from, Instant until, String category);

    @EntityGraph(attributePaths = "category")
    Optional<CampusEvent> findByIdAndStatus(Long id, EventStatus status);

    @EntityGraph(attributePaths = {"category", "owner"})
    List<CampusEvent> findAllByOrderByStartsAtDescIdDesc();

    @EntityGraph(attributePaths = {"category", "owner"})
    List<CampusEvent> findByOwnerIdOrderByStartsAtDescIdDesc(Long ownerId);
}
