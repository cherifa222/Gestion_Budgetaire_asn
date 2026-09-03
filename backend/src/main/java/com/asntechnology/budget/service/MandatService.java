package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service
public class MandatService {
    private final MandatRepository mandatRepository;
    private final LiquidationRepository liquidationRepository;
    private final UtilisateurRepository utilisateurRepository;
    public MandatService(MandatRepository mandatRepository, LiquidationRepository
                                 liquidationRepository,
                         UtilisateurRepository utilisateurRepository) {
        this.mandatRepository = mandatRepository;
        this.liquidationRepository = liquidationRepository;
        this.utilisateurRepository = utilisateurRepository;
    }
    @Transactional
    public Mandat emettre(Long liquidationId) {
        Liquidation liquidation = liquidationRepository.findById(liquidationId)
                .orElseThrow(() -> new IllegalArgumentException("Liquidation introuvable"));
                        EngagementDepense engagement = liquidation.getEngagementDepense();
        Mandat mandat = new Mandat();
        mandat.setLiquidation(liquidation);
        mandat.setMontant(liquidation.getMontantLiquide());
        mandat.setLigneBudgetaire(engagement.getLigneBudgetaire());
        mandat.setTiers(engagement.getTiers());
        mandat.setStatut(StatutMandat.EMIS);
        return mandatRepository.save(mandat);
    }
    @Transactional
    public Mandat signer(Long mandatId, String loginSignataire) {
        Mandat mandat = mandatRepository.findById(mandatId)
                .orElseThrow(() -> new IllegalArgumentException("Mandat introuvable"));
        if (mandat.getStatut() != StatutMandat.EMIS) {
            throw new IllegalStateException("Ce mandat ne peut pas etre signe (statut actuel : " + mandat.getStatut() + ")");
        }
        Utilisateur signataire = utilisateurRepository.findByLogin(loginSignataire)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
                        mandat.setStatut(StatutMandat.SIGNE);
        mandat.setSignataire(signataire);
        return mandatRepository.save(mandat);
    }
    public List<Mandat> listerEnAttenteDeSignature() {
        return mandatRepository.findByStatut(StatutMandat.EMIS);
    }
    public Mandat obtenirParId(Long id) {
        return mandatRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Mandat introuvable"));
    }
}
