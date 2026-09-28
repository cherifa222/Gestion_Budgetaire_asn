package com.asntechnology.budget.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.math.BigDecimal;
@Getter
@AllArgsConstructor
public class EtatExecutionDepensesDTO {
    private String libelleLigne;
    private BigDecimal montantPrevisionnel;
    private BigDecimal montantConsomme;
    private BigDecimal montantDisponible;
    private double tauxExecution;
}
