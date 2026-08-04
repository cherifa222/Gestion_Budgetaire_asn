package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;

@Entity
@Table(name = "exercice_budgetaire")
// annotations lombok pour generer automatiquement les getters, setters et les constructeurs
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class ExerciceBudgetaire {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long NumExercice;

    @Column(nullable = false, unique = true)
    private Integer annee;

    private LocalDate dateDebut;

    private LocalDate dateFin;

    @Enumerated(EnumType.STRING)
    private StatutExercice statut = StatutExercice.EN_PREPARATION;
}
