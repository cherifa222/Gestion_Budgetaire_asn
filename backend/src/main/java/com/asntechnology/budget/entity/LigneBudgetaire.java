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

    // DEPENSE : on y engage des depenses / RECETTE : on y rattache des titres de recette
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, columnDefinition = "varchar(10) default 'DEPENSE'")
    private SensLigne sens = SensLigne.DEPENSE;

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

    @PrePersist
    public void avantEnregistrement() {
        if (sens == null) {
            sens = SensLigne.DEPENSE;
        }
    }

    // ---- Attribut derive : montant disponible (jamais stocke, toujours recalcule) ----
    @Transient
    public BigDecimal getMontantDisponible() {
        return montantPrevisionnel.subtract(montantConsomme);
    }

    // ---- Code complet = Titre.Chapitre.Article.Paragraphe (la Section n'existe plus) ----
    @Transient
    public String getCodeComplet() {
        Article article = paragraphe.getArticle();
        Chapitre chapitre = article.getChapitre();
        Titre titre = chapitre.getTitre();
        return String.join(".",
                titre.getCode(), chapitre.getCode(),
                article.getCode(), paragraphe.getCode());
    }
}
