package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.Liquidation;
import com.asntechnology.budget.entity.Mandat;
import com.asntechnology.budget.dto.LiquidationRequest;
import com.asntechnology.budget.service.LiquidationService;
import com.asntechnology.budget.service.MandatService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/liquidations")
public class LiquidationController {
    private final LiquidationService liquidationService;
    LiquidationController(LiquidationService liquidationService) {
        this.liquidationService = liquidationService;
    }
    @PostMapping
    public Liquidation liquider(@Valid @RequestBody LiquidationRequest request) {
        return liquidationService.liquider(request.getEngagementId(), request.getMontantLiquide());
    }
}
@RestController
@RequestMapping("/api/mandats")
class MandatController {
    private final MandatService mandatService;
    MandatController(MandatService mandatService) {
        this.mandatService = mandatService;
    }
    @PostMapping("/emettre/{liquidationId}")
    public Mandat emettre(@PathVariable Long liquidationId) {
        return mandatService.emettre(liquidationId);
    }
    @PutMapping("/{id}/signer")
    public Mandat signer(@PathVariable Long id, Authentication authentication) {
        String login = authentication.getName();
        return mandatService.signer(id, login);
    }
    @GetMapping("/en-attente")
    public List<Mandat> listerEnAttente() {
        return mandatService.listerEnAttenteDeSignature();
    }

}
