package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.LigneBudgetaire;
import com.asntechnology.budget.service.LigneBudgetaireService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/lignes-budgetaires")
public class LigneBudgetaireController {

    private final LigneBudgetaireService ligneBudgetaireService;

    public LigneBudgetaireController(LigneBudgetaireService ligneBudgetaireService) {
        this.ligneBudgetaireService = ligneBudgetaireService;
    }

    @PostMapping("/paragraphe/{paragrapheId}/exercice/{exerciceId}")
    public LigneBudgetaire creer(@PathVariable Long paragrapheId,
                                 @PathVariable Long exerciceId,
                                 @Valid @RequestBody LigneBudgetaire ligne) {
        return ligneBudgetaireService.creerLigne(paragrapheId, exerciceId, ligne);
    }

    @GetMapping("/exercice/{exerciceId}")
    public List<LigneBudgetaire> listerParExercice(@PathVariable Long exerciceId) {
        return ligneBudgetaireService.listerParExercice(exerciceId);
    }

    @GetMapping("/{id}")
    public LigneBudgetaire obtenir(@PathVariable Long id) {
        return ligneBudgetaireService.obtenirParId(id);
    }
}