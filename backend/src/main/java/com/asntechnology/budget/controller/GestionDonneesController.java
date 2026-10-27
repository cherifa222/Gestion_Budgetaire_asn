package com.asntechnology.budget.controller;
import com.asntechnology.budget.service.GestionDonneesService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDate;
@RestController

public class GestionDonneesController {
    public record CodeLibelleRequest(@NotBlank String code, @NotBlank String libelle) {}
    public record LigneModificationRequest(@NotBlank String libelle, @NotNull BigDecimal montantPrevisionnel) {}
    public record MandatModificationRequest(String objet, LocalDate dateEmission) {}
    private final GestionDonneesService service;
    public GestionDonneesController(GestionDonneesService service) {
        this.service = service;
    }
    // ----- Nomenclature -----
    @PutMapping("/api/titres/{id}")
    public void modifierTitre(@PathVariable Long id, @Valid @RequestBody CodeLibelleRequest r) {
        service.modifierTitre(id, r.code(), r.libelle());
    }
    @PutMapping("/api/titres/chapitres/{id}")
    public void modifierChapitre(@PathVariable Long id, @Valid @RequestBody CodeLibelleRequest r) {
        service.modifierChapitre(id, r.code(), r.libelle());
    }
    @PutMapping("/api/titres/articles/{id}")
    public void modifierArticle(@PathVariable Long id, @Valid @RequestBody CodeLibelleRequest r) {
        service.modifierArticle(id, r.code(), r.libelle());
    }
    @PutMapping("/api/titres/paragraphes/{id}")
    public void modifierParagraphe(@PathVariable Long id, @Valid @RequestBody CodeLibelleRequest r) {
        service.modifierParagraphe(id, r.code(), r.libelle());
    }
    @DeleteMapping("/api/titres/{id}")
    public void supprimerTitre(@PathVariable Long id) { service.supprimerTitre(id); }
    @DeleteMapping("/api/titres/chapitres/{id}")
    public void supprimerChapitre(@PathVariable Long id) { service.supprimerChapitre(id); }
    @DeleteMapping("/api/titres/articles/{id}")
    public void supprimerArticle(@PathVariable Long id) { service.supprimerArticle(id); }
    @DeleteMapping("/api/titres/paragraphes/{id}")
    public void supprimerParagraphe(@PathVariable Long id) { service.supprimerParagraphe(id); }
    // ----- Exercices et lignes budgetaires -----
    @DeleteMapping("/api/exercices/{id}")
    public void supprimerExercice(@PathVariable Long id) { service.supprimerExercice(id); }
    @PutMapping("/api/lignes-budgetaires/{id}")
    public void modifierLigne(@PathVariable Long id, @Valid @RequestBody LigneModificationRequest r) {
        service.modifierLigne(id, r.libelle(), r.montantPrevisionnel());
    }
    @DeleteMapping("/api/lignes-budgetaires/{id}")
    public void supprimerLigne(@PathVariable Long id) { service.supprimerLigne(id); }
    // ----- Mandats et bordereaux -----
    @PutMapping("/api/mandats/{id}")
    public void modifierMandat(@PathVariable Long id, @RequestBody MandatModificationRequest r) {
        service.modifierMandat(id, r.objet(), r.dateEmission());
    }
    @DeleteMapping("/api/mandats/{id}")
    public void supprimerMandat(@PathVariable Long id) { service.supprimerMandat(id); }
    @DeleteMapping("/api/bordereaux-mandats/{id}")
    public void supprimerBordereau(@PathVariable Long id) { service.supprimerBordereau(id); }
    // ----- Tiers et utilisateurs -----
    @DeleteMapping("/api/tiers/{id}")
    public void supprimerTiers(@PathVariable Long id) { service.supprimerTiers(id); }
    @DeleteMapping("/api/utilisateurs/{id}")
    public void supprimerUtilisateur(@PathVariable Long id, Authentication authentication) {
        service.supprimerUtilisateur(id, authentication.getName());
    }
}
