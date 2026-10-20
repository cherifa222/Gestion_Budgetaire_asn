package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Entity
@Table(name = "exercice_budgetaire")
@Getter
@Setter
@NoArgsConstructor
public class ExerciceBudgetaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long numExercice;

    @Column(nullable = false, unique = true)
    private Integer annee;

    private LocalDate dateDebut;

    private LocalDate dateFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutExercice statut = StatutExercice.EN_PREPARATION;

    // Renseigne quand le DG rejette le budget soumis
    private String motifRejet;

    // Renseignes quand le DG valide le budget
    @ManyToOne
    @JoinColumn(name = "validateur_id")
    private Utilisateur validateur;

    private LocalDate dateValidation;

    @PrePersist
    public void avantEnregistrement() {
        if (statut == null) {
            statut = StatutExercice.EN_PREPARATION;
        }
    }
}
