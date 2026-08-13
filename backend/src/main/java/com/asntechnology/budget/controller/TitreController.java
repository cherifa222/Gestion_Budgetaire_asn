package com.asntechnology.budget.controller;
import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/titres")
public class TitreController {
    private final TitreRepository titreRepository;
    private final SectionRepository sectionRepository;
    private final ChapitreRepository chapitreRepository;
    private final ArticleRepository articleRepository;
    private final ParagrapheRepository paragrapheRepository;

    public TitreController(TitreRepository titreRepository, SectionRepository sectionRepository,
                           ChapitreRepository chapitreRepository, ArticleRepository articleRepository,
                           ParagrapheRepository paragrapheRepository) {
        this.titreRepository = titreRepository;
        this.sectionRepository = sectionRepository;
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
        return titreRepository.save(titre);
    }

    // ---- Section (rattachée à un titre) ----
    @PostMapping("/{titreId}/sections")
    public Section creerSection(@PathVariable Long titreId, @RequestBody Section section) {
        Titre titre = titreRepository.findById(titreId)
                .orElseThrow(() -> new RuntimeException("Titre introuvable"));
        section.setTitre(titre);
        return sectionRepository.save(section);
    }

    // ---- Chapitre (rattaché à une section) ----
    @PostMapping("/sections/{sectionId}/chapitres")
    public Chapitre creerChapitre(@PathVariable Long sectionId, @RequestBody Chapitre chapitre) {
        Section section = sectionRepository.findById(sectionId)
                .orElseThrow(() -> new RuntimeException("Section introuvable"));
        chapitre.setSection(section);
        return chapitreRepository.save(chapitre);
    }

    // ---- Article (rattaché à un chapitre) ----
    @PostMapping("/chapitres/{chapitreId}/articles")
    public Article creerArticle(@PathVariable Long chapitreId, @RequestBody Article article) {
        Chapitre chapitre = chapitreRepository.findById(chapitreId)
                .orElseThrow(() -> new RuntimeException("Chapitre introuvable"));
        article.setChapitre(chapitre);
        return articleRepository.save(article);
    }

    // ---- Paragraphe (rattaché à un article) ----
    @PostMapping("/articles/{articleId}/paragraphes")
    public Paragraphe creerParagraphe(@PathVariable Long articleId, @RequestBody Paragraphe paragraphe) {
        Article article = articleRepository.findById(articleId)
                .orElseThrow(() -> new RuntimeException("Article introuvable"));
        paragraphe.setArticle(article);
        return paragrapheRepository.save(paragraphe);
    }
}
