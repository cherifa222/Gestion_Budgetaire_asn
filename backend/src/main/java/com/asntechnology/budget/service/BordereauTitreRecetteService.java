package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.*;
import com.asntechnology.budget.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service

public class BordereauTitreRecetteService {
    private final BordereauTitreRecetteRepository bordereauRepository;
    private final TitreRecetteRepository titreRecetteRepository;
    public BordereauTitreRecetteService(BordereauTitreRecetteRepository bordereauRepository, TitreRecetteRepository titreRecetteRepository) {
        this.bordereauRepository = bordereauRepository;
        this.titreRecetteRepository = titreRecetteRepository;
    }
    @Transactional
    public BordereauTitreRecette creer(List<Long> titreIds) {
        BordereauTitreRecette bordereau = bordereauRepository.save(new
                BordereauTitreRecette());
        for (Long titreId : titreIds) {
            TitreRecette titre = titreRecetteRepository.findById(titreId)
                    .orElseThrow(() -> new IllegalArgumentException("Titre introuvable : "
                            + titreId));
            if (titre.getStatut() == StatutTitre.EDITE) {
                throw new IllegalStateException(
                        "Le titre " + titre.getNumTitre() + " doit d'abord etre enregistre");
            }
            titre.setBordereauTitreRecette(bordereau);
            titreRecetteRepository.save(titre);
        }
        return bordereau;
    }

}
