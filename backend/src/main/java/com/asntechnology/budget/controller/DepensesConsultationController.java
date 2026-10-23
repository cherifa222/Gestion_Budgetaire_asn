package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.Comparator;
import java.util.List;
// Consultation en lecture seule des opérations de dépense : le plus récent d'abord
@RestController
public class DepensesConsultationController {
    private static final Sort PAR_ID_DECROISSANT = Sort.by(Sort.Direction.DESC, "id");
    private final EngagementDepenseRepository engagementRepository;
    private final LiquidationRepository liquidationRepository;
    private final MandatRepository mandatRepository;
    private final BordereauMandatRepository bordereauMandatRepository;
    private final BAnnulationMandatRepository annulationMandatRepository;
    public DepensesConsultationController(EngagementDepenseRepository engagementRepository,
                                          LiquidationRepository liquidationRepository,
                                          MandatRepository mandatRepository,
                                          BordereauMandatRepository bordereauMandatRepository,
                                          BAnnulationMandatRepository annulationMandatRepository) {
        this.engagementRepository = engagementRepository;
        this.liquidationRepository = liquidationRepository;
        this.mandatRepository = mandatRepository;
        this.bordereauMandatRepository = bordereauMandatRepository;
        this.annulationMandatRepository = annulationMandatRepository;
    }
    @GetMapping("/api/engagements")
    public List<EngagementDepense> engagements() {
        return engagementRepository.findAll(PAR_ID_DECROISSANT);
    }
    @GetMapping("/api/liquidations")
    public List<Liquidation> liquidations() {
        return liquidationRepository.findAll(PAR_ID_DECROISSANT);
    }
    @GetMapping("/api/mandats")
    public List<Mandat> mandats(@RequestParam(required = false) StatutMandat statut) {
        List<Mandat> liste = statut == null
                ? mandatRepository.findAll()
                : mandatRepository.findByStatut(statut);
        return liste.stream().sorted(Comparator.comparing(Mandat::getId).reversed()).toList();
    }
    @GetMapping("/api/bordereaux-mandats")
    public List<BordereauMandat> bordereauxMandats() {
        return bordereauMandatRepository.findAll(PAR_ID_DECROISSANT);
    }
    @GetMapping("/api/annulations-mandats")
    public List<BAnnulationMandat> annulationsMandats() {
        return annulationMandatRepository.findAll(PAR_ID_DECROISSANT);
    }
}
