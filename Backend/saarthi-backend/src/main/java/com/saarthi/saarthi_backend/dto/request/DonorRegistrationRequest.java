// dto/request/DonorRegistrationRequest.java
package com.saarthi.saarthi_backend.dto.request;

import com.saarthi.saarthi_backend.constants.BloodGroup;
import com.saarthi.saarthi_backend.constants.OrganType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter @Setter
public class DonorRegistrationRequest {
    @NotNull(message = "Donor age is required")
    private Integer age;

    @NotNull(message = "Blood group is required")
    private BloodGroup bloodGroup;

    @NotBlank(message = "HLA typing markers are required (e.g. A2,A24,B35,B44,DR4,DR11)")
    private String hlaMarkers;

    private boolean serologyCleared;

    @NotNull(message = "Hospital ID is required")
    private Long sourceHospitalId;

    @NotNull(message = "At least one harvestable organ must be specified")
    private List<OrganType> organsToDonate;
}