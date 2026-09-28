package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.dto.EncaissementRequest;
import com.asntechnology.budget.dto.BordereauTitreRequest;
import com.asntechnology.budget.service.EncaissementService;
import com.asntechnology.budget.service.BordereauTitreRecetteService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/encaissements")

public class EncaissementController {
    private final EncaissementService encaissementService;
    EncaissementController(EncaissementService encaissementService) {
        this.encaissementService = encaissementService;
    }
    @PostMapping
    public Encaissement encaisser(@Valid @RequestBody EncaissementRequest request) {
        return encaissementService.encaisser(request.getTitreId(), request.getMontant(),
                request.getModePaiement(), request.getLibelle());
    }
}
@RestController
@RequestMapping("/api/bordereaux-titres-recette")
class BordereauTitreRecetteController {
    private final BordereauTitreRecetteService bordereauTitreRecetteService;
    BordereauTitreRecetteController(BordereauTitreRecetteService
                                            bordereauTitreRecetteService) {
        this.bordereauTitreRecetteService = bordereauTitreRecetteService;
    }
    @PostMapping
    public BordereauTitreRecette creer(@RequestBody BordereauTitreRequest request) {
        return bordereauTitreRecetteService.creer(request.getTitreIds());
    }
}
