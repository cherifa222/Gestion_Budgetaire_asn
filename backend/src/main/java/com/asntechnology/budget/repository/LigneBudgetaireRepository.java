package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.LigneBudgetaire;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LigneBudgetaireRepository extends JpaRepository<LigneBudgetaire, Long> {
    List<LigneBudgetaire> findByExercice_NumExercice(Long exerciceId);
}