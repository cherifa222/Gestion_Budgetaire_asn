package com.asntechnology.budget.controller;

import com.asntechnology.budget.dto.EtatExecutionDepensesDTO;
import com.asntechnology.budget.service.ReportingService;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/documents")

public class ReportingController {
    private final ReportingService reportingService;
    public ReportingController(ReportingService reportingService) {
        this.reportingService = reportingService;
    }
    @GetMapping("/etat-execution-depenses/{exerciceId}")
    public List<EtatExecutionDepensesDTO> etatExecutionDepenses(@PathVariable Long
                                                                        exerciceId) {
        return reportingService.etatExecutionDepenses(exerciceId);
    }
}
