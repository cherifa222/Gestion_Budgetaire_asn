package com.asntechnology.budget.dto;

import com.asntechnology.budget.entity.ModePaiement;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;

@Getter
@Setter
public class EncaissementRequest {

    @NotNull(message = "le titre de recette est obligatoire")
    private Long titreId;

    @NotNull(message = "le montant est obligatoire")
    @Positive(message = "le montant doit etre positif")
    private BigDecimal montant;

    @NotNull(message = "le mode de paiement est obligatoire")
    private ModePaiement modePaiement;

    private String libelle;
}