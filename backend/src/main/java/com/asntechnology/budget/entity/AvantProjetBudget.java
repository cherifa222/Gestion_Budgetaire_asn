package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
@Entity
@Table(name = "avant_projet_budget")
@Getter
@Setter
@NoArgsConstructor
public class AvantProjetBudget {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDate dateElaboration = LocalDate.now();
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutValidation statut = StatutValidation.EN_ELABORATION;
    private String motifRejet;
    @ManyToOne
    @JoinColumn(name = "exercice_id", nullable = false, unique = true)
    private ExerciceBudgetaire exercice;
    @ManyToOne
    @JoinColumn(name = "validateur_id")
    private Utilisateur validateur;
}
