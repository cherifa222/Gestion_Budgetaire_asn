package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.ExerciceBudgetaire;
import org.springframework.data.jpa.repository.JpaRepository;

//heritage de jpaRepository
public interface ExerciceBudgetaireRepository extends JpaRepository<ExerciceBudgetaire, Long> {
    boolean existsByAnnee(Integer annee);
}
