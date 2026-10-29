package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import com.asntechnology.budget.service.GestionRecettesService;
import com.asntechnology.budget.service.GestionRecettesService.LigneEtatRecette;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

// Consultation des operations de recette, modification et suppression, etat d'execution
@RestController
public class RecettesController {

    public record DonneesTitreRequest(@NotNull Long ligneBudgetaireId, @NotNull Long tiersId,
                                      @NotNull @Positive BigDecimal montantInitial) {}

    private static final Sort PAR_ID_DECROISSANT = Sort.by(Sort.Direction.DESC, "id");

    private final GestionRecettesService service;
    private final TitreRecetteRepository titreRecetteRepository;
    private final EncaissementRepository encaissementRepository;
    private final BordereauTitreRecetteRepository bordereauTitreRecetteRepository;
    private final AnnulationTitreRepository annulationTitreRepository;
    private final ReductionTitreRepository reductionTitreRepository;

    public RecettesController(GestionRecettesService service,
                              TitreRecetteRepository titreRecetteRepository,
                              EncaissementRepository encaissementRepository,
                              BordereauTitreRecetteRepository bordereauTitreRecetteRepository,
                              AnnulationTitreRepository annulationTitreRepository,
                              ReductionTitreRepository reductionTitreRepository) {
        this.service = service;
        this.titreRecetteRepository = titreRecetteRepository;
        this.encaissementRepository = encaissementRepository;
        this.bordereauTitreRecetteRepository = bordereauTitreRecetteRepository;
        this.annulationTitreRepository = annulationTitreRepository;
        this.reductionTitreRepository = reductionTitreRepository;
    }

    // ----- Consultation (tous les statuts, le plus recent d'abord) -----
    @GetMapping("/api/titres-recette/tous")
    public List<TitreRecette> tousLesTitres() {
        return titreRecetteRepository.findAll(PAR_ID_DECROISSANT);
    }

    @GetMapping("/api/encaissements")
    public List<Encaissement> encaissements() {
        return encaissementRepository.findAll(PAR_ID_DECROISSANT);
    }

    @GetMapping("/api/bordereaux-titres-recette")
    public List<BordereauTitreRecette> bordereauxTitres() {
        return bordereauTitreRecetteRepository.findAll(PAR_ID_DECROISSANT);
    }

    @GetMapping("/api/annulations-titres")
    public List<AnnulationTitre> annulationsTitres() {
        return annulationTitreRepository.findAll(PAR_ID_DECROISSANT);
    }

    @GetMapping("/api/reductions-titres")
    public List<ReductionTitre> reductionsTitres() {
        return reductionTitreRepository.findAll(PAR_ID_DECROISSANT);
    }

    // ----- Modification et suppression d'un titre edite -----
    @PutMapping("/api/titres-recette/{id}")
    public void modifierTitre(@PathVariable Long id, @Valid @RequestBody DonneesTitreRequest r) {
        service.modifierTitre(id, r.ligneBudgetaireId(), r.tiersId(), r.montantInitial());
    }

    @DeleteMapping("/api/titres-recette/{id}")
    public void supprimerTitre(@PathVariable Long id) {
        service.supprimerTitre(id);
    }

    @DeleteMapping("/api/bordereaux-titres-recette/{id}")
    public void supprimerBordereauTitres(@PathVariable Long id) {
        service.supprimerBordereauTitres(id);
    }

    // ----- Etat d'execution des recettes -----
    @GetMapping("/api/documents/etat-execution-recettes/{exerciceId}")
    public List<LigneEtatRecette> etatExecutionRecettes(@PathVariable Long exerciceId) {
        return service.etatExecutionRecettes(exerciceId);
    }
}
