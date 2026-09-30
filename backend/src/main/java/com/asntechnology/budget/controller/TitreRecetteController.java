package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.TitreRecetteRequest;
import com.asntechnology.budget.entity.StatutTitre;
import com.asntechnology.budget.entity.TitreRecette;
import com.asntechnology.budget.service.TitreRecetteService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/titres-recette")
public class TitreRecetteController {

    private final TitreRecetteService titreRecetteService;

    public TitreRecetteController(TitreRecetteService titreRecetteService) {
        this.titreRecetteService = titreRecetteService;
    }

    @PostMapping
    public TitreRecette editer(@Valid @RequestBody TitreRecetteRequest request, Authentication authentication) {
        return titreRecetteService.editer(request.getLigneBudgetaireId(), request.getTiersId(),
                request.getMontantInitial(), authentication.getName());
    }
    @GetMapping("/{id}")
    public TitreRecette getById(@PathVariable Long id) {
        return titreRecetteService.getById(id);
    }

    @PutMapping("/{id}/enregistrer")
    public TitreRecette enregistrer(@PathVariable Long id, Authentication authentication) {
        return titreRecetteService.enregistrer(id, authentication.getName());
    }

    @GetMapping
    public List<TitreRecette> listerParStatut(@RequestParam(required = false) StatutTitre statut) {
        return statut != null ? titreRecetteService.listerParStatut(statut)
                : titreRecetteService.listerParStatut(StatutTitre.EDITE);
    }
}