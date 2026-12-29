package com.mark2.hrms.org.dto.response;

import com.mark2.hrms.common.dto.AuditResponseDto;
import com.mark2.hrms.common.dto.HasAudit;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ShiftResponse implements HasAudit {
    private UUID id;
    private UUID companyId;
    private String code;
    private String name;
    private LocalTime startTime;
    private LocalTime endTime;
    private Integer graceMinutes;
    private BigDecimal halfDayHours;
    private BigDecimal fullDayHours;
    private Integer breakMinutes;
    private String weeklyOffDays;
    private Boolean isNightShift;
    private Boolean isActive;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    private UUID createdBy;
    private UUID updatedBy;
    private AuditResponseDto audit;
}
