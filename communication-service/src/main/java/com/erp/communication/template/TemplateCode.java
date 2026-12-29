package com.erp.communication.template;

public enum TemplateCode {
    EMPLOYEE_PROVISIONING("email-employee-provisioning", "Your Nexmool ERP Account Is Ready — Set Your Password"),
    USER_INVITATION("email-user-invitation", "Welcome to {organizationName} - Activate Your Account"),
    USER_VERIFICATION("email-user-verification", "Verify Your Email Address — Nexmool ERP"),
    PASSWORD_RESET("email-password-reset", "Reset Your Password — Nexmool ERP"),
    ORGANIZATION_CREATED("email-organization-created", "Your Nexmool ERP Account Is Ready!"),
    QUOTATION_EMAIL("email-quotation", "Quotation from Nexmool ERP"),
    RFQ_VENDOR_INVITATION("email-rfq-invitation", "Request for Quotation"),
    SALES_INVOICE("email-sales-invoice", "Tax Invoice"),
    PURCHASE_INVOICE("email-purchase-invoice", "Purchase Invoice Notice"),
    HR_LEAVE_APPLIED("email-hr-leave-applied", "Leave Request Submitted for Approval"),
    HR_LEAVE_DECIDED("email-hr-leave-decided", "Leave Request Decision Update"),
    HR_PAYSLIP_READY("email-hr-payslip-ready", "Your Payslip Is Ready"),
    HR_ATTENDANCE_ALERT("email-hr-attendance-alert", "Attendance Alert Notification"),
    CUSTOM("custom", "Nexmool ERP Notification");

    private final String templateName;
    private final String defaultSubject;

    TemplateCode(String templateName, String defaultSubject) {
        this.templateName = templateName;
        this.defaultSubject = defaultSubject;
    }

    public String getTemplateName() {
        return templateName;
    }

    public String getDefaultSubject() {
        return defaultSubject;
    }
}
