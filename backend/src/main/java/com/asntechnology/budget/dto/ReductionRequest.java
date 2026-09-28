package com.asntechnology.budget.dto;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
@Getter
@Setter
public class ReductionRequest {
    private BigDecimal montantReduction;
    private String motif;
}
