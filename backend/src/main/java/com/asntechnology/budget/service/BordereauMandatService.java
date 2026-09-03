package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.BordereauMandat;
import com.asntechnology.budget.entity.Mandat;
import com.asntechnology.budget.entity.StatutMandat;
import com.asntechnology.budget.repository.BordereauMandatRepository;
import com.asntechnology.budget.repository.MandatRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service

public class BordereauMandatService {
    private final BordereauMandatRepository bordereauMandatRepository;
    private final MandatRepository mandatRepository;
    public BordereauMandatService(BordereauMandatRepository bordereauMandatRepository,
                                  MandatRepository mandatRepository) {
        this.bordereauMandatRepository = bordereauMandatRepository;
        this.mandatRepository = mandatRepository;
    }
    @Transactional
    public BordereauMandat creer(List<Long> mandatIds) {
        BordereauMandat bordereau = new BordereauMandat();
        bordereau = bordereauMandatRepository.save(bordereau);
        for (Long mandatId : mandatIds) {
            Mandat mandat = mandatRepository.findById(mandatId)
                    .orElseThrow(() -> new IllegalArgumentException("Mandat introuvable : " + mandatId));
            if (mandat.getStatut() != StatutMandat.SIGNE) {
                throw new IllegalStateException(
                        "Seuls les mandats signes peuvent etre regroupes dans un bordereau (mandat " + mandatId + " a le statut " + mandat.getStatut() + ")");
            }
            mandat.setBordereauMandat(bordereau);
            mandatRepository.save(mandat);
        }
        return bordereau;
    }
}
