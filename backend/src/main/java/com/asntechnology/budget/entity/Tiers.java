package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
@Entity
@Table(name = "tiers")
@Getter
@Setter
@NoArgsConstructor
public class Tiers {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @NotBlank
    @Column(nullable = false)
    private String raisonSocialeOuNom;
    private String contact;
    private String adresse;
    private String compteBancaire;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RoleTiers role;
}
