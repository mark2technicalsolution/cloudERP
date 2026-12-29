/**
 * Pure RBAC & prerequisite eligibility helpers for the Nexmool Sales pipeline:
 * Quotation -> Proforma Invoice (PI) -> Sales Order -> Delivery Challan -> Sales Invoice -> Receipt Voucher.
 * Keep framework-free so both React components and Node unit tests can import it directly.
 */

export const QUOTATION_MANAGER_APPROVAL_ROLES = new Set([
  'super_admin',
  'system_admin',
  'owner',
  'company_admin',
  'admin',
  'sales_manager',
  'finance_manager',
  'cfo',
]);

export const PI_TRANSFER_ALLOWED_ROLES = new Set([
  'super_admin',
  'system_admin',
  'owner',
  'company_admin',
  'admin',
  'sales_manager',
  'finance_manager',
  'accountant',
  'sales_executive',
  'ar_executive',
  'cfo',
]);

const BLOCKED_UPSTREAM_QUOTATION_STATUSES = new Set([
  'DRAFT',
  'PENDING_APPROVAL',
  'CHANGES_REQUESTED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED',
]);

const normalizeRoleKey = (role) =>
  String(role || '')
    .trim()
    .toLowerCase()
    .replace(/^role_/, '')
    .replace(/[\s-]+/g, '_');

const isAccessBlocked = ({ isBlocked = false, isReadOnly = false } = {}) => Boolean(isBlocked || isReadOnly);

const isExpiredDate = (dateValue, referenceDate = new Date()) => {
  if (!dateValue) return false;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return false;
  const ref = new Date(referenceDate);
  const parsedDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const refDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return parsedDay < refDay;
};

export function canApproveQuotationRole(rbac = {}, quotation = null) {
  const {
    roleName = '',
    isSuperAdmin = false,
    isOwner = false,
    isBlocked = false,
    isReadOnly = false,
    currentUserId = null,
    hasPermission = null,
  } = rbac || {};

  if (isAccessBlocked({ isBlocked, isReadOnly })) return false;
  if (isSuperAdmin || isOwner) return true;

  const salesManagerId = quotation?.salesManagerId || quotation?.approvalWorkflow?.salesManagerId || null;
  if (salesManagerId && currentUserId && String(salesManagerId) === String(currentUserId)) {
    return true;
  }

  if (QUOTATION_MANAGER_APPROVAL_ROLES.has(normalizeRoleKey(roleName))) {
    return true;
  }

  if (typeof hasPermission === 'function' && hasPermission('QUOTATIONS', 'APPROVE')) {
    return true;
  }

  return false;
}

export function canTransferQuotationToPiRole(rbac = {}) {
  const {
    roleName = '',
    isSuperAdmin = false,
    isOwner = false,
    isBlocked = false,
    isReadOnly = false,
    hasPermission = null,
  } = rbac || {};

  if (isAccessBlocked({ isBlocked, isReadOnly })) return false;
  if (isSuperAdmin || isOwner) return true;

  if (PI_TRANSFER_ALLOWED_ROLES.has(normalizeRoleKey(roleName))) {
    return true;
  }

  if (typeof hasPermission === 'function') {
    return Boolean(
      hasPermission('PROFORMA_INVOICES', 'TRANSFER_PI') ||
      hasPermission('QUOTATIONS', 'CONVERT')
    );
  }

  return false;
}

export function evaluateQuotationPiTransferEligibility(quotation, rbac = {}, referenceDate = new Date()) {
  if (!quotation) {
    return { allowed: false, reason: 'Quotation details not loaded.', code: 'MISSING_QUOTATION' };
  }

  if (!canTransferQuotationToPiRole(rbac)) {
    return {
      allowed: false,
      reason: 'Your role is not authorized to transfer a Quotation to a Proforma Invoice (PI).',
      code: 'UNAUTHORIZED_ROLE',
    };
  }

  const status = String(quotation.status || '').toUpperCase();
  const salesManagerId = quotation.salesManagerId || quotation.approvalWorkflow?.salesManagerId || null;
  const managerApproved = Boolean(
    quotation.approvedBy ||
    quotation.approvalWorkflow?.approvedBy ||
    quotation.approvalWorkflow?.managerApproved
  );

  if (status === 'PENDING_APPROVAL') {
    return {
      allowed: false,
      reason: 'Pending Sales Manager approval before transferring to PI.',
      code: 'PENDING_APPROVAL',
    };
  }

  if (salesManagerId && !managerApproved) {
    return {
      allowed: false,
      reason: 'Assigned Sales Manager approval is required before transferring to PI.',
      code: 'MANAGER_APPROVAL_REQUIRED',
    };
  }

  if (status !== 'ACCEPTED' && status !== 'CUSTOMER_ACCEPTED') {
    return {
      allowed: false,
      reason: `Quotation must be ACCEPTED or CUSTOMER_ACCEPTED before transferring to PI (current: ${status || 'UNKNOWN'}).`,
      code: 'INVALID_STATUS',
    };
  }

  if (isExpiredDate(quotation.validUntil, referenceDate)) {
    return {
      allowed: false,
      reason: `Quotation expired on ${quotation.validUntil}.`,
      code: 'EXPIRED',
    };
  }

  return { allowed: true, reason: null, code: 'OK' };
}

