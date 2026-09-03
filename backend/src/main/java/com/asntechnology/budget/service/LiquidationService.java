package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.EngagementDepense;
import com.asntechnology.budget.entity.Liquidation;
import com.asntechnology.budget.entity.StatutEngagement;
import com.asntechnology.budget.repository.EngagementDepenseRepository;
import com.asntechnology.budget.repository.LiquidationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
@Service

public class LiquidationService {
    private final LiquidationRepository liquidationRepository;
    private final EngagementDepenseRepository engagementDepenseRepository;
    public LiquidationService(LiquidationRepository liquidationRepository,
                              EngagementDepenseRepository engagementDepenseRepository) {
        this.liquidationRepository = liquidationRepository;
        this.engagementDepenseRepository = engagementDepenseRepository;
    }
    @Transactional
    public Liquidation liquider(Long engagementId, BigDecimal montantLiquide) {
        EngagementDepense engagement = engagementDepenseRepository.findById(engagementId)
                .orElseThrow(() -> new IllegalArgumentException("Engagement introuvable"));
        if (engagement.getStatut() != StatutEngagement.ENGAGE) {
            throw new IllegalStateException("Cet engagement ne peut plus etre liquide (statut actuel : " + engagement.getStatut() + ")");
        }
        Liquidation liquidation = new Liquidation();
        liquidation.setEngagementDepense(engagement);
        liquidation.setMontantLiquide(montantLiquide);
        engagement.setStatut(StatutEngagement.LIQUIDE);
        engagementDepenseRepository.save(engagement);
        return liquidationRepository.save(liquidation);
    }

}
