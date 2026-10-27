package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "mandat")
@Getter
@Setter
@NoArgsConstructor
public class Mandat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montant;
    @Column(nullable = false)
    private LocalDate dateEmission = LocalDate.now();
    @Column(length = 255)
    private String objet;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutMandat statut = StatutMandat.EMIS;
    @OneToOne
    @JoinColumn(name = "liquidation_id", nullable = false, unique = true)
    private Liquidation liquidation;
    @ManyToOne
    @JoinColumn(name = "ligne_budgetaire_id", nullable = false)
    private LigneBudgetaire ligneBudgetaire;
    @ManyToOne
    @JoinColumn(name = "tiers_id", nullable = false)
    private Tiers tiers;
    // Rempli seulement au moment de la signature (Jour 8, etape 8)
    @ManyToOne
    @JoinColumn(name = "signataire_id")
    private Utilisateur signataire;
    // Rempli seulement lors du regroupement en bordereau (Jour 9)
    @ManyToOne
    @JoinColumn(name = "bordereau_mandat_id")
    private BordereauMandat bordereauMandat;
}
