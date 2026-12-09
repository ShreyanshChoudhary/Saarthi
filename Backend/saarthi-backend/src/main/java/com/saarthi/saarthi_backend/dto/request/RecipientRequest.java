// dto/request/RecipientRequest.java
package com.saarthi.saarthi_backend.dto.request;

import com.saarthi.saarthi_backend.constants.BloodGroup;
import com.saarthi.saarthi_backend.constants.OrganType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class RecipientRequest {
    @NotNull(message = "Recipient age is required")
    private Integer age;

    @NotNull(message = "Needed organ must be specified")
    private OrganType neededOrgan;

    @NotNull(message = "Blood group is required")
    private BloodGroup bloodGroup;

    @NotBlank(message = "HLA typing markers are required")
    private String hlaMarkers;

    @NotNull(message = "Clinical urgency score is required")
    private Double urgencyScore;

    @NotNull(message = "Registered hospital ID is required")
    private Long registeredHospitalId;
}