package com.asntechnology.budget.service;
import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
@Service
public class AnnulationReductionTitreService {
    private final TitreRecetteRepository titreRecetteRepository;
    private final AnnulationTitreRepository annulationTitreRepository;
    private final ReductionTitreRepository reductionTitreRepository;
    public AnnulationReductionTitreService(TitreRecetteRepository titreRecetteRepository,
                                           AnnulationTitreRepository
                                                   annulationTitreRepository,
                                           ReductionTitreRepository
                                                   reductionTitreRepository) {
        this.titreRecetteRepository = titreRecetteRepository;
        this.annulationTitreRepository = annulationTitreRepository;
        this.reductionTitreRepository = reductionTitreRepository;
    }
    @Transactional
    public AnnulationTitre annuler(Long titreId, String motif) {
        TitreRecette titre = titreRecetteRepository.findById(titreId)
                .orElseThrow(() -> new IllegalArgumentException("Titre introuvable"));

        if (titre.getStatut() == StatutTitre.ANNULE) {
            throw new IllegalStateException("Ce titre de recette est deja annule");
        }

        if (titre.getMontantRegle().compareTo(BigDecimal.ZERO) > 0) {
            throw new IllegalStateException(
                    "Impossible d'annuler un titre deja partiellement ou totalement recouvre " + "(utiliser une reduction a la place)");
        }
        titre.setStatut(StatutTitre.ANNULE);
        titreRecetteRepository.save(titre);
        AnnulationTitre annulation = new AnnulationTitre();
        annulation.setTitreRecette(titre);
        annulation.setMotif(motif);
        return annulationTitreRepository.save(annulation);
    }
    @Transactional
    public ReductionTitre reduire(Long titreId, BigDecimal montantReduction, String motif)
    {
        TitreRecette titre = titreRecetteRepository.findById(titreId)
                .orElseThrow(() -> new IllegalArgumentException("Titre introuvable"));
        // ---- RG13 : la reduction ne peut jamais depasser le solde restant du ----
        BigDecimal soldeRestant = titre.getSoldeRestant();
        if (montantReduction.compareTo(soldeRestant) > 0) {
            throw new IllegalStateException("Le montant de la reduction (" +
                    montantReduction + ") depasse le solde restant du (" + soldeRestant + ")");
        }
        // ---- La reduction diminue le montant initial exigible ----
        titre.setMontantInitial(titre.getMontantInitial().subtract(montantReduction));
        titre.setStatut(titre.getSoldeRestant().compareTo(BigDecimal.ZERO) == 0
                ? StatutTitre.SOLDE
                : StatutTitre.REDUIT);
        titreRecetteRepository.save(titre);
        ReductionTitre reduction = new ReductionTitre();
        reduction.setTitreRecette(titre);
        reduction.setMontantReduction(montantReduction);
        reduction.setMotif(motif);
        return reductionTitreRepository.save(reduction);
    }
}
