package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "encaissement")
@Getter
@Setter
@NoArgsConstructor

public class Encaissement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDate date = LocalDate.now();
    private String libelle;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montant;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ModePaiement modePaiement;
    @ManyToOne
    @JoinColumn(name = "titre_recette_id", nullable = false)
    private TitreRecette titreRecette;

}
