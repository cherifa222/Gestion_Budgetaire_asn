package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.AvantProjetBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AvantProjetBudgetRepository extends JpaRepository<AvantProjetBudget, Long> {

    @Query("SELECT a FROM AvantProjetBudget a WHERE a.exercice.NumExercice = :exerciceId")
    Optional<AvantProjetBudget> findByExerciceId(@Param("exerciceId") Long exerciceId);
}