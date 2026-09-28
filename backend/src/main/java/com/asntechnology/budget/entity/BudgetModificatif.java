package com.asntechnology.budget.entity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
@Entity
@Table(name = "budget_modificatif")
@Getter
@Setter
@NoArgsConstructor
public class BudgetModificatif {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDate date = LocalDate.now();
    @Column(nullable = false)
    private String motif;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutValidation statut = StatutValidation.EN_ELABORATION;
    private String motifRejet;
    @ManyToOne
    @JoinColumn(name = "exercice_id", nullable = false)
    private ExerciceBudgetaire exercice;
    @ManyToOne
    @JoinColumn(name = "validateur_id")
    private Utilisateur validateur;
    @OneToMany(mappedBy = "budgetModificatif", cascade = CascadeType.ALL, orphanRemoval =
            true)
    private List<ImpactBudgetaire> impacts = new ArrayList<>();
}
