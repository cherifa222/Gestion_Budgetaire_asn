package com.asntechnology.budget.controller;
import com.asntechnology.budget.entity.AnnulationTitre;
import com.asntechnology.budget.entity.ReductionTitre;
import com.asntechnology.budget.dto.AnnulationRequest;
import com.asntechnology.budget.dto.ReductionRequest;
import com.asntechnology.budget.service.AnnulationReductionTitreService;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/titres-recette")
public class AnnulationReductionTitreController {
    private final AnnulationReductionTitreService service;
    public AnnulationReductionTitreController(AnnulationReductionTitreService service) {
        this.service = service;
    }
    @PostMapping("/{id}/annuler")
    public AnnulationTitre annuler(@PathVariable Long id, @RequestBody AnnulationRequest
            request) {
        return service.annuler(id, request.getMotif());
    }
    @PostMapping("/{id}/reduire")
    public ReductionTitre reduire(@PathVariable Long id, @RequestBody ReductionRequest
            request) {
        return service.reduire(id, request.getMontantReduction(), request.getMotif());
    }
}
