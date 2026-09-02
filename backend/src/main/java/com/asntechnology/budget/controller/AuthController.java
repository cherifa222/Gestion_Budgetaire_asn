package com.asntechnology.budget.controller;

import com.asntechnology.budget.config.JwtUtil;
import com.asntechnology.budget.dto.LoginRequest;
import com.asntechnology.budget.dto.LoginResponse;
import com.asntechnology.budget.entity.Utilisateur;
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
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getLogin(),
                        request.getMotDePasse()));
        Utilisateur u = utilisateurRepository.findByLogin(request.getLogin())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        String token = jwtUtil.genererToken(u.getLogin(), u.getRole().name());
        return new LoginResponse(token, u.getRole().name(), u.getNom());
    }
}
