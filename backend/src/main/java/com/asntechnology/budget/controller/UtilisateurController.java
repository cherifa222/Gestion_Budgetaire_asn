package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.CreationUtilisateurRequest;
import com.asntechnology.budget.dto.NouveauMotDePasseRequest;
import com.asntechnology.budget.entity.Utilisateur;
import com.asntechnology.budget.repository.UtilisateurRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/utilisateurs")


public class UtilisateurController {
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    public UtilisateurController(UtilisateurRepository utilisateurRepository,
                                 PasswordEncoder passwordEncoder) {
        this.utilisateurRepository = utilisateurRepository;
        this.passwordEncoder = passwordEncoder;
    }
    @GetMapping
    public List<Utilisateur> lister() {
        return utilisateurRepository.findAll(Sort.by("nom"));
    }
    @PostMapping
    public Utilisateur creerUtilisateur(@Valid @RequestBody CreationUtilisateurRequest request) {
        if (utilisateurRepository.findByLogin(request.getLogin()).isPresent()) {
            throw new IllegalStateException("Cet identifiant est deja utilise");
        }
        Utilisateur u = new Utilisateur();
        u.setNom(request.getNom());
        u.setLogin(request.getLogin());
        u.setMotDePasse(passwordEncoder.encode(request.getMotDePasse()));
        u.setRole(request.getRole());
        return utilisateurRepository.save(u);
    }
    @PutMapping("/{id}/deverrouiller")
    public void deverrouiller(@PathVariable Long id) {
        Utilisateur u = trouver(id);
        u.setCompteVerrouille(false);
        u.setNombreTentativesEchouees(0);
        utilisateurRepository.save(u);
    }
    @PutMapping("/{id}/verrouiller")
    public void verrouiller(@PathVariable Long id, Authentication authentication) {
        Utilisateur u = trouver(id);
        if (u.getLogin().equals(authentication.getName())) {
            throw new IllegalStateException("Vous ne pouvez pas verrouiller votre propre compte");
        }
        u.setCompteVerrouille(true);
        utilisateurRepository.save(u);
    }
    @PutMapping("/{id}/mot-de-passe")
    public void reinitialiserMotDePasse(@PathVariable Long id,
                                        @Valid @RequestBody NouveauMotDePasseRequest request) {
        Utilisateur u = trouver(id);
        u.setMotDePasse(passwordEncoder.encode(request.getMotDePasse()));
        u.setCompteVerrouille(false);
        u.setNombreTentativesEchouees(0);
        utilisateurRepository.save(u);
    }
    private Utilisateur trouver(Long id) {
        return utilisateurRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
    }

}
