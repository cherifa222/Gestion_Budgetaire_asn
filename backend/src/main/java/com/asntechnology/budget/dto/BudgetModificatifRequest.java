package com.asntechnology.budget.dto;

import lombok.Getter;
import lombok.Setter;
import java.util.List;
@Getter
@Setter
public class BudgetModificatifRequest {
    private Long exerciceId;
    private String motif;
    private List<ImpactRequest> impacts;
}
