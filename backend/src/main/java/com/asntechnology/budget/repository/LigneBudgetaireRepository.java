package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.LigneBudgetaire;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface LigneBudgetaireRepository extends JpaRepository<LigneBudgetaire, Long> {

    @Query("SELECT l FROM LigneBudgetaire l WHERE id(l.exercice) = :exerciceId")
    List<LigneBudgetaire> findByExerciceId(@Param("exerciceId") Long exerciceId);


    @Query("SELECT COUNT(l) FROM LigneBudgetaire l WHERE l.exercice.numExercice = :exerciceId")
    long compterParExercice(@Param("exerciceId") Long exerciceId);
}
