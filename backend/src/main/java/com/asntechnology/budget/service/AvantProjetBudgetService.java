package com.asntechnology.budget.service;
import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class AvantProjetBudgetService {
    private final AvantProjetBudgetRepository avantProjetBudgetRepository;
    private final ExerciceBudgetaireRepository exerciceBudgetaireRepository;
    private final UtilisateurRepository utilisateurRepository;
    public AvantProjetBudgetService(AvantProjetBudgetRepository
                                            avantProjetBudgetRepository,
                                    ExerciceBudgetaireRepository
                                            exerciceBudgetaireRepository,
                                    UtilisateurRepository utilisateurRepository) {
        this.avantProjetBudgetRepository = avantProjetBudgetRepository;
        this.exerciceBudgetaireRepository = exerciceBudgetaireRepository;
        this.utilisateurRepository = utilisateurRepository;
    }
    @Transactional
    public AvantProjetBudget elaborer(Long exerciceId) {
        if (avantProjetBudgetRepository.findByExerciceId(exerciceId).isPresent()) {
            throw new IllegalStateException("Un avant-projet existe deja pour cet exercice");
        }
        ExerciceBudgetaire exercice = exerciceBudgetaireRepository.findById(exerciceId)
                .orElseThrow(() -> new IllegalArgumentException("Exercice introuvable"));
        AvantProjetBudget avantProjet = new AvantProjetBudget();
        avantProjet.setExercice(exercice);
        avantProjet.setStatut(StatutValidation.EN_ELABORATION);
        avantProjet.setDateElaboration(LocalDate.now());
        return avantProjetBudgetRepository.save(avantProjet);
    }
    @Transactional
    public AvantProjetBudget soumettre(Long id) {
        AvantProjetBudget avantProjet = obtenirParId(id);
        avantProjet.setStatut(StatutValidation.SOUMIS);
        return avantProjetBudgetRepository.save(avantProjet);
    }
    @Transactional
    public AvantProjetBudget valider(Long id, String loginValidateur) {
        AvantProjetBudget avantProjet = obtenirParId(id);
        verifierSoumis(avantProjet);
        Utilisateur validateur = utilisateurRepository.findByLogin(loginValidateur)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
                        avantProjet.setStatut(StatutValidation.VALIDE);
        avantProjet.setValidateur(validateur);
        avantProjetBudgetRepository.save(avantProjet);
        // L'exercice devient executoire une fois l'avant-projet valide
        ExerciceBudgetaire exercice = avantProjet.getExercice();
        exercice.setStatut(StatutExercice.VALIDE);
        exerciceBudgetaireRepository.save(exercice);
        return avantProjet;
    }
    @Transactional
    public AvantProjetBudget rejeter(Long id, String motif) {
        AvantProjetBudget avantProjet = obtenirParId(id);
        verifierSoumis(avantProjet);
        avantProjet.setStatut(StatutValidation.REJETE);
        avantProjet.setMotifRejet(motif);
        return avantProjetBudgetRepository.save(avantProjet);
    }
    private void verifierSoumis(AvantProjetBudget avantProjet) {
        if (avantProjet.getStatut() != StatutValidation.SOUMIS) {
            throw new IllegalStateException(
                    "Seul un avant-projet SOUMIS peut etre valide ou rejete (statut actuel: " + avantProjet.getStatut() + ")");
        }
    }
    public AvantProjetBudget obtenirParId(Long id) {
        return avantProjetBudgetRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Avant-projet introuvable"));
    }
}
