package com.saarthi.saarthi_backend.repository;

import com.saarthi.saarthi_backend.constants.OrganType;
import com.saarthi.saarthi_backend.entity.Recipient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RecipientRepository extends JpaRepository<Recipient, Long> {
    Optional<Recipient> findByRecipientRefCode(String recipientRefCode);

    // Pulls active candidates awaiting this organ, prioritized by clinical urgency score descending
    @Query("SELECT r FROM Recipient r WHERE r.neededOrgan = :organType AND r.status = 'WAITING' ORDER BY r.urgencyScore DESC")
    List<Recipient> findEligibleRecipients(OrganType organType);
}