package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
@Service

public class EncaissementService {
    private final EncaissementRepository encaissementRepository;
    private final TitreRecetteRepository titreRecetteRepository;
    public EncaissementService(EncaissementRepository encaissementRepository,
                               TitreRecetteRepository titreRecetteRepository) {
        this.encaissementRepository = encaissementRepository;
        this.titreRecetteRepository = titreRecetteRepository;
    }
    @Transactional
    public Encaissement encaisser(Long titreId, BigDecimal montant, ModePaiement
                                          modePaiement,
                                  String libelle) {
        TitreRecette titre = titreRecetteRepository.findById(titreId)
                .orElseThrow(() -> new IllegalArgumentException("Titre de recette introuvable"));
        if (titre.getStatut() == StatutTitre.ANNULE) {
            throw new IllegalStateException("Ce titre est annule, aucun encaissement possible");
        }
        BigDecimal soldeRestant = titre.getSoldeRestant();
        if (montant.compareTo(soldeRestant) > 0) {
            throw new IllegalStateException("Le montant encaisse (" + montant + ") depasse le solde restant du (" + soldeRestant + ")");
        }
        Encaissement encaissement = new Encaissement();
        encaissement.setTitreRecette(titre);
        encaissement.setMontant(montant);
        encaissement.setModePaiement(modePaiement);
        encaissement.setLibelle(libelle);
        encaissementRepository.save(encaissement);
        // ---- Mise a jour du montant regle et du statut du titre ----
        titre.setMontantRegle(titre.getMontantRegle().add(montant));
        titre.setStatut(titre.getSoldeRestant().compareTo(BigDecimal.ZERO) == 0
                ? StatutTitre.SOLDE
                : StatutTitre.PARTIELLEMENT_RECOUVRE);
        titreRecetteRepository.save(titre);
        return encaissement;
    }

}
