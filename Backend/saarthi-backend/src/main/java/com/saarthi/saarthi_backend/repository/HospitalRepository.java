package com.saarthi.saarthi_backend.repository;

import com.saarthi.saarthi_backend.entity.Hospital;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HospitalRepository extends JpaRepository<Hospital, Long> {
    Optional<Hospital> findByNottoLicenseNumber(String nottoLicenseNumber);
    List<Hospital> findByActiveTrue();
    List<Hospital> findByCityIgnoreCaseAndActiveTrue(String city);
}