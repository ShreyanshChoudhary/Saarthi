package com.saarthi.saarthi_backend.repository;

import com.saarthi.saarthi_backend.constants.OfferStatus;
import com.saarthi.saarthi_backend.entity.OrganOffer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrganOfferRepository extends JpaRepository<OrganOffer, Long> {
    Optional<OrganOffer> findByMatchResultId(Long matchResultId);
    List<OrganOffer> findByStatus(OfferStatus status);

    // Queries pending offers whose response window has passed
    @Query("SELECT o FROM OrganOffer o WHERE o.status = 'PENDING' AND o.expiresAt <= :now")
    List<OrganOffer> findExpiredPendingOffers(LocalDateTime now);
}