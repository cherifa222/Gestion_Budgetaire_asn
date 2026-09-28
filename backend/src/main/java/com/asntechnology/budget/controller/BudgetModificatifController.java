package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.BudgetModificatif;
import com.asntechnology.budget.dto.BudgetModificatifRequest;
import com.asntechnology.budget.dto.RejetRequest;
import com.asntechnology.budget.service.BudgetModificatifService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/budgets-modificatifs")

public class BudgetModificatifController {
    private final BudgetModificatifService budgetModificatifService;
    public BudgetModificatifController(BudgetModificatifService budgetModificatifService)
    {
        this.budgetModificatifService = budgetModificatifService;
    }
    @PostMapping
    public BudgetModificatif creer(@RequestBody BudgetModificatifRequest request) {
        return budgetModificatifService.creer(request);
    }
    @PutMapping("/{id}/valider")
    public BudgetModificatif valider(@PathVariable Long id, Authentication authentication)
    {
        return budgetModificatifService.valider(id, authentication.getName());
    }
    @PutMapping("/{id}/rejeter")
    public BudgetModificatif rejeter(@PathVariable Long id, @RequestBody RejetRequest
            request) {
        return budgetModificatifService.rejeter(id, request.getMotif());
    }
}
