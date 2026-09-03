package com.asntechnology.budget.dto;

import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;

@Getter
@Setter
public class EngagementRequest {
    private Long ligneBudgetaireId;
    private Long tiersId;
    private BigDecimal montantEngage;
}
