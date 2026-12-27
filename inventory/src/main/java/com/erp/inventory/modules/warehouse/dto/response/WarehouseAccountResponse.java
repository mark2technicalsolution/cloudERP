package com.erp.inventory.modules.warehouse.dto.response;

import com.erp.inventory.common.dto.BaseAuditResponse;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;
import java.util.UUID;

import lombok.Builder;
import lombok.Data;

import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * WarehouseAccountResponse
 */
@Data
@EqualsAndHashCode(callSuper = false)
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseAccountResponse extends BaseAuditResponse {

    private UUID warehouseId;
    private UUID warehouseLocation;
    private String warehouseName;
    private String warehouseLocationName;
    private UUID companyId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long version;

}
