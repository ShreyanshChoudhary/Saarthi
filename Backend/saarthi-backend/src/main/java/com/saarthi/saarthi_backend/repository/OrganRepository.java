package com.saarthi.saarthi_backend.repository;

import com.saarthi.saarthi_backend.constants.OrganStatus;
import com.saarthi.saarthi_backend.constants.OrganType;
import com.saarthi.saarthi_backend.entity.Organ;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrganRepository extends JpaRepository<Organ, Long> {
    List<Organ> findByStatus(OrganStatus status);
    List<Organ> findByOrganTypeAndStatus(OrganType organType, OrganStatus status);

    @Query("SELECT o FROM Organ o WHERE o.status = 'AVAILABLE' AND o.extractionTimestamp >= :cutoffTime")
    List<Organ> findViableOrgans(LocalDateTime cutoffTime);
}