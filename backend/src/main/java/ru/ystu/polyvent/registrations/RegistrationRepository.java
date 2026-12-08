package ru.ystu.polyvent.registrations;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RegistrationRepository extends JpaRepository<EventRegistration, Long> {
    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    long countByEventId(Long eventId);

    void deleteByEventIdAndUserId(Long eventId, Long userId);

    @Query("""
            select registration from EventRegistration registration
            join fetch registration.event event
            join fetch event.category
            where registration.user.id = :userId
            order by event.startsAt, event.id
            """)
    List<EventRegistration> findForUser(Long userId);

    @Query("""
            select registration from EventRegistration registration
            join fetch registration.user
            where registration.event.id = :eventId
            order by registration.registeredAt, registration.id
            """)
    List<EventRegistration> findParticipants(Long eventId);
}
