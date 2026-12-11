package com.saarthi.saarthi_backend.entity;

import com.saarthi.saarthi_backend.constants.OfferStatus;
import com.saarthi.saarthi_backend.constants.RejectionReason;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "organ_offers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OrganOffer extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "match_result_id", nullable = false, unique = true)
    private MatchResult matchResult;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "responded_by_surgeon_id")
    private User respondedBySurgeon;

    @Column(name = "dispatched_at", nullable = false)
    private LocalDateTime dispatchedAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OfferStatus status = OfferStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "rejection_reason")
    private RejectionReason rejectionReason;

    @Column(name = "clinical_notes", length = 500)
    private String clinicalNotes;
}