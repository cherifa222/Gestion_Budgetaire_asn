package com.asntechnology.budget.dto;

import lombok.Getter; import lombok.Setter;
import java.math.BigDecimal;

@Getter @Setter

public class ReductionTitreRequest {
    private Long titreId;
    private BigDecimal montant;
    private String motif;
}
