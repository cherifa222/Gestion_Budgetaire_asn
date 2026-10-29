package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

// Modification, suppression et etat d'execution des recettes
@Service
public class GestionRecettesService {

    // Une ligne de l'etat d'execution des recettes
    public record LigneEtatRecette(String codeComplet, String libelleLigne, BigDecimal montantPrevisionnel,
                                   BigDecimal montantExigible, BigDecimal montantRecouvre,
                                   BigDecimal resteARecouvrer, double tauxRecouvrement) {}

    private final TitreRecetteRepository titreRecetteRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final TiersRepository tiersRepository;
    private final BordereauTitreRecetteRepository bordereauTitreRecetteRepository;

    public GestionRecettesService(TitreRecetteRepository titreRecetteRepository,
                                  LigneBudgetaireRepository ligneBudgetaireRepository,
                                  TiersRepository tiersRepository,
                                  BordereauTitreRecetteRepository bordereauTitreRecetteRepository) {
        this.titreRecetteRepository = titreRecetteRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.tiersRepository = tiersRepository;
        this.bordereauTitreRecetteRepository = bordereauTitreRecetteRepository;
    }

    // Seul un titre edite (pas encore enregistre) peut etre modifie ou supprime
    private TitreRecette titreEdite(Long id) {
        TitreRecette titre = titreRecetteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Titre de recette introuvable"));
        if (titre.getStatut() != StatutTitre.EDITE) {
            throw new IllegalStateException("Seul un titre edite, non enregistre, peut etre modifie ou supprime. "
                    + "Un titre enregistre s'annule ou se reduit");
        }
        return titre;
    }

    @Transactional
    public void modifierTitre(Long id, Long ligneBudgetaireId, Long tiersId, BigDecimal montantInitial) {
        TitreRecette titre = titreEdite(id);
        LigneBudgetaire ligne = ligneBudgetaireRepository.findById(ligneBudgetaireId)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
        if (!ligne.getSens().name().equals("RECETTE")) {
            throw new IllegalStateException("Un titre de recette s'impute sur une ligne de recette");
        }
        if (!ligne.getExercice().equals(titre.getLigneBudgetaire().getExercice())) {
            throw new IllegalStateException("La ligne doit appartenir au meme exercice que le titre");
        }
        Tiers tiers = tiersRepository.findById(tiersId)
                .orElseThrow(() -> new IllegalArgumentException("Tiers introuvable"));
        String role = tiers.getRole().name();
        if (!role.equals("DEBITEUR") && !role.equals("LES_DEUX")) {
            throw new IllegalStateException("Le tiers choisi n'est pas un debiteur");
        }
        if (montantInitial.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Le montant doit etre superieur a zero");
        }
        titre.setLigneBudgetaire(ligne);
        titre.setTiers(tiers);
        titre.setMontantInitial(montantInitial);
        titreRecetteRepository.save(titre);
    }

    @Transactional
    public void supprimerTitre(Long id) {
        TitreRecette titre = titreEdite(id);
        try {
            titreRecetteRepository.delete(titre);
            titreRecetteRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException(
                    "Suppression impossible : ce titre est utilise par d'autres operations");
        }
    }

    // Les titres du bordereau restent enregistres et redeviennent libres
    @Transactional
    public void supprimerBordereauTitres(Long id) {
        bordereauTitreRecetteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bordereau introuvable"));
        List<TitreRecette> rattaches = titreRecetteRepository.findAll().stream()
                .filter(t -> t.getBordereauTitreRecette() != null && id.equals(t.getBordereauTitreRecette().getId()))
                .toList();
        rattaches.forEach(t -> t.setBordereauTitreRecette(null));
        titreRecetteRepository.saveAll(rattaches);
        try {
            bordereauTitreRecetteRepository.deleteById(id);
            bordereauTitreRecetteRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException(
                    "Suppression impossible : ce bordereau est utilise par d'autres operations");
        }
    }

    // Prevu, exigible (apres reductions), recouvre et reste a recouvrer, par ligne de recette
    @Transactional(readOnly = true)
    public List<LigneEtatRecette> etatExecutionRecettes(Long exerciceId) {
        List<TitreRecette> titres = titreRecetteRepository.findAll();
        return ligneBudgetaireRepository.findByExerciceId(exerciceId).stream()
                .filter(l -> l.getSens().name().equals("RECETTE"))
                .map(l -> {
                    // On ne compte ni les titres seulement edites, ni les titres annules
                    List<TitreRecette> siens = titres.stream()
                            .filter(t -> t.getLigneBudgetaire().getId().equals(l.getId()))
                            .filter(t -> t.getStatut() != StatutTitre.EDITE && t.getStatut() != StatutTitre.ANNULE)
                            .toList();
                    BigDecimal exigible = siens.stream().map(TitreRecette::getMontantInitial)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal recouvre = siens.stream().map(TitreRecette::getMontantRegle)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    double taux = l.getMontantPrevisionnel().signum() > 0
                            ? recouvre.multiply(BigDecimal.valueOf(100))
                                      .divide(l.getMontantPrevisionnel(), 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new LigneEtatRecette(l.getCodeComplet(), l.getLibelle(), l.getMontantPrevisionnel(),
                            exigible, recouvre, exigible.subtract(recouvre), taux);
                })
                .toList();
    }
}
