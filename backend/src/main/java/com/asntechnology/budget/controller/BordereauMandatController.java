package com.asntechnology.budget.controller;
import com.asntechnology.budget.entity.BAnnulationMandat;
import com.asntechnology.budget.entity.BordereauMandat;
import com.asntechnology.budget.dto.AnnulationRequest;
import com.asntechnology.budget.dto.BordereauRequest;
import com.asntechnology.budget.service.AnnulationMandatService;
import com.asntechnology.budget.service.BordereauMandatService;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/bordereaux-mandats")
public class BordereauMandatController {
    private final BordereauMandatService bordereauMandatService;
    BordereauMandatController(BordereauMandatService bordereauMandatService) {
        this.bordereauMandatService = bordereauMandatService;
    }
    @PostMapping
    public BordereauMandat creer(@RequestBody BordereauRequest request) {
        return bordereauMandatService.creer(request.getMandatIds());
    }
}
@RestController
@RequestMapping("/api/mandats")
class AnnulationMandatController {
    private final AnnulationMandatService annulationMandatService;
    AnnulationMandatController(AnnulationMandatService annulationMandatService) {
        this.annulationMandatService = annulationMandatService;
    }
    @PostMapping("/{id}/annuler")
    public BAnnulationMandat annuler(@PathVariable Long id, @RequestBody AnnulationRequest
            request) {
        return annulationMandatService.annuler(id, request.getMotif());
    }
}
