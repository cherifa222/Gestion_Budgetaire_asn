package com.asntechnology.budget.controller;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/** Nomenclature budgetaire : Titre > Chapitre > Article > Paragraphe (la Section a ete supprimee). */
@RestController
@RequestMapping("/api/titres")
public class TitreController {

    private final TitreRepository titreRepository;
    private final ChapitreRepository chapitreRepository;
    private final ArticleRepository articleRepository;
    private final ParagrapheRepository paragrapheRepository;

    public TitreController(TitreRepository titreRepository,
                           ChapitreRepository chapitreRepository,
                           ArticleRepository articleRepository,
                           ParagrapheRepository paragrapheRepository) {
        this.titreRepository = titreRepository;
        this.chapitreRepository = chapitreRepository;
        this.articleRepository = articleRepository;
        this.paragrapheRepository = paragrapheRepository;
    }

    // ---- Titre ----
    @GetMapping
    public List<Titre> listerTitres() {
        return titreRepository.findAll();
    }

    @PostMapping
    public Titre creerTitre(@RequestBody Titre titre) {
        titre.setId(null);
        return titreRepository.save(titre);
    }

    // ---- Chapitre (rattache a un titre) ----
    @PostMapping("/{titreId}/chapitres")
    public Chapitre creerChapitre(@PathVariable Long titreId, @RequestBody Chapitre chapitre) {
        Titre titre = titreRepository.findById(titreId)
                .orElseThrow(() -> new IllegalArgumentException("Titre introuvable"));
        chapitre.setId(null);
        chapitre.setTitre(titre);
        return chapitreRepository.save(chapitre);
    }

    // ---- Article (rattache a un chapitre) ----
    @PostMapping("/chapitres/{chapitreId}/articles")
    public Article creerArticle(@PathVariable Long chapitreId, @RequestBody Article article) {
        Chapitre chapitre = chapitreRepository.findById(chapitreId)
                .orElseThrow(() -> new IllegalArgumentException("Chapitre introuvable"));
        article.setId(null);
        article.setChapitre(chapitre);
        return articleRepository.save(article);
    }

    // ---- Paragraphe (rattache a un article) ----
    @PostMapping("/articles/{articleId}/paragraphes")
    public Paragraphe creerParagraphe(@PathVariable Long articleId, @RequestBody Paragraphe paragraphe) {
        Article article = articleRepository.findById(articleId)
                .orElseThrow(() -> new IllegalArgumentException("Article introuvable"));
        paragraphe.setId(null);
        paragraphe.setArticle(article);
        return paragrapheRepository.save(paragraphe);
    }
}
