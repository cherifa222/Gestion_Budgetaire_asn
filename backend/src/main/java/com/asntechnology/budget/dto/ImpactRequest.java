package com.asntechnology.budget.dto;

import lombok.Getter;
import lombok.Setter;
import com.asntechnology.budget.entity.SensAjustement;
import java.math.BigDecimal;
@Getter
@Setter
public class ImpactRequest {
    private Long ligneBudgetaireId;
    private BigDecimal montant;
    private SensAjustement sens;
}
