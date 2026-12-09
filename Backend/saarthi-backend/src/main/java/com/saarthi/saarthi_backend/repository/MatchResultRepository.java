package com.saarthi.saarthi_backend.repository;

import com.saarthi.saarthi_backend.entity.MatchResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MatchResultRepository extends JpaRepository<MatchResult, Long> {
    List<MatchResult> findByOrganIdOrderByRankPositionAsc(Long organId);
}