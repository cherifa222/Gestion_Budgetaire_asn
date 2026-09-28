package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity
@Table(name = "annulation_titre")
@Getter
@Setter
@NoArgsConstructor

public class AnnulationTitre {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String motif;
    @Column(nullable = false)
    private LocalDate date = LocalDate.now();
    @OneToOne
    @JoinColumn(name = "titre_recette_id", nullable = false, unique = true)
    private TitreRecette titreRecette;

}
