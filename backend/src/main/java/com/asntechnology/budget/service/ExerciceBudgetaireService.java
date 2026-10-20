package com.asntechnology.budget.service;

import com.asntechnology.budget.dto.ExerciceRequest;
import com.asntechnology.budget.entity.ExerciceBudgetaire;
import com.asntechnology.budget.entity.StatutExercice;
import com.asntechnology.budget.entity.StatutMandat;
import com.asntechnology.budget.entity.Utilisateur;
import com.asntechnology.budget.repository.ExerciceBudgetaireRepository;
import com.asntechnology.budget.repository.LigneBudgetaireRepository;
import com.asntechnology.budget.repository.MandatRepository;
import com.asntechnology.budget.repository.UtilisateurRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Gere le cycle de vie d'un exercice. L'ancien "avant-projet" est fusionne ici :
 * l'exercice est elabore (EN_PREPARATION), soumis, puis valide ou rejete par le DG (RG21).
 */
@Service
public class ExerciceBudgetaireService {

    private final ExerciceBudgetaireRepository exerciceRepository;
    private final LigneBudgetaireRepository ligneRepository;
    private final MandatRepository mandatRepository;
    private final UtilisateurRepository utilisateurRepository;

    public ExerciceBudgetaireService(ExerciceBudgetaireRepository exerciceRepository,
                                     LigneBudgetaireRepository ligneRepository,
                                     MandatRepository mandatRepository,
                                     UtilisateurRepository utilisateurRepository) {
        this.exerciceRepository = exerciceRepository;
        this.ligneRepository = ligneRepository;
        this.mandatRepository = mandatRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    @Transactional
    public ExerciceBudgetaire creer(ExerciceRequest request) {
        if (exerciceRepository.existsByAnnee(request.getAnnee())) {
            throw new IllegalStateException("Un exercice existe deja pour l'annee " + request.getAnnee());
        }
        LocalDate debut = request.getDateDebut() != null
                ? request.getDateDebut() : LocalDate.of(request.getAnnee(), 1, 1);
        LocalDate fin = request.getDateFin() != null
                ? request.getDateFin() : LocalDate.of(request.getAnnee(), 12, 31);
        if (fin.isBefore(debut)) {
            throw new IllegalStateException("La date de fin ne peut pas preceder la date de debut");
        }
        ExerciceBudgetaire exercice = new ExerciceBudgetaire();
        exercice.setAnnee(request.getAnnee());
        exercice.setDateDebut(debut);
        exercice.setDateFin(fin);
        exercice.setStatut(StatutExercice.EN_PREPARATION);
        return exerciceRepository.save(exercice);
    }

    public List<ExerciceBudgetaire> lister() {
        return exerciceRepository.findAll(Sort.by(Sort.Direction.DESC, "annee"));
    }

    public ExerciceBudgetaire obtenirParId(Long id) {
        return exerciceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Exercice introuvable"));
    }

    /** Le Service Financier soumet le budget elabore (ou corrige apres un rejet) au DG. */
    @Transactional
    public ExerciceBudgetaire soumettre(Long id) {
        ExerciceBudgetaire exercice = obtenirParId(id);
        if (exercice.getStatut() != StatutExercice.EN_PREPARATION
                && exercice.getStatut() != StatutExercice.REJETE) {
            throw new IllegalStateException(
                    "Seul un exercice EN_PREPARATION ou REJETE peut etre soumis (statut actuel : "
                            + exercice.getStatut() + ")");
        }
        if (ligneRepository.compterParExercice(id) == 0) {
            throw new IllegalStateException(
                    "Impossible de soumettre un budget sans aucune ligne budgetaire");
        }
        exercice.setStatut(StatutExercice.SOUMIS);
        return exerciceRepository.save(exercice);
    }

    /** Le DG valide : l'exercice devient executoire. */
    @Transactional
    public ExerciceBudgetaire valider(Long id, String loginValidateur) {
        ExerciceBudgetaire exercice = obtenirParId(id);
        verifierSoumis(exercice);
        Utilisateur validateur = utilisateurRepository.findByLogin(loginValidateur)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
        exercice.setStatut(StatutExercice.VALIDE);
        exercice.setValidateur(validateur);
        exercice.setDateValidation(LocalDate.now());
        return exerciceRepository.save(exercice);
    }

    /** Le DG rejette avec un motif obligatoire ; le Service Financier corrige puis re-soumet. */
    @Transactional
    public ExerciceBudgetaire rejeter(Long id, String motif) {
        ExerciceBudgetaire exercice = obtenirParId(id);
        verifierSoumis(exercice);
        if (motif == null || motif.isBlank()) {
            throw new IllegalStateException("Le motif de rejet est obligatoire");
        }
        exercice.setStatut(StatutExercice.REJETE);
        exercice.setMotifRejet(motif);
        return exerciceRepository.save(exercice);
    }

    /** Cloture : possible uniquement sur un exercice valide, sans mandat en attente de signature. */
    @Transactional
    public ExerciceBudgetaire cloturer(Long id) {
        ExerciceBudgetaire exercice = obtenirParId(id);
        if (exercice.getStatut() != StatutExercice.VALIDE) {
            throw new IllegalStateException(
                    "Seul un exercice VALIDE peut etre cloture (statut actuel : " + exercice.getStatut() + ")");
        }
        long mandatsEnAttente = mandatRepository.compterParStatutEtExercice(StatutMandat.EMIS, id);
        if (mandatsEnAttente > 0) {
            throw new IllegalStateException("Cloture impossible : " + mandatsEnAttente
                    + " mandat(s) emis restent a signer");
        }
        exercice.setStatut(StatutExercice.CLOTURE);
        return exerciceRepository.save(exercice);
    }

    private void verifierSoumis(ExerciceBudgetaire exercice) {
        if (exercice.getStatut() != StatutExercice.SOUMIS) {
            throw new IllegalStateException(
                    "Seul un exercice SOUMIS peut etre valide ou rejete (statut actuel : "
                            + exercice.getStatut() + ")");
        }
    }
}
