package com.asntechnology.budget.config;

import com.asntechnology.budget.entity.Role;
import com.asntechnology.budget.entity.Utilisateur;
import com.asntechnology.budget.repository.UtilisateurRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
@Component
public class DataSeeder implements CommandLineRunner {
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    public DataSeeder(UtilisateurRepository utilisateurRepository, PasswordEncoder
            passwordEncoder) {
        this.utilisateurRepository = utilisateurRepository;
        this.passwordEncoder = passwordEncoder;
    }
    @Override
    public void run(String... args) {
        creerSiAbsent("dg.kabore", "Lassana KABORE", Role.DG, "dg2026");
        creerSiAbsent("a.odg", "Ali OUEDRAOGO", Role.SERVICE_FINANCIER, "sf2026");
        creerSiAbsent("a.drabo", "Antoine DRABO", Role.SERVICE_COMMERCIAL, "sc2026");
        creerSiAbsent("admin", "Administrateur", Role.ADMIN, "admin2026");
    }
    private void creerSiAbsent(String login, String nom, Role role, String
            motDePasseClair) {
        if (utilisateurRepository.findByLogin(login).isEmpty()) {
            Utilisateur u = new Utilisateur();
            u.setLogin(login);
            u.setNom(nom);
            u.setRole(role);
            u.setMotDePasse(passwordEncoder.encode(motDePasseClair));
            utilisateurRepository.save(u);
        }
    }

}
