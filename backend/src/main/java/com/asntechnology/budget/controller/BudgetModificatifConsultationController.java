package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.BudgetModificatif;
import com.asntechnology.budget.repository.BudgetModificatifRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
// Consultation en lecture seule : le plus récent d'abord
@RestController
@RequestMapping("/api/budgets-modificatifs")
public class BudgetModificatifConsultationController {
    private final BudgetModificatifRepository budgetModificatifRepository;
    public BudgetModificatifConsultationController(
            BudgetModificatifRepository budgetModificatifRepository) {
        this.budgetModificatifRepository = budgetModificatifRepository;
    }
    @GetMapping
    public List<BudgetModificatif> lister() {
        return budgetModificatifRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }
}
