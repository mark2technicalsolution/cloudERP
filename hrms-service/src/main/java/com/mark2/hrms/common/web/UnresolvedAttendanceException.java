package com.mark2.hrms.common.web;

import com.mark2.hrms.payroll.dto.response.UnresolvedAttendanceIssue;
import lombok.Getter;

import java.util.List;

@Getter
public class UnresolvedAttendanceException extends BusinessRuleException {

    public static final String DEFAULT_MESSAGE =
            "Payroll cannot be finalized because unresolved attendance punches exist. Please review and regularize the affected attendance records.";

    private final List<UnresolvedAttendanceIssue> affectedRecords;

    public UnresolvedAttendanceException(List<UnresolvedAttendanceIssue> affectedRecords) {
        super(DEFAULT_MESSAGE);
        this.affectedRecords = affectedRecords != null ? List.copyOf(affectedRecords) : List.of();
    }
}
