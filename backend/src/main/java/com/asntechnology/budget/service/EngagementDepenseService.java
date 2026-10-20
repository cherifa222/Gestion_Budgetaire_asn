package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.exception.CreditInsuffisantException;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
@Service
public class EngagementDepenseService {
    private final EngagementDepenseRepository engagementRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final TiersRepository tiersRepository;
    public EngagementDepenseService(EngagementDepenseRepository engagementRepository,
                                    LigneBudgetaireRepository ligneBudgetaireRepository,
                                    TiersRepository tiersRepository) {
        this.engagementRepository = engagementRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.tiersRepository = tiersRepository;
    }
    @Transactional
    public EngagementDepense engager(Long ligneBudgetaireId, Long tiersId, BigDecimal
            montant) {
        LigneBudgetaire ligne = ligneBudgetaireRepository.findById(ligneBudgetaireId).orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
        Tiers tiers = tiersRepository.findById(tiersId).orElseThrow(() -> new IllegalArgumentException("Tiers introuvable"));
        RegleExecution.exigerSens(ligne, SensLigne.DEPENSE, "un engagement de depense");
        RegleExecution.exigerExerciceExecutoire(ligne);

        BigDecimal disponible = ligne.getMontantDisponible();
        if (montant.compareTo(disponible) > 0) {
            throw new CreditInsuffisantException(
                    "Credit insuffisant sur la ligne '" + ligne.getLibelle() + "' : disponible "
                    + disponible + ", montant demande " + montant);
        }
        // ---- Creation de l'engagement ----
        EngagementDepense engagement = new EngagementDepense();
        engagement.setLigneBudgetaire(ligne);
        engagement.setTiers(tiers);
        engagement.setMontantEngage(montant);
        engagement.setStatut(StatutEngagement.ENGAGE);
        // ---- Mise a jour du montant consomme de la ligne ----
        ligne.setMontantConsomme(ligne.getMontantConsomme().add(montant));
        ligneBudgetaireRepository.save(ligne);
        return engagementRepository.save(engagement);
    }
    public List<EngagementDepense> listerParLigne(Long ligneBudgetaireId) {
        return engagementRepository.findByLigneBudgetaire_Id(ligneBudgetaireId);
    }
    public EngagementDepense obtenirParId(Long id) {
        return engagementRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Engagement introuvable"));
    }


}
