package com.asntechnology.budget.entity;

/**
 * Cycle de vie d'un exercice budgetaire (l'ancien "avant-projet" est fusionne ici) :
 * EN_PREPARATION -> SOUMIS -> VALIDE -> CLOTURE
 *                      \-> REJETE -> SOUMIS (apres correction)
 */
public enum StatutExercice {
    EN_PREPARATION,
    SOUMIS,
    REJETE,
    VALIDE,
    CLOTURE
}
