package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.AvantProjetBudget;
import com.asntechnology.budget.dto.RejetRequest;
import com.asntechnology.budget.service.AvantProjetBudgetService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/avant-projets")
public class AvantProjetBudgetController {
    private final AvantProjetBudgetService avantProjetBudgetService;
    public AvantProjetBudgetController(AvantProjetBudgetService avantProjetBudgetService)
    {
        this.avantProjetBudgetService = avantProjetBudgetService;
    }
    @PostMapping("/exercice/{exerciceId}")
    public AvantProjetBudget elaborer(@PathVariable Long exerciceId) {
        return avantProjetBudgetService.elaborer(exerciceId);
    }
    @PutMapping("/{id}/soumettre")
    public AvantProjetBudget soumettre(@PathVariable Long id) {
        return avantProjetBudgetService.soumettre(id);
    }
    @PutMapping("/{id}/valider")
    public AvantProjetBudget valider(@PathVariable Long id, Authentication authentication)
    {
        return avantProjetBudgetService.valider(id, authentication.getName());
    }
    @PutMapping("/{id}/rejeter")
    public AvantProjetBudget rejeter(@PathVariable Long id, @RequestBody RejetRequest
            request) {
        return avantProjetBudgetService.rejeter(id, request.getMotif());
    }
}

