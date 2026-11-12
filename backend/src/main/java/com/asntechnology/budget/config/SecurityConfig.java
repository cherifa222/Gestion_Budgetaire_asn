package com.asntechnology.budget.config;
import org.springframework.http.HttpMethod;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import
        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.List;
@Configuration
@EnableWebSecurity

public class SecurityConfig {
    private final JwtAuthFilter jwtAuthFilter;
    private final CustomUserDetailsService userDetailsService;
    public SecurityConfig(JwtAuthFilter jwtAuthFilter, CustomUserDetailsService
            userDetailsService) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.userDetailsService = userDetailsService;
    }
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new
                DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config)
            throws Exception {
        return config.getAuthenticationManager();
    }
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:4200"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(sm ->
                        sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/paiements").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/paiements").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(HttpMethod.GET, "/api/journal").hasAnyRole("DG", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/encaissements", "/api/bordereaux-titres-recette",
                                "/api/annulations-titres", "/api/reductions-titres", "/api/titres-recette/tous").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/titres-recette/*").hasRole("SERVICE_COMMERCIAL")
                        .requestMatchers(HttpMethod.DELETE, "/api/titres-recette/*").hasRole("SERVICE_COMMERCIAL")
                        .requestMatchers(HttpMethod.DELETE, "/api/bordereaux-titres-recette/*").hasRole("SERVICE_FINANCIER")
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()

                        // ---- Directeur General ----
                        .requestMatchers("/api/mandats/*/signer").hasRole("DG")
                        .requestMatchers("/api/exercices/*/valider").hasRole("DG")
                        .requestMatchers("/api/exercices/*/rejeter").hasRole("DG")
                        .requestMatchers("/api/exercices/*/cloturer").hasRole("DG")
                        .requestMatchers("/api/budgets-modificatifs/*/valider").hasRole("DG")
                        .requestMatchers("/api/budgets-modificatifs/*/rejeter").hasRole("DG")
                        .requestMatchers(HttpMethod.GET, "/api/utilisateurs").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/utilisateurs").hasAnyRole("ADMIN", "DG")
                        .requestMatchers("/api/utilisateurs/*/deverrouiller").hasAnyRole("ADMIN", "DG")
                        .requestMatchers("/api/utilisateurs/*/verrouiller", "/api/utilisateurs/*/mot-de-passe")
                        .hasRole("ADMIN")

                        // ---- Service Commercial ----
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/titres-recette").hasRole("SERVICE_COMMERCIAL")

                        // ---- Service Financier : elaboration du budget et nomenclature ----
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/exercices").hasRole("SERVICE_FINANCIER")
                        .requestMatchers("/api/exercices/*/soumettre").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/titres/**").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/lignes-budgetaires/**").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/tiers").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/tiers/*").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/budgets-modificatifs").hasRole("SERVICE_FINANCIER")

                        // ---- Service Financier : chaine de la depense ----
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/engagements").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/liquidations").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/mandats/emettre/*").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/mandats/*/annuler").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/bordereaux-mandats").hasRole("SERVICE_FINANCIER")

                        // ---- Service Financier : recettes ----
                        .requestMatchers("/api/titres-recette/*/enregistrer").hasRole("SERVICE_FINANCIER")
                        .requestMatchers("/api/titres-recette/*/annuler").hasRole("SERVICE_FINANCIER")
                        .requestMatchers("/api/titres-recette/*/reduire").hasRole("SERVICE_FINANCIER")
                        .requestMatchers("/api/encaissements/**").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/bordereaux-titres-recette").hasRole("SERVICE_FINANCIER")
                        .requestMatchers(HttpMethod.DELETE, "/api/utilisateurs/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/titres/**", "/api/lignes-budgetaires/*", "/api/mandats/*")
                        .hasRole("SERVICE_FINANCIER")
                        .requestMatchers(HttpMethod.DELETE, "/api/titres/**", "/api/exercices/*", "/api/lignes-budgetaires/*",
                                "/api/mandats/*", "/api/bordereaux-mandats/*", "/api/tiers/*").hasRole("SERVICE_FINANCIER")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
