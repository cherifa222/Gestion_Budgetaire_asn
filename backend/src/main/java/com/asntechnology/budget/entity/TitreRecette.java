package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "titre_recette")
@Getter
@Setter
@NoArgsConstructor

public class TitreRecette {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private String numTitre;
    @Column(nullable = false)
    private LocalDate dateEdition = LocalDate.now();
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantInitial;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantRegle = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutTitre statut = StatutTitre.EDITE;
    @ManyToOne
    @JoinColumn(name = "ligne_budgetaire_id", nullable = false)
    private LigneBudgetaire ligneBudgetaire;
    @ManyToOne
    @JoinColumn(name = "tiers_id", nullable = false)
    private Tiers tiers;
    @ManyToOne
    @JoinColumn(name = "editeur_id", nullable = false)
    private Utilisateur editeur;
    @ManyToOne
    @JoinColumn(name = "verificateur_id")
    private Utilisateur verificateur;
    @ManyToOne
    @JoinColumn(name = "bordereau_titre_recette_id")
    private BordereauTitreRecette bordereauTitreRecette;
    @Transient
    public BigDecimal getSoldeRestant() {
        return montantInitial.subtract(montantRegle);
    }
}
