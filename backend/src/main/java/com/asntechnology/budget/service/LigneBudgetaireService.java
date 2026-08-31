package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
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

        ligne.setParagraphe(paragraphe);
        ligne.setExercice(exercice);
        return ligneBudgetaireRepository.save(ligne);
    }

    public List<LigneBudgetaire> listerParExercice(Long exerciceId) {
        return ligneBudgetaireRepository.findByExercice_NumExercice(exerciceId);
    }

    public LigneBudgetaire obtenirParId(Long id) {
        return ligneBudgetaireRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
    }
}
