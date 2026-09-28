package com.asntechnology.budget.service;

import com.asntechnology.budget.dto.EtatExecutionDepensesDTO;
import com.asntechnology.budget.entity.LigneBudgetaire;
import com.asntechnology.budget.repository.LigneBudgetaireRepository;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;
@Service
public class ReportingService {
    private final LigneBudgetaireRepository ligneBudgetaireRepository;
    public ReportingService(LigneBudgetaireRepository ligneBudgetaireRepository) {
        this.ligneBudgetaireRepository = ligneBudgetaireRepository;
    }
    public List<EtatExecutionDepensesDTO> etatExecutionDepenses(Long exerciceId) {
        List<LigneBudgetaire> lignes =
                ligneBudgetaireRepository.findByExercice_NumExercice(exerciceId);
        return lignes.stream().map(ligne -> {
            BigDecimal prevu = ligne.getMontantPrevisionnel();
            BigDecimal consomme = ligne.getMontantConsomme();
            double taux = prevu.compareTo(BigDecimal.ZERO) == 0 ? 0
                    : consomme.divide(prevu, 4, RoundingMode.HALF_UP).doubleValue() * 100;
            return new EtatExecutionDepensesDTO(
                    ligne.getLibelle(), prevu, consomme, ligne.getMontantDisponible(),
                    taux);
        }).collect(Collectors.toList());
    }

}
