package com.erp.inventory.modules.transfer.dto.response;

import com.erp.inventory.common.dto.BaseAuditResponse;
import lombok.EqualsAndHashCode;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@EqualsAndHashCode(callSuper = false)
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockTransferResponse extends BaseAuditResponse {
    private UUID id;
    private UUID companyId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID createdBy;
    private UUID updatedBy;
    private Boolean isDeleted;
    private Long version;
    private String transferNo;
    private LocalDateTime transferDate;
    private UUID sourceWarehouseId;
    private UUID destinationWarehouseId;
    private String status;
    private UUID stockMovementId;
    private String remarks;
    private UUID initiatedBy;
    private UUID approvedBy;
    private LocalDateTime approvedAt;
    private LocalDateTime dispatchedAt;
    private LocalDateTime receivedAt;
}
