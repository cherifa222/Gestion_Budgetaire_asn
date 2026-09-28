package com.asntechnology.budget.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;

@Getter
@Setter
public class TitreRecetteRequest {

    @NotNull(message = "la ligne budgetaire est obligatoire")
    private Long ligneBudgetaireId;

    @NotNull(message = "le tiers est obligatoire")
    private Long tiersId;

    @NotNull(message = "le montant initial est obligatoire")
    @Positive(message = "le montant initial doit etre positif")
    private BigDecimal montantInitial;
}
