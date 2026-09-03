package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "engagement_depense")
@Getter
@Setter
@NoArgsConstructor
public class EngagementDepense {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantEngage;
    @Column(nullable = false)
    private LocalDate dateEngagement = LocalDate.now();
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutEngagement statut = StatutEngagement.ENGAGE;
    @ManyToOne
    @JoinColumn(name = "ligne_budgetaire_id", nullable = false)
    private LigneBudgetaire ligneBudgetaire;
    @ManyToOne
    @JoinColumn(name = "tiers_id", nullable = false)
    private Tiers tiers;
}
