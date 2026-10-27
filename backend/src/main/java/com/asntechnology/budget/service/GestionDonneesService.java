package com.asntechnology.budget.service;
import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
// Modification et suppression des donnees : chaque regle est controlee ici, jamais dans l'ecran
@Service
public class GestionDonneesService {
    private final TitreRepository titreRepository;
    private final ChapitreRepository chapitreRepository;
    private final ArticleRepository articleRepository;
    private final ParagrapheRepository paragrapheRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final ExerciceBudgetaireRepository exerciceRepository;
    private final MandatRepository mandatRepository;
    private final BordereauMandatRepository bordereauMandatRepository;
    private final TiersRepository tiersRepository;
    private final UtilisateurRepository utilisateurRepository;
    public GestionDonneesService(TitreRepository titreRepository,
                                 ChapitreRepository chapitreRepository,
                                 ArticleRepository articleRepository,
                                 ParagrapheRepository paragrapheRepository,
                                 LigneBudgetaireRepository ligneBudgetaireRepository,
                                 ExerciceBudgetaireRepository exerciceRepository,
                                 MandatRepository mandatRepository,
                                 BordereauMandatRepository bordereauMandatRepository,
                                 TiersRepository tiersRepository,
                                 UtilisateurRepository utilisateurRepository) {
        this.titreRepository = titreRepository;
        this.chapitreRepository = chapitreRepository;
        this.articleRepository = articleRepository;
        this.paragrapheRepository = paragrapheRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.exerciceRepository = exerciceRepository;
        this.mandatRepository = mandatRepository;
        this.bordereauMandatRepository = bordereauMandatRepository;
        this.tiersRepository = tiersRepository;
        this.utilisateurRepository = utilisateurRepository;
    }
    // ---------- outils ----------
    private <T> void supprimer(JpaRepository<T, Long> repository, Long id, String introuvable, String refus) {
        T entite = repository.findById(id).orElseThrow(() -> new IllegalArgumentException(introuvable));
        try {
            repository.delete(entite);
            repository.flush(); // force le controle des liens avec les autres tables
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException(refus);
        }
    }
    private <T> void enregistrer(JpaRepository<T, Long> repository, T entite, String refus) {
        try {
            repository.saveAndFlush(entite);
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException(refus);
        }
    }
    // ---------- nomenclature ----------
    @Transactional
    public void modifierTitre(Long id, String code, String libelle) {
        Titre t = titreRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Titre introuvable"));
        t.setCode(code.trim());
        t.setLibelle(libelle.trim());
        enregistrer(titreRepository, t, "Ce code est deja utilise");
    }
    @Transactional
    public void modifierChapitre(Long id, String code, String libelle) {
        Chapitre c = chapitreRepository.findById(id).orElseThrow(() -> new
                IllegalArgumentException("Chapitre introuvable"));
        c.setCode(code.trim());
        c.setLibelle(libelle.trim());
        enregistrer(chapitreRepository, c, "Ce code est deja utilise");
    }
    @Transactional
    public void modifierArticle(Long id, String code, String libelle) {
        Article a = articleRepository.findById(id).orElseThrow(() -> new
                IllegalArgumentException("Article introuvable"));
        a.setCode(code.trim());
        a.setLibelle(libelle.trim());
        enregistrer(articleRepository, a, "Ce code est deja utilise");
    }
    @Transactional
    public void modifierParagraphe(Long id, String code, String libelle) {
        Paragraphe p = paragrapheRepository.findById(id).orElseThrow(() -> new
                IllegalArgumentException("Paragraphe introuvable"));
        p.setCode(code.trim());
        p.setLibelle(libelle.trim());
        enregistrer(paragrapheRepository, p, "Ce code est deja utilise");
    }
    private static final String LIGNES_LIEES =
            "Suppression impossible : des lignes budgetaires utilisent un paragraphe concerne";
    // Supprimer un titre, un chapitre ou un article supprime aussi tout ce qu'il contient
    @Transactional
    public void supprimerTitre(Long id) {
        supprimer(titreRepository, id, "Titre introuvable", LIGNES_LIEES);
    }
    @Transactional
    public void supprimerChapitre(Long id) {
        supprimer(chapitreRepository, id, "Chapitre introuvable", LIGNES_LIEES);
    }
    @Transactional
    public void supprimerArticle(Long id) {
        supprimer(articleRepository, id, "Article introuvable", LIGNES_LIEES);
    }
    @Transactional
    public void supprimerParagraphe(Long id) {
        supprimer(paragrapheRepository, id, "Paragraphe introuvable", LIGNES_LIEES);
    }
    // ---------- exercices et lignes budgetaires ----------
    private boolean modifiable(ExerciceBudgetaire exercice) {
        String statut = exercice.getStatut().name();
        return statut.equals("EN_PREPARATION") || statut.equals("REJETE");
    }
    @Transactional
    public void supprimerExercice(Long id) {
        ExerciceBudgetaire exercice = exerciceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Exercice introuvable"));
        if (!modifiable(exercice)) {
            throw new IllegalStateException("Seul un exercice en preparation ou rejete peut etre supprime");
        }
        List<LigneBudgetaire> lignes = ligneBudgetaireRepository.findByExerciceId(id);
        for (LigneBudgetaire ligne : lignes) {
            if (ligne.getMontantConsomme().compareTo(BigDecimal.ZERO) > 0) {
                throw new IllegalStateException("Suppression impossible : la ligne '"
                        + ligne.getLibelle() + "' a deja des engagements");
            }
        }
        try {
            ligneBudgetaireRepository.deleteAll(lignes);
            exerciceRepository.delete(exercice);
            exerciceRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException(
                    "Suppression impossible : cet exercice est utilise par d'autres operations");
        }
    }
    @Transactional
    public void modifierLigne(Long id, String libelle, BigDecimal montantPrevisionnel) {
        LigneBudgetaire ligne = ligneBudgetaireRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
        if (!modifiable(ligne.getExercice())) {
            throw new IllegalStateException(
                    "Les lignes ne peuvent etre modifiees que pendant la preparation du budget");
        }
        if (montantPrevisionnel.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Le montant previsionnel doit etre superieur a zero");
        }
        if (montantPrevisionnel.compareTo(ligne.getMontantConsomme()) < 0) {
            throw new IllegalStateException(
                    "Le montant previsionnel ne peut pas etre inferieur au montant deja consomme");
        }
        ligne.setLibelle(libelle.trim());
        ligne.setMontantPrevisionnel(montantPrevisionnel);
        ligneBudgetaireRepository.save(ligne);
    }
    @Transactional
    public void supprimerLigne(Long id) {
        LigneBudgetaire ligne = ligneBudgetaireRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
        if (!modifiable(ligne.getExercice())) {
            throw new IllegalStateException(
                    "Les lignes ne peuvent etre supprimees que pendant la preparation du budget");
        }
        if (ligne.getMontantConsomme().compareTo(BigDecimal.ZERO) > 0) {
            throw new IllegalStateException("Suppression impossible : cette ligne a deja des engagements");
        }
        supprimer(ligneBudgetaireRepository, id, "Ligne budgetaire introuvable",
                "Suppression impossible : cette ligne est utilisee par d'autres operations");
    }
    // ---------- mandats et bordereaux ----------
    private Mandat mandatEmis(Long id) {
        Mandat mandat = mandatRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Mandat introuvable"));
        if (mandat.getStatut() != StatutMandat.EMIS) {
            throw new IllegalStateException("Seul un mandat emis, non signe, peut etre modifie ou supprime. "
                    + "Pour un mandat signe, utilisez l'annulation");
        }
        return mandat;
    }
    @Transactional
    public void modifierMandat(Long id, String objet, LocalDate dateEmission) {
        Mandat mandat = mandatEmis(id);
        if (dateEmission != null) {
            if (dateEmission.isAfter(LocalDate.now())) {
                throw new IllegalStateException("La date d'emission ne peut pas etre dans le futur");
            }
            mandat.setDateEmission(dateEmission);
        }
        mandat.setObjet(objet == null || objet.isBlank() ? null : objet.trim());
        mandatRepository.save(mandat);
    }
    @Transactional
    public void supprimerMandat(Long id) {
        Mandat mandat = mandatEmis(id);
        if (mandat.getBordereauMandat() != null) {
            throw new IllegalStateException("Ce mandat est dans un bordereau");
        }
        supprimer(mandatRepository, id, "Mandat introuvable",
                "Suppression impossible : ce mandat est utilise par d'autres operations");
    }
    // Les mandats du bordereau restent signes et redeviennent libres
    @Transactional
    public void supprimerBordereau(Long id) {
        bordereauMandatRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bordereau introuvable"));
        List<Mandat> rattaches = mandatRepository.findAll().stream()
                .filter(m -> m.getBordereauMandat() != null && id.equals(m.getBordereauMandat().getId()))
                .toList();
        rattaches.forEach(m -> m.setBordereauMandat(null));
        mandatRepository.saveAll(rattaches);
        supprimer(bordereauMandatRepository, id, "Bordereau introuvable",
                "Suppression impossible : ce bordereau est utilise par d'autres operations");
    }
    // ---------- tiers et utilisateurs ----------
    @Transactional
    public void supprimerTiers(Long id) {
        supprimer(tiersRepository, id, "Tiers introuvable",
                "Suppression impossible : des engagements, mandats ou titres de recette sont rattaches a ce tiers");
    }
    @Transactional
    public void supprimerUtilisateur(Long id, String loginCourant) {
        Utilisateur u = utilisateurRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
        if (u.getLogin().equals(loginCourant)) {
            throw new IllegalStateException("Vous ne pouvez pas supprimer votre propre compte");
        }
        if (u.getRole() == Role.ADMIN) {
            long administrateurs = utilisateurRepository.findAll().stream()
                    .filter(x -> x.getRole() == Role.ADMIN).count();
            if (administrateurs <= 1) {
                throw new IllegalStateException("Impossible de supprimer le dernier administrateur");
            }
        }
        supprimer(utilisateurRepository, id, "Utilisateur introuvable",
                "Cet utilisateur a des operations enregistrees a son nom : "
                        + "verrouillez son compte au lieu de le supprimer");
    }
}