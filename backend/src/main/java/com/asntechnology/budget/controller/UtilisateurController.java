package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.CreationUtilisateurRequest;
import com.asntechnology.budget.entity.Utilisateur;
import com.asntechnology.budget.repository.UtilisateurRepository;
import jakarta.validation.Valid;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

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

    @PutMapping("/{id}/deverrouiller")
    public void deverrouiller(@PathVariable Long id) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
        u.setCompteVerrouille(false);
        u.setNombreTentativesEchouees(0);
        utilisateurRepository.save(u);
    }

    @PostMapping
    public Utilisateur creerUtilisateur(@Valid @RequestBody CreationUtilisateurRequest request) {
        Utilisateur u = new Utilisateur();
        u.setNom(request.getNom());
        u.setLogin(request.getLogin());
        u.setMotDePasse(passwordEncoder.encode(request.getMotDePasse()));
        u.setRole(request.getRole());
        return utilisateurRepository.save(u);
    }
}
