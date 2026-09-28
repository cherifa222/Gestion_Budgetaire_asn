package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
@Entity
@Table(name = "impact_budgetaire")
@Getter
@Setter
@NoArgsConstructor
public class ImpactBudgetaire {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantAjustement;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SensAjustement sens;
    @ManyToOne
    @JoinColumn(name = "budget_modificatif_id", nullable = false)
    @JsonIgnore
    private BudgetModificatif budgetModificatif;
    @ManyToOne
    @JoinColumn(name = "ligne_budgetaire_id", nullable = false)
    private LigneBudgetaire ligneBudgetaire;

}
