package com.asntechnology.budget.service;
import com.asntechnology.budget.dto.BudgetModificatifRequest;
import com.asntechnology.budget.dto.ImpactRequest;
import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
@Service
public class BudgetModificatifService {
    private final BudgetModificatifRepository budgetModificatifRepository;
    private final ExerciceBudgetaireRepository exerciceBudgetaireRepository;
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    private final UtilisateurRepository utilisateurRepository;
    public BudgetModificatifService(BudgetModificatifRepository
                                            budgetModificatifRepository,
                                    ExerciceBudgetaireRepository
                                            exerciceBudgetaireRepository,
                                    LigneBudgetaireRepository ligneBudgetaireRepository,
                                    UtilisateurRepository utilisateurRepository) {
        this.budgetModificatifRepository = budgetModificatifRepository;
        this.exerciceBudgetaireRepository = exerciceBudgetaireRepository;
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
        this.utilisateurRepository = utilisateurRepository;
    }
    @Transactional
    public BudgetModificatif creer(BudgetModificatifRequest request) {
        ExerciceBudgetaire exercice =
                exerciceBudgetaireRepository.findById(request.getExerciceId())
                        .orElseThrow(() -> new IllegalArgumentException("Exercice introuvable"));
        if (exercice.getStatut() != StatutExercice.VALIDE) {
            throw new IllegalStateException("Un budget modificatif ne peut porter que sur un exercice valide "
                    + "(statut actuel : " + exercice.getStatut() + ")");
        }
        BudgetModificatif budgetModificatif = new BudgetModificatif();
        budgetModificatif.setExercice(exercice);
        budgetModificatif.setMotif(request.getMotif());
        budgetModificatif.setStatut(StatutValidation.SOUMIS);
        budgetModificatif = budgetModificatifRepository.save(budgetModificatif);
        for (ImpactRequest impactRequest : request.getImpacts()) {
            LigneBudgetaire ligne =
                    ligneBudgetaireRepository.findById(impactRequest.getLigneBudgetaireId()).orElseThrow(() -> new IllegalArgumentException("Ligne budgetaire introuvable"));
            if (!ligne.getExercice().getNumExercice().equals(exercice.getNumExercice())) {
                throw new IllegalStateException("La ligne '" + ligne.getLibelle()
                        + "' n'appartient pas a l'exercice " + exercice.getAnnee());
            }
            ImpactBudgetaire impact = new ImpactBudgetaire();
            impact.setBudgetModificatif(budgetModificatif);
            impact.setLigneBudgetaire(ligne);
            impact.setMontantAjustement(impactRequest.getMontant());
            impact.setSens(impactRequest.getSens());
            budgetModificatif.getImpacts().add(impact);
        }
        return budgetModificatifRepository.save(budgetModificatif);
    }
    @Transactional
    public BudgetModificatif valider(Long id, String loginValidateur) {
        BudgetModificatif budgetModificatif = obtenirParId(id);
        verifierSoumis(budgetModificatif);
        Utilisateur validateur = utilisateurRepository.findByLogin(loginValidateur).orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
                        // ---- Application des ajustements sur chaque ligne budgetaire impactee ----
        for (ImpactBudgetaire impact : budgetModificatif.getImpacts()) {
            LigneBudgetaire ligne = impact.getLigneBudgetaire();
            BigDecimal nouveauPrevisionnel = impact.getSens() ==
                    SensAjustement.AUGMENTATION
                    ? ligne.getMontantPrevisionnel().add(impact.getMontantAjustement())
                    :
                    ligne.getMontantPrevisionnel().subtract(impact.getMontantAjustement());
            if (nouveauPrevisionnel.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalStateException("L'ajustement rendrait negatif le previsionnel de la " + "ligne '" + ligne.getLibelle() + "'");
            }
            ligne.setMontantPrevisionnel(nouveauPrevisionnel);
            ligneBudgetaireRepository.save(ligne);
        }
        budgetModificatif.setStatut(StatutValidation.VALIDE);
        budgetModificatif.setValidateur(validateur);
        return budgetModificatifRepository.save(budgetModificatif);
    }
    @Transactional
    public BudgetModificatif rejeter(Long id, String motifRejet) {
        BudgetModificatif budgetModificatif = obtenirParId(id);
        verifierSoumis(budgetModificatif);
        budgetModificatif.setStatut(StatutValidation.REJETE);
        budgetModificatif.setMotifRejet(motifRejet);
        return budgetModificatifRepository.save(budgetModificatif);
    }
    private void verifierSoumis(BudgetModificatif bm) {
        if (bm.getStatut() != StatutValidation.SOUMIS) {
            throw new IllegalStateException("Seul un budget modificatif SOUMIS peut etre valide ou rejete");
        }
    }
    public BudgetModificatif obtenirParId(Long id) {
        return budgetModificatifRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Budget modificatif introuvable"));
    }

}
