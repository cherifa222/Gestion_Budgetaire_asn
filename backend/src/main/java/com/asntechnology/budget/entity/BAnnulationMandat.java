package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
@Entity
@Table(name = "b_annulation_mandat")
@Getter
@Setter
@NoArgsConstructor

public class BAnnulationMandat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String libelle;
    @Column(nullable = false)
    private String motif;
    @Column(nullable = false)
    private LocalDate date = LocalDate.now();
    @OneToOne
    @JoinColumn(name = "mandat_id", nullable = false, unique = true)
    private Mandat mandat;
}
