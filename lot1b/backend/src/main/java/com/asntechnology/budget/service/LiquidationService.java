package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.EngagementDepense;
import com.asntechnology.budget.entity.LigneBudgetaire;
import com.asntechnology.budget.entity.Liquidation;
import com.asntechnology.budget.entity.StatutEngagement;
import com.asntechnology.budget.repository.EngagementDepenseRepository;
import com.asntechnology.budget.repository.LigneBudgetaireRepository;
import com.asntechnology.budget.repository.LiquidationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;

@Service
public class LiquidationService {

    private final LiquidationRepository liquidationRepository;
    private final EngagementDepenseRepository engagementDepenseRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;

    public LiquidationService(LiquidationRepository liquidationRepository,
                              EngagementDepenseRepository engagementDepenseRepository,
                              LigneBudgetaireRepository ligneBudgetaireRepository) {
        this.liquidationRepository = liquidationRepository;
        this.engagementDepenseRepository = engagementDepenseRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
    }

    /**
     * Liquide un engagement. Le montant liquide ne peut pas depasser le montant engage.
     * Si la liquidation est inferieure a l'engagement, le reliquat est "degage" :
     * il est restitue au credit disponible de la ligne budgetaire.
     */
    @Transactional
    public Liquidation liquider(Long engagementId, BigDecimal montantLiquide) {
        EngagementDepense engagement = engagementDepenseRepository.findById(engagementId)
                .orElseThrow(() -> new IllegalArgumentException("Engagement introuvable"));

        if (engagement.getStatut() != StatutEngagement.ENGAGE) {
            throw new IllegalStateException("Cet engagement ne peut plus etre liquide (statut actuel : "
                    + engagement.getStatut() + ")");
        }
        if (montantLiquide.compareTo(engagement.getMontantEngage()) > 0) {
            throw new IllegalStateException("Le montant liquide (" + montantLiquide
                    + ") depasse le montant engage (" + engagement.getMontantEngage() + ")");
        }

        // ---- Degagement du reliquat : engage - liquide redevient disponible ----
        BigDecimal reliquat = engagement.getMontantEngage().subtract(montantLiquide);
        if (reliquat.signum() > 0) {
            LigneBudgetaire ligne = engagement.getLigneBudgetaire();
            ligne.setMontantConsomme(ligne.getMontantConsomme().subtract(reliquat));
            ligneBudgetaireRepository.save(ligne);
        }

        Liquidation liquidation = new Liquidation();
        liquidation.setEngagementDepense(engagement);
        liquidation.setMontantLiquide(montantLiquide);

        engagement.setStatut(StatutEngagement.LIQUIDE);
        engagementDepenseRepository.save(engagement);

        return liquidationRepository.save(liquidation);
    }
}
