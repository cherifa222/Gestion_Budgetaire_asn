package com.asntechnology.budget.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class ExerciceRequest {
    @NotNull(message = "l'annee est obligatoire")
    @Min(value = 2000, message = "l'annee doit etre superieure ou egale a 2000")
    private Integer annee;

    // Facultatives : par defaut 1er janvier et 31 decembre de l'annee
    private LocalDate dateDebut;
    private LocalDate dateFin;
}
