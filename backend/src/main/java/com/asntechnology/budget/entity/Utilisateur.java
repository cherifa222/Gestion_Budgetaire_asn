package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;
@Entity
@Table(name = "utilisateur")
@Getter
@Setter
@NoArgsConstructor

public class Utilisateur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean compteVerrouille = false;

    @Column(nullable = false, columnDefinition = "integer default 0")
    private int nombreTentativesEchouees = 0;
    @Column(nullable = false)
    private String nom;
    @Column(nullable = false, unique = true)
    private String login;
    @JsonIgnore
    @Column(nullable = false)
    private String motDePasse;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

}
