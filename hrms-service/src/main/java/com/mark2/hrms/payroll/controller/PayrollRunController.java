package com.mark2.hrms.payroll.controller;

import com.mark2.hrms.common.code.ApiIdempotencyService;
import com.mark2.hrms.common.tenant.CompanyContextHolder;
import com.mark2.hrms.common.web.ApiResponse;
import com.mark2.hrms.common.web.DataRequest;
import com.mark2.hrms.integration.workflow.HrWorkflowIntegrationService;
import com.mark2.hrms.integration.workflow.dto.WorkflowTransactionResult;
import com.mark2.hrms.payroll.dto.request.PayrollRunRequest;
import com.mark2.hrms.payroll.dto.response.PayrollRunResponse;
import com.mark2.hrms.payroll.service.PayrollCalculationService;
import com.mark2.hrms.payroll.service.PayrollRunService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/hr/payroll-runs")
@RequiredArgsConstructor
public class PayrollRunController {

    private final PayrollRunService service;
    private final PayrollCalculationService calculationService;
    private final HrWorkflowIntegrationService workflowService;
    private final ApiIdempotencyService idempotencyService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<PayrollRunResponse>>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.paged(service.list(page, size), "Payroll runs retrieved successfully"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PayrollRunResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(service.getById(id), "Payroll run retrieved successfully"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PayrollRunResponse>> create(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody DataRequest<PayrollRunRequest> request) {
        UUID companyId = CompanyContextHolder.requireCompanyId();
        ApiResponse<PayrollRunResponse> body = idempotencyService.execute(
                companyId,
                idempotencyKey,
                "POST:/api/hr/payroll-runs",
                PayrollRunResponse.class,
                () -> ApiResponse.created(service.create(request.getData()), "Payroll run created successfully"));
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PayrollRunResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody DataRequest<PayrollRunRequest> request) {
        return ResponseEntity.ok(ApiResponse.ok(service.update(id, request.getData()), "Payroll run updated successfully"));
    }

    @GetMapping("/{id}/preview")
    public ResponseEntity<ApiResponse<PayrollRunResponse>> preview(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(calculationService.previewRun(id), "Payroll run preview retrieved successfully"));
    }

    @PostMapping("/{id}/calculate")
    public ResponseEntity<ApiResponse<PayrollRunResponse>> calculate(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(calculationService.calculateRun(id), "Payroll run calculated successfully"));
    }

    @PostMapping("/{id}/finalize")
    public ResponseEntity<ApiResponse<PayrollRunResponse>> finalizeRun(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(calculationService.finalizeRun(id), "Payroll run finalized successfully"));
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<ApiResponse<WorkflowTransactionResult>> submit(
            @PathVariable UUID id,
            @RequestBody(required = false) DataRequest<String> comments) {
        String text = comments != null ? comments.getData() : null;
        return ResponseEntity.ok(ApiResponse.ok(workflowService.submitPayrollRun(id, text),
                "Payroll run submitted for approval"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Payroll run deleted successfully"));
    }
}
