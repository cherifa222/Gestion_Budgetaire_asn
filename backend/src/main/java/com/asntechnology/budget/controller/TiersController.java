package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.RoleTiers;
import com.asntechnology.budget.entity.Tiers;
import com.asntechnology.budget.service.TiersService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/tiers")
public class TiersController {
    private final TiersService tiersService;
    public TiersController(TiersService tiersService) {
        this.tiersService = tiersService;
    }
    @PostMapping
    public Tiers creer(@Valid @RequestBody Tiers tiers) {
        return tiersService.creer(tiers);
    }
    @GetMapping
    public List<Tiers> listerTous(@RequestParam(required = false) RoleTiers role) {
        if (role != null) {
            return tiersService.listerParRole(role);
        }
        return tiersService.listerTous();
    }
    @GetMapping("/{id}")
    public Tiers obtenir(@PathVariable Long id) {
        return tiersService.obtenirParId(id);
    }
    @PutMapping("/{id}")
    public Tiers modifier(@PathVariable Long id, @Valid @RequestBody Tiers tiers) {
        return tiersService.modifier(id, tiers);
    }
}
