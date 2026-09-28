package com.asntechnology.budget.controller;

import com.asntechnology.budget.config.JwtUtil;
import com.asntechnology.budget.dto.LoginRequest;
import com.asntechnology.budget.dto.LoginResponse;
import com.asntechnology.budget.entity.Utilisateur;
import com.asntechnology.budget.exception.CompteVerrouilleException;
import com.asntechnology.budget.repository.UtilisateurRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final UtilisateurRepository utilisateurRepository;
    private final JwtUtil jwtUtil;
    public AuthController(AuthenticationManager authenticationManager,
                          UtilisateurRepository utilisateurRepository, JwtUtil jwtUtil) {
        this.authenticationManager = authenticationManager;
        this.utilisateurRepository = utilisateurRepository;
        this.jwtUtil = jwtUtil;
    }
    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest request) {
        Utilisateur u = utilisateurRepository.findByLogin(request.getLogin())
                .orElseThrow(() -> new IllegalArgumentException("Identifiant ou mot de passe incorrect"));
        if (u.isCompteVerrouille()) {
            throw new CompteVerrouilleException("Compte verrouille suite a 3 tentatives echouees.");
        }
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getLogin(),
                            request.getMotDePasse()));
        } catch (org.springframework.security.core.AuthenticationException e) {
            u.setNombreTentativesEchouees(u.getNombreTentativesEchouees() + 1);
            if (u.getNombreTentativesEchouees() >= 3) {
                u.setCompteVerrouille(true);
            }
            utilisateurRepository.save(u);
            throw new IllegalArgumentException("Identifiant ou mot de passe incorrect");
        }
        // Connexion reussie : on remet le compteur a zero
        u.setNombreTentativesEchouees(0);
        utilisateurRepository.save(u);
        String token = jwtUtil.genererToken(u.getLogin(), u.getRole().name());
        return new LoginResponse(token, u.getRole().name(), u.getNom());
    }
}
