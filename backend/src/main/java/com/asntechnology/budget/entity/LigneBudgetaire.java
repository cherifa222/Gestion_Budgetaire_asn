package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Entity
@Table(name = "ligne_budgetaire")
@Getter
@Setter
@NoArgsConstructor
public class LigneBudgetaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String libelle;

    @NotNull
    @PositiveOrZero
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantPrevisionnel;

    @PositiveOrZero
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montantConsomme = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "paragraphe_id", nullable = false)
    private Paragraphe paragraphe;

    @ManyToOne
    @JoinColumn(name = "exercice_id", nullable = false)
    private ExerciceBudgetaire exercice;

    // ---- Attribut dérivé : montant disponible (jamais stocké, toujours recalculé) ----
    @Transient
    public BigDecimal getMontantDisponible() {
        return montantPrevisionnel.subtract(montantConsomme);
    }

    @Transient
    public String getCodeComplet() {
        Article article = paragraphe.getArticle();
        Chapitre chapitre = article.getChapitre();
        Section section = chapitre.getSection();
        Titre titre = section.getTitre();
        return String.join(".",
                titre.getCode(), section.getCode(), chapitre.getCode(),
                article.getCode(), paragraphe.getCode());
    }
}