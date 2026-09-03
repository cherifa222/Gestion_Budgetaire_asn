package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.EngagementRequest;
import com.asntechnology.budget.entity.EngagementDepense;
import com.asntechnology.budget.service.EngagementDepenseService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/engagements")
public class EngagementDepenseController {

    private final EngagementDepenseService engagementDepenseService;

    public EngagementDepenseController(EngagementDepenseService engagementDepenseService) {
        this.engagementDepenseService = engagementDepenseService;
    }

    @PostMapping
    public EngagementDepense engager(@RequestBody EngagementRequest request) {
        return engagementDepenseService.engager(
                request.getLigneBudgetaireId(),
                request.getTiersId(),
                request.getMontantEngage());
    }

    @GetMapping("/ligne/{ligneId}")
    public List<EngagementDepense> listerParLigne(@PathVariable Long ligneId) {
        return engagementDepenseService.listerParLigne(ligneId);
    }

    @GetMapping("/{id}")
    public EngagementDepense obtenir(@PathVariable Long id) {
        return engagementDepenseService.obtenirParId(id);
    }
}