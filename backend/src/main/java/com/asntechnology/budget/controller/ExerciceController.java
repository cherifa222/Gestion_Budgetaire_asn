package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.ExerciceRequest;
import com.asntechnology.budget.dto.RejetRequest;
import com.asntechnology.budget.entity.ExerciceBudgetaire;
import com.asntechnology.budget.service.ExerciceBudgetaireService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/exercices")
public class ExerciceController {

    private final ExerciceBudgetaireService exerciceService;

    public ExerciceController(ExerciceBudgetaireService exerciceService) {
        this.exerciceService = exerciceService;
    }

    @PostMapping
    public ExerciceBudgetaire creer(@Valid @RequestBody ExerciceRequest request) {
        return exerciceService.creer(request);
    }

    @GetMapping
    public List<ExerciceBudgetaire> lister() {
        return exerciceService.lister();
    }

    @GetMapping("/{id}")
    public ExerciceBudgetaire obtenir(@PathVariable Long id) {
        return exerciceService.obtenirParId(id);
    }

    @PutMapping("/{id}/soumettre")
    public ExerciceBudgetaire soumettre(@PathVariable Long id) {
        return exerciceService.soumettre(id);
    }

    @PutMapping("/{id}/valider")
    public ExerciceBudgetaire valider(@PathVariable Long id, Authentication authentication) {
        return exerciceService.valider(id, authentication.getName());
    }

    @PutMapping("/{id}/rejeter")
    public ExerciceBudgetaire rejeter(@PathVariable Long id, @RequestBody RejetRequest request) {
        return exerciceService.rejeter(id, request.getMotif());
    }

    @PutMapping("/{id}/cloturer")
    public ExerciceBudgetaire cloturer(@PathVariable Long id) {
        return exerciceService.cloturer(id);
    }
}
