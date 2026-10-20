package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "liquidation")
@Getter
@Setter
@NoArgsConstructor
public class Liquidation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantLiquide;
    @Column(nullable = false)
    private LocalDate datePreparation = LocalDate.now();
    @OneToOne
    @JoinColumn(name = "engagement_depense_id", nullable = false, unique = true)
    private EngagementDepense engagementDepense;

    // ---- Attribut derive : reliquat de l'engagement restitue au disponible (jamais stocke) ----
    @Transient
    public BigDecimal getMontantDegage() {
        return engagementDepense.getMontantEngage().subtract(montantLiquide);
    }
}
