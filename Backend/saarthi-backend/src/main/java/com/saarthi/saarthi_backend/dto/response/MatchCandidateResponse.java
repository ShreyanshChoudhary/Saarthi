// dto/response/MatchCandidateResponse.java
package com.saarthi.saarthi_backend.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter @Builder
public class MatchCandidateResponse {
    private int rank;
    private Long recipientId;
    private String recipientRefCode;
    private String hospitalName;
    private String hospitalCity;
    private double compositeScore;
    private double hlaMatchScore;
    private int matchedAntigensCount;
    private double distanceKm;
    private double estimatedTransitHours;
}