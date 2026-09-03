package com.asntechnology.budget.dto;

import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
@Getter
@Setter
public class LiquidationRequest {
    private Long engagementId;
    private BigDecimal montantLiquide;
}
