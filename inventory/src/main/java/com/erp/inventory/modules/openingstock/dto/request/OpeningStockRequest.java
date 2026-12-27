package com.erp.inventory.modules.openingstock.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
public class OpeningStockRequest {
    @Size(max = 255, message = "openingStockNo must not exceed 255 characters")
    private String openingStockNo;
    private Boolean autoGenerateNo;
    private LocalDate openingDate;
    @NotNull(message = "warehouseId is required")
    private UUID warehouseId;
    private String status;
    @Valid
    @NotNull(message = "lines are required")
    @NotEmpty(message = "At least one line is required")
    private List<OpeningStockLineRequest> lines;
    private String remarks;
    private UUID approvedBy;
    private LocalDateTime approvedAt;
}
