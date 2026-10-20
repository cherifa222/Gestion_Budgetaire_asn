package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.List;

@Service
public class LigneBudgetaireService {

    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final ParagrapheRepository paragrapheRepository;
    private final ExerciceBudgetaireRepository exerciceBudgetaireRepository;

    public LigneBudgetaireService(LigneBudgetaireRepository ligneBudgetaireRepository,
                                  ParagrapheRepository paragrapheRepository,
                                  ExerciceBudgetaireRepository exerciceBudgetaireRepository) {
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.paragrapheRepository = paragrapheRepository;
        this.exerciceBudgetaireRepository = exerciceBudgetaireRepository;
    }

    public LigneBudgetaire creerLigne(Long paragrapheId, Long exerciceId, LigneBudgetaire ligne) {
        Paragraphe paragraphe = paragrapheRepository.findById(paragrapheId)
                .orElseThrow(() -> new IllegalArgumentException("Paragraphe introuvable"));
        ExerciceBudgetaire exercice = exerciceBudgetaireRepository.findById(exerciceId)
                .orElseThrow(() -> new IllegalArgumentException("Exercice budgetaire introuvable"));

        // Les lignes ne se creent que pendant l'elaboration du budget. Une fois soumis ou valide,
        // toute modification passe par un budget modificatif.
        if (exercice.getStatut() != StatutExercice.EN_PREPARATION
                && exercice.getStatut() != StatutExercice.REJETE) {
            throw new IllegalStateException("Impossible d'ajouter une ligne : l'exercice " + exercice.getAnnee()
                    + " est " + exercice.getStatut() + ". Utilisez un budget modificatif.");
        }

        // On ne fait pas confiance au corps de la requete pour ces champs
        ligne.setId(null);
        ligne.setMontantConsomme(BigDecimal.ZERO);
        ligne.setParagraphe(paragraphe);
        ligne.setExercice(exercice);
        return ligneBudgetaireRepository.save(ligne);
    }

    public List<LigneBudgetaire> listerParExercice(Long exerciceId) {
        return ligneBudgetaireRepository.findByExerciceId(exerciceId);
    }

    public LigneBudgetaire obtenirParId(Long id) {
        return ligneBudgetaireRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
    }
}
