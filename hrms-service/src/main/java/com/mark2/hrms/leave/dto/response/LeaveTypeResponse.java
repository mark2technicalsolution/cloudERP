package com.mark2.hrms.leave.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeaveTypeResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private UUID leavePolicyId;
    private String code;
    private String name;
    private BigDecimal annualQuota;
    private BigDecimal carryForwardLimit;
    private Boolean encashmentAllowed;
    private Boolean isPaid;
    private Boolean requiresApproval;
    private Integer maxConsecutiveDays;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
