package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
@Service

public class TitreRecetteService {
    private final TitreRecetteRepository titreRecetteRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final TiersRepository tiersRepository;
    private final UtilisateurRepository utilisateurRepository;
    public TitreRecetteService(TitreRecetteRepository titreRecetteRepository,
                               LigneBudgetaireRepository ligneBudgetaireRepository,
                               TiersRepository tiersRepository,
                               UtilisateurRepository utilisateurRepository) {
        this.titreRecetteRepository = titreRecetteRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.tiersRepository = tiersRepository;
        this.utilisateurRepository = utilisateurRepository;
    }
    public TitreRecette getById(Long id) {
        return titreRecetteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Titre de recette introuvable : " + id));
    }
    @Transactional
    public TitreRecette editer(Long ligneBudgetaireId, Long tiersId, BigDecimal
                                       montantInitial,
                               String loginCommercial) {
        LigneBudgetaire ligne = ligneBudgetaireRepository.findById(ligneBudgetaireId)
                .orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
        RegleExecution.exigerSens(ligne, SensLigne.RECETTE, "un titre de recette");
        RegleExecution.exigerExerciceExecutoire(ligne);
                        Tiers tiers = tiersRepository.findById(tiersId)
                        .orElseThrow(() -> new IllegalArgumentException("Tiers introuvable"));
        Utilisateur editeur = utilisateurRepository.findByLogin(loginCommercial)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
                        TitreRecette titre = new TitreRecette();
        titre.setLigneBudgetaire(ligne);
        titre.setTiers(tiers);
        titre.setMontantInitial(montantInitial);
        titre.setEditeur(editeur);
        titre.setStatut(StatutTitre.EDITE);
        titre.setNumTitre(genererNumTitre());
        return titreRecetteRepository.save(titre);
    }
    @Transactional
    public TitreRecette enregistrer(Long titreId, String loginVerificateur) {
        TitreRecette titre = obtenirParId(titreId);
        if (titre.getStatut() != StatutTitre.EDITE) {
            throw new IllegalStateException("Seul un titre EDITE peut etre enregistre (statut actuel : "
                    + titre.getStatut() + ")");
        }
        Utilisateur verificateur = utilisateurRepository.findByLogin(loginVerificateur)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
                        titre.setVerificateur(verificateur);
        titre.setStatut(StatutTitre.ENREGISTRE);
        return titreRecetteRepository.save(titre);
    }
    private String genererNumTitre() {
        int annee = java.time.Year.now().getValue();
        String prefixe = "TR-" + annee + "-";
        // On prend le plus grand numero deja utilise cette annee, puis on ajoute 1
        long dernier = titreRecetteRepository.findAll().stream()
                .map(TitreRecette::getNumTitre)
                .filter(n -> n != null && n.startsWith(prefixe))
                .mapToLong(n -> {
                    try {
                        return Long.parseLong(n.substring(prefixe.length()));
                    } catch (NumberFormatException e) {
                        return 0;
                    }
                })
                .max()
                .orElse(0);
        return String.format("TR-%d-%04d", annee, dernier + 1);
    }
    public List<TitreRecette> listerParStatut(StatutTitre statut) {
        return titreRecetteRepository.findByStatut(statut);
    }
    public TitreRecette obtenirParId(Long id) {
        return titreRecetteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Titre de recette introuvable"));
    }
}
