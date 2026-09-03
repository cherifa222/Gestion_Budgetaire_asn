package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class AnnulationMandatService {
    private final MandatRepository mandatRepository;
    private final BAnnulationMandatRepository bAnnulationMandatRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    public AnnulationMandatService(MandatRepository mandatRepository,
                                   BAnnulationMandatRepository
                                           bAnnulationMandatRepository,
                                   LigneBudgetaireRepository ligneBudgetaireRepository) {
        this.mandatRepository = mandatRepository;
        this.bAnnulationMandatRepository = bAnnulationMandatRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
    }
    @Transactional
    public BAnnulationMandat annuler(Long mandatId, String motif) {
        Mandat mandat = mandatRepository.findById(mandatId)
                .orElseThrow(() -> new IllegalArgumentException("Mandat introuvable"));
        if (mandat.getStatut() == StatutMandat.ANNULE) {
            throw new IllegalStateException("Ce mandat est deja annule");
        }
        // ---- RG10 : restitution du credit sur la ligne budgetaire ----
        LigneBudgetaire ligne = mandat.getLigneBudgetaire();

        ligne.setMontantConsomme(ligne.getMontantConsomme().subtract(mandat.getMontant()));
        ligneBudgetaireRepository.save(ligne);
        // ---- Mise a jour du statut du mandat ----
        mandat.setStatut(StatutMandat.ANNULE);
        mandatRepository.save(mandat);
        // ---- Tracabilite de l'annulation ----
        BAnnulationMandat annulation = new BAnnulationMandat();
        annulation.setMandat(mandat);
        annulation.setMotif(motif);
        annulation.setLibelle("Annulation mandat n" + mandat.getId());
        return bAnnulationMandatRepository.save(annulation);
    }

}
