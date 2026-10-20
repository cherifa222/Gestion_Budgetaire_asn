package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.ExerciceBudgetaire;
import com.asntechnology.budget.entity.LigneBudgetaire;
import com.asntechnology.budget.entity.SensLigne;
import com.asntechnology.budget.entity.StatutExercice;

/** Regles communes a toutes les operations d'execution budgetaire (engagement, titre de recette...). */
final class RegleExecution {

    private RegleExecution() {
    }

    /** Aucune execution tant que le Directeur General n'a pas valide le budget de l'exercice. */
    static void exigerExerciceExecutoire(LigneBudgetaire ligne) {
        ExerciceBudgetaire exercice = ligne.getExercice();
        if (exercice.getStatut() != StatutExercice.VALIDE) {
            throw new IllegalStateException("L'exercice " + exercice.getAnnee()
                    + " n'est pas valide (statut actuel : " + exercice.getStatut()
                    + ") : aucune operation d'execution n'est possible. "
                    + "Le budget doit d'abord etre valide par le Directeur General.");
        }
    }

    /** Une depense s'engage sur une ligne de DEPENSE, un titre de recette se rattache a une ligne de RECETTE. */
    static void exigerSens(LigneBudgetaire ligne, SensLigne attendu, String operation) {
        if (ligne.getSens() != attendu) {
            throw new IllegalStateException("La ligne '" + ligne.getLibelle() + "' est une ligne de "
                    + ligne.getSens() + " : " + operation + " exige une ligne de " + attendu);
        }
    }
}
