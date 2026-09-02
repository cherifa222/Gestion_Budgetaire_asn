package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.ExerciceBudgetaire;
import com.asntechnology.budget.repository.ExerciceBudgetaireRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/exercices")
public class ExerciceController {
    private final ExerciceBudgetaireRepository exerciceRepository;

    public ExerciceController(ExerciceBudgetaireRepository exerciceRepository) {
        this.exerciceRepository = exerciceRepository;
    }

    @PostMapping
    public ExerciceBudgetaire creer(@RequestBody ExerciceBudgetaire exercice) {
        return exerciceRepository.save(exercice);
    }

    @GetMapping
    public List<ExerciceBudgetaire> lister() {
        return exerciceRepository.findAll();
    }
}