export function evaluatePiToSalesOrderEligibility(pi, rbac = {}) {
  if (!pi) {
    return { allowed: false, reason: 'Proforma Invoice not available.', code: 'MISSING_PI' };
  }

  const canCreateSo = typeof rbac?.canCreate === 'function'
    ? rbac.canCreate('SALES_ORDERS')
    : Boolean(rbac?.isSuperAdmin || rbac?.isOwner);

  if (!canCreateSo) {
    return {
      allowed: false,
      reason: 'You do not have permission to create Sales Orders.',
      code: 'UNAUTHORIZED_ROLE',
    };
  }

  const status = String(pi.status || '').toUpperCase();
  if (!['CONFIRMED', 'APPROVED', 'PARTIALLY_PAID', 'PAID'].includes(status)) {
    return {
      allowed: false,
      reason: `Proforma Invoice must be CONFIRMED or APPROVED before creating a Sales Order (current: ${status || 'DRAFT'}).`,
      code: 'INVALID_PI_STATUS',
    };
  }

  const sourceQuotationStatus = String(
    pi.sourceQuotationStatus || pi.quotation?.status || ''
  ).toUpperCase();
  if (sourceQuotationStatus && BLOCKED_UPSTREAM_QUOTATION_STATUSES.has(sourceQuotationStatus)) {
    return {
      allowed: false,
      reason: `Blocked: linked Quotation is ${sourceQuotationStatus}. Approval/acceptance prerequisites must pass first.`,
      code: 'UPSTREAM_QUOTATION_BLOCKED',
    };
  }

  return { allowed: true, reason: null, code: 'OK' };
}

export function evaluateSalesOrderToInvoiceEligibility(order, rbac = {}) {
  if (!order) {
    return { allowed: false, reason: 'Sales Order not available.', code: 'MISSING_ORDER' };
  }

  const canCreateInvoice = typeof rbac?.canCreate === 'function'
    ? rbac.canCreate('SALES_INVOICES')
    : Boolean(rbac?.isSuperAdmin || rbac?.isOwner);

  if (!canCreateInvoice) {
    return {
      allowed: false,
      reason: 'You do not have permission to create Sales Invoices.',
      code: 'UNAUTHORIZED_ROLE',
    };
  }

  const status = String(order.status || '').toUpperCase();
  if (!['CONFIRMED', 'APPROVED', 'COMPLETED'].includes(status)) {
    return {
      allowed: false,
      reason: `Sales Order must be CONFIRMED, APPROVED, or COMPLETED before generating an invoice (current: ${status || 'DRAFT'}).`,
      code: 'INVALID_ORDER_STATUS',
    };
  }

  const sourceQuotationStatus = String(
    order.sourceQuotationStatus || order.source?.quotation?.status || ''
  ).toUpperCase();
  if (sourceQuotationStatus && BLOCKED_UPSTREAM_QUOTATION_STATUSES.has(sourceQuotationStatus)) {
    return {
      allowed: false,
      reason: `Blocked: upstream Quotation is ${sourceQuotationStatus} and has not completed approval rules.`,
      code: 'UPSTREAM_QUOTATION_BLOCKED',
    };
  }

  return { allowed: true, reason: null, code: 'OK' };
}

export function evaluateReceiptCreationEligibility(doc, docType, rbac = {}) {
  const canCreateReceipt = typeof rbac?.canCreate === 'function'
    ? rbac.canCreate('RECEIPTS')
    : Boolean(rbac?.isSuperAdmin || rbac?.isOwner);

  if (!canCreateReceipt) {
    return {
      allowed: false,
      reason: 'You do not have permission to create Receipt Vouchers.',
      code: 'UNAUTHORIZED_ROLE',
    };
  }

  if (!doc) {
    return { allowed: true, reason: null, code: 'OK' };
  }

  const normalizedType = String(docType || '').toUpperCase();
  const status = String(doc.status || doc.receiptStatus || '').toUpperCase();

  if (normalizedType === 'PROFORMA_INVOICE') {
    if (!['CONFIRMED', 'APPROVED', 'ISSUED', 'PARTIALLY_PAID'].includes(status)) {
      return {
        allowed: false,
        reason: `Proforma Invoice must be CONFIRMED or APPROVED before recording an advance receipt (current: ${status || 'DRAFT'}).`,
        code: 'INVALID_PI_STATUS',
      };
    }
    const sourceQuotationStatus = String(doc.sourceQuotationStatus || doc.quotation?.status || '').toUpperCase();
    if (sourceQuotationStatus && BLOCKED_UPSTREAM_QUOTATION_STATUSES.has(sourceQuotationStatus)) {
      return {
        allowed: false,
        reason: `Blocked: upstream Quotation is ${sourceQuotationStatus}.`,
        code: 'UPSTREAM_QUOTATION_BLOCKED',
      };
    }
  } else if (normalizedType === 'SALES_INVOICE') {
    if (!['POSTED', 'PARTIALLY_PAID'].includes(status)) {
      return {
        allowed: false,
        reason: `Sales Invoice must be POSTED or PARTIALLY_PAID before creating a Receipt Voucher (current: ${status || 'DRAFT'}).`,
        code: 'INVALID_INVOICE_STATUS',
      };
    }
  }

  return { allowed: true, reason: null, code: 'OK' };
}
