package com.erp.inventory.common.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public abstract class BaseAuditResponse {
    private AuditResponseDto audit;
}
