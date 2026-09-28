package com.asntechnology.budget.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;

@Getter
@Setter
public class LiquidationRequest {

    @NotNull(message = "l'engagement est obligatoire")
    private Long engagementId;

    @NotNull(message = "le montant liquide est obligatoire")
    @Positive(message = "le montant liquide doit etre positif")
    private BigDecimal montantLiquide;
}