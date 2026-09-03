package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.EngagementDepense;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EngagementDepenseRepository extends JpaRepository<EngagementDepense, Long> {
    List<EngagementDepense> findByLigneBudgetaire_Id(Long id);
}
